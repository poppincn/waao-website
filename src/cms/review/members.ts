// 谁的改动要先审核。EmDash 的角色里没有「能改全站、但不能发布」这一种：投稿者只能写自己的文章，编辑又能直接发布。
// 所以在编辑和作者上加一个开关，打开后他能改的不变，改动都要由别人通过后才上线
import type { Db } from "../../auth/members";

const optionName = (userId: string) => `waao:member_review:${userId}`;

export interface Member {
    id: string;
    name: string;
    role: number;
    reviewed: boolean;
}

export async function needsReview(db: Db, userId: string): Promise<boolean> {
    const row = await db
        .selectFrom("options")
        .select("value")
        .where("name", "=", optionName(userId))
        .executeTakeFirst();
    return row?.value === "true";
}

export async function setNeedsReview(db: Db, userId: string, on: boolean) {
    const name = optionName(userId);
    if (!on) await db.deleteFrom("options").where("name", "=", name).execute();
    else
        await db
            .insertInto("options")
            .values({ name, value: "true" })
            .onConflict(conflict => conflict.column("name").doUpdateSet({ value: "true" }))
            .execute();
}

export async function listMembers(db: Db): Promise<Member[]> {
    const [users, marked] = await Promise.all([
        db
            .selectFrom("users")
            .select(["id", "name", "role"])
            .where("disabled", "=", 0)
            .orderBy("role", "desc")
            .orderBy("created_at")
            .execute(),
        db
            .selectFrom("options")
            .select("name")
            .where("name", "like", optionName("%"))
            .where("value", "=", "true")
            .execute()
    ]);
    const names = new Set(marked.map(row => row.name));
    return users.map(({ id, name, role }) => ({ id, name: name ?? "", role, reviewed: names.has(optionName(id)) }));
}
