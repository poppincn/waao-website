# 哇奥文化官网的发布镜像，一个文件构建两个：app 渲染页面并提供后台，web 是它前面的 Caddy，提供静态文件与压缩。
# Dokploy 在 poppin-volcengine-gz-app-1 上构建，用法见 deploy/docker-compose.yml。
# 基础镜像取 AWS ECR Public 上的 Docker 官方镜像：国内服务器拉不到 Docker Hub。固定 digest：换机器、换时间重建时底包不变；
# 升级时用 docker buildx imagetools inspect 取新 digest 再改这里。
ARG NODE_IMAGE=public.ecr.aws/docker/library/node:24-alpine@sha256:06d7adf3e0ef61a13f1d28682726366f97a15aa1888c934d3ecec86c33918b53

# ---- base ----
FROM ${NODE_IMAGE} AS base
WORKDIR /app
# 依赖与 pnpm 本身从 npmmirror 下载：构建在国内服务器上，官方源时快时慢。装哪些包由锁文件定，pnpm 逐个核对校验和；
# 境外构建时用这个参数换回官方源。
ARG NPM_REGISTRY=https://registry.npmmirror.com
ENV CI=true ASTRO_TELEMETRY_DISABLED=1 \
    pnpm_config_registry=${NPM_REGISTRY} COREPACK_NPM_REGISTRY=${NPM_REGISTRY} pnpm_config_store_dir=/pnpm/store
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY patches ./patches

# ---- deps ----
# 运行时的依赖单独装一份：锁文件没变时这一层直接用缓存，发布只多出几十 MB 的构建产物
FROM base AS deps
RUN --mount=type=cache,id=waao-website-pnpm-store,target=/pnpm/store pnpm install --prod --frozen-lockfile

# ---- build ----
FROM base AS build
RUN --mount=type=cache,id=waao-website-pnpm-store,target=/pnpm/store pnpm install --frozen-lockfile
COPY . .
RUN pnpm build
# 产物一律设成所有人可读：运行阶段不用 root，构建目录里权限偏紧的文件（如 600）会读不到。
RUN chmod -R a+rX dist

# ---- app ----
FROM ${NODE_IMAGE} AS app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=4321
WORKDIR /app
# 登录会话放在 .data，由编排挂成数据卷；media 只在新数据库第一次导入内容时放图片与视频
RUN install -d -o node -g node .data media
COPY package.json ./
COPY --from=deps /app/node_modules ./node_modules
COPY --from=build /app/dist/server ./dist/server
# scripts/cms.ts 直接用 Node 跑 TypeScript，要带上它引用的源码
COPY scripts ./scripts
COPY cms ./cms
COPY src/cms ./src/cms
COPY src/i18n ./src/i18n
USER node
EXPOSE 4321
# 先升级表结构与内容结构，再启动网站
CMD ["sh", "-c", "node scripts/cms.ts && exec node dist/server/entry.mjs"]

# ---- web ----
# 与 poppin-infra 共享入口同一个 Caddy 镜像。
FROM public.ecr.aws/docker/library/caddy:2.11.4-alpine@sha256:6aeddd44c3078b0f9a35206472a11420648a79c184603ef95957d0a20044cb2b AS web
RUN chown nobody:nobody /data /config
COPY deploy/Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/dist/client /srv
USER nobody
EXPOSE 8080
