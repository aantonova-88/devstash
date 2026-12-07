import type { Metadata } from "next"
import { HomePage } from "@/components/homepage/HomePage"

export const metadata: Metadata = {
  title: "DevStash — One hub for all your developer knowledge",
  description:
    "Snippets, AI prompts, commands, notes, files, images and links in one fast, searchable, AI-enhanced hub.",
}

export default function Home() {
  return <HomePage />
}
