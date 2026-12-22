// 火山引擎 TOS 上的图片与视频：维护者工具，只用 Node 自带模块，按 TOS V4 签名直接调 API。
//
//   pnpm media:pull                     从开发桶下载全部媒体到 media/（不需要密钥，按开发站点的 Referer 读取）
//   node scripts/tos.ts setup <bucket>  建桶（default 项目、广州）、按防盗链名单开放对象读取、配置跨域；可重复执行
//   node scripts/tos.ts push <bucket>   把 media/ 同步到桶里（MD5 一致的文件跳过；上次清单里有、本地已删的文件从桶里删掉）
//
// 需要密钥的命令从标准输入读取 VOLC_ACCESS_KEY_ID / VOLC_SECRET_ACCESS_KEY 两行（KEY=VALUE），
// 密钥不出现在命令行参数、环境变量与输出里。
import { createHash, createHmac } from "node:crypto";
import { mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises";
import { dirname, extname, join, relative, sep } from "node:path";

const region = "cn-guangzhou";
const endpoint = `tos-${region}.volces.com`;
const project = "default";
const root = join(import.meta.dirname, "..");
export const mediaDir = join(root, "media");
export const developmentBucket = "waao-website-development";
export const buckets = [developmentBucket, "waao-website-production"];

// 防盗链：桶里的对象只对从本环境站点发出的请求开放（浏览器按 strict-origin-when-cross-origin 带上站点来源）。
// 复制地址直接打开、被别的网站引用、不带 Referer 的下载工具都会得到 403。本地开发用本机的对象存储，不经过桶
export const referers: Record<string, string[]> = {
    [developmentBucket]: ["https://dev.waao.com.cn/*"],
    "waao-website-production": ["https://www.waao.com.cn/*", "https://waao.com.cn/*"]
};

// 允许跨域访问的站点：3D 海报贴图要用 CORS 读图，后台从浏览器直接上传（上传地址由后台签名，只在有效期内能用）
const origins = [
    "https://www.waao.com.cn",
    "https://waao.com.cn",
    "https://dev.waao.com.cn",
    "http://127.0.0.1:5180",
    "http://localhost:5180"
];

const contentTypes: Record<string, string> = {
    ".webp": "image/webp",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".svg": "image/svg+xml",
    ".mp4": "video/mp4",
    ".json": "application/json"
};

export function publicUrl(bucket: string, key = ""): string {
    return `https://${bucket}.${endpoint}/${key}`;
}

interface Credentials {
    accessKey: string;
    secretKey: string;
}

export async function readCredentials(): Promise<Credentials> {
    let input = "";
    for await (const chunk of process.stdin) input += chunk;
    const value = (name: string) =>
        input
            .match(new RegExp(`^${name}=(.*)$`, "m"))?.[1]
            ?.trim()
            .replace(/^"|"$/g, "");
    const accessKey = value("VOLC_ACCESS_KEY_ID");
    const secretKey = value("VOLC_SECRET_ACCESS_KEY");
    if (!accessKey || !secretKey) throw new Error("标准输入里没有 VOLC_ACCESS_KEY_ID / VOLC_SECRET_ACCESS_KEY");
    return { accessKey, secretKey };
}

const sha256 = (data: string | Buffer) => createHash("sha256").update(data).digest("hex");
const hmac = (key: string | Buffer, data: string) => createHmac("sha256", key).update(data).digest();
const encodePath = (key: string) => key.split("/").map(encodeURIComponent).join("/");

interface Request {
    bucket?: string;
    method: "GET" | "PUT" | "HEAD" | "DELETE";
    key?: string;
    query?: Record<string, string>;
    headers?: Record<string, string>;
    body?: Buffer<ArrayBuffer> | string;
}

// TOS V4 签名（TOS4-HMAC-SHA256），流程与 AWS SigV4 相同，密钥派生不加前缀
export async function tos(credentials: Credentials, request: Request): Promise<Response> {
    const host = request.bucket ? `${request.bucket}.${endpoint}` : endpoint;
    const body = request.body ?? "";
    const now = new Date()
        .toISOString()
        .replace(/[-:]/g, "")
        .replace(/\.\d{3}/, "");
    const date = now.slice(0, 8);
    const headers: Record<string, string> = {
        ...Object.fromEntries(
            Object.entries(request.headers ?? {}).map(([name, value]) => [name.toLowerCase(), value])
        ),
        host,
        "x-tos-date": now,
        "x-tos-content-sha256": sha256(body)
    };
    const path = `/${request.key ? encodePath(request.key) : ""}`;
    const query = Object.entries(request.query ?? {})
        .map(([name, value]) => [encodeURIComponent(name), encodeURIComponent(value)])
        .sort(([a], [b]) => (a < b ? -1 : 1))
        .map(([name, value]) => `${name}=${value}`)
        .join("&");
    const names = Object.keys(headers).sort();
    const canonical = [
        request.method,
        path,
        query,
        names.map(name => `${name}:${headers[name].trim()}`).join("\n") + "\n",
        names.join(";"),
        headers["x-tos-content-sha256"]
    ].join("\n");
    const scope = `${date}/${region}/tos/request`;
    const toSign = ["TOS4-HMAC-SHA256", now, scope, sha256(canonical)].join("\n");
    const signingKey = hmac(hmac(hmac(hmac(credentials.secretKey, date), region), "tos"), "request");
    const signature = createHmac("sha256", signingKey).update(toSign).digest("hex");
    headers.authorization = `TOS4-HMAC-SHA256 Credential=${credentials.accessKey}/${scope}, SignedHeaders=${names.join(";")}, Signature=${signature}`;
    delete headers.host;
    return fetch(`https://${host}${path}${query ? `?${query}` : ""}`, {
        method: request.method,
        headers,
        body: request.method === "PUT" ? body : undefined
    });
}

async function expectOk(response: Response, action: string) {
    if (response.ok) return;
    const text = await response.text();
    const code = text.match(/"Code"\s*:\s*"([^"]+)"/)?.[1] ?? "";
    const message = text.match(/"Message"\s*:\s*"([^"]+)"/)?.[1] ?? text.slice(0, 200);
    throw new Error(`${action} 失败：HTTP ${response.status} ${code} ${message}`);
}

async function setup(bucket: string) {
    if (!buckets.includes(bucket)) throw new Error(`只管理这两个桶：${buckets.join("、")}`);
    const credentials = await readCredentials();

    const head = await tos(credentials, { bucket, method: "HEAD" });
    if (head.status === 404) {
        await expectOk(
            await tos(credentials, {
                bucket,
                method: "PUT",
                headers: { "x-tos-acl": "private", "x-tos-storage-class": "STANDARD", "x-tos-project-name": project }
            }),
            "建桶"
        );
        console.log(`已建桶 ${bucket}（项目 ${project}，${region}）`);
    } else if (head.ok) {
        console.log(`桶 ${bucket} 已存在`);
    } else {
        throw new Error(`查询桶失败：HTTP ${head.status}`);
    }

    // 只开放读取对象，不开放列目录，也不开放写入；读取还要求 Referer 来自本环境站点（防盗链）
    const policy = {
        Statement: [
            {
                Sid: "public-read-objects",
                Effect: "Allow",
                Principal: "*",
                Action: ["tos:GetObject"],
                Resource: [`trn:tos:::${bucket}/*`],
                Condition: { StringLike: { "tos:Referer": referers[bucket] } }
            }
        ]
    };
    await expectOk(
        await tos(credentials, { bucket, method: "PUT", query: { policy: "" }, body: JSON.stringify(policy) }),
        "设置桶策略"
    );
    console.log(`已开放对象读取，仅限 Referer：${referers[bucket].join(" ")}（生效约需半分钟）`);

    const cors = {
        CORSRules: [
            {
                AllowedOrigins: origins,
                AllowedMethods: ["GET", "HEAD", "PUT"],
                AllowedHeaders: ["*"],
                ExposeHeaders: ["ETag", "Content-Length", "Content-Range"],
                MaxAgeSeconds: 86400
            }
        ]
    };
    const corsBody = JSON.stringify(cors);
    await expectOk(
        await tos(credentials, {
            bucket,
            method: "PUT",
            query: { cors: "" },
            headers: { "content-md5": createHash("md5").update(corsBody).digest("base64") },
            body: corsBody
        }),
        "设置跨域"
    );
    console.log(`已允许跨域：${origins.join(" ")}`);
}

async function listFiles(directory: string): Promise<string[]> {
    const entries = await readdir(directory, { withFileTypes: true });
    const files = await Promise.all(
        entries.map(entry => {
            const path = join(directory, entry.name);
            if (entry.name.startsWith(".")) return [];
            return entry.isDirectory() ? listFiles(path) : [path];
        })
    );
    return files.flat().sort();
}

interface ManifestEntry {
    key: string;
    size: number;
    md5: string;
}

async function push(bucket: string) {
    if (!buckets.includes(bucket)) throw new Error(`只管理这两个桶：${buckets.join("、")}`);
    const credentials = await readCredentials();
    const previous = await tos(credentials, { bucket, method: "GET", key: "manifest.json" });
    const previousKeys = previous.ok ? ((await previous.json()) as ManifestEntry[]).map(entry => entry.key) : [];
    const manifest: ManifestEntry[] = [];
    for (const file of await listFiles(mediaDir)) {
        const key = relative(mediaDir, file).split(sep).join("/");
        if (key === "manifest.json") continue;
        const data = await readFile(file);
        const md5 = createHash("md5").update(data).digest("hex");
        manifest.push({ key, size: data.length, md5 });
        const head = await tos(credentials, { bucket, method: "HEAD", key });
        if (head.ok && head.headers.get("etag")?.replace(/"/g, "") === md5) {
            console.log(`跳过 ${key}`);
            continue;
        }
        await expectOk(
            await tos(credentials, {
                bucket,
                method: "PUT",
                key,
                headers: {
                    "content-type": contentTypes[extname(key)] ?? "application/octet-stream",
                    "cache-control": "public, max-age=86400"
                },
                body: data
            }),
            `上传 ${key}`
        );
        console.log(`上传 ${key}（${(data.length / 1024 / 1024).toFixed(2)} MB）`);
    }
    for (const key of previousKeys) {
        if (manifest.some(entry => entry.key === key)) continue;
        await expectOk(await tos(credentials, { bucket, method: "DELETE", key }), `删除 ${key}`);
        console.log(`删除 ${key}（本地已没有）`);
    }
    const body = JSON.stringify(manifest, null, 2);
    await expectOk(
        await tos(credentials, {
            bucket,
            method: "PUT",
            key: "manifest.json",
            headers: { "content-type": "application/json", "cache-control": "no-cache" },
            body
        }),
        "上传清单"
    );
    console.log(`完成：${manifest.length} 个文件，清单已更新`);
}

// 开发者拉取媒体：按桶里的清单下载，已有且 MD5 一致的跳过；给了 only 就只取这几个文件
export async function pull(bucket = developmentBucket, only?: ReadonlySet<string>) {
    // 桶开了防盗链，按该环境站点的来源读取
    const headers = { Referer: referers[bucket][0].replace("*", "") };
    const response = await fetch(publicUrl(bucket, "manifest.json"), { headers });
    if (!response.ok) throw new Error(`读取清单失败：HTTP ${response.status}`);
    const manifest = ((await response.json()) as ManifestEntry[]).filter(entry => !only || only.has(entry.key));
    const missing = [...(only ?? [])].filter(key => !manifest.some(entry => entry.key === key));
    if (missing.length) throw new Error(`桶 ${bucket} 里没有这些文件，先运行 pnpm media:push：${missing.join("、")}`);
    for (const entry of manifest) {
        const target = join(mediaDir, ...entry.key.split("/"));
        const existing = await readFile(target).catch(() => undefined);
        if (existing && createHash("md5").update(existing).digest("hex") === entry.md5) continue;
        const file = await fetch(publicUrl(bucket, encodePath(entry.key)), { headers });
        if (!file.ok) throw new Error(`下载 ${entry.key} 失败：HTTP ${file.status}`);
        await mkdir(dirname(target), { recursive: true });
        await writeFile(target, Buffer.from(await file.arrayBuffer()));
        console.log(`下载 ${entry.key}`);
    }
    const total = (await Promise.all(manifest.map(entry => stat(join(mediaDir, ...entry.key.split("/")))))).length;
    console.log(`media/ 已就绪：${total} 个文件`);
}

if (import.meta.main) {
    const [command, bucket] = process.argv.slice(2);
    if (command === "setup") await setup(bucket);
    else if (command === "push") await push(bucket);
    else if (command === "pull") await pull(bucket);
    else {
        console.log("用法：node scripts/tos.ts setup|push <bucket> 或 node scripts/tos.ts pull [bucket]");
        process.exitCode = 1;
    }
}
