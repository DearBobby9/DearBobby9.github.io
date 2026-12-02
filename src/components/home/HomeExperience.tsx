import fs from "node:fs";
import path from "node:path";
import type { ReactNode } from "react";
import { imageSize } from "image-size";
import Image from "next/image";
import Link from "next/link";
import { BibtexCopyButton } from "@/components/publications/BibtexCopyButton";
import { recentPosts } from "@/data/posts";
import { featuredProjects, type Project } from "@/data/projects";
import { selectedPublications, type Publication } from "@/data/publications";
import { siteConfig } from "@/data/site";
import { updates } from "@/data/updates";
import styles from "./HomeExperience.module.css";

const projectSummaries: Record<string, string> = {
    "ar-embedded-visualization":
        "Studying how embedded AR visualizations shape people's reliance on AI during spatial decision-making.",
    "reality-proxy":
        "Exploring fluid interaction with real-world objects through AI-powered abstract representations in mixed reality.",
    embodi:
        "A mixed reality directing system for staging scenes, rehearsing actions, and recording stories in physical space.",
    notev:
        "An AI lecture assistant that turns what smart glasses see and hear into structured notes.",
    oversite:
        "A hands-free AI copilot for documenting construction site walkthroughs with smart glasses.",
    refbib:
        "A tool for extracting references from PDFs and resolving them into BibTeX using academic databases.",
    "local-models-on-mac":
        "Early results: 13 local models, 36 everyday tasks in Chinese and English, on an Apple M5 Pro Mac.",
};

const projectImageDescriptions: Record<string, string> = {
    "ar-embedded-visualization":
        "Side-by-side views of AR see-through guidance and a 2D minimap during a spatial task",
    "reality-proxy":
        "A diagram comparing direct interaction with a bookshelf and interaction through an abstract proxy",
    embodi:
        "An illustrative composite of an EmboDi mixed reality blockout and generated birthday video imagery",
    notev: "NoteV smart-glasses lecture assistant",
    oversite: "OverSite smart-glasses assistant for construction site work",
    refbib: "RefBib reference extraction and BibTeX workspace",
    "local-models-on-mac": "Scatter plot of tasks passed against misreport flags for 13 local models",
};

const projectLinkLabels = {
    paper: "Paper",
    results: "Results",
    code: "Code",
    demo: "Demo",
    video: "Video",
} as const;

/** Research figures render at their native ratio so labels are never letterboxed. */
function intrinsicSize(src: string) {
    try {
        const { width, height } = imageSize(fs.readFileSync(path.join(process.cwd(), "public", src)));
        if (width && height) return { width, height };
    } catch {
        // Fall back to a wide figure frame if the file cannot be read.
    }
    return { width: 1600, height: 600 };
}

export function HomeExperience() {
    const researchProjects = featuredProjects.filter((project) => project.category === "Research");
    const buildProjects = featuredProjects.filter((project) => project.category === "Build");

    return (
        <div className={styles.home}>
            <Introduction />

            <section aria-labelledby="updates-heading" className={styles.updatesSection}>
                <div className={styles.sectionHeading}>
                    <h2 id="updates-heading">Updates</h2>
                </div>
                <ul className={styles.updates}>
                    {updates.map((update) => (
                        <li key={`${update.year}-${update.title}`}>
                            <span className={styles.updateYear}>{update.year}</span>
                            <a href={update.href}>{update.title}</a>
                        </li>
                    ))}
                </ul>
            </section>

            <section id="projects" aria-labelledby="work-heading" className={styles.textSection}>
                <div className={styles.sectionHeading}>
                    <h2 id="work-heading">Selected work</h2>
                    <p>Research & things I build</p>
                </div>

                <div className={styles.projectGroup}>
                    <h3 className={styles.groupHeading}>Research</h3>
                    <div className={styles.researchList}>
                        {researchProjects.map((project) => (
                            <ProjectEntry key={project.slug} project={project} />
                        ))}
                    </div>
                </div>

                <div className={styles.projectGroup}>
                    <h3 className={styles.groupHeading}>Build</h3>
                    <div className={styles.buildGrid}>
                        {buildProjects.map((project) => (
                            <ProjectEntry key={project.slug} project={project} />
                        ))}
                    </div>
                </div>
            </section>

            <section id="publications" aria-labelledby="publications-heading" className={styles.textSection}>
                <div className={styles.sectionHeading}>
                    <h2 id="publications-heading">Publications</h2>
                    <a href={siteConfig.socials.scholar} target="_blank" rel="noopener noreferrer" className={styles.textLink}>
                        Google Scholar <span aria-hidden="true">↗</span>
                    </a>
                </div>
                <div className={styles.publications}>
                    {selectedPublications.map((publication) => (
                        <PublicationEntry key={publication.id} publication={publication} />
                    ))}
                </div>
            </section>

            {recentPosts.length > 0 && (
                <section aria-labelledby="writing-heading" className={styles.textSection}>
                    <div className={styles.sectionHeading}>
                        <h2 id="writing-heading">Writing</h2>
                        <Link href="/blog" className={styles.textLink}>
                            All writing <span aria-hidden="true">→</span>
                        </Link>
                    </div>
                    <div className={styles.writing}>
                        {recentPosts.map((post) => {
                            const content = (
                                <>
                                    <span>{post.title}</span>
                                    <span className={styles.readingTime}>{post.readingTime} <span aria-hidden="true">↗</span></span>
                                </>
                            );
                            return post.staticPage
                                ? <a key={post.slug} href={`/blog/${post.slug}/`}>{content}</a>
                                : <Link key={post.slug} href={`/blog/${post.slug}`}>{content}</Link>;
                        })}
                    </div>
                </section>
            )}
        </div>
    );
}

function Introduction() {
    return (
        <section aria-labelledby="intro-heading" className={styles.introduction}>
            <div className={styles.identity}>
                <div>
                    <h1 id="intro-heading">Difan <span className={styles.nickname}>(Bobby)</span> Jia</h1>
                    <p className={styles.role}>{siteConfig.title}</p>
                </div>
                <Image
                    src="/images/profile-about.webp"
                    alt="Difan Jia"
                    width={96}
                    height={96}
                    className={styles.portrait}
                    priority
                />
            </div>

            <p className={styles.introLead}>
                I design and study interactive systems that bring digital content into the physical world.
            </p>
            <p className={styles.biography}>
                I&apos;m a Computer Science PhD student at UT Dallas, advised by{" "}
                <a href="https://www.lianghe.me/" target="_blank" rel="noopener noreferrer">Liang He</a>{" "}
                in the{" "}
                <a href="https://www.de4m.xyz/" target="_blank" rel="noopener noreferrer">DE4M Lab</a>.
                My work spans mixed reality, embodied interaction, and AI.
            </p>
            <div className={styles.socialLinks} role="group" aria-label="Contact and profiles">
                <a href={`mailto:${siteConfig.email}`}>Email <span aria-hidden="true">↗</span></a>
                <a href={siteConfig.socials.scholar} target="_blank" rel="noopener noreferrer">Scholar <span aria-hidden="true">↗</span></a>
                <a href={siteConfig.socials.github} target="_blank" rel="noopener noreferrer">GitHub <span aria-hidden="true">↗</span></a>
                <a href={siteConfig.socials.x} target="_blank" rel="noopener noreferrer">X <span aria-hidden="true">↗</span></a>
                <Link href="/about">More about me <span aria-hidden="true">→</span></Link>
            </div>
        </section>
    );
}

function ProjectCardLink({ project, children }: { project: Project; children: ReactNode }) {
    const props = { className: styles.projectLink, "aria-labelledby": `${project.slug}-title` };
    if (project.href) {
        return <a href={project.href} target="_blank" rel="noopener noreferrer" {...props}>{children}</a>;
    }
    return <Link href={`/projects/${project.slug}`} {...props}>{children}</Link>;
}

function ProjectEntry({ project }: { project: Project }) {
    const isResearch = project.category === "Research";

    return (
        <article className={styles.project}>
            <ProjectCardLink project={project}>
                {project.image && (isResearch ? (
                    <div className={`${styles.projectImage} ${styles.researchImage}`}>
                        <Image
                            src={project.image}
                            alt={projectImageDescriptions[project.slug] ?? project.title}
                            {...intrinsicSize(project.image)}
                            sizes="(max-width: 888px) calc(100vw - 48px), 840px"
                        />
                    </div>
                ) : (
                    <div className={styles.projectImage}>
                        <Image
                            src={project.image}
                            alt={projectImageDescriptions[project.slug] ?? project.title}
                            fill
                            sizes="(max-width: 600px) calc(100vw - 40px), (max-width: 888px) calc((100vw - 80px) / 2), 404px"
                        />
                    </div>
                ))}
                <div className={styles.projectHeading}>
                    <h4 id={`${project.slug}-title`}>{project.title} <span aria-hidden="true">{project.href ? "↗" : "→"}</span></h4>
                    <span className={styles.projectYear}>{project.year}</span>
                </div>
            </ProjectCardLink>
            <p className={styles.projectDescription}>{projectSummaries[project.slug] ?? project.oneLiner}</p>
            <div className={styles.projectLinks} role="group" aria-label={`${project.title} resources`}>
                {Object.entries(project.links).map(([kind, href]) => href && (
                    <a key={kind} href={href} target="_blank" rel="noopener noreferrer">
                        {projectLinkLabels[kind as keyof typeof projectLinkLabels]} <span aria-hidden="true">↗</span>
                    </a>
                ))}
            </div>
        </article>
    );
}

function PublicationEntry({ publication }: { publication: Publication }) {
    return (
        <article className={styles.publication}>
            <p className={styles.venue}>{publication.venue}</p>
            <div>
                <h3><Link href={`/publications/${publication.id}`}>{publication.title}</Link></h3>
                <p className={styles.authors}>
                    {publication.authors.map((author, index) => (
                        <span key={author}>
                            {author === siteConfig.name ? <strong>{author}</strong> : author}
                            {index < publication.authors.length - 1 && ", "}
                        </span>
                    ))}
                </p>
                <div className={styles.publicationLinks}>
                    {publication.links.pdf && (
                        <a href={publication.links.pdf} target="_blank" rel="noopener noreferrer">PDF <span aria-hidden="true">↗</span></a>
                    )}
                    {publication.links.doi && (
                        <a href={publication.links.doi} target="_blank" rel="noopener noreferrer">DOI <span aria-hidden="true">↗</span></a>
                    )}
                    <BibtexCopyButton bibtex={publication.bibtex} variant="ghost" size="sm" className={styles.citationButton} />
                </div>
            </div>
        </article>
    );
}
