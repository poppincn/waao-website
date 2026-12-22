// 编辑页右侧「操作记录」一栏：这一篇最近的几次改动、提交和发布
import type { Activity as Entry } from "../../activity";
import { Row } from "./Activity";
import { review, useLoad } from "./api";
import css from "./admin.module.css";
import { t } from "./strings";
import { Failed, Loading } from "./ui";

export default function EntryActivity({ entry }: { entry: { id: string; updatedAt: string } }) {
    const { data, error, reload } = useLoad(`${entry.id}:${entry.updatedAt}`, () =>
        review<{ items: Entry[] }>("activity", { entryId: entry.id })
    );
    if (error !== null) return <Failed error={error} retry={reload} />;
    if (!data) return <Loading />;
    if (!data.items.length) return <p className={css.meta}>{t.activityNothing}</p>;
    return (
        <ol className={`${css.log} ${css.compact}`}>
            {data.items.slice(0, 8).map(item => (
                <Row key={item.id} entry={item} titled={false} />
            ))}
        </ol>
    );
}
