// 站点地址与环境在运行时给出（deploy/docker-compose.yml），两个环境用同一份构建产物也不会写错地址
export const siteUrl = (process.env.SITE_URL ?? "http://127.0.0.1:5180").replace(/\/$/, "");
// 只有正式环境允许搜索引擎收录
export const production = process.env.SITE_ENV === "production";
