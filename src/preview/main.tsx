// 手机版原型（/preview/mobile/）：只在开发环境构建，正式环境不带（见 vite.config.ts）
import "lenis/dist/lenis.css";
import "../styles/global.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import PreviewApp from "./PreviewApp";

createRoot(document.getElementById("root")!).render(
    <StrictMode>
        <PreviewApp />
    </StrictMode>
);
