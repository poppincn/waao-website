import { useEffect } from "react";

// 图片与视频尽量不让人另存（负责人 12-10）：不加明水印，只在浏览器这一层设卡。
// 能挡住的是右键「另存为 / 复制图片」、拖到桌面、手机长按保存、Ctrl/⌘+S 保存整页；
// 挡不住截屏录屏、开发者工具与直接抓取，这些只能靠媒体桶的防盗链再挡一层。
const guarded = "img, video, canvas";

function isGuarded(target: EventTarget | null): boolean {
    return target instanceof Element && target.closest(guarded) !== null;
}

export function useMediaGuard() {
    useEffect(() => {
        const block = (event: Event) => {
            if (isGuarded(event.target)) event.preventDefault();
        };
        const save = (event: KeyboardEvent) => {
            if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") event.preventDefault();
        };
        document.addEventListener("contextmenu", block, true);
        document.addEventListener("dragstart", block, true);
        document.addEventListener("keydown", save, true);
        return () => {
            document.removeEventListener("contextmenu", block, true);
            document.removeEventListener("dragstart", block, true);
            document.removeEventListener("keydown", save, true);
        };
    }, []);
}

// 视频元素统一加上：隐藏下载按钮、不允许画中画与投屏（投屏会把地址交给别的设备）
export const videoGuard = {
    controlsList: "nodownload noremoteplayback",
    disablePictureInPicture: true,
    disableRemotePlayback: true
} as const;
