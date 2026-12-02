import { siteConfig } from "@/data/site";
import styles from "./SiteChrome.module.css";

export function Footer() {
    return (
        <footer className={styles.footer}>
            <span>© 2026 {siteConfig.name}</span>
            <div className={styles.footerLinks}>
                <a href={`mailto:${siteConfig.email}`}>Email <span aria-hidden="true">↗</span></a>
                <a href={siteConfig.socials.github} target="_blank" rel="noopener noreferrer">GitHub <span aria-hidden="true">↗</span></a>
                <a href={siteConfig.socials.scholar} target="_blank" rel="noopener noreferrer">Scholar <span aria-hidden="true">↗</span></a>
            </div>
        </footer>
    );
}
