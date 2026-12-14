import {
  Code,
  File,
  FolderOpen,
  Search,
  Sparkles,
  Terminal,
  type LucideIcon,
} from "lucide-react"
import { FREE_COLLECTION_LIMIT, FREE_ITEM_LIMIT } from "@/lib/plan-limits"

/** Item type accent colors; each maps to a `--color-type-*` token in globals.css. */
export type TypeColor =
  | "snippet"
  | "prompt"
  | "command"
  | "note"
  | "file"
  | "image"
  | "link"

/** Value for a `--c` custom property, read by `*-(--c)` utilities. */
export function typeColorVar(color: TypeColor): string {
  return `var(--color-type-${color})`
}

export const SECTION_LINKS = [
  { href: "/#features", label: "Features" },
  { href: "/#pricing", label: "Pricing" },
] as const

/** Order of the mini dashboard's sidebar dots, matching the real sidebar. */
export const MINI_NAV_COLORS: TypeColor[] = [
  "snippet",
  "prompt",
  "command",
  "note",
  "file",
  "image",
  "link",
]

export const MINI_CARD_COLORS: TypeColor[] = [
  "snippet",
  "prompt",
  "command",
  "note",
  "link",
  "image",
]

export interface Feature {
  title: string
  description: string
  icon: LucideIcon
  color: TypeColor
}

export const FEATURES: Feature[] = [
  {
    title: "Code Snippets",
    description:
      "Save reusable code with syntax highlighting for dozens of languages, ready to copy in one click.",
    icon: Code,
    color: "snippet",
  },
  {
    title: "AI Prompts",
    description:
      "Keep the prompts and system messages that work, with Markdown formatting and a live preview.",
    icon: Sparkles,
    color: "prompt",
  },
  {
    title: "Instant Search",
    description:
      "Press ⌘K and find any item or collection by title, content, tag or type in milliseconds.",
    icon: Search,
    color: "link",
  },
  {
    title: "Commands",
    description:
      "Stop digging through shell history. Store the commands you always forget, with notes on what they do.",
    icon: Terminal,
    color: "command",
  },
  {
    title: "Files & Docs",
    description:
      "Upload context files, configs and images, previewed inline and downloaded whenever you need them.",
    icon: File,
    color: "file",
  },
  {
    title: "Collections",
    description:
      "Group items by project or topic. One item can live in many collections, with favorites and pins up top.",
    icon: FolderOpen,
    color: "image",
  },
]

export const AI_FEATURES = [
  "Auto-tagging suggests relevant tags as you save",
  "Summaries of long notes and docs",
  "“Explain this code” in plain English",
  "Prompt optimizer that rewrites prompts for better output",
]

export const AI_TAGS = ["react", "hooks", "typescript", "debounce", "performance"]

export const PRO_PRICE = { monthly: 8, yearly: 72 } as const

/** Yearly saving against twelve monthly payments, as a whole percentage. */
export const YEARLY_SAVING_PERCENT = Math.round(
  (1 - PRO_PRICE.yearly / (PRO_PRICE.monthly * 12)) * 100
)

export const FREE_PLAN_FEATURES = [
  `${FREE_ITEM_LIMIT} items`,
  `${FREE_COLLECTION_LIMIT} collections`,
  "Snippets, prompts, notes, commands & links",
  "Instant search",
]

export const PRO_PLAN_FEATURES = [
  "Unlimited items & collections",
  "File & image uploads",
  "AI tagging, summaries & code explanations",
  "AI prompt optimizer",
  "Export to JSON or ZIP",
]

export interface FooterLink {
  href: string
  label: string
}

export const FOOTER_COLUMNS: { title: string; links: FooterLink[] }[] = [
  { title: "Product", links: [...SECTION_LINKS] },
  {
    title: "Account",
    links: [
      { href: "/sign-in", label: "Sign In" },
      { href: "/register", label: "Get Started" },
    ],
  },
]
