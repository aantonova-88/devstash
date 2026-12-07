import Link from "next/link"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { BillingProvider, BillingSwitch, ProPrice } from "./Billing"
import { Checklist } from "./Checklist"
import { Container } from "./Container"
import { Reveal } from "./Reveal"
import { SectionHeading } from "./SectionHeading"
import { FREE_PLAN_FEATURES, PRO_PLAN_FEATURES } from "./content"

interface PricingProps {
  signedIn: boolean
}

export function Pricing({ signedIn }: PricingProps) {
  const ctaHref = signedIn ? "/dashboard" : "/register"

  return (
    <section id="pricing" className="scroll-mt-16 py-18 md:py-24">
      <Container>
        <BillingProvider>
          <Reveal>
            <SectionHeading eyebrow="Pricing" title="Start free, upgrade when you need more" />
            <BillingSwitch />
          </Reveal>
          <div className="mt-10 grid justify-center gap-6 md:grid-cols-[repeat(2,minmax(0,380px))]">
            <Reveal>
              <PlanCard
                name="Free"
                price={
                  <>
                    <p className="mt-4 flex items-baseline gap-1">
                      <span className="text-[44px] font-bold tracking-tighter">$0</span>
                      <span className="text-muted-foreground">/forever</span>
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">For trying DevStash out</p>
                  </>
                }
                features={FREE_PLAN_FEATURES}
                cta={{ href: ctaHref, label: "Get Started", variant: "outline" }}
              />
            </Reveal>
            <Reveal>
              <PlanCard
                name="Pro"
                featured
                price={<ProPrice />}
                features={PRO_PLAN_FEATURES}
                cta={{ href: ctaHref, label: "Go Pro", variant: "default" }}
              />
            </Reveal>
          </div>
        </BillingProvider>
      </Container>
    </section>
  )
}

interface PlanCardProps {
  name: string
  price: React.ReactNode
  features: readonly string[]
  cta: { href: string; label: string; variant: "default" | "outline" }
  featured?: boolean
}

function PlanCard({ name, price, features, cta, featured }: PlanCardProps) {
  return (
    <article
      className={cn(
        "relative flex h-full flex-col rounded-[14px] border bg-card p-6 sm:p-8",
        featured
          ? "border-type-prompt/70 shadow-[0_0_0_1px_rgb(139_92_246/0.4),0_24px_60px_rgb(139_92_246/0.18)]"
          : "border-border"
      )}
    >
      {featured && (
        <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-linear-90 from-type-snippet to-type-prompt px-3 py-0.75 text-xs font-semibold whitespace-nowrap text-white">
          Most Popular
        </span>
      )}
      <h3 className="text-xl font-semibold tracking-tight">{name}</h3>
      {price}
      <Checklist items={features} className="mt-7 mb-8 flex-1 content-start text-[15px]" />
      <Link
        href={cta.href}
        className={buttonVariants({ variant: cta.variant, className: "h-9 w-full" })}
      >
        {cta.label}
      </Link>
    </article>
  )
}
