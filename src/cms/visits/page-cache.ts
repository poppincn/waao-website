// 页面缓存沿用 Astro 自带的内存缓存，只多做一件事：数爬虫。
// 爬虫不运行脚本，页面上的统计数不到；大部分请求又由缓存直接回答，走不到中间件，只有这里每个请求都经过
import memory from "astro/cache/memory";
import type { CacheProviderFactory } from "astro";
import { countRobot } from "./visits";

const provider: CacheProviderFactory = config => {
    const cache = memory(config);
    return {
        ...cache,
        onRequest: async (context, next) => {
            const response = await cache.onRequest!(context, next);
            if (response.status === 200 && response.headers.get("content-type")?.startsWith("text/html"))
                countRobot(decodeURI(context.url.pathname), context.request.headers.get("user-agent") ?? "").catch(
                    error => console.error("[访问统计] 爬虫没记上：", error)
                );
            return response;
        }
    };
};

export default provider;
