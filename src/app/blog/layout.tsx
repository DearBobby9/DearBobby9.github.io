import type { Metadata } from "next";

export const metadata: Metadata = {
    title: "Writing",
    description:
        "Thoughts on XR, HCI, AI, spatial computing, research, and technology by Difan (Bobby) Jia.",
};

export default function BlogLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return children;
}
