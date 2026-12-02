"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { siteConfig } from "@/data/site";
import styles from "./SiteChrome.module.css";

const navigation = [
    { name: "Work", href: "/#projects", route: "/projects" },
    { name: "Publications", href: "/#publications", route: "/publications" },
    { name: "Writing", href: "/blog", route: "/blog" },
    { name: "About", href: "/about", route: "/about" },
];

export function Header() {
    const pathname = usePathname();
    const { resolvedTheme, setTheme } = useTheme();

    return (
        <header className={styles.header}>
            <Link href="/" className={styles.brand} aria-label={`${siteConfig.name}, home`}>
                {siteConfig.name}
            </Link>
            <nav aria-label="Main navigation" className={styles.navigation}>
                {navigation.map((item) => (
                    <Link
                        key={item.href}
                        href={item.href}
                        aria-current={pathname === item.route || pathname.startsWith(`${item.route}/`) ? "page" : undefined}
                    >
                        {item.name}
                    </Link>
                ))}
            </nav>
            <button
                type="button"
                className={styles.themeToggle}
                onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
                aria-label="Toggle light and dark theme"
                title="Toggle light and dark theme"
            >
                <Moon className={styles.moonIcon} size={17} aria-hidden="true" />
                <Sun className={styles.sunIcon} size={17} aria-hidden="true" />
            </button>
        </header>
    );
}
