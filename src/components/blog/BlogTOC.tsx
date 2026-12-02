"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import type { ArticleHeading } from "@/lib/mdx";
import styles from "./BlogTOC.module.css";

export default function BlogTOC({ headings }: { headings: ArticleHeading[] }) {
    const [activeId, setActiveId] = useState(headings[0]?.id ?? "");
    const detailsRef = useRef<HTMLDetailsElement>(null);

    useEffect(() => {
        const targets = headings
            .map(({ id }) => document.getElementById(id))
            .filter((element): element is HTMLElement => element !== null);
        if (targets.length === 0) return;
        const articleContent = targets[0].closest<HTMLElement>(".mdx-content");

        const updateActive = () => {
            // Footer space must not delay the final section's active state.
            if (articleContent && articleContent.getBoundingClientRect().bottom <= window.innerHeight + 2) {
                setActiveId(targets[targets.length - 1].id);
                return;
            }
            let active = targets[0].id;
            for (const target of targets) {
                // Native hash scrolling can land a fraction past the 100px scroll margin.
                if (target.getBoundingClientRect().top > 102) break;
                active = target.id;
            }
            setActiveId(active);
        };

        let frame = 0;
        const scheduleUpdate = () => {
            if (frame) return;
            frame = requestAnimationFrame(() => {
                frame = 0;
                updateActive();
            });
        };
        scheduleUpdate();
        window.addEventListener("scroll", scheduleUpdate, { passive: true });
        window.addEventListener("resize", scheduleUpdate);
        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener("scroll", scheduleUpdate);
            window.removeEventListener("resize", scheduleUpdate);
        };
    }, [headings]);

    if (headings.length === 0) return null;

    const activeHeading = headings.find((heading) => heading.id === activeId);

    return (
        <nav id="article-contents" className={styles.contents} aria-label="Article contents">
            <details ref={detailsRef}>
                <summary className={styles.summary}>
                    <span className={styles.summaryLabel}>Contents</span>
                    <span className={styles.currentSection} aria-hidden="true">{activeHeading?.text ?? `${headings.length} sections`}</span>
                    <ChevronDown className={styles.chevron} size={15} aria-hidden="true" />
                </summary>
                <ol className={styles.list}>
                    {headings.map(({ id, text, level }) => (
                        <li key={id} className={level === 2 ? styles.sectionHeading : styles.subheading}>
                            <a
                                href={`#${id}`}
                                className={styles.link}
                                aria-current={activeId === id ? "location" : undefined}
                                onClick={() => {
                                    setActiveId(id);
                                    if (detailsRef.current) detailsRef.current.open = false;
                                }}
                            >
                                {text}
                            </a>
                        </li>
                    ))}
                </ol>
            </details>
        </nav>
    );
}
