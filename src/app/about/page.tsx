import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { siteConfig } from "@/data/site";
import styles from "@/components/content/ContentPage.module.css";

export const metadata: Metadata = {
    title: "About",
    description:
        "Learn about Difan (Bobby) Jia, a CS PhD student at UT Dallas researching mixed reality, spatial computing, and embodied interaction.",
};

const timeline = [
    {
        period: "2025 – Present",
        title: "PhD Student & Teaching Assistant",
        organization: "University of Texas at Dallas",
        description: (
            <>
                <a href="https://www.de4m.xyz/" target="_blank" rel="noopener noreferrer">DE4M Lab</a>, advised by Prof.{" "}
                <a href="https://www.lianghe.me/" target="_blank" rel="noopener noreferrer">Liang He</a>. Researching embodied AR interaction and spatial computing.
            </>
        ),
    },
    {
        period: "2023 – 2025",
        title: "B.A. in Computer Science",
        organization: "University of Minnesota, Twin Cities",
        description: (
            <>
                Worked with Prof.{" "}
                <a href="https://chenzhutian.org/" target="_blank" rel="noopener noreferrer">Zhu-Tian Chen</a>{" "}
                on visualization and interactive systems.
            </>
        ),
    },
    {
        period: "2020 – 2023",
        title: "Undergraduate",
        organization: "University of Shanghai for Science and Technology",
        description: "Completed foundational coursework before transferring to UMN.",
    },
];

export default function AboutPage() {
    return (
        <article className={styles.page}>
            <div className={styles.readingColumn}>
                <Link href="/" className={styles.backLink}>← Home</Link>
                <header className={styles.aboutIdentity}>
                    <div>
                        <h1 className={styles.title}>About</h1>
                        <p className={styles.description}>{siteConfig.title}</p>
                    </div>
                    <Image
                        src="/images/profile-about.webp"
                        alt="Difan Jia"
                        width={144}
                        height={108}
                        className={styles.aboutPortrait}
                        priority
                    />
                </header>

                <div className={styles.aboutBody}>
                    <p>
                        Hi, I&apos;m <strong>Difan &quot;Bobby&quot; Jia</strong> (贾迪帆). Bobby has been my name since I was three.
                        My first English teacher gave me the name, and it stuck ever since. I&apos;m a CS PhD student at the{" "}
                        <strong>University of Texas at Dallas</strong>, advised by Prof.{" "}
                        <a href="https://www.lianghe.me/" target="_blank" rel="noopener noreferrer">Liang He</a>{" "}
                        in the <a href="https://www.de4m.xyz/" target="_blank" rel="noopener noreferrer">DE4M Lab</a>.
                    </p>
                    <p>
                        My research sits at the intersection of <strong>Mixed Reality</strong>, <strong>spatial computing</strong>,
                        and <strong>embodied interaction</strong>. I&apos;m interested in how intelligent systems can help people
                        create, visualize, and manipulate digital content more naturally in physical space, using AR, AI agents,
                        and novel interaction techniques.
                    </p>
                    <p>
                        I completed my B.A. in Computer Science at the <strong>University of Minnesota, Twin Cities</strong>,
                        where I worked with Prof.{" "}
                        <a href="https://chenzhutian.org/" target="_blank" rel="noopener noreferrer">Zhu-Tian Chen</a>{" "}
                        on visualization and interactive systems. Before that, I spent three years at the University of Shanghai for Science and Technology.
                    </p>
                    <p>
                        Outside of research, I follow the Premier League, tinker with new dev tools, and occasionally overthink my investment portfolio.
                    </p>
                </div>

                <div className={styles.resources} role="group" aria-label="Contact and profiles">
                    <a href={`mailto:${siteConfig.email}`}>Email <span aria-hidden="true">↗</span></a>
                    <a href={siteConfig.socials.github} target="_blank" rel="noopener noreferrer">GitHub <span aria-hidden="true">↗</span></a>
                    <a href={siteConfig.socials.x} target="_blank" rel="noopener noreferrer">X <span aria-hidden="true">↗</span></a>
                    <a href={siteConfig.socials.scholar} target="_blank" rel="noopener noreferrer">Scholar <span aria-hidden="true">↗</span></a>
                </div>

                <section className={styles.timelineSection} aria-labelledby="timeline-heading">
                    <h2 id="timeline-heading">Timeline</h2>
                    <ol className={styles.timeline}>
                        {timeline.map((item) => (
                            <li key={item.period}>
                                <span className={styles.period}>{item.period}</span>
                                <div>
                                    <h3>{item.title}</h3>
                                    <p>{item.organization}</p>
                                    <p>{item.description}</p>
                                </div>
                            </li>
                        ))}
                    </ol>
                </section>
            </div>
        </article>
    );
}
