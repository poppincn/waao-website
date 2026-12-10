# 哇奥文化官网 · waao-website

广州哇奥文化有限公司（WAAO）的官方网站：AI 工具平台、精品短剧创作与全球化发行。

The official website of WAAO (Guangzhou Waao Culture Co., Ltd.), built with React, Vite and Motion, in Simplified Chinese, Traditional Chinese, English and Japanese.

## 技术栈

- React 19 + Vite 8 + TypeScript，构建时按语言预渲染成静态 HTML（Vite SSR，无路由库、无 i18n 库）
- [Motion](https://motion.dev) 做入场、滚动叙事与交互动效，[Lenis](https://lenis.darkroom.engineering) 做平滑滚动
- three.js + React Three Fiber 做「海外案例」的 3D 海报环（按需加载，没有 WebGL 或开启「减少动态效果」时退回普通海报墙）
- 字体全部自托管：Anton、Inter、思源黑体（Noto Sans SC / TC / JP），按文案实际用字裁剪，见 `scripts/fonts.ts`
- 图片与视频放在火山引擎 TOS，不进仓库
- 图片与视频不让人轻易另存：页面里屏蔽右键、拖拽、手机长按与 Ctrl/⌘+S，视频隐藏下载与投屏，打印时不带出图片（`src/lib/protect.ts`）；TOS 桶开了防盗链，只认本环境站点发出的请求（`scripts/tos.ts` 的 `referers`）。截屏录屏与伪造 Referer 的抓取工具挡不住

## 本地开发

需要 Node.js 24 与 pnpm 12。

```sh
pnpm install
pnpm media:pull   # 把图片与视频从 TOS 拉到本地 media/（只需一次）
pnpm dev          # http://127.0.0.1:5180/
```

四种语言的地址：`/`（简体）、`/zh-Hant/`、`/en/`、`/ja/`。

## 常用命令

| 命令                   | 作用                                                              |
| ---------------------- | ----------------------------------------------------------------- |
| `pnpm check`           | 格式、lint、类型检查、单元测试与构建，提交前跑一遍                |
| `pnpm build`           | 构建并预渲染到 `dist/client`                                      |
| `pnpm fonts`           | 文案出现新字时重新裁剪字体（`pnpm test` 缺字会提示）              |
| `pnpm films`           | 换首屏短片后重新截循环片段与封面（需要 ffmpeg，用法见脚本开头）   |
| `pnpm media:push <桶>` | 把本地 `media/` 同步到 TOS 桶（密钥从标准输入读取，仅维护者使用） |

## 目录

```
src/
  sections/      页面各区块（首屏、平台、爆款案例、业务路径、世界观、海外案例、MCN、团队、校企、合作洽谈）
  components/    通用组件（顶栏、光标跟随、文字动效、看图与播放器）
  i18n/          四种语言的文案；简体中文是原文，其余按同一结构翻译
  content/       图片清单与公司信息
  assets/fonts/  裁剪后的字体与授权文件
  preview/       手机版原型（竖屏片花开场、翻牌卡片、倾斜全景、拖转海报环、触摸光效）
preview/mobile/  原型页入口 /preview/mobile/，只进非正式环境的构建，正式环境不带
scripts/         预渲染、字体裁剪、媒体同步
```

## 构建参数

| 变量              | 说明                                                                                                          |
| ----------------- | ------------------------------------------------------------------------------------------------------------- |
| `VITE_MEDIA_BASE` | 媒体根地址（TOS 桶或 CDN），开发时默认是本地 `/media`                                                         |
| `VITE_SITE_URL`   | 站点地址，用于 canonical、hreflang 与站点地图                                                                 |
| `VITE_SITE_ENV`   | `production` 时允许搜索引擎收录，其余环境一律 noindex；非 `production` 的构建还带上 `/preview/mobile/` 原型页 |

## 部署

站点由 Dokploy 从本仓库构建发布：推送 `main` 发布正式环境 https://www.waao.com.cn ，推送 `develop` 发布开发环境 https://dev.waao.com.cn （仅限开发人员）。

- `Dockerfile`：构建并预渲染，再由 Caddy 在 8080 端口提供静态文件（`deploy/Caddyfile`）；TLS 与域名在外层的共享入口
- `deploy/docker-compose.yml`：运行栈，两个环境共用，差异全在 Dokploy 写入的 `deploy/.env`：

| 变量              | 正式环境                                                      | 开发环境                                                       |
| ----------------- | ------------------------------------------------------------- | -------------------------------------------------------------- |
| `WEBSITE_ENV`     | `waao-website-production`                                     | `waao-website-development`                                     |
| `WEB_IMAGE`       | `waao-website:production`                                     | `waao-website:development`                                     |
| `VITE_MEDIA_BASE` | `https://waao-website-production.tos-cn-guangzhou.volces.com` | `https://waao-website-development.tos-cn-guangzhou.volces.com` |
| `VITE_SITE_URL`   | `https://www.waao.com.cn`                                     | `https://dev.waao.com.cn`                                      |
| `VITE_SITE_ENV`   | `production`                                                  | `development`                                                  |

换了图片或视频要先 `pnpm media:push` 到对应环境的桶，再发布代码。

## 授权

- 代码以 [MIT](./LICENSE) 授权。
- 字体按各自的 SIL Open Font License 1.1 授权，见 `src/assets/fonts/licenses/`。
- 网站文案、图片、视频、作品海报、商标与「哇奥」「WAAO」字标归广州哇奥文化有限公司或相应权利人所有，**不在 MIT 授权范围内**，未经许可不得使用。
