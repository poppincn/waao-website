// 审核记录：代理（或没有发布权限的同事）提交一篇草稿，有发布权限的同事通过或退回
export interface Person {
    id: string;
    name: string;
}

export interface Submission {
    // 一次提交的几篇内容（例如同一页的四种语言）共用一个
    batch: string;
    note: string;
    collection: string;
    entryId: string;
    locale: string;
    title: string;
    // 提交时的草稿。之后又改过，审核页会提示
    revision: string | null;
    by: Person;
    agent: Person | null;
    createdAt: string;
    status: "pending" | "approved" | "returned" | "withdrawn";
    decision: { by: Person | null; at: string; reason?: string; scheduledAt?: string } | null;
}

export type StoredSubmission = Submission & { id: string };
