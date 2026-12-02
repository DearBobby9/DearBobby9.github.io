"use client";

import { useState } from "react";
import Link from "next/link";
import { posts, allPostTags } from "@/data/posts";
import styles from "@/components/content/ContentPage.module.css";

function formatDate(dateString: string) {
    return new Date(dateString).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
        timeZone: "UTC",
    });
}

export default function BlogPage() {
    const [activeTag, setActiveTag] = useState<string | null>(null);
    const filteredPosts = activeTag
        ? posts.filter((post) => post.tags.includes(activeTag))
        : posts;

    return (
        <section className={styles.page} aria-labelledby="writing-heading">
            <div className={styles.readingColumn}>
                <Link href="/" className={styles.backLink}>← Home</Link>
                <header>
                    <h1 id="writing-heading" className={styles.title}>Writing</h1>
                    <p className={styles.description}>Thoughts on XR, HCI, AI, research, and technology.</p>
                </header>

                <div className={styles.filters} role="group" aria-label="Filter writing by topic">
                    <button type="button" className={styles.filterButton} aria-pressed={activeTag === null} aria-controls="post-list" onClick={() => setActiveTag(null)}>
                        All
                    </button>
                    {allPostTags.map((tag) => (
                        <button key={tag} type="button" className={styles.filterButton} aria-pressed={activeTag === tag} aria-controls="post-list" onClick={() => setActiveTag(tag)}>
                            {tag}
                        </button>
                    ))}
                </div>
                <p className={styles.resultCount} role="status">
                    {filteredPosts.length} {filteredPosts.length === 1 ? "post" : "posts"}{activeTag ? ` in ${activeTag}` : ""}
                </p>

                <div id="post-list" className={styles.postList}>
                    {filteredPosts.map((post) => (
                        <article key={post.slug} className={styles.postItem}>
                            <div className={styles.metadata}>
                                <time dateTime={post.date}>{formatDate(post.date)}</time>
                                <span>{post.readingTime}</span>
                            </div>
                            <h2>
                                {post.staticPage
                                    ? <a href={`/blog/${post.slug}/`}>{post.title} <span aria-hidden="true">↗</span></a>
                                    : <Link href={`/blog/${post.slug}`}>{post.title} <span aria-hidden="true">↗</span></Link>}
                            </h2>
                            <p className={styles.description}>{post.summary}</p>
                        </article>
                    ))}
                    {filteredPosts.length === 0 && (
                        <div className={styles.emptyState}>
                            <p>No posts found with the selected topic.</p>
                            <button type="button" className={styles.textButton} onClick={() => setActiveTag(null)}>Show all writing →</button>
                        </div>
                    )}
                </div>
            </div>
        </section>
    );
}
