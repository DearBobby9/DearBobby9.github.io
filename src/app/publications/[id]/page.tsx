import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BibtexCopyButton } from "@/components/publications/BibtexCopyButton";
import { publications } from "@/data/publications";
import { siteConfig } from "@/data/site";
import { getPublicationMDX } from "@/lib/mdx";
import styles from "@/components/content/ContentPage.module.css";

type PublicationDetailPageProps = {
    params: Promise<{ id: string }>;
};

function findPublication(id: string) {
    return publications.find((publication) => publication.id === id);
}

export const dynamicParams = false;

export function generateStaticParams() {
    return publications.map((publication) => ({ id: publication.id }));
}

export async function generateMetadata({ params }: PublicationDetailPageProps): Promise<Metadata> {
    const { id } = await params;
    const publication = findPublication(id);
    if (!publication) return { title: "Publication" };
    return { title: publication.title, description: `${publication.venue} ${publication.year}` };
}

export default async function PublicationDetailPage({ params }: PublicationDetailPageProps) {
    const { id } = await params;
    const publication = findPublication(id);
    if (!publication) notFound();
    const mdxContent = await getPublicationMDX(publication.id);

    return (
        <article className={styles.page}>
            <header className={styles.articleHeader}>
                <Link href="/#publications" className={styles.backLink}>← Publications</Link>
                <p className={styles.metadata}>
                    <span>{publication.venue}</span>
                    {publication.note && <span>{publication.note}</span>}
                </p>
                <h1 className={`${styles.title} ${styles.paperTitle}`}>{publication.title}</h1>
                <p className={styles.authors}>
                    {publication.authors.map((author, index) => (
                        <span key={author}>
                            {author === siteConfig.name ? <strong>{author}</strong> : author}
                            {index < publication.authors.length - 1 && ", "}
                        </span>
                    ))}
                </p>
                <div className={styles.resources} role="group" aria-label="Publication resources">
                    {publication.links.pdf && <a href={publication.links.pdf} target="_blank" rel="noopener noreferrer">PDF <span aria-hidden="true">↗</span></a>}
                    {publication.links.doi && <a href={publication.links.doi} target="_blank" rel="noopener noreferrer">DOI <span aria-hidden="true">↗</span></a>}
                    <BibtexCopyButton bibtex={publication.bibtex} variant="ghost" size="sm" className={styles.textButton} />
                </div>
            </header>

            {publication.image && (
                <figure className={styles.heroFigure}>
                    <div className={`${styles.heroMedia} ${styles.researchMedia}`}>
                        <Image src={publication.image} alt={publication.title} fill sizes="(max-width: 600px) calc(100vw - 40px), (max-width: 888px) calc(100vw - 48px), 840px" priority />
                    </div>
                    <figcaption className={styles.mediaCaption}>
                        <a href={publication.image} target="_blank" rel="noopener noreferrer">View full-size image <span aria-hidden="true">↗</span></a>
                    </figcaption>
                </figure>
            )}

            <div className={styles.articleBody}>
                {mdxContent ? <div className="mdx-content">{mdxContent}</div> : <p className={styles.emptyState}>Publication details will be added here. The paper is available above.</p>}
                <div className={styles.articleEnd}>
                    <Link href="/#publications" className={styles.backLink}>← Publications</Link>
                </div>
            </div>
        </article>
    );
}
