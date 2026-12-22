import type { ReactNode } from "react";
import type { FieldDefinition } from "../../fields";
import {
    blockLabel,
    diffParagraphs,
    diffText,
    mediaOf,
    same,
    shortLabel,
    subFieldsOf,
    type Change,
    type Paragraph,
    type Piece,
    type Row
} from "../diff";
import css from "./admin.module.css";
import { t } from "./strings";
import { Button } from "./ui";

const textOf = (value: unknown) =>
    typeof value === "string" || typeof value === "number" || typeof value === "boolean" ? String(value) : "";

function Pieces({ pieces, side }: { pieces: Piece[]; side: "before" | "after" }) {
    if (!pieces.length) return <span className={css.empty}>{t.empty}</span>;
    const Mark = side === "before" ? "del" : "ins";
    return pieces.map((piece, index) => (piece.changed ? <Mark key={index}>{piece.text}</Mark> : piece.text));
}

function Media({ value, video }: { value: unknown; video?: boolean }) {
    const media = mediaOf(value);
    if (!media) return <p className={css.empty}>{t.empty}</p>;
    const src = media.key ? `/_emdash/api/media/file/${media.key}` : media.src;
    return (
        <figure className={css.media}>
            {video || /\.mp4$/.test(src) ? (
                <video src={src} controls preload="metadata" />
            ) : (
                <img src={src} alt={media.alt} loading="lazy" />
            )}
            {media.alt && <figcaption>{media.alt}</figcaption>}
        </figure>
    );
}

const isVideo = (field: FieldDefinition) => JSON.stringify(field.validation ?? "").includes("video/");

/** 一个区块或一条内容的每一栏，没填的不列 */
function Fields({ fields, row }: { fields: FieldDefinition[]; row: Row }) {
    return (
        <dl className={css.fields}>
            {fields
                .filter(field => !same(row[field.slug], undefined) && !same(row[field.slug], []))
                .map(field => (
                    <div key={field.slug}>
                        <dt>{shortLabel(field.label)}</dt>
                        <dd>
                            {field.type === "image" ? (
                                <Media value={row[field.slug]} video={isVideo(field)} />
                            ) : field.type === "repeater" ? (
                                <Rows fields={subFieldsOf(field)} rows={row[field.slug] as Row[]} />
                            ) : (
                                textOf(row[field.slug])
                            )}
                        </dd>
                    </div>
                ))}
        </dl>
    );
}

function Rows({ fields, rows, other }: { fields: FieldDefinition[]; rows: Row[]; other?: Row[] }) {
    if (!rows.length) return <p className={css.empty}>{t.empty}</p>;
    return (
        <ol className={css.rows}>
            {rows.map((row, index) => {
                const unchanged = other?.some(item => same(item, row));
                return (
                    <li key={index} data-changed={other && !unchanged}>
                        {unchanged ? (
                            // 没改的只写第一栏文字，看得出顺序就够了
                            fields.map(field => textOf(row[field.slug])).find(Boolean)
                        ) : (
                            <Fields fields={fields} row={row} />
                        )}
                    </li>
                );
            })}
        </ol>
    );
}

const rowsOf = (value: unknown) => (Array.isArray(value) ? (value as Row[]) : []);

function Order({ blocks, moved }: { blocks: Row[]; moved: ReadonlySet<string> }) {
    return (
        <ol className={css.order}>
            {blocks.map(block => (
                <li key={String(block._key)} data-changed={moved.has(String(block._key))}>
                    {blockLabel(block)}
                </li>
            ))}
        </ol>
    );
}

/** 位置变了的区块：前一个和后一个都和原来不同 */
function movedBlocks(before: Row[], after: Row[]): ReadonlySet<string> {
    const [old, now] = [before, after].map(list => list.map(block => String(block._key))) as [string[], string[]];
    return new Set(
        now.filter(key => {
            const [i, j] = [old.indexOf(key), now.indexOf(key)];
            return i >= 0 && old[i - 1] !== now[j - 1] && old[i + 1] !== now[j + 1];
        })
    );
}

function Side({ change, side }: { change: Change; side: "before" | "after" }) {
    const value = change[side];
    const other = change[side === "before" ? "after" : "before"];
    switch (change.kind) {
        case "image":
        case "video":
            return <Media value={value} video={change.kind === "video"} />;
        case "rows":
            return <Rows fields={change.fields ?? []} rows={rowsOf(value)} other={rowsOf(other)} />;
        case "order":
            return <Order blocks={rowsOf(value)} moved={movedBlocks(rowsOf(change.before), rowsOf(change.after))} />;
        default: {
            const [before, after] = diffText(textOf(change.before), textOf(change.after));
            return (
                <p className={css.text}>
                    <Pieces pieces={side === "before" ? before : after} side={side} />
                </p>
            );
        }
    }
}

function ParagraphView({
    paragraph,
    pieces,
    side
}: {
    paragraph: Paragraph;
    pieces: Piece[];
    side: "before" | "after";
}) {
    if (paragraph.media) return <Media value={paragraph.media} />;
    return (
        <p className={css.text} data-style={paragraph.style}>
            <Pieces pieces={pieces} side={side} />
        </p>
    );
}

function RichText({ change }: { change: Change }) {
    return (
        <div className={css.rich}>
            {diffParagraphs(change.before, change.after).map((item, index) => {
                if (item.type === "same")
                    return (
                        <p key={index} className={css.unchanged}>
                            {t.unchanged(item.count)}
                        </p>
                    );
                const { before, after } = item;
                const [old, now] = diffText(before?.text ?? "", after?.text ?? "");
                return (
                    <div key={index} className={css.sides}>
                        <div data-name={before && t.before}>
                            {before && <ParagraphView paragraph={before} pieces={old} side="before" />}
                        </div>
                        <div data-name={after && t.after}>
                            {after && <ParagraphView paragraph={after} pieces={now} side="after" />}
                        </div>
                    </div>
                );
            })}
        </div>
    );
}

interface Props {
    change: Change;
    // 还没上线过的内容没有「改前」，也不能只去掉一处
    fresh: boolean;
    rejected: boolean;
    onToggle?: () => void;
}

export default function ChangeCard({ change, fresh, rejected, onToggle }: Props) {
    const whole = change.kind === "block";
    const title =
        change.kind === "order"
            ? t.order
            : whole
              ? change.after && !fresh
                  ? t.added
                  : change.after
                    ? ""
                    : t.removed
              : change.label;
    let body: ReactNode;
    if (whole)
        body = (
            <div className={css.single}>
                <Fields fields={change.fields ?? []} row={(change.after ?? change.before) as Row} />
            </div>
        );
    else if (fresh)
        body = (
            <div className={css.single}>
                {change.kind === "rich" ? (
                    diffParagraphs([], change.after).map(
                        (item, index) =>
                            item.type === "changed" &&
                            item.after && (
                                <ParagraphView
                                    key={index}
                                    paragraph={item.after}
                                    pieces={[{ text: item.after.text, changed: false }]}
                                    side="after"
                                />
                            )
                    )
                ) : change.kind === "image" || change.kind === "video" ? (
                    <Media value={change.after} video={change.kind === "video"} />
                ) : (
                    <p className={css.text}>{textOf(change.after)}</p>
                )}
            </div>
        );
    else
        body = (
            <>
                <div className={`${css.sides} ${css.sideNames}`} aria-hidden>
                    <span>{t.before}</span>
                    <span>{t.after}</span>
                </div>
                {change.kind === "rich" ? (
                    <RichText change={change} />
                ) : (
                    <div className={css.sides}>
                        <div data-name={t.before}>
                            <Side change={change} side="before" />
                        </div>
                        <div data-name={t.after}>
                            <Side change={change} side="after" />
                        </div>
                    </div>
                )}
            </>
        );
    return (
        <section className={css.card} data-rejected={rejected} data-removed={whole && !change.after}>
            {(title || onToggle) && (
                <header>
                    <h4>{title}</h4>
                    {rejected && <span className={css.badge}>{t.dropped}</span>}
                    {onToggle && (
                        <Button variant="ghost" onClick={onToggle} aria-pressed={rejected}>
                            {rejected ? t.keep : t.drop}
                        </Button>
                    )}
                </header>
            )}
            {body}
        </section>
    );
}
