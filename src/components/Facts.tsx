import type { Pair } from "../cms/fields";
import styles from "./Facts.module.css";

/** 一组基本信息：名称在上、内容在下，排成一行几栏。没填内容的不显示 */
export default function Facts({ facts, rows = false }: { facts: Pair[]; rows?: boolean }) {
    return (
        <dl className={rows ? styles.rows : styles.columns}>
            {facts
                .filter(({ value }) => value)
                .map(({ label, value }) => (
                    <div key={label}>
                        <dt>{label}</dt>
                        <dd>{value}</dd>
                    </div>
                ))}
        </dl>
    );
}
