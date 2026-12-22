import { fileURLToPath } from "node:url";
import { accountChangedPath, callbackPath, logoutPath } from "./poppin.ts";

const file = (name: string) => fileURLToPath(new URL(name, import.meta.url));

/** 后台的「出圈账号」登录方式 */
export const poppinAccount = {
    id: "poppin",
    label: "出圈账号",
    routes: [
        // 固定地址优先于 EmDash 后台的通配地址，这一页就换成自己的
        { pattern: "/_emdash/admin/login", entrypoint: file("./login.astro") },
        { pattern: "/_emdash/api/auth/poppin/login", entrypoint: file("./login.ts") },
        { pattern: callbackPath, entrypoint: file("./callback.ts") },
        { pattern: logoutPath, entrypoint: file("./backchannel-logout.ts") },
        { pattern: accountChangedPath, entrypoint: file("./account-changed.ts") }
    ],
    publicRoutes: ["/_emdash/api/auth/poppin/"]
};
