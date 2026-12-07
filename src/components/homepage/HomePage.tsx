import { AiSection } from "./AiSection"
import { Cta } from "./Cta"
import { Features } from "./Features"
import { Hero } from "./Hero"
import { HomeFooter } from "./HomeFooter"
import { HomeNav } from "./HomeNav"
import { Pricing } from "./Pricing"

export function HomePage() {
  return (
    <div data-homepage className="min-h-full leading-relaxed">
      <HomeNav />
      <main>
        <Hero />
        <Features />
        <AiSection />
        <Pricing />
        <Cta />
      </main>
      <HomeFooter />
    </div>
  )
}
