import { Sparkles } from "lucide-react"
import { Checklist } from "./Checklist"
import { Container } from "./Container"
import { Reveal } from "./Reveal"
import { SectionSubtitle } from "./SectionHeading"
import { AI_FEATURES, AI_TAGS } from "./content"

export function AiSection() {
  return (
    <section className="border-y border-border bg-linear-180 from-type-prompt/5 to-transparent to-70% py-18 md:py-24">
      <Container className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-14">
        <Reveal>
          <span className="mb-4.5 inline-flex items-center gap-1.5 rounded-full border border-type-prompt/50 bg-type-prompt/15 px-3 py-1 text-[13px] font-medium text-violet-300">
            <Sparkles className="size-3.5" aria-hidden />
            Pro Feature
          </span>
          <h2 className="text-[clamp(28px,4vw,40px)] leading-tight font-semibold tracking-tight">
            Let AI do the organizing
          </h2>
          <SectionSubtitle>
            Spend your time writing code, not filing it. DevStash&apos;s AI reads what you save and
            does the busywork.
          </SectionSubtitle>
          <Checklist items={AI_FEATURES} className="mt-7" />
        </Reveal>
        <Reveal>
          <EditorMockup />
        </Reveal>
      </Container>
    </section>
  )
}

const kw = "text-type-prompt"
const fn = "text-type-snippet"
const str = "text-type-link"
const num = "text-type-command"
const ty = "text-type-note"

/** The example snippet, one entry per line. */
const CODE_LINES: React.ReactNode[] = [
  <>
    <span className={kw}>import</span> {"{ useEffect, useState }"} <span className={kw}>from</span>{" "}
    <span className={str}>&quot;react&quot;</span>
  </>,
  "",
  <>
    <span className={kw}>export function</span> <span className={fn}>useDebounce</span>&lt;
    <span className={ty}>T</span>&gt;(value: <span className={ty}>T</span>, delay ={" "}
    <span className={num}>300</span>) {"{"}
  </>,
  <>
    {"  "}
    <span className={kw}>const</span> [debounced, setDebounced] = <span className={fn}>useState</span>
    (value)
  </>,
  <>
    {"  "}
    <span className={fn}>useEffect</span>(() =&gt; {"{"}
  </>,
  <>
    {"    "}
    <span className={kw}>const</span> id = <span className={fn}>setTimeout</span>(() =&gt;{" "}
    <span className={fn}>setDebounced</span>(value), delay)
  </>,
  <>
    {"    "}
    <span className={kw}>return</span> () =&gt; <span className={fn}>clearTimeout</span>(id)
  </>,
  "  }, [value, delay])",
  <>
    {"  "}
    <span className={kw}>return</span> debounced
  </>,
  "}",
]

function EditorMockup() {
  return (
    <div
      role="img"
      aria-label="Example: AI-generated tags for a saved snippet"
      className="overflow-hidden rounded-xl border border-white/18 bg-card shadow-[0_24px_60px_rgb(0_0_0/0.5)]"
    >
      <div className="flex items-center gap-1.75 border-b border-border bg-muted px-3.5 py-2.75">
        <span className="size-2.75 rounded-full bg-red-500" />
        <span className="size-2.75 rounded-full bg-yellow-500" />
        <span className="size-2.75 rounded-full bg-green-500" />
        <span className="ml-2.5 font-mono text-xs text-muted-foreground">useDebounce.ts</span>
      </div>
      <pre className="overflow-x-auto py-4.5 pr-4.5 pl-2 font-mono text-[13px] leading-[1.7] text-neutral-300">
        <code>
          {CODE_LINES.map((line, i) => (
            <div key={i}>
              <span className="inline-block w-[2.5em] pr-[1em] text-right text-neutral-600 select-none">
                {i + 1}
              </span>
              {line}
            </div>
          ))}
        </code>
      </pre>
      <div className="border-t border-border px-4.5 pt-4 pb-5">
        <p className="mb-3 flex items-center gap-1.5 text-[13px] font-medium text-violet-300">
          <Sparkles className="size-3.5" aria-hidden />
          AI Generated Tags
        </p>
        <div className="flex flex-wrap gap-2">
          {AI_TAGS.map((tag, i) => (
            <span
              key={tag}
              style={{ "--delay": `${500 + i * 200}ms` } as React.CSSProperties}
              className="rounded-full border border-type-prompt/45 bg-type-prompt/12 px-2.5 py-0.75 font-mono text-xs transition-[opacity,scale,translate] duration-350 group-data-[reveal=hidden]/reveal:translate-y-1.5 group-data-[reveal=hidden]/reveal:scale-90 group-data-[reveal=hidden]/reveal:opacity-0 group-data-[reveal=shown]/reveal:delay-(--delay)"
            >
              {tag}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}
