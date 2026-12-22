// 页面缓存：后台一发布，相关页面立即失效，所以可以存得久；到期后先给旧页面、后台再更新
export const cacheRule = { maxAge: 86400, swr: 60 };

// 没有的地址也存一会儿：扫描器乱试地址时不用次次渲染；存之前 EmDash 会重新核对跳转规则，刚改的地址马上能跳
export const missingRule = { maxAge: 60, swr: 0 };
