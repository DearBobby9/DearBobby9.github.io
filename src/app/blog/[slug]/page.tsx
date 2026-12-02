import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { posts } from "@/data/posts";
import { getBlogDocument } from "@/lib/mdx";
import BlogTOC from "@/components/blog/BlogTOC";
import styles from "@/components/content/ContentPage.module.css";

type BlogPostPageProps = {
    params: Promise<{ slug: string }>;
};

export const dynamicParams = false;

export function generateStaticParams() {
    return posts
        .filter((post) => !post.staticPage)
        .map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: BlogPostPageProps): Promise<Metadata> {
    const { slug } = await params;
    const post = posts.find((item) => item.slug === slug);
    if (!post) return { title: "Writing" };
    return { title: post.title, description: post.summary };
}

function formatDate(dateString: string) {
    return new Date(dateString).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
        timeZone: "UTC",
    });
}

export default async function BlogPostPage({ params }: BlogPostPageProps) {
    const { slug } = await params;
    const post = posts.find((item) => item.slug === slug);
    if (!post) notFound();
    const { content, headings } = await getBlogDocument(slug);

    return (
        <article className={styles.page}>
            <div className={styles.readingColumn}>
                <header>
                    <Link href="/blog" className={styles.backLink}>← All writing</Link>
                    <h1 className={styles.title}>{post.title}</h1>
                    <div className={`${styles.metadata} ${styles.postMetadata}`}>
                        <time dateTime={post.date}>{formatDate(post.date)}</time>
                        <span>{post.readingTime}</span>
                    </div>
                    <ul className={styles.tags} aria-label="Article topics">
                        {post.tags.map((tag) => <li key={tag}>{tag}</li>)}
                    </ul>
                </header>

                <BlogTOC headings={headings} />
                <div className={styles.blogBody}>
                    {content ? <div className="mdx-content">{content}</div> : <p className={styles.emptyState}>This article is not available yet.</p>}
                </div>
                <div className={styles.articleEnd}>
                    <Link href="/blog" className={styles.backLink}>← All writing</Link>
                    {headings.length > 0 && <a href="#article-contents" className={styles.backLink}>Back to contents ↑</a>}
                </div>
            </div>
        </article>
    );
}
