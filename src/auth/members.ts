import { completeInvite, InviteError, Role, type User } from "@emdash-cms/auth";
import { createKyselyAdapter } from "@emdash-cms/auth/adapters/kysely";
import { createFirstAdmin, finalizeSetup } from "emdash/api/route-utils";
import type { PoppinIdentity } from "./poppin";

export type Db = Parameters<typeof createFirstAdmin>[0];

const provider = "poppin";

/** 这个人进不了后台，message 直接显示在登录页上 */
export class NotAllowed extends Error {}

const digits = (phone: string) => phone.replace(/\D/g, "").replace(/^86(?=1\d{10}$)/, "");

function isOwner(phone: string | null) {
    const owners = (process.env.ADMIN_PHONES ?? "").split(",").map(digits).filter(Boolean);
    return !!phone && owners.includes(digits(phone));
}

// 后台要求每个人都有邮箱，出圈账号没有邮箱；用保留域名 .invalid 占位，不会真的有信寄出去，本人可以在后台改成自己的
const placeholderEmail = (accountId: string) => `${accountId.toLowerCase()}@poppin.invalid`;

/**
 * 出圈账号对应到后台的人：
 * 登录过的按账号号找；带着邀请来的开户，角色由邀请定；ADMIN_PHONES 里的号码第一次登录时直接成为管理员。
 * 其余的人进不来。
 */
export async function memberFor(db: Db, identity: PoppinIdentity, invite?: string): Promise<User> {
    const account = { provider, providerAccountId: identity.accountId };
    const adapter = createKyselyAdapter(db);
    const linked = await adapter.getOAuthAccount(provider, identity.accountId);
    if (linked) {
        const user = await adapter.getUserById(linked.userId);
        if (!user || user.disabled) throw new NotAllowed("你的后台账号已停用，请联系管理员。");
        return user;
    }

    if (invite) {
        try {
            // 开户与关联账号要么都成功，要么都不算：不然邀请用掉了，人却登录不进来
            return await db.transaction().execute(async tx => {
                const scoped = createKyselyAdapter(tx as Db);
                const user = await completeInvite(scoped, invite, { name: identity.name || undefined });
                await scoped.createOAuthAccount({ ...account, userId: user.id });
                return user;
            });
        } catch (error) {
            if (error instanceof InviteError) throw new NotAllowed("邀请链接无效或已过期，请让管理员重新发一个。");
            throw error;
        }
    }

    if (isOwner(identity.phone)) {
        const email = placeholderEmail(identity.accountId);
        const name = identity.name || "管理员";
        // 上次开户后没关联成的，按占位邮箱接着用原来那个
        const existing = await adapter.getUserByEmail(email);
        const first = existing ? null : await createFirstAdmin(db, { email, name });
        const user =
            existing ??
            (first ? await adapter.getUserById(first.id) : await adapter.createUser({ email, name, role: Role.ADMIN }));
        await adapter.createOAuthAccount({ ...account, userId: user!.id });
        await finalizeSetup(db);
        return user!;
    }

    throw new NotAllowed("你的出圈账号还没有加入官网后台，请让管理员发一个邀请链接。");
}
