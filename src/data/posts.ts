// src/data/posts.ts
// Centralized blog post data - edit here to update all blog displays

export interface Post {
    slug: string;
    title: string;
    date: string;
    readingTime: string;
    summary: string;
    tags: string[];
    /** Hand-built page served from public/blog/[slug]/ instead of an MDX post. */
    staticPage?: boolean;
}

export const posts: Post[] = [
    {
        slug: "parking-local-agent-sessions-on-the-ssd",
        title: "Parking Local Agent Sessions on the SSD",
        date: "2026-12-07",
        readingTime: "6 min read",
        summary:
            "Eight 128K sessions of Qwen4-35B-A3B on a 64 GB Mac: 20.7 GiB parked on the SSD instead of 41.5 GiB in memory, with a 1.86 s switch back.",
        tags: ["Local LLMs", "KV cache", "Mac"],
        staticPage: true,
    },
    {
        slug: "local-models-on-personal-tasks",
        title: "Can a local model handle my personal tasks? Early results",
        date: "2026-12-02",
        readingTime: "5 min read",
        summary:
            "MacLocalBench v0.2 · 23 local models, 36 everyday tasks in Chinese and English, on an Apple M5 Pro Mac.",
        tags: ["Local LLMs", "Evaluation", "Mac"],
        staticPage: true,
    },
    {
        slug: "macbook-setup-2026",
        title: "My MacBook Setup for CS in 2026",
        date: "2026-03-15",
        readingTime: "5 min read",
        summary:
            "The 16 apps I install on every new Mac — from launcher to terminal to AI tools. An opinionated guide for CS students and developers.",
        tags: ["Setup", "Productivity", "Tools"],
    },
];

// Helper: Get all unique tags
export const allPostTags = Array.from(new Set(posts.flatMap((p) => p.tags)));

// Helper: Get recent posts (first 3 for homepage)
export const recentPosts = posts.slice(0, 3);
