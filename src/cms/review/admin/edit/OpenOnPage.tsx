// 去「在页面上编辑」的两个入口：后台编辑器右侧，和页面列表里的一列
import { onPageEditor } from "../api";
import css from "../admin.module.css";
import { t } from "../strings";

export default function OpenOnPage({ entry }: { entry: { id: string } }) {
    return (
        <div className={css.side}>
            <p className={css.meta}>{t.onPageHint}</p>
            <a className={`${css.button} ${css.secondary}`} href={onPageEditor(entry.id)}>
                {t.onPage}
            </a>
        </div>
    );
}

export const OnPageLink = ({ item }: { item: { id: string } }) => (
    <a className={css.link} href={onPageEditor(item.id)}>
        {t.onPage}
    </a>
);
