import { cn } from "@/lib/utils"

interface LogoMarkProps {
  className?: string
}

/** The "ds" mark on the brand gradient, shared by the homepage, auth pages and sidebar. */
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
