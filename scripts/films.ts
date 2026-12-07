// 首屏短片：维护者工具，需要本机装有 ffmpeg（macOS：brew install ffmpeg）。
//
//   pnpm films import <片位> <原片.mp4>   把原片压成网页用的完整版 media/films/<片位>.mp4（1080×1920、H.264、30 帧）
//   pnpm films                           按下面的起点为每个片位截出首屏循环片段与封面
//   pnpm media:push <桶>                 再把新文件同步到 TOS
//
// 首屏只加载 720p、无声的循环片段；点开卡片才播放完整版，播放前显示 1080p 的封面。
import { execFileSync } from "node:child_process";
import { statSync } from "node:fs";
import { join } from "node:path";

// 每个片位截取的起点与时长（秒）：挑的是没有字幕、画面最有代表性的一段，
// 起止点对准镜头切换，避开前后镜头里的字幕。换了原片要重新挑
export const loops = [
    { slug: "chinese-stories", start: 23.25, seconds: 8 },
    { slug: "wasteland", start: 71, seconds: 8 },
    { slug: "fantasy", start: 107.15, seconds: 6.95 }
];
const loopWidth = 720;
const size = { width: 1080, height: 1920 };

const films = join(import.meta.dirname, "..", "media", "films");
// 竖屏原片统一缩放、居中裁切成 1080×1920（有的原片高 1922）
const fit = `scale=${size.width}:${size.height}:force_original_aspect_ratio=increase:flags=lanczos,crop=${size.width}:${size.height}`;

function ffmpeg(args: string[]) {
    execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", ...args], { stdio: "inherit" });
}

const fileSize = (file: string) => {
    const bytes = statSync(file).size;
    return bytes < 1024 * 1024 ? `${Math.round(bytes / 1024)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
};

// 完整版：码率封顶 4.5 Mbps，faststart 让浏览器边下边播
function importFilm(slug: string, source: string) {
    if (!loops.some(loop => loop.slug === slug))
        throw new Error(`片位只有：${loops.map(loop => loop.slug).join("、")}`);
    const target = join(films, `${slug}.mp4`);
    ffmpeg([
        "-i",
        source,
        "-vf",
        `${fit},fps=30,format=yuv420p`,
        "-c:v",
        "libx264",
        "-preset",
        "slow",
        "-crf",
        "23",
        "-maxrate",
        "4500k",
        "-bufsize",
        "9000k",
        "-profile:v",
        "high",
        "-g",
        "60",
        "-c:a",
        "aac",
        "-b:a",
        "128k",
        "-ac",
        "2",
        "-movflags",
        "+faststart",
        target
    ]);
    console.log(`${slug}：完整版 ${fileSize(target)}`);
}

function cutLoops() {
    for (const { slug, start, seconds } of loops) {
        const source = join(films, `${slug}.mp4`);
        const video = join(films, `${slug}-loop.mp4`);
        const loopPoster = join(films, `${slug}-loop.jpg`);
        const poster = join(films, `${slug}.jpg`);
        const seek = ["-ss", String(start), "-i", source];
        ffmpeg([
            ...seek,
            "-t",
            String(seconds),
            "-an",
            "-vf",
            `scale=${loopWidth}:-2:flags=lanczos,fps=30,format=yuv420p`,
            "-c:v",
            "libx264",
            "-preset",
            "slow",
            "-crf",
            "25",
            "-profile:v",
            "high",
            "-g",
            "60",
            "-movflags",
            "+faststart",
            video
        ]);
        ffmpeg([...seek, "-frames:v", "1", "-vf", `scale=${loopWidth}:-2:flags=lanczos`, "-q:v", "4", loopPoster]);
        ffmpeg([...seek, "-frames:v", "1", "-q:v", "3", poster]);
        console.log(
            `${slug}：循环片段 ${fileSize(video)}，首屏封面 ${fileSize(loopPoster)}，播放器封面 ${fileSize(poster)}`
        );
    }
}

if (import.meta.main) {
    const [command, slug, source] = process.argv.slice(2);
    if (command === "import" && slug && source) importFilm(slug, source);
    else if (!command) cutLoops();
    else {
        console.log("用法：pnpm films 或 pnpm films import <片位> <原片.mp4>");
        process.exitCode = 1;
    }
}
