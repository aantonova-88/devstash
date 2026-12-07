import type { Metadata } from "next"
import { auth } from "@/auth"
import { HomePage } from "@/components/homepage/HomePage"

export const metadata: Metadata = {
  title: "DevStash — One hub for all your developer knowledge",
  description:
    "Snippets, AI prompts, commands, notes, files, images and links in one fast, searchable, AI-enhanced hub.",
}

export default async function Home() {
  const session = await auth()
  return <HomePage signedIn={Boolean(session?.user?.id)} />
}
