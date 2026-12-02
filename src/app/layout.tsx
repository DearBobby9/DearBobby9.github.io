import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";
import { JsonLd } from "@/components/JsonLd";
import { Analytics } from "@/components/Analytics";
import { SiteChrome } from "@/components/layout/SiteChrome";

export const metadata: Metadata = {
  metadataBase: new URL("https://dearbobby9.github.io"),
  title: {
    default: "Difan Jia | Researcher & Designer",
    template: "%s | Difan Jia",
  },
  description:
    "Difan (Bobby) Jia is a researcher and designer working with mixed reality, embodied interaction, and AI. CS PhD student at UT Dallas.",
  keywords: ["Mixed Reality", "HCI", "Spatial Computing", "Embodied Interaction", "Research", "Design"],
  authors: [{ name: "Difan Jia" }],
  creator: "Difan Jia",
  openGraph: {
    type: "website",
    locale: "en_US",
    alternateLocale: "zh_CN",
    title: "Difan Jia | Researcher & Designer",
    description:
      "Research and interactive systems by Difan (Bobby) Jia, a CS PhD student at UT Dallas working with mixed reality, embodied interaction, and AI.",
    siteName: "Difan Jia",
    images: [{ url: "/og.png", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Difan Jia | Researcher & Designer",
    description:
      "Research and interactive systems by Difan (Bobby) Jia, a CS PhD student at UT Dallas working with mixed reality, embodied interaction, and AI.",
    creator: "@KeithMaxwell99",
    images: ["/og.png"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <JsonLd />
        <Analytics />
      </head>
      <body>
        <ThemeProvider>
          <SiteChrome>{children}</SiteChrome>
        </ThemeProvider>
      </body>
    </html>
  );
}
