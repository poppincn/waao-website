// 首屏循环片段：从 media/films/ 里的完整短片各截一段，压成 720p、无声、H.264 的循环视频与对应封面。
// 首屏只加载循环片段，点开卡片才播放完整版。换了短片（例如无字幕版）后重新执行：
//
//   pnpm films            需要本机装有 ffmpeg（macOS：brew install ffmpeg）
//   pnpm media:push <桶>  再把新文件同步到 TOS
import { execFileSync } from "node:child_process";
import { statSync } from "node:fs";
import { join } from "node:path";

// 每部短片截取的起点（秒），挑的是没有字幕或字幕最少、画面最有代表性的一段
export const loops = [
    { slug: "chinese-stories", start: 2 },
    { slug: "global-drama", start: 27 },
    { slug: "fantasy", start: 6 }
];
export const loopSeconds = 8;
export const loopWidth = 720;

const films = join(import.meta.dirname, "..", "media", "films");

function ffmpeg(args: string[]) {
    execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", ...args], { stdio: "inherit" });
}

if (import.meta.main) {
    for (const { slug, start } of loops) {
        const source = join(films, `${slug}.mp4`);
        const video = join(films, `${slug}-loop.mp4`);
        const poster = join(films, `${slug}-loop.jpg`);
        const seek = ["-ss", String(start), "-i", source];
        ffmpeg([
            ...seek,
            "-t",
            String(loopSeconds),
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
        ffmpeg([...seek, "-frames:v", "1", "-vf", `scale=${loopWidth}:-2:flags=lanczos`, "-q:v", "4", poster]);
        const size = (file: string) => `${(statSync(file).size / 1024).toFixed(0)} KB`;
        console.log(`${slug}：循环片段 ${size(video)}，封面 ${size(poster)}`);
    }
}
