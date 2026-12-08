import Link from "next/link"
import { buttonVariants } from "@/components/ui/button"
import { ChaosIcons } from "./ChaosIcons"
import { Container } from "./Container"
import { MiniDashboard } from "./MiniDashboard"
import { Eyebrow } from "./SectionHeading"

const ENTRANCE =
  "motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-6 motion-safe:duration-700"

export function Hero() {
  return (
    <section className="relative overflow-hidden pt-28 pb-16 sm:pt-34">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-[10%] -top-[20%] h-130 bg-[radial-gradient(closest-side,rgb(139_92_246/0.18),transparent),radial-gradient(closest-side_at_30%_60%,rgb(59_130_246/0.14),transparent)]"
      />
      <Container className="relative">
        <div className={`mx-auto max-w-190 text-center ${ENTRANCE}`}>
          <Eyebrow>Your developer knowledge hub</Eyebrow>
          <h1 className="text-[clamp(38px,6.5vw,64px)] leading-[1.15] font-bold tracking-tight text-balance">
            Stop Losing Your{" "}
            <span className="bg-linear-90 from-type-snippet via-type-prompt via-55% to-type-image bg-clip-text text-transparent sm:whitespace-nowrap">
              Developer Knowledge
            </span>
          </h1>
          <p className="mx-auto mt-5 max-w-150 text-base text-muted-foreground sm:text-lg">
            Snippets in Gists, prompts in old chats, commands in your shell history, links in a
            hundred bookmarks. DevStash brings all of it into one fast, searchable place.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/register" className={buttonVariants({ className: "h-11 px-5.5 text-[15px]" })}>
              Get Started Free
            </Link>
            <a
              href="#features"
              className={buttonVariants({ variant: "outline", className: "h-11 px-5.5 text-[15px]" })}
            >
              See Features
            </a>
          </div>
        </div>

        <div
          className={`mt-16 grid grid-cols-1 items-center gap-4 md:grid-cols-[1fr_auto_1fr] md:gap-6 ${ENTRANCE} motion-safe:delay-150 motion-safe:fill-mode-backwards`}
        >
          <Panel label="Your knowledge today...">
            <ChaosIcons />
          </Panel>
          <div aria-hidden className="justify-self-center text-type-prompt rotate-90 md:rotate-0">
            <svg
              viewBox="0 0 48 24"
              className="h-7 w-14 animate-arrow-pulse drop-shadow-[0_0_10px_rgb(139_92_246/0.6)] motion-reduce:animate-none"
            >
              <path
                d="M2 12h40M32 3l10 9-10 9"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <Panel label="...with DevStash">
            <MiniDashboard />
          </Panel>
        </div>
      </Container>
    </section>
  )
}

function Panel({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <p className="mb-2.5 font-mono text-[13px] text-muted-foreground">{label}</p>
      {children}
    </div>
  )
}
