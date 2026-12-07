import { cn } from "@/lib/utils"

interface SectionHeadingProps {
  eyebrow?: string
  title: string
  subtitle?: React.ReactNode
  className?: string
}

export function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <p className="mb-3 font-mono text-[13px] tracking-[0.08em] text-muted-foreground uppercase">
      {children}
    </p>
  )
}

export function SectionSubtitle({ children }: { children: React.ReactNode }) {
  return <p className="mt-3.5 text-[17px] text-muted-foreground">{children}</p>
}

export function SectionHeading({ eyebrow, title, subtitle, className }: SectionHeadingProps) {
  return (
    <div className={cn("mx-auto mb-12 max-w-160 text-center", className)}>
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      <h2 className="text-[clamp(28px,4vw,40px)] leading-tight font-semibold tracking-tight">
        {title}
      </h2>
      {subtitle && <SectionSubtitle>{subtitle}</SectionSubtitle>}
    </div>
  )
}
