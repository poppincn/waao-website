import { useState } from "react";
import type { Member } from "../members";
import { messageOf, review, useLoad } from "./api";
import css from "./admin.module.css";
import { t } from "./strings";
import { Dialog, Failed, Loading } from "./ui";

// 贡献者本来就不能发布，管理员的改动不用审核，要设的只有作者和编辑
const [author, administrator] = [30, 50];

export default function Members({ onClose }: { onClose: () => void }) {
    const { data, error, reload } = useLoad("members", () => review<{ members: Member[] }>("members"));
    const [problem, setProblem] = useState<string>();
    const people = data?.members.filter(({ role }) => role >= author && role < administrator);
    return (
        <Dialog title={t.members} hint={t.membersHint} onClose={onClose}>
            {error !== null ? (
                <Failed error={error} retry={reload} />
            ) : !people ? (
                <Loading />
            ) : (
                <ul className={css.members}>
                    {people.map(member => (
                        <li key={member.id}>
                            <label>
                                <span>
                                    {member.name}
                                    <small>{t.roles[member.role]}</small>
                                </span>
                                <input
                                    type="checkbox"
                                    role="switch"
                                    className={css.switch}
                                    aria-label={t.memberSwitch(member.name)}
                                    checked={member.reviewed}
                                    onChange={event => {
                                        setProblem(undefined);
                                        review("members/review", { id: member.id, reviewed: event.target.checked })
                                            .then(reload)
                                            .catch((reason: unknown) => setProblem(messageOf(reason)));
                                    }}
                                />
                            </label>
                        </li>
                    ))}
                    {!people.length && <li className={css.meta}>{t.membersEmpty}</li>}
                </ul>
            )}
            <a className={css.link} href="/_emdash/admin/users">
                {t.membersInvite}
            </a>
            {problem && (
                <p role="alert" className={css.error}>
                    {problem}
                </p>
            )}
        </Dialog>
    );
}
