import Link from "next/link"
import { LogoMark } from "@/components/brand/LogoMark"

export function Logo() {
  return (
    <Link
      href="/"
      aria-label="DevStash home"
      className="inline-flex items-center gap-2.5 rounded-md font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <LogoMark />
      <span>DevStash</span>
    </Link>
  )
}
