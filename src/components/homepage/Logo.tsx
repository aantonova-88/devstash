import Link from "next/link"
import { cn } from "@/lib/utils"

interface LogoMarkProps {
  className?: string
}

/** The "ds" mark on the brand gradient. */
export function LogoMark({ className }: LogoMarkProps) {
  return (
    <span
      className={cn(
        "grid size-7.5 shrink-0 place-items-center rounded-lg bg-linear-135 from-type-snippet to-type-prompt font-mono text-[13px] font-bold text-white",
        className
      )}
    >
      ds
    </span>
  )
}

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
