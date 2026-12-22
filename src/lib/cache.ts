// 页面缓存：后台一发布，相关页面立即失效，所以可以存得久；到期后先给旧页面、后台再更新
export const cacheRule = { maxAge: 86400, swr: 60 };
