// 媒体库里的文件：地址、存进字段的样子、上传
import { apiFetch, parseApiResponse } from "emdash/plugin-utils";
import type { MediaValue } from "../../../fields";
import { t } from "../strings";

export interface MediaItem {
    id: string;
    filename: string;
    mimeType: string;
    width: number | null;
    height: number | null;
    alt: string | null;
    caption: string | null;
    storageKey: string;
}

/** 存进区块字段里的样子，和后台自带的图片字段一致 */
export const valueOf = ({
    id,
    filename,
    mimeType,
    width,
    height,
    alt,
    caption,
    storageKey
}: MediaItem): MediaValue & Record<string, unknown> => ({
    id,
    provider: "local",
    filename,
    mimeType,
    ...(alt ? { alt } : {}),
    ...(width && height ? { width, height } : {}),
    meta: { storageKey, ...(caption ? { caption } : {}) }
});

export const fileUrl = (key: string) => `/_emdash/api/media/file/${key}`;

export async function upload(file: File): Promise<MediaItem> {
    const { width, height } = await createImageBitmap(file);
    const body = new FormData();
    body.append("file", file);
    body.append("width", String(width));
    body.append("height", String(height));
    const response = await apiFetch("/_emdash/api/media", { method: "POST", body });
    return (await parseApiResponse<{ item: MediaItem }>(response, t.failed)).item;
}
