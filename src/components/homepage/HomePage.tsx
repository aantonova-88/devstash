import { AiSection } from "./AiSection"
import { Cta } from "./Cta"
import { Features } from "./Features"
import { Hero } from "./Hero"
import { HomeFooter } from "./HomeFooter"
import { HomeNav } from "./HomeNav"
import { Pricing } from "./Pricing"

interface HomePageProps {
  signedIn: boolean
}

export function HomePage({ signedIn }: HomePageProps) {
  return (
    <div data-homepage className="min-h-full leading-relaxed">
      <HomeNav />
      <main>
        <Hero />
        <Features />
        <AiSection />
        <Pricing signedIn={signedIn} />
        <Cta />
      </main>
      <HomeFooter signedIn={signedIn} />
    </div>
  )
}
