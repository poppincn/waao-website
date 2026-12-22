// 从媒体库挑一张图或一段视频，也可以当场传图
import { useEffect, useState } from "react";
import { call, messageOf } from "../api";
import admin from "../admin.module.css";
import { t } from "../strings";
import { Button, Loading, Modal } from "../ui";
import css from "./edit.module.css";
import { fileUrl, upload, type MediaItem } from "./media";

/** 缩略图。比 480 宽的图一般有缩好的一份，刚传上来还没缩好时用原图 */
export function Thumb({ storageKey, video, width }: { storageKey: string; video: boolean; width: number }) {
    const [small, setSmall] = useState(width > 480);
    const url = fileUrl(storageKey);
    if (video) return <video src={`${url}#t=0.1`} preload="metadata" muted playsInline tabIndex={-1} />;
    return <img src={small ? `${url}.w480.webp` : url} alt="" loading="lazy" onError={() => setSmall(false)} />;
}

interface PickerProps {
    video: boolean;
    onPick: (item: MediaItem) => void;
    onClose: () => void;
}

export default function Picker({ video, onPick, onClose }: PickerProps) {
    const [search, setSearch] = useState("");
    const [found, setFound] = useState<{ query: string; items: MediaItem[]; next?: string }>();
    const [problem, setProblem] = useState<string>();
    const [uploading, setUploading] = useState(false);
    const query = new URLSearchParams({
        limit: "40",
        mimeType: video ? "video/" : "image/",
        ...(search ? { q: search } : {})
    }).toString();

    useEffect(() => {
        let current = true;
        const timer = setTimeout(
            () =>
                call<{ items: MediaItem[]; nextCursor?: string }>("GET", `media?${query}`).then(
                    ({ items, nextCursor }) => current && setFound({ query, items, next: nextCursor }),
                    (reason: unknown) => current && setProblem(messageOf(reason))
                ),
            search ? 300 : 0
        );
        return () => {
            current = false;
            clearTimeout(timer);
        };
    }, [query, search]);

    const more = async () => {
        const { items, nextCursor } = await call<{ items: MediaItem[]; nextCursor?: string }>(
            "GET",
            `media?${query}&cursor=${encodeURIComponent(found!.next!)}`
        );
        setFound({ query, items: [...found!.items, ...items], next: nextCursor });
    };

    return (
        <Modal title={video ? t.editor.pickVideo : t.editor.pickImage} wide onClose={onClose}>
            <div className={css.pickerBar}>
                <input
                    type="search"
                    value={search}
                    placeholder={t.editor.searchFiles}
                    aria-label={t.editor.searchFiles}
                    onChange={event => setSearch(event.target.value)}
                />
                {video ? (
                    <a className={`${admin.button} ${admin.secondary}`} href="/_emdash/admin/media" target="_blank">
                        {t.editor.toLibrary}
                    </a>
                ) : (
                    <label className={`${admin.button} ${admin.primary}`} data-busy={uploading || undefined}>
                        {uploading ? t.editor.uploading : t.editor.upload}
                        <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp,image/avif"
                            disabled={uploading}
                            onChange={event => {
                                const [file] = event.target.files ?? [];
                                if (!file) return;
                                setUploading(true);
                                setProblem(undefined);
                                upload(file)
                                    .then(onPick)
                                    .catch((reason: unknown) => {
                                        setProblem(messageOf(reason));
                                        setUploading(false);
                                    });
                            }}
                        />
                    </label>
                )}
            </div>
            {problem && (
                <p role="alert" className={admin.error}>
                    {problem}
                </p>
            )}
            {!found ? (
                <Loading />
            ) : found.items.length ? (
                <ul className={css.library}>
                    {found.items.map(item => (
                        <li key={item.id}>
                            <button type="button" onClick={() => onPick(item)} title={item.filename}>
                                <Thumb storageKey={item.storageKey} video={video} width={item.width ?? 0} />
                                <span>{item.filename}</span>
                            </button>
                        </li>
                    ))}
                </ul>
            ) : (
                <p className={admin.blank}>{t.editor.noFiles}</p>
            )}
            {found?.next && (
                <Button onClick={() => void more().catch((reason: unknown) => setProblem(messageOf(reason)))}>
                    {t.editor.moreFiles}
                </Button>
            )}
        </Modal>
    );
}
