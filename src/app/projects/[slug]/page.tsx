import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { projects } from "@/data/projects";
import { getProjectMDX } from "@/lib/mdx";
import styles from "@/components/content/ContentPage.module.css";

type ProjectDetailPageProps = {
    params: Promise<{ slug: string }>;
};

function findProject(slug: string) {
    return projects.find((project) => project.slug === slug);
}

export const dynamicParams = false;

export function generateStaticParams() {
    return projects
        .filter((project) => project.hasDetail !== false)
        .map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({ params }: ProjectDetailPageProps): Promise<Metadata> {
    const { slug } = await params;
    const project = findProject(slug);
    if (!project) return { title: "Project" };
    return { title: project.title, description: project.oneLiner };
}

export default async function ProjectDetailPage({ params }: ProjectDetailPageProps) {
    const { slug } = await params;
    const project = findProject(slug);
    if (!project) notFound();
    const mdxContent = await getProjectMDX(project.slug);

    return (
        <article className={styles.page}>
            <header className={styles.articleHeader}>
                <Link href="/#projects" className={styles.backLink}>← All work</Link>
                <p className={styles.metadata}><span>{project.category}</span><span>{project.year}</span></p>
                <h1 className={styles.title}>{project.title}</h1>
                <p className={styles.description}>{project.oneLiner}</p>
                <ul className={styles.tags} aria-label="Project topics">
                    {project.tags.map((tag) => <li key={tag}>{tag}</li>)}
                </ul>

                <div className={styles.resources} role="group" aria-label="Project resources">
                    {project.links.paper && <a href={project.links.paper} target="_blank" rel="noopener noreferrer">Paper <span aria-hidden="true">↗</span></a>}
                    {project.links.code && <a href={project.links.code} target="_blank" rel="noopener noreferrer">Code <span aria-hidden="true">↗</span></a>}
                    {project.links.demo && <a href={project.links.demo} target="_blank" rel="noopener noreferrer">Demo <span aria-hidden="true">↗</span></a>}
                    {project.links.video && <a href={project.links.video} target="_blank" rel="noopener noreferrer">Video <span aria-hidden="true">↗</span></a>}
                </div>

                {(project.inspiration || project.backedBy) && (
                    <div className={styles.creditLinks}>
                        {project.inspiration && (
                            <a href={project.inspiration.url} target="_blank" rel="noopener noreferrer">Inspired by {project.inspiration.name} <span aria-hidden="true">↗</span></a>
                        )}
                        {project.backedBy && (
                            <a href={project.backedBy.url} target="_blank" rel="noopener noreferrer">Backed by {project.backedBy.name} <span aria-hidden="true">↗</span></a>
                        )}
                    </div>
                )}
            </header>

            {project.image && (
                <figure className={styles.heroFigure}>
                    <div className={`${styles.heroMedia} ${project.category === "Research" ? styles.researchMedia : ""}`}>
                        <Image src={project.image} alt={project.title} fill sizes="(max-width: 600px) calc(100vw - 40px), (max-width: 888px) calc(100vw - 48px), 840px" priority />
                    </div>
                    <figcaption className={styles.mediaCaption}>
                        <a href={project.image} target="_blank" rel="noopener noreferrer">View full-size image <span aria-hidden="true">↗</span></a>
                    </figcaption>
                </figure>
            )}

            <div className={styles.articleBody}>
                {mdxContent ? <div className="mdx-content">{mdxContent}</div> : <p className={styles.emptyState}>Project details will be added here. The resources above are available now.</p>}
                <div className={styles.articleEnd}>
                    <Link href="/#projects" className={styles.backLink}>← All work</Link>
                </div>
            </div>
        </article>
    );
}
