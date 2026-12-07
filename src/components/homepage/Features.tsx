import { Container } from "./Container"
import { Reveal } from "./Reveal"
import { SectionHeading } from "./SectionHeading"
import { FEATURES, typeColorVar } from "./content"

export function Features() {
  return (
    <section id="features" className="scroll-mt-16 py-18 md:py-24">
      <Container>
        <Reveal>
          <SectionHeading
            eyebrow="Features"
            title="Everything you reach for, in one place"
            subtitle="Each kind of knowledge gets a home built for it, and all of it is one search away."
          />
        </Reveal>
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ title, description, icon: Icon, color }) => (
            <Reveal key={title}>
              <article
                style={{ "--c": typeColorVar(color) } as React.CSSProperties}
                className="h-full rounded-[10px] border border-t-3 border-border border-t-(--c) bg-card p-6 transition-[translate,border-color,box-shadow] duration-200 hover:-translate-y-0.75 hover:border-(--c)/45 hover:border-t-(--c) hover:shadow-[0_14px_36px_color-mix(in_srgb,var(--c)_12%,transparent)] sm:p-7"
              >
                <div className="mb-4.5 grid size-10.5 place-items-center rounded-[10px] bg-(--c)/15 text-(--c)">
                  <Icon className="size-5.5" strokeWidth={1.8} aria-hidden />
                </div>
                <h3 className="text-lg font-semibold tracking-tight">{title}</h3>
                <p className="mt-2 text-[15px] text-muted-foreground">{description}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  )
}
