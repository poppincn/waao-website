import { apiFetch, parseApiResponse } from "emdash/plugin-utils";
import { useCallback, useEffect, useState } from "react";
import type { Reason } from "../../outbound/refusal";
import type { StoredSubmission } from "../submissions";
import { t } from "./strings";

export async function call<T>(
    method: "GET" | "POST" | "PUT",
    path: string,
    body?: unknown,
    // 常碰到的几种情况换成看得懂的话，其余照后台给的说
    errors: Record<string, string> = t.errors
): Promise<T> {
    const response = await apiFetch(`/_emdash/api/${path}`, {
        method,
        ...(body === undefined ? {} : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
    });
    if (!response.ok) {
        const body = (await response
            .clone()
            .json()
            .catch(() => null)) as { error?: { code?: string; message?: string } } | null;
        const { code = "", message = "" } = body?.error ?? {};
        const known = errors[code] ?? t.reasons[code as Reason]?.(message);
        if (known) throw new Error(known);
    }
    return parseApiResponse<T>(response, t.failed);
}

export const review = <T>(route: string, body?: unknown) =>
    call<T>(body === undefined ? "GET" : "POST", `plugins/review/${route}`, body);

export const loadSubmissions = () =>
    review<{ me: string; canPublish: boolean; isAdmin: boolean; submissions: StoredSubmission[] }>("list", {});

export const submissionPage = (batch: string) => `/_emdash/admin/plugins/review/submissions?batch=${batch}`;
export const editorPage = (collection: string, id: string) => `/_emdash/admin/content/${collection}/${id}`;

export const onPageEditor = (id: string) => `/_emdash/admin/plugins/review/edit?id=${id}`;

export interface Loaded<T> {
    data: T | null;
    error: string | null;
    reload: () => Promise<void>;
}

export const messageOf = (error: unknown) => (error instanceof Error ? error.message : t.failed);

/** key 变了就重新取；取到之前保留 null，不显示上一份 */
export function useLoad<T>(key: string, load: () => Promise<T>): Loaded<T> {
    const [state, setState] = useState<{ key: string; data: T | null; error: string | null }>();
    const reload = useCallback(
        () =>
            load().then(
                data => setState({ key, data, error: null }),
                (error: unknown) => setState({ key, data: null, error: messageOf(error) })
            ),
        // load 每次渲染都是新的函数，该不该重取只看 key
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [key]
    );
    useEffect(() => void reload(), [reload]);
    const current = state?.key === key ? state : undefined;
    return { data: current?.data ?? null, error: current?.error ?? null, reload };
}
