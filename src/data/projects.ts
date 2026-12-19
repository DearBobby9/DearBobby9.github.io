// src/data/projects.ts
// Centralized project data - edit here to update all project displays

export interface Project {
    slug: string;
    title: string;
    oneLiner: string;
    year: string;
    category: "Research" | "Build" | "Writing";
    tags: string[];
    image?: string;
    /** External page the card opens instead of /projects/[slug]. */
    href?: string;
    links: {
        paper?: string;
        results?: string;
        code?: string;
        demo?: string;
        video?: string;
    };
    inspiration?: {
        name: string;
        url: string;
    };
    backedBy?: {
        name: string;
        url: string;
    };
    hasDetail?: boolean;
}

export const projects: Project[] = [
    {
        slug: "local-models-on-mac",
        title: "Local models on personal tasks",
        oneLiner: "MacLocalBench v0.2 · 23 local models, 36 everyday tasks in Chinese and English, on an Apple M5 Pro Mac.",
        year: "2026",
        category: "Build",
        tags: ["Local LLMs", "Evaluation", "Mac"],
        image: "/images/projects/local-models-on-mac.webp",
        href: "https://dearbobby9.github.io/blog/local-models-on-personal-tasks/#leaderboard",
        links: {
            results: "https://dearbobby9.github.io/blog/local-models-on-personal-tasks/#leaderboard",
        },
        hasDetail: false,
    },
    {
        slug: "embodi",
        title: "EmboDi",
        oneLiner: "An open-source mixed reality directing system for staging 3D scenes, rehearsing actions, and recording stories in your physical space",
        year: "2026",
        category: "Build",
        tags: ["Mixed Reality", "Embodied Authoring", "AI"],
        image: "/images/projects/embodi-teaser-birthday.webp",
        links: {
            code: "https://github.com/XulongT/EmboDi",
            video: "https://x.com/KeithMaxwell99/status/2098173020745441629",
        },
        hasDetail: true,
    },
    {
        slug: "notev",
        title: "NoteV",
        oneLiner: "Every AI note-taker can hear. Ours can see — a multimodal AI assistant for Meta Ray-Ban smart glasses that captures and structures your lectures",
        year: "2026",
        category: "Build",
        tags: ["Smart Glasses", "AI", "EdTech", "iOS", "Swift"],
        image: "/images/projects/notev.webp",
        links: {
            code: "https://github.com/DearBobby9/NoteV_Glasses",
        },
        inspiration: {
            name: "VisionClaw",
            url: "https://github.com/sseanliu/VisionClaw",
        },
        backedBy: {
            name: "UTD Draper Pitch Competition",
            url: "https://innovation.utdallas.edu/draper-pitch-competition/",
        },
        hasDetail: true,
    },
    {
        slug: "oversite",
        title: "OverSite",
        oneLiner: "AI copilot for construction field workers — smart glasses + real-time AI vision that saves hours of documentation and inspection time",
        year: "2026",
        category: "Build",
        tags: ["Smart Glasses", "AI Agent", "Gemini Live", "Construction"],
        image: "/images/projects/oversite.webp",
        links: {
            demo: "https://oversite.so",
        },
        hasDetail: true,
    },
    {
        slug: "refbib",
        title: "RefBib",
        oneLiner: "Drop a PDF, get .bib — extract real BibTeX from academic references with zero AI hallucinations, verified by CrossRef, Semantic Scholar, and DBLP",
        year: "2026",
        category: "Build",
        tags: ["Academic Tools", "Python", "Next.js", "GROBID"],
        image: "/images/projects/refbib.webp",
        links: {
            code: "https://github.com/DearBobby9/RefBib",
            demo: "https://ref-bib.vercel.app/",
        },
        hasDetail: true,
    },
    {
        slug: "ar-embedded-visualization",
        title: "AR Embedded Visualization & AI Reliance",
        oneLiner: "Studying how AR embedded visualizations affect human reliance on AI in spatial decision-making",
        year: "2026",
        category: "Research",
        tags: ["AR", "Visualization", "Human-AI"],
        image: "/images/projects/ar-embedded-vis.webp",
        links: {
            paper: "https://arxiv.org/abs/2507.14316",
        },
        hasDetail: true,
    },
    {
        slug: "reality-proxy",
        title: "Reality Proxy",
        oneLiner: "Decoupling MR interaction from physical constraints via AI-powered abstract proxy representations",
        year: "2025",
        category: "Research",
        tags: ["Mixed Reality", "Interaction", "AI"],
        image: "/images/projects/reality-proxy.webp",
        links: {
            paper: "https://doi.org/10.1145/3746059.3747709",
        },
        hasDetail: true,
    },
];

// Helper: Get featured projects (all projects shown on homepage)
export const featuredProjects = projects;

// Helper: Get all unique categories
export const projectCategories = ["All", "Research", "Build", "Writing"] as const;
