# 哇奥文化官网的发布镜像：构建并按语言预渲染成静态文件，再由 Caddy 提供。Dokploy 在 poppin-volcengine-gz-app-1 上构建，
# 用法见 deploy/docker-compose.yml。
# 基础镜像取 AWS ECR Public 上的 Docker 官方镜像：国内服务器拉不到 Docker Hub。固定 digest：换机器、换时间重建时底包不变；
# 升级时用 docker buildx imagetools inspect 取新 digest 再改这里。

# ---- build ----
FROM public.ecr.aws/docker/library/node:24-alpine@sha256:06d7adf3e0ef61a13f1d28682726366f97a15aa1888c934d3ecec86c33918b53 AS build
WORKDIR /src
# 依赖与 pnpm 本身从 npmmirror 下载：构建在国内服务器上，官方源时快时慢。装哪些包由锁文件定，pnpm 逐个核对校验和；
# 境外构建时用这个参数换回官方源。
ARG NPM_REGISTRY=https://registry.npmmirror.com
ENV pnpm_config_registry=${NPM_REGISTRY} COREPACK_NPM_REGISTRY=${NPM_REGISTRY} pnpm_config_store_dir=/pnpm/store
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN --mount=type=cache,id=waao-website-pnpm-store,target=/pnpm/store pnpm install --frozen-lockfile
COPY . .
# 媒体根地址、站点地址与环境（见 README 的「构建参数」），三个都必须给：缺了会退回本地开发的默认值
ARG VITE_MEDIA_BASE
ARG VITE_SITE_URL
ARG VITE_SITE_ENV
# 产物一律设成所有人可读：运行阶段用 nobody 提供文件，构建目录里权限偏紧的文件（如 600）会变成 403。
RUN test -n "$VITE_MEDIA_BASE" && test -n "$VITE_SITE_URL" && test -n "$VITE_SITE_ENV" && pnpm build && \
    chmod -R a+rX dist/client

# ---- runtime ----
# 与 poppin-infra 共享入口同一个 Caddy 镜像。TLS 与域名在共享入口，这里只听 8080 提供静态文件（deploy/Caddyfile）。
FROM public.ecr.aws/docker/library/caddy:2.11.4-alpine@sha256:6aeddd44c3078b0f9a35206472a11420648a79c184603ef95957d0a20044cb2b
RUN chown nobody:nobody /data /config
COPY deploy/Caddyfile /etc/caddy/Caddyfile
COPY --from=build /src/dist/client /srv
USER nobody
EXPOSE 8080
