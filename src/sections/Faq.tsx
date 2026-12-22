import { useBlock, useBlockNumber, useHeading } from "../cms/block-context";
import { answered } from "../cms/faq";
import { RevealText } from "../components/Text";
import { Kicker, Section } from "../lib/tone";
import styles from "./Faq.module.css";

// 用原生的 details：没有脚本也能展开，收起来的回答同样在页面里，搜索引擎读得到
export default function Faq() {
    const block = useBlock("faq");
    const number = useBlockNumber();
    const heading = useHeading();
    const items = answered(block.items);
    const groups = [...new Set(items.map(item => item.group))];

    return (
        <Section tone="light" className={styles.faq} labelledBy="faq-title">
            <header className={styles.head}>
                <Kicker index={number} code={block.code} label={block.label} />
                <RevealText as={heading} id="faq-title" className={`display ${styles.title}`} text={block.title} />
                {block.lead && <p className="lead">{block.lead}</p>}
            </header>
            {groups.map((group, groupIndex) => (
                <section key={group} className={styles.group}>
                    <h2>{group}</h2>
                    <div>
                        {items
                            .filter(item => item.group === group)
                            .map((item, index) => (
                                <details key={item.question} open={groupIndex === 0 && index === 0}>
                                    <summary>
                                        <h3>{item.question}</h3>
                                        <i aria-hidden="true" />
                                    </summary>
                                    <p>{item.answer}</p>
                                </details>
                            ))}
                    </div>
                </section>
            ))}
        </Section>
    );
}
