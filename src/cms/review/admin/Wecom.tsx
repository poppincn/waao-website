import type { Delivery } from "../../outbound/outbox";
import { review, useLoad } from "./api";
import css from "./admin.module.css";
import Connection from "./Connection";
import { ago, t } from "./strings";

interface Status {
    ready: boolean;
    last: Delivery | null;
}

export default function Wecom({ onClose }: { onClose: () => void }) {
    const { data, error, reload } = useLoad("wecom", () => review<Status>("wecom"));
    const last = data?.ready && data.last;
    return (
        <Connection
            text={t.wecom}
            example="https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=…"
            ready={data?.ready ?? false}
            save={address => review("wecom/save", { address }).then(reload)}
            test={() => review("wecom/test", {}).finally(reload)}
            onClose={onClose}
        >
            {error !== null && <p className={css.error}>{error}</p>}
            {last &&
                (last.refusal ? (
                    <p className={css.error}>
                        {t.connection.failed(ago(last.at), t.reasons[last.refusal.reason](last.refusal.detail))}
                    </p>
                ) : (
                    <p className={css.meta}>{t.wecom.last(ago(last.at))}</p>
                ))}
        </Connection>
    );
}
