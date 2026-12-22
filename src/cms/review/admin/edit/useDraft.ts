// 读取草稿、自动保存、发布。改动停下来一秒就存成草稿，线上不变
import { useCallback, useEffect, useRef, useState } from "react";
import { call, messageOf } from "../api";
import { t } from "../strings";
import { change, redo, undo, type Doc, type History } from "./doc";

interface Item {
    id: string;
    slug: string;
    locale: string;
    status: string;
    updatedAt: string;
    liveRevisionId: string | null;
    draftRevisionId: string | null;
    data: Partial<Doc>;
}

interface Answer {
    item: Item;
    _rev: string;
}

const docOf = ({ data }: Item): Doc => ({
    title: data.title ?? "",
    description: data.description ?? "",
    blocks: data.blocks ?? []
});

const wait = 1000;

export function useDraft(id: string) {
    const at = `content/pages/${id}`;
    const [item, setItem] = useState<Item>();
    const [history, setHistory] = useState<History>();
    // 服务器上现在是哪一份；和手上的不一样就还没存好
    const [stored, setStored] = useState<Doc>();
    const [error, setError] = useState<string>();
    // 正在写的时候又改了要接着存，所以看这里的，不看渲染时的那一份
    const now = useRef<{ rev: string; doc?: Doc; stored?: Doc; queue: Promise<unknown> }>({
        rev: "",
        queue: Promise.resolve()
    });

    const accept = useCallback((answer: Answer, doc: Doc) => {
        now.current.rev = answer._rev;
        now.current.stored = doc;
        setItem(answer.item);
        setStored(doc);
    }, []);

    const load = useCallback(
        () =>
            call<Answer>("GET", at).then(
                answer => {
                    const doc = docOf(answer.item);
                    now.current.doc = doc;
                    accept(answer, doc);
                    setHistory({ doc, past: [], future: [] });
                    setError(undefined);
                },
                (reason: unknown) => setError(messageOf(reason))
            ),
        [accept, at]
    );

    /** 往服务器写的一件接一件做：每写一次 _rev 都会变，同时发出去后到的会被当成冲突。返回做成了没有 */
    const enqueue = useCallback((task: () => Promise<unknown>): Promise<boolean> => {
        const done = now.current.queue.then(task).then(
            () => {
                setError(undefined);
                return true;
            },
            (reason: unknown) => {
                setError(messageOf(reason));
                return false;
            }
        );
        now.current.queue = done;
        return done;
    }, []);

    /** 把还没存的存好 */
    const save = useCallback(
        () =>
            enqueue(async () => {
                const state = now.current;
                while (state.doc && state.doc !== state.stored) {
                    const { doc } = state;
                    // skipRevision：接连的自动保存只留最后一份，不把历史版本塞满
                    const body = { data: doc, skipRevision: true, _rev: state.rev };
                    accept(await call<Answer>("PUT", at, body, t.editor.errors), doc);
                }
            }),
        [accept, at, enqueue]
    );

    useEffect(() => void load(), [load]);

    const doc = history?.doc;
    useEffect(() => {
        now.current.doc = doc;
        if (!doc || doc === now.current.stored) return;
        const timer = setTimeout(() => void save(), wait);
        return () => clearTimeout(timer);
    }, [doc, save]);

    useEffect(() => {
        const state = now.current;
        const warn = (event: BeforeUnloadEvent) => {
            if (state.doc === state.stored) return;
            void save();
            event.preventDefault();
        };
        // 离开后别的同事马上就能改，不用等锁过期
        const release = () =>
            void fetch(`/_emdash/api/${at}/lock`, {
                method: "DELETE",
                keepalive: true,
                headers: { "X-EmDash-Request": "1" }
            }).catch(() => {});
        window.addEventListener("beforeunload", warn);
        window.addEventListener("pagehide", release);
        return () => {
            window.removeEventListener("beforeunload", warn);
            window.removeEventListener("pagehide", release);
            void save().then(release);
        };
    }, [at, save]);

    const act = async (action: "publish" | "discard-draft") =>
        (await save()) &&
        (await enqueue(async () => {
            await call("POST", `${at}/${action}`, { _rev: now.current.rev }, t.editor.errors);
            // 发布不改内容，手上这份和撤销记录都留着
            if (action === "publish") accept(await call<Answer>("GET", at), now.current.stored!);
            else await load();
        }));

    return {
        item,
        doc,
        saved: doc === stored,
        error,
        // 有没有还没上线的改动
        drafted:
            !!item &&
            (item.status !== "published" || (!!item.draftRevisionId && item.draftRevisionId !== item.liveRevisionId)),
        canUndo: !!history?.past.length,
        canRedo: !!history?.future.length,
        edit: useCallback(
            (next: (doc: Doc) => Doc, where = "") =>
                setHistory(current => current && change(current, next(current.doc), where)),
            []
        ),
        undo: useCallback(() => setHistory(current => current && undo(current)), []),
        redo: useCallback(() => setHistory(current => current && redo(current)), []),
        save,
        reload: load,
        publish: () => act("publish"),
        discard: () => act("discard-draft")
    };
}
