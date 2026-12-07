import Link from "next/link"
import { buttonVariants } from "@/components/ui/button"
import { Container } from "./Container"
import { Reveal } from "./Reveal"
import { SectionHeading } from "./SectionHeading"

export function Cta() {
  return (
    <section className="py-18 md:py-24">
      <Container>
        <Reveal className="mx-auto max-w-190 rounded-[20px] border border-border bg-card bg-[radial-gradient(circle_at_50%_0%,rgb(139_92_246/0.22),transparent_70%)] px-8 py-16 text-center">
          <SectionHeading
            title="Ready to Organize Your Knowledge?"
            subtitle="Bring your snippets, prompts and commands home. It takes a minute to start."
            className="mb-7"
          />
          <Link href="/register" className={buttonVariants({ className: "h-11 px-5.5 text-[15px]" })}>
            Get Started Free
          </Link>
        </Reveal>
      </Container>
    </section>
  )
}
