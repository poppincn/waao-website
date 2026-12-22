// 两个页面共用的小组件。颜色取后台自己的变量，明暗跟着后台走
import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { messageOf } from "./api";
import css from "./admin.module.css";
import { t } from "./strings";

export function Button({
    variant = "secondary",
    ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "ghost" }) {
    return <button type="button" {...props} className={`${css.button} ${css[variant]}`} />;
}

export function PageHeader({ title, hint, children }: { title: string; hint: string; children?: ReactNode }) {
    return (
        <header className={css.header}>
            <div>
                <h1>{title}</h1>
                <p>{hint}</p>
            </div>
            {children}
        </header>
    );
}

export function Notice({ children, action }: { children: ReactNode; action?: ReactNode }) {
    return (
        <div className={css.notice}>
            <p>{children}</p>
            {action}
        </div>
    );
}

export const Failed = ({ error, retry }: { error: string; retry: () => unknown }) => (
    <Notice action={<Button onClick={() => void retry()}>{t.retry}</Button>}>{error || t.failed}</Notice>
);

export const Loading = () => <div className={css.loading} role="status" aria-label={t.working} />;

interface DialogProps {
    title: string;
    hint: string;
    // 没有要确认的，就只有「关闭」
    confirm?: string;
    // 填好才能点确定
    ready?: boolean;
    onConfirm?: () => Promise<unknown>;
    onClose: () => void;
    children?: ReactNode;
}

export function Dialog({ title, hint, confirm, ready = true, onConfirm, onClose, children }: DialogProps) {
    const ref = useRef<HTMLDialogElement>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string>();
    useEffect(() => ref.current?.showModal(), []);
    return (
        <dialog ref={ref} className={css.dialog} onClose={onClose} aria-labelledby="review-dialog-title">
            <form
                onSubmit={event => {
                    event.preventDefault();
                    if (!onConfirm) return;
                    setBusy(true);
                    onConfirm()
                        .then(() => ref.current?.close())
                        .catch((reason: unknown) => {
                            setError(messageOf(reason));
                            setBusy(false);
                        });
                }}
            >
                <h2 id="review-dialog-title">{title}</h2>
                <p>{hint}</p>
                {children}
                {error && (
                    <p role="alert" className={css.error}>
                        {error}
                    </p>
                )}
                <div className={css.dialogActions}>
                    <Button onClick={() => ref.current?.close()}>{confirm ? t.cancel : t.close}</Button>
                    {confirm && (
                        <Button type="submit" variant="primary" disabled={!ready || busy}>
                            {confirm}
                        </Button>
                    )}
                </div>
            </form>
        </dialog>
    );
}

/** 放内容的弹窗，没有要确认的 */
export function Modal({
    title,
    wide,
    onClose,
    children
}: {
    title: string;
    wide?: boolean;
    onClose: () => void;
    children: ReactNode;
}) {
    const ref = useRef<HTMLDialogElement>(null);
    const name = useId();
    useEffect(() => ref.current?.showModal(), []);
    return (
        <dialog
            ref={ref}
            className={`${css.dialog} ${css.modal}`}
            data-wide={wide || undefined}
            aria-labelledby={name}
            onClose={onClose}
        >
            <header>
                <h2 id={name}>{title}</h2>
                <Button variant="ghost" onClick={() => ref.current?.close()}>
                    {t.close}
                </Button>
            </header>
            {children}
        </dialog>
    );
}
