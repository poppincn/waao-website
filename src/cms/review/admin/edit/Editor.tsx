// 在页面上编辑：左边是真实的页面（src/cms/edit/Canvas.tsx，放在 iframe 里），右边是选中那一块的表单
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { blocks, type BlockName } from "../../../blocks";
import { samePath } from "../../../edit/leaves";
import { canvasPath, type FromCanvas, type Selection, type ToCanvas } from "../../../edit/protocol";
import { fieldsOf } from "../../../fields";
import type { BlockRow } from "../../../page-blocks";
import { homeSlug, pagePath, splitPath } from "../../../paths";
import type { Locale } from "../../../../i18n/locales";
import { editorPage, review, useLoad } from "../api";
import { languageName } from "../batches";
import EditorPanel from "../EditorPanel";
import { t } from "../strings";
import { Button, Dialog, Failed, Loading, Modal } from "../ui";
import { copyOf, fieldId, move, newBlock, setIn, summaryOf, type Doc } from "./doc";
import css from "./edit.module.css";
import Fields, { Tool, type FormContext } from "./Fields";
import { Icon } from "./Icon";
import { useDraft } from "./useDraft";

const pagesList = "/_emdash/admin/content/pages";
const articlesList = "/_emdash/admin/content/posts";

/** 网页上点「编辑此页」带来的是地址，换成内容的编号。文章用后台自己的编辑器 */
async function find(): Promise<string | null> {
    const query = new URLSearchParams(location.search);
    const id = query.get("id");
    if (id) return id;
    const { locale, slug } = splitPath(query.get("path") ?? "/");
    const [first, article] = slug.split("/");
    if (first === "articles") {
        const found = article && article !== "category" ? await entryAt("posts", article, locale) : undefined;
        location.replace(found ? editorPage("posts", found) : articlesList);
        return null;
    }
    return entryAt("pages", slug || homeSlug, locale);
}

const entryAt = async (collection: string, slug: string, locale: Locale) =>
    (await review<{ id: string }>("locate", { collection, slug, locale })).id;

export default function Editor() {
    const { data, error, reload } = useLoad("find", find);
    const [chosen, setChosen] = useState<string>();
    const id = chosen ?? data;
    const open = (next: string) => {
        history.replaceState(history.state, "", `?id=${next}`);
        setChosen(next);
    };
    return createPortal(
        <div className={css.editor}>
            {id ? (
                <PageEditor key={id} id={id} onOpen={open} />
            ) : error === null ? (
                <Loading />
            ) : (
                <div className={css.center}>
                    <Failed error={error} retry={reload} />
                    <a href={pagesList}>{t.editor.back}</a>
                </div>
            )}
        </div>,
        document.body
    );
}

interface State {
    canPublish: boolean;
    drafts: { id: string; locale: string }[];
}

type Asking = "add" | "submit" | "discard";

function PageEditor({ id, onOpen }: { id: string; onOpen: (id: string) => void }) {
    const draft = useDraft(id);
    const { doc, item, edit, undo, redo } = draft;
    const about = useLoad(id, () => review<State>("entry", { collection: "pages", id })).data;
    const [selection, setSelection] = useState<Selection | null>(null);
    const [phone, setPhone] = useState(false);
    const [asking, setAsking] = useState<Asking>();
    const [published, setPublished] = useState(false);
    const panel = useRef<HTMLElement>(null);

    useEffect(() => {
        const keys = (event: KeyboardEvent) => {
            if (event.key.toLowerCase() !== "z" || !(event.metaKey || event.ctrlKey)) return;
            event.preventDefault();
            if (event.shiftKey) redo();
            else undo();
        };
        window.addEventListener("keydown", keys);
        return () => window.removeEventListener("keydown", keys);
    }, [undo, redo]);

    // 页面上点到的字段，光标直接放进去
    const pick = useCallback((next: Selection) => {
        setSelection(next);
        requestAnimationFrame(() => {
            const field = next.path && document.getElementById(fieldId(next.path));
            if (field) {
                field.focus({ preventScroll: true });
                field.scrollIntoView({ block: "center" });
            } else panel.current?.scrollTo({ top: 0 });
        });
    }, []);

    if (!doc || !item)
        return draft.error ? (
            <div className={css.center}>
                <Failed error={draft.error} retry={draft.reload} />
                <a href={pagesList}>{t.editor.back}</a>
            </div>
        ) : (
            <Loading />
        );

    const at = doc.blocks.findIndex(({ _key }) => _key === selection?.key);
    const row = doc.blocks[at];
    const path = pagePath(item.locale as Locale, item.slug);
    const write = (rows: BlockRow[]) => {
        setPublished(false);
        edit(now => ({ ...now, blocks: rows }));
    };
    const add = (added: BlockRow, below: number) => {
        write(doc.blocks.toSpliced(below, 0, added));
        setSelection({ key: added._key });
        panel.current?.scrollTo({ top: 0 });
    };
    const remove = (index: number) => {
        write(doc.blocks.toSpliced(index, 1));
        setSelection(null);
    };
    const tools = (index: number) => (
        <>
            <Tool
                icon="up"
                label={t.editor.moveUp}
                disabled={!index}
                onClick={() => write(move(doc.blocks, index, index - 1))}
            />
            <Tool
                icon="down"
                label={t.editor.moveDown}
                disabled={index === doc.blocks.length - 1}
                onClick={() => write(move(doc.blocks, index, index + 1))}
            />
            <Tool icon="copy" label={t.editor.copyBlock} onClick={() => add(copyOf(doc.blocks[index]!), index + 1)} />
            <Tool icon="remove" label={t.editor.remove} onClick={() => remove(index)} />
        </>
    );
    const setText = (key: "title" | "description", value: string) => {
        setPublished(false);
        edit(now => ({ ...now, [key]: value }), key);
    };

    return (
        <>
            <header className={css.bar}>
                <a className={css.tool} href={editorPage("pages", id)} aria-label={t.editor.back} title={t.editor.back}>
                    <Icon name="back" />
                </a>
                <h1>{doc.title}</h1>
                {about && about.drafts.length > 1 && (
                    <select aria-label={t.editor.language} value={id} onChange={event => onOpen(event.target.value)}>
                        {about.drafts.map(({ id: other, locale }) => (
                            <option key={other} value={other}>
                                {languageName(locale)}
                            </option>
                        ))}
                    </select>
                )}
                <div className={css.switch} role="group" aria-label={t.editor.width}>
                    {([false, true] as const).map(value => (
                        <button
                            key={String(value)}
                            type="button"
                            aria-pressed={phone === value}
                            aria-label={value ? t.editor.phone : t.editor.desktop}
                            title={value ? t.editor.phone : t.editor.desktop}
                            onClick={() => setPhone(value)}
                        >
                            <Icon name={value ? "phone" : "desktop"} />
                        </button>
                    ))}
                </div>
                <div className={css.steps}>
                    <Tool icon="undo" label={t.editor.undo} disabled={!draft.canUndo} onClick={undo} />
                    <Tool icon="redo" label={t.editor.redo} disabled={!draft.canRedo} onClick={redo} />
                </div>
                <p className={css.status} role="status">
                    {draft.error
                        ? t.editor.unsaved
                        : !draft.saved
                          ? t.editor.saving
                          : published
                            ? t.editor.published
                            : draft.drafted
                              ? t.editor.saved
                              : t.editor.same}
                    {published && (
                        <a href={path} target="_blank">
                            {t.editor.see}
                        </a>
                    )}
                </p>
                {draft.drafted && item.status === "published" && (
                    <Button variant="ghost" onClick={() => setAsking("discard")}>
                        {t.editor.discard}
                    </Button>
                )}
                <Button
                    variant={about?.canPublish ? "secondary" : "primary"}
                    disabled={!draft.drafted && draft.saved}
                    onClick={() => void draft.save().then(done => done && setAsking("submit"))}
                >
                    {t.submit}
                </Button>
                {about?.canPublish && (
                    <Button
                        variant="primary"
                        disabled={!draft.drafted && draft.saved}
                        onClick={() => void draft.publish().then(setPublished)}
                    >
                        {t.editor.publish}
                    </Button>
                )}
            </header>
            {draft.error && (
                <div className={css.problem} role="alert">
                    <p>{draft.error}</p>
                    <Button onClick={() => void draft.save()}>{t.retry}</Button>
                    <Button onClick={() => void draft.reload()}>{t.editor.reload}</Button>
                </div>
            )}
            <Preview
                src={`${canvasPath}?${new URLSearchParams({ locale: item.locale, slug: item.slug }).toString()}`}
                rows={doc.blocks}
                selection={selection}
                phone={phone}
                onSelect={pick}
                undo={undo}
                redo={redo}
            />
            <aside ref={panel} className={css.panel}>
                {row ? (
                    <>
                        <div className={css.blockHead}>
                            <button type="button" className={css.up} onClick={() => setSelection(null)}>
                                <Icon name="back" />
                                {t.editor.allBlocks}
                            </button>
                            {tools(at)}
                        </div>
                        <h2>{blocks[row._type as BlockName]?.label ?? row._type}</h2>
                        <BlockForm
                            key={row._key}
                            row={row}
                            selection={selection!}
                            onSelect={setSelection}
                            onChange={(change, value, typing) => {
                                setPublished(false);
                                edit(
                                    now => ({ ...now, blocks: setIn(now.blocks, [at, ...change], value) }),
                                    typing ? fieldId([at, ...change]) : ""
                                );
                            }}
                        />
                        <Button onClick={() => setAsking("add")}>{t.editor.addBelow}</Button>
                    </>
                ) : (
                    <>
                        <h2>{t.editor.page}</h2>
                        <div className={css.fields}>
                            <label className={css.field}>
                                <span>{t.editor.title}</span>
                                <input value={doc.title} onChange={event => setText("title", event.target.value)} />
                            </label>
                            <label className={css.field}>
                                <span>{t.editor.description}</span>
                                <textarea
                                    rows={3}
                                    value={doc.description}
                                    placeholder={t.editor.descriptionHint}
                                    onChange={event => setText("description", event.target.value)}
                                />
                            </label>
                        </div>
                        <h2>{t.editor.blocks}</h2>
                        <p className={css.hint}>{t.editor.blocksHint}</p>
                        <ol className={css.outline}>
                            {doc.blocks.map((block, index) => (
                                <li key={block._key}>
                                    <button type="button" onClick={() => setSelection({ key: block._key })}>
                                        <strong>{blocks[block._type as BlockName]?.label ?? block._type}</strong>
                                        <span>{summaryOf(block)}</span>
                                    </button>
                                    {tools(index)}
                                </li>
                            ))}
                        </ol>
                        <Button onClick={() => setAsking("add")}>{t.editor.add}</Button>
                    </>
                )}
            </aside>
            {asking === "add" && (
                <Modal title={row ? t.editor.addBelow : t.editor.add} wide onClose={() => setAsking(undefined)}>
                    <p className={css.hint}>{t.editor.addHint}</p>
                    <ul className={css.types}>
                        {(Object.keys(blocks) as BlockName[]).map(type => (
                            <li key={type}>
                                <button
                                    type="button"
                                    onClick={() => {
                                        add(newBlock(type), row ? at + 1 : doc.blocks.length);
                                        setAsking(undefined);
                                    }}
                                >
                                    <strong>{blocks[type].label}</strong>
                                    <span>{blocks[type].description}</span>
                                </button>
                            </li>
                        ))}
                    </ul>
                </Modal>
            )}
            {asking === "submit" && (
                <Modal title={t.submit} onClose={() => setAsking(undefined)}>
                    <EditorPanel collection="pages" entry={item} />
                </Modal>
            )}
            {asking === "discard" && (
                <Dialog
                    title={t.editor.discardTitle}
                    hint={t.editor.discardHint}
                    confirm={t.editor.discard}
                    onConfirm={async () => {
                        setSelection(null);
                        await draft.discard();
                    }}
                    onClose={() => setAsking(undefined)}
                />
            )}
        </>
    );
}

interface BlockFormProps {
    row: BlockRow;
    selection: Selection;
    onSelect: (selection: Selection) => void;
    onChange: FormContext["onChange"];
}

function BlockForm({ row, selection, onSelect, onChange }: BlockFormProps) {
    const definition = blocks[row._type as BlockName];
    if (!definition) return null;
    const form: FormContext = {
        active: selection.path,
        onChange,
        onFocus: path => {
            if (!samePath(path, selection.path)) onSelect({ key: row._key, path });
        }
    };
    return (
        <div className={css.fields}>
            <Fields fields={fieldsOf(definition.shape)} row={row} path={[]} form={form} />
        </div>
    );
}

interface PreviewProps {
    src: string;
    rows: Doc["blocks"];
    selection: Selection | null;
    phone: boolean;
    onSelect: (selection: Selection) => void;
    undo: () => void;
    redo: () => void;
}

const desktopWidth = 1280;
const phoneSize = { width: 390, height: 844 };

/** 按电脑或手机的宽度排版，再缩到放得下 */
function Preview({ src, rows, selection, phone, onSelect, undo, redo }: PreviewProps) {
    const stage = useRef<HTMLDivElement>(null);
    const frame = useRef<HTMLIFrameElement>(null);
    const sent = useRef<Map<string, BlockRow>>(undefined);
    const [ready, setReady] = useState(false);
    const [space, setSpace] = useState({ width: 0, height: 0 });

    useLayoutEffect(() => {
        const observer = new ResizeObserver(([entry]) => {
            const { width, height } = entry!.contentRect;
            setSpace({ width, height });
        });
        observer.observe(stage.current!);
        return () => observer.disconnect();
    }, []);

    useEffect(() => {
        const receive = ({ source, origin, data }: MessageEvent<FromCanvas>) => {
            if (source !== frame.current?.contentWindow || origin !== location.origin) return;
            if (data.type === "ready") {
                sent.current = undefined;
                setReady(true);
            } else if (data.type === "select") onSelect(data.selection);
            else if (data.type === "undo") undo();
            else redo();
        };
        window.addEventListener("message", receive);
        return () => window.removeEventListener("message", receive);
    }, [onSelect, undo, redo]);

    useEffect(() => {
        if (!ready) return;
        const send = (message: ToCanvas) => frame.current?.contentWindow?.postMessage(message, location.origin);
        const known = sent.current;
        send({
            type: "rows",
            order: rows.map(({ _key }) => _key),
            changed: rows.filter(row => known?.get(row._key) !== row)
        });
        sent.current = new Map(rows.map(row => [row._key, row]));
    }, [ready, rows]);

    useEffect(() => {
        if (ready)
            frame.current?.contentWindow?.postMessage(
                { type: "select", selection } satisfies ToCanvas,
                location.origin
            );
    }, [ready, selection]);

    const narrow = space.width < 720;
    const width = phone ? phoneSize.width : narrow ? space.width : Math.max(desktopWidth, space.width);
    const scale = phone
        ? Math.min(1, space.width / phoneSize.width, space.height / phoneSize.height)
        : space.width / width;
    const height = phone ? phoneSize.height : space.height / scale;
    return (
        <div ref={stage} className={css.stage} data-phone={phone || undefined}>
            {space.width > 0 && (
                <div className={css.screen} style={{ width: width * scale, height: height * scale }}>
                    <iframe
                        ref={frame}
                        src={src}
                        title={t.editor.preview}
                        data-ready={ready || undefined}
                        style={{ width, height, transform: `scale(${scale})` }}
                    />
                </div>
            )}
        </div>
    );
}
