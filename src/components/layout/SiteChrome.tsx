import type { ReactNode } from "react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { PaperBackground } from "@/components/background/PaperBackground";
import styles from "./SiteChrome.module.css";

export function SiteChrome({ children }: { children: ReactNode }) {
  return (
    <div className={styles.site}>
      <PaperBackground />
      <a href="#main" className={styles.skipLink}>
        Skip to content
      </a>
      <Header />
      <main id="main" className={styles.main} tabIndex={-1}>
        {children}
      </main>
      <Footer />
    </div>
  );
}
