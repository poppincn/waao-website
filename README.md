# 哇奥文化官网 · waao-website

广州哇奥文化有限公司（WAAO）的官方网站：AI 工具平台、精品短剧创作与全球化发行。

The official website of WAAO (Guangzhou Waao Culture Co., Ltd.), built with Astro, React and EmDash, in Simplified Chinese, Traditional Chinese, English and Japanese.

## 技术栈

- [Astro](https://astro.build) 7 在服务器上渲染页面，React 19 组件负责交互与动效；渲染结果放在内存里，内容改了再失效，访客看到的速度接近静态文件
- [EmDash](https://github.com/emdash-cms/emdash) 提供后台：内容存在 PostgreSQL，图片与视频存在火山引擎 TOS（本地开发用兼容 S3 的 SeaweedFS）
- 后台只能用出圈账号登录（`src/auth/`）
- [Motion](https://motion.dev) 做入场、滚动叙事与交互动效，[Lenis](https://lenis.darkroom.engineering) 做平滑滚动
- three.js + React Three Fiber 做「海外案例」的 3D 海报环（按需加载，没有 WebGL 或开启「减少动态效果」时退回普通海报墙）
- 字体全部自托管：Anton、Inter、思源黑体（Noto Sans SC / TC / JP）。建站内容用到的字裁剪成小文件先加载（`scripts/fonts.ts`），后台新写的字由按字分片的完整字体补上
- 图片与视频不让人轻易另存：页面里屏蔽右键、拖拽、手机长按与 Ctrl/⌘+S，视频隐藏下载与投屏，打印时不带出图片（`src/lib/protect.ts`）；TOS 桶开了防盗链，只认本环境站点发出的请求（`scripts/tos.ts` 的 `referers`）。截屏录屏与伪造 Referer 的抓取工具挡不住

## 内容在后台编辑

后台地址是 `/_emdash/admin`。内容分两类：

- **页面**：由区块组成：首页上的十个板块（首屏、平台、爆款案例……），加上作品列表、作品档案、公司档案和常见问题。标识是 `home` 的页面是首页，其余页面的地址是 `/标识`；标识里可以有斜杠，`works/rosa-and-tigris` 就是「作品」的下级页面
- **文章**：标题、摘要、封面、正文、分类与标签，列表在 `/articles`，正文在 `/articles/标识`

顶栏导航在「菜单」里改，文章分类在「分类」里改。每条内容按语言分别编辑和发布。

给外宣同事看的说明在后台的「使用说明」页，内容在 `src/cms/review/admin/guide.ts`；后台的做法变了，那里一起改。

- 还没有资料的项目先留着名称、内容空着（如「成立时间：」，或只写问题不写回答），网站上不显示，填上就会出现
- 「合作洽谈」区块留空的项目沿用同语言首页的，联系方式只需要在首页改一处
- 改了已经上线的地址，旧地址自动跳到新地址，每种语言各自处理。首页的标识固定是 `home`，不能改、不能下线、不能删除
- 图片传原图就行：第一次用到时在后台缩成几种宽度的 WebP，和原图一起放在桶里，访客按屏幕大小下载（`src/cms/images.ts`）

### 在页面上编辑

左边是真实的页面，点哪里改哪里，右边是选中那一块的表单。改动停下来一秒就存成草稿，发布前线上不变。入口有三个：登录过后台的浏览器打开网站时左下角的「编辑此页」、页面列表里的「在页面上编辑」、页面编辑器右侧。文章仍在后台的编辑器里写。

代码分两边：左边的页面在 `src/cms/edit/`，和访客看到的用同一套组件，放在 iframe 里；右边的表单在 `src/cms/review/admin/edit/`，按 `src/cms/blocks.ts` 的字段自动生成，加了新区块不用另外写。点到的是哪个字段，由看到的字和图对出来（`leaves.ts`、`spots.ts`），页面组件里没有编辑用的标记；对不上的（如三维海报）选中整个区块。

### 审核与操作记录

管理员在「审核」页点「谁要先审核」，可以让某位同事的改动先经过审核。这样的同事能写草稿、传图片、提交审核，不能直接改动线上。贡献者（EmDash 的角色）本来就不能发布，也走同样的流程。

有改动等待审核时，可以往企业微信群里发一张卡片。管理员在「审核」页的「企业微信通知」里填写群的 Webhook 地址，保存前会先发一条测试。

「操作记录」列出谁在什么时候改了、提交了、发布了什么，包括代理做的；每篇内容的编辑页右侧也有这一篇的记录。编辑以上能看全部，其余的人只看自己的。

### 搜索引擎与 AI

后台「搜索与 AI」页逐页检查已上线的内容（缺描述、标题过长、图片缺替代文本、还没填的项目、打不开的站内链接、重复的标题、简体中文改过之后没跟上的译文、缺少的语言），并决定哪些 AI 爬虫可以访问网站。默认全部允许；爬虫名单与依据在 `src/cms/discover/crawlers.ts`。

内容发布、下线或改地址后，一分钟左右自动告诉搜索引擎，结果在「搜索与 AI」页的「推送给搜索引擎」里：必应等走 IndexNow，不用设置；百度要由管理员填写一次「API 提交」的接口调用地址，每个中文地址只推送一次。只在正式环境推送。往外发的都在 `src/cms/outbound/`，由 EmDash 的定时任务执行，没成功会重试；两个地址加密存在数据库里，换掉 `EMDASH_ENCRYPTION_KEY` 之后要重新填写。

以下都从页面内容生成，不用另外维护：结构化数据（公司、作品、常见问题、文章、面包屑，`src/cms/structured.ts`）、`/sitemap.xml`、`/robots.txt`、`/llms.txt`、文章订阅（`/rss.xml`，其余语言在 `/en/rss.xml` 等）。分享到微信、领英等处的图，没有在后台单独选的话，用这一页第一张横图裁成 1200×630（`src/cms/share-image.ts`）。

### 访问统计

后台「访问统计」页看每天的浏览量、从哪里来（包括从 ChatGPT、豆包等 AI 应用）、哪些搜索引擎和 AI 的爬虫读过哪些页面。只累计次数：不写 Cookie，不存 IP，不区分是谁。登录过后台的同事不算访客。代码在 `src/cms/visits/`：

- 访客由页面上的一小段脚本报给 `/api/view`，只认网站上真实存在的地址。
- 爬虫不运行脚本，在页面缓存外面数（`page-cache.ts`），因为大部分请求由缓存直接回答，走不到别处。

### 让 AI 代理来改

支持 MCP 的代理（例如 Claude）连接 `<站点>/_emdash/api/mcp`，用自己的出圈账号授权后就能读取和修改页面与文章，两类用的是同一组工具。后台「代理」页有连接步骤，也在那里调整级别或断开。

| 级别         | 能做什么                                                                             |
| ------------ | ------------------------------------------------------------------------------------ |
| 只读         | 查看页面、文章、媒体和历史版本                                                       |
| 起草（默认） | 改草稿、写文章、传图片，然后提交审核；线上不变                                       |
| 可直接发布   | 再加上发布、定时、下线，以及修改导航、分类、站点设置和 AI 爬虫开关；只有管理员能放开 |

提交的改动在后台「审核」页逐处对照，可以去掉不要的，再上线、定时或退回。任何级别都不能改内容结构、管理账号或彻底删除内容。

把关在 `src/cms/agents/`：代理的每个请求先经过 `gate.ts`，`policy.ts` 里没列出的工具和接口一律不放行。升级 EmDash 后要看一遍它新增的工具，决定放在哪一级。审核在 `src/cms/review/`，是一个 EmDash 插件。

页面上的按钮、提示这类界面文字不在后台，在 `src/i18n/`；公司名称、备案号在 `src/content/brand.ts`。

## 本地开发

需要 Node.js 24、pnpm 12 与 Docker。

```sh
pnpm install
cp .env.example .env
pnpm media:pull   # 把建站用的图片与视频从 TOS 拉到本地 media/（只需一次）
pnpm dev:infra    # 启动本地的 PostgreSQL 与对象存储
pnpm cms:sync     # 建表、写入内容结构、导入现有内容
pnpm dev          # http://127.0.0.1:5180/
```

四种语言的地址：`/`（简体）、`/zh-Hant/`、`/en/`、`/ja/`。本地没有配置出圈账号，打开 http://127.0.0.1:5180/_emdash/admin/login 点「进入本机后台」即可。

## 常用命令

| 命令                   | 作用                                                                             |
| ---------------------- | -------------------------------------------------------------------------------- |
| `pnpm check`           | 格式、lint、类型检查、单元测试与构建，提交前跑一遍                               |
| `pnpm build`           | 构建到 `dist/`，`pnpm preview` 运行构建结果（登录要先在 `.env` 里配置出圈账号）  |
| `pnpm cms:sync`        | 改了 `cms/schema.ts` 或 `src/cms/blocks.ts` 后重新写入内容结构；可重复，不动内容 |
| `pnpm fonts`           | 界面文字出现新字时重新裁剪字体（`pnpm test` 缺字会提示）                         |
| `pnpm films`           | 从原片截首屏短片的循环片段与封面（需要 ffmpeg，用法见脚本开头）                  |
| `pnpm media:push <桶>` | 把本地 `media/` 同步到 TOS 桶（密钥从标准输入读取，仅维护者使用）                |

## 目录

```
cms/             内容结构，以及第一次部署时导入的首页、独立页面、导航与分类（四种语言）
patches/         对依赖的补丁，原因写在 pnpm-workspace.yaml
src/
  cms/           区块定义、读取内容、对象存储；edit/ 是在页面上编辑时的页面，agents/ 管代理能做什么，discover/ 管搜索与 AI，visits/ 是访问统计，outbound/ 往企业微信和搜索引擎发消息，review/ 是后台里自己加的几页
  auth/          后台登录：出圈账号
  pages/         地址：页面、文章列表、文章正文、站点地图、robots.txt、llms.txt
  layouts/       页面外框：标题、描述、分享卡片、多语言标记、字体
  sections/      页面的各种区块
  articles/      文章列表与正文
  components/    通用组件（顶栏、光标跟随、文字动效、看图与播放器）
  i18n/          四种语言的界面文字；简体中文是原文，其余按同一结构翻译
  assets/fonts/  裁剪后的字体与授权文件
scripts/         写入内容结构与导入内容、字体裁剪、媒体同步
infra/           本地开发用的数据库与对象存储
deploy/          线上的编排与 Caddy 配置
```

## 部署

站点由 Dokploy 从本仓库构建发布：推送 `main` 发布正式环境 https://www.waao.com.cn ，推送 `develop` 发布开发环境 https://dev.waao.com.cn （仅限开发人员）。

一套有三个常驻容器（`Dockerfile`、`deploy/docker-compose.yml`）：`web` 与 `web-standby` 是一样的 Caddy，在 8080 端口提供静态文件、压缩与缓存头（`deploy/Caddyfile`），其余转给 `app`；`app` 渲染页面并提供后台，启动前先升级数据库（`scripts/cms.ts`），初始内容分批导入，每批只导入一次（`cms/content.ts`），图片从本环境的桶里取，所以新图片要先 `pnpm media:push` 再部署。TLS 与域名在外层的共享入口。

发布时访客不会断线，前提是部署命令分两步：先 `up -d --wait app`，再 `up -d --wait` 其余。第一步换 `web-standby` 与 `app`，`app` 停的几秒由旧的 `web` 等着；第二步换 `web`，请求走 `web-standby`。新旧版本的脚本、样式都留在 `assets` 卷里，每次发布由一次性的 `assets` 容器放进去。

要退回升级 EmDash 之前的版本，先从 `_emdash_migrations` 表里删掉新版多出来的几行，再换回旧镜像：旧版不认识这些记录，启动时会报 `Cannot apply migrations with unknown applied migrations` 并停下。从 1.8.0 退到 1.7.1 时是 `101_verify_setup_owner_email` 与 `102_comments_content_order_index`，前一条只处理用通行密钥注册的管理员，官网没有这样的账号，后一条加了一个索引，都不用撤销，以后再升级也能重新执行；退回后每个人要重新登录一次。别的版本先看清那几步改了什么。

两个环境共用同一份编排，差异在 Dokploy 写入的 `deploy/.env`：

| 变量          | 正式环境                      | 开发环境                       |
| ------------- | ----------------------------- | ------------------------------ |
| `WEBSITE_ENV` | `waao-website-production`     | `waao-website-development`     |
| `WEB_IMAGE`   | `waao-website:production`     | `waao-website:development`     |
| `APP_IMAGE`   | `waao-website-app:production` | `waao-website-app:development` |
| `SITE_URL`    | `https://www.waao.com.cn`     | `https://dev.waao.com.cn`      |
| `SITE_ENV`    | `production`                  | `development`                  |

`SITE_ENV` 是 `production` 时允许搜索引擎收录，其余一律 noindex。

连接信息与密钥在主机的 `/etc/poppin/env/<WEBSITE_ENV>.env`，不进 Dokploy、仓库与镜像：

| 变量                                                        | 说明                                                                                                       |
| ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `PGHOST`、`PGPORT`、`PGUSER`、`PGPASSWORD`、`PGDATABASE`    | 火山引擎云数据库 PostgreSQL 版，每个环境一个库、一个账号                                                   |
| `S3_ENDPOINT`                                               | `https://tos-s3-cn-guangzhou.ivolces.com`，内网地址，服务器自己读写用                                      |
| `S3_PUBLIC_ENDPOINT`                                        | `https://tos-s3-cn-guangzhou.volces.com`，后台从浏览器直接上传用                                           |
| `S3_REGION`、`S3_BUCKET`                                    | `cn-guangzhou`；`waao-website-production` 或 `waao-website-development`                                    |
| `S3_PUBLIC_URL`                                             | `https://<桶>.tos-cn-guangzhou.volces.com`，访客的图片与视频直接从桶里取，不经过服务器                     |
| `S3_ACCESS_KEY_ID`、`S3_SECRET_ACCESS_KEY`                  | 只能读写这个桶的访问密钥                                                                                   |
| `POPPIN_ISSUER`、`POPPIN_CLIENT_ID`、`POPPIN_CLIENT_SECRET` | 在出圈账号登记的客户端，回调地址是 `<SITE_URL>/_emdash/api/auth/poppin/callback`。没有配置时后台一律进不去 |
| `ADMIN_PHONES`                                              | 管理员在出圈账号里的手机号，逗号隔开。其他同事由管理员在后台「用户」里邀请                                 |
| `EMDASH_ENCRYPTION_KEY`                                     | 加密后台里填的企业微信与百度地址，`emdash_enc_v1_` 加 32 字节随机数的 base64url（不带等号）                |

后台要能上传，桶的跨域规则得允许本环境站点的 `PUT`（`node scripts/tos.ts setup <桶>`）。

出圈账号那边还要登记两个接收通知的地址，登记后有人在出圈账号退出登录、账号被停用或恢复，后台会立刻跟着变（没登记时要等登录过期，最长七天）：

- 退出登录：`<SITE_URL>/_emdash/api/auth/poppin/backchannel-logout`
- 账号变动：`<SITE_URL>/_emdash/api/auth/poppin/account-changed`

## 授权

- 代码以 [MIT](./LICENSE) 授权。
- 字体按各自的 SIL Open Font License 1.1 授权，见 `src/assets/fonts/licenses/`。
- 网站文案、图片、视频、作品海报、商标与「哇奥」「WAAO」字标归广州哇奥文化有限公司或相应权利人所有，**不在 MIT 授权范围内**，未经许可不得使用。
