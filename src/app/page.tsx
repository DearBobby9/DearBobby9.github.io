import type { Metadata } from "next";
import { HomeExperience } from "@/components/home/HomeExperience";

export const metadata: Metadata = {
  title: { absolute: "Difan Jia | Researcher & Designer" },
  description:
    "Difan (Bobby) Jia is a researcher and designer working with mixed reality, embodied interaction, and AI. Explore projects, publications, and writing.",
};
export default function Home() {
  return <HomeExperience />;
}
