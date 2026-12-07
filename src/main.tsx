// 全局样式先于组件样式载入，组件里的同级选择器才能覆盖它
import "lenis/dist/lenis.css";
import "./styles/global.css";
import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import App from "./App";
import { localeFromPath } from "./i18n/locales";

const container = document.getElementById("root")!;
const locale = localeFromPath(location.pathname);
const app = (
    <StrictMode>
        <App locale={locale} />
    </StrictMode>
);

// 构建产物是按语言预渲染好的 HTML，直接水合；开发时页面是空壳，正常渲染
if (container.firstElementChild) hydrateRoot(container, app);
else createRoot(container).render(app);
