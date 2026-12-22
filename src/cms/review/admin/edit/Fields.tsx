// 一个区块的表单，按 src/cms/blocks.ts 里的字段定义生成
import { useId, useState, type ReactNode } from "react";
import type { FieldDefinition, MediaValue } from "../../../fields";
import type { Path } from "../../../edit/protocol";
import { t } from "../strings";
import { Button } from "../ui";
import { fieldId, move, summaryOf } from "./doc";
import css from "./edit.module.css";
import { Icon, type IconName } from "./Icon";
import { valueOf } from "./media";
import Picker, { Thumb } from "./Picker";

type Row = Record<string, unknown>;

export interface FormContext {
    // 正在改的字段；从页面上点过来时，表单要展开到它
    active?: Path;
    // typing 是打字，接连的几个字算一步撤销
    onChange: (path: Path, value: unknown, typing: boolean) => void;
    onFocus: (path: Path) => void;
}

const startsWith = (path: Path | undefined, prefix: Path) => prefix.every((step, index) => path?.[index] === step);

export function Tool({
    icon,
    label,
    ...props
}: {
    icon: IconName;
    label: string;
    disabled?: boolean;
    onClick: () => void;
}) {
    return (
        <button type="button" className={css.tool} aria-label={label} title={label} {...props}>
            <Icon name={icon} />
        </button>
    );
}

const usable = (url: string) => /^(https?:\/\/[^\s/]|mailto:.|tel:.|\/(?!\/))\S*$/.test(url);

/** 网址。写到一半的存不进去，写对了才算改好 */
function Url({ field, value, path, form }: FieldProps) {
    const stored = typeof value === "string" ? value : "";
    const [text, setText] = useState(stored);
    const [seen, setSeen] = useState(stored);
    if (seen !== stored) {
        setSeen(stored);
        setText(stored);
    }
    const wrong = text !== "" && !usable(text);
    const hint = useId();
    return (
        <label className={css.field}>
            <span>{field.label}</span>
            <input
                id={fieldId(path)}
                inputMode="url"
                value={text}
                aria-invalid={wrong}
                aria-describedby={wrong ? hint : undefined}
                onFocus={() => form.onFocus(path)}
                onChange={event => {
                    const next = event.target.value.trim();
                    setText(next);
                    if (next && !usable(next)) return;
                    setSeen(next);
                    form.onChange(path, next || undefined, true);
                }}
            />
            {wrong && (
                <small id={hint} className={css.wrong}>
                    {t.editor.badUrl}
                </small>
            )}
        </label>
    );
}

function Text({ field, value, path, form }: FieldProps) {
    const props = {
        id: fieldId(path),
        value: value === undefined || value === null ? "" : String(value),
        onFocus: () => form.onFocus(path)
    };
    // 数字清空了就用默认值
    const write = (text: string) =>
        form.onChange(path, field.type === "number" ? (text === "" ? undefined : Number(text)) : text, true);
    return (
        <label className={css.field}>
            <span>{field.label}</span>
            {field.type === "text" ? (
                <textarea rows={2} {...props} onChange={event => write(event.target.value)} />
            ) : (
                <input
                    type={field.type === "number" ? "number" : "text"}
                    step="any"
                    {...props}
                    onChange={event => write(event.target.value)}
                />
            )}
        </label>
    );
}

function Media({ field, value, path, form }: FieldProps) {
    const [picking, setPicking] = useState(false);
    const video = String(field.validation?.allowedMimeTypes ?? "").startsWith("video");
    const media = value as (MediaValue & { filename?: string }) | null | undefined;
    const key = media?.meta?.storageKey;
    const name = useId();
    return (
        <div className={css.field} role="group" aria-labelledby={name}>
            <span id={name}>{field.label}</span>
            <div className={css.media}>
                <button
                    type="button"
                    id={fieldId(path)}
                    className={css.preview}
                    aria-label={key ? t.editor.replaceFile : t.editor.choose}
                    onFocus={() => form.onFocus(path)}
                    onClick={() => setPicking(true)}
                >
                    {key ? (
                        <Thumb key={key} storageKey={key} video={video} width={media.width ?? 0} />
                    ) : (
                        <Icon name="add" />
                    )}
                </button>
                <div>
                    {key && <span title={media.filename}>{media.filename}</span>}
                    <div className={css.mediaTools}>
                        <Button onClick={() => setPicking(true)}>{key ? t.editor.replaceFile : t.editor.choose}</Button>
                        {key && (
                            <Button variant="ghost" onClick={() => form.onChange(path, undefined, false)}>
                                {t.editor.clear}
                            </Button>
                        )}
                    </div>
                </div>
            </div>
            {key && !video && (
                <label className={css.alt}>
                    <span>{t.editor.alt}</span>
                    <input
                        value={media.alt ?? ""}
                        placeholder={t.editor.altHint}
                        onFocus={() => form.onFocus(path)}
                        onChange={event => form.onChange([...path, "alt"], event.target.value, true)}
                    />
                </label>
            )}
            {picking && (
                <Picker
                    video={video}
                    onClose={() => setPicking(false)}
                    onPick={item => {
                        form.onChange(path, valueOf(item), false);
                        setPicking(false);
                    }}
                />
            )}
        </div>
    );
}

function List({ field, value, path, form }: FieldProps) {
    const items = Array.isArray(value) ? (value as Row[]) : [];
    const {
        subFields,
        minItems = 0,
        maxItems = Infinity
    } = field.validation as {
        subFields: FieldDefinition[];
        minItems?: number;
        maxItems?: number;
    };
    const pointed = startsWith(form.active, path) ? (form.active![path.length] as number | undefined) : undefined;
    const [open, setOpen] = useState(pointed);
    const [seen, setSeen] = useState(form.active);
    if (seen !== form.active) {
        setSeen(form.active);
        if (pointed !== undefined) setOpen(pointed);
    }
    const write = (next: Row[], opened: number | undefined) => {
        form.onChange(path, next, false);
        setOpen(opened);
    };
    return (
        <fieldset className={css.list}>
            <legend>
                {field.label} <span>{items.length}</span>
            </legend>
            {items.map((item, index) => (
                <div key={index} className={css.item} data-open={open === index || undefined}>
                    <div className={css.itemHead}>
                        <button
                            type="button"
                            aria-expanded={open === index}
                            onClick={() => {
                                setOpen(open === index ? undefined : index);
                                // 展开哪一项，页面就滚到哪一项
                                if (open !== index) form.onFocus([...path, index]);
                            }}
                        >
                            <Icon name="open" />
                            <span>{summaryOf(item) || t.editor.untitled(index + 1)}</span>
                        </button>
                        <Tool
                            icon="up"
                            label={t.editor.moveUp}
                            disabled={!index}
                            onClick={() => write(move(items, index, index - 1), open === index ? index - 1 : undefined)}
                        />
                        <Tool
                            icon="down"
                            label={t.editor.moveDown}
                            disabled={index === items.length - 1}
                            onClick={() => write(move(items, index, index + 1), open === index ? index + 1 : undefined)}
                        />
                        <Tool
                            icon="remove"
                            label={items.length > minItems ? t.editor.remove : t.editor.atLeast(minItems)}
                            disabled={items.length <= minItems}
                            onClick={() => write(items.toSpliced(index, 1), undefined)}
                        />
                    </div>
                    {open === index && (
                        <div className={css.fields}>
                            <Fields fields={subFields} row={item} path={[...path, index]} form={form} />
                        </div>
                    )}
                </div>
            ))}
            <Button
                disabled={items.length >= maxItems}
                title={items.length >= maxItems ? t.editor.atMost(maxItems) : undefined}
                onClick={() => write([...items, {}], items.length)}
            >
                {t.editor.addItem}
            </Button>
        </fieldset>
    );
}

interface FieldProps {
    field: FieldDefinition;
    value: unknown;
    path: Path;
    form: FormContext;
}

const kinds: Record<FieldDefinition["type"], (props: FieldProps) => ReactNode> = {
    string: Text,
    text: Text,
    url: Url,
    number: Text,
    image: Media,
    repeater: List
};

export default function Fields({
    fields,
    row,
    path,
    form
}: {
    fields: FieldDefinition[];
    row: Row;
    path: Path;
    form: FormContext;
}) {
    return fields.map(field => {
        const Kind = kinds[field.type];
        return <Kind key={field.slug} field={field} value={row[field.slug]} path={[...path, field.slug]} form={form} />;
    });
}
