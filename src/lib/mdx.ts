import fs from "fs";
import path from "path";
import { createElement, type ComponentProps } from "react";
import { imageSize } from "image-size";
import { compileMDX } from "next-mdx-remote/rsc";
import { assertContentDataInSync } from "@/lib/content-validation";

const contentDir = path.join(process.cwd(), "src/content");
const publicDir = path.join(process.cwd(), "public");

export interface ArticleHeading {
    id: string;
    text: string;
    level: 2 | 3;
}

interface MarkdownNode {
    type: string;
    name?: string;
    depth?: number;
    value?: string;
    children?: MarkdownNode[];
    data?: { hProperties?: Record<string, unknown> };
}

function headingText(node: MarkdownNode): string {
    return node.value ?? node.children?.map(headingText).join("") ?? "";
}

function articlePlugin(headings?: ArticleHeading[]) {
    return function configureArticle() {
        return function transform(tree: MarkdownNode) {
            const usedIds = new Set<string>();

            function visit(node: MarkdownNode) {
                // Explicit JSX images bypass the standard MDX img component mapping.
                if ((node.type === "mdxJsxFlowElement" || node.type === "mdxJsxTextElement") && node.name === "img") {
                    node.name = "ArticleImage";
                }

                if (headings && node.type === "heading" && (node.depth === 2 || node.depth === 3)) {
                    // Keep the existing article URLs, which omit text after an em dash.
                    const text = headingText(node).split("—")[0].trim();
                    const properties = node.data?.hProperties ?? {};
                    const baseId = typeof properties.id === "string"
                        ? properties.id
                        : text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || "section";
                    let id = baseId;
                    let suffix = 2;
                    while (usedIds.has(id)) id = `${baseId}-${suffix++}`;
                    usedIds.add(id);
                    node.data = { ...node.data, hProperties: { ...properties, id, tabIndex: -1 } };
                    headings.push({ id, text: text.replace(/\s*\|.*$/, ""), level: node.depth });
                }
                node.children?.forEach(visit);
            }

            visit(tree);
        };
    };
}

function localImageDimensions(src: string) {
    if (!src.startsWith("/") || src.startsWith("//")) return undefined;

    const pathname = decodeURIComponent(src.split(/[?#]/, 1)[0]);
    const filePath = path.resolve(publicDir, pathname.slice(1));
    if (!filePath.startsWith(`${publicDir}${path.sep}`)) {
        throw new Error(`Article image must be inside public: ${src}`);
    }

    const { width, height, orientation } = imageSize(fs.readFileSync(filePath));
    const rotated = orientation !== undefined && orientation >= 5 && orientation <= 8;
    return rotated ? { width: height, height: width } : { width, height };
}

function ArticleImage(props: ComponentProps<"img">) {
    const dimensions = typeof props.src === "string" ? localImageDimensions(props.src) : undefined;
    const image = createElement("img", { loading: "lazy", decoding: "async", ...props, ...dimensions });
    if (typeof props.src !== "string") return image;

    return createElement(
        "a",
        { href: props.src, target: "_blank", rel: "noopener noreferrer", className: "mdx-image-link" },
        image,
        createElement("span", { className: "mdx-image-action" }, "View full-size image ", createElement("span", { "aria-hidden": true }, "↗")),
    );
}

const articleComponents = {
    img: ArticleImage,
    ArticleImage,
    pre: (props: ComponentProps<"pre">) => createElement("pre", { tabIndex: 0, ...props }),
    table: (props: ComponentProps<"table">) => createElement(
        "div",
        { className: "mdx-table-scroll", tabIndex: 0, role: "region", "aria-label": "Scrollable table" },
        createElement("table", props),
    ),
};

export async function getProjectMDX(slug: string) {
    return getMDXContent("projects", slug);
}

export async function getPublicationMDX(id: string) {
    return getMDXContent("publications", id);
}

export async function getBlogContent(slug: string) {
    return getMDXContent("blog", slug);
}

export async function getBlogDocument(slug: string) {
    const headings: ArticleHeading[] = [];
    const content = await getMDXContent("blog", slug, headings);
    return { content, headings };
}

async function getMDXContent(type: string, name: string, headings?: ArticleHeading[]) {
    assertContentDataInSync();

    const filePath = path.join(contentDir, type, `${name}.mdx`);

    if (!fs.existsSync(filePath)) {
        return null;
    }

    const source = fs.readFileSync(filePath, "utf-8");
    const { content } = await compileMDX({
        source,
        components: articleComponents,
        options: {
            parseFrontmatter: false,
            mdxOptions: { remarkPlugins: [articlePlugin(headings)] },
        },
    });
    return content;
}
