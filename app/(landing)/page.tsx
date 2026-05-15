import { LandingNavbar } from '@/components/landing-navbar'
import { LandingHero } from '@/components/landing-hero'
import { LandingQuote } from '@/components/landing-quote'
import { LandingWhy } from '@/components/landing-why'
import { LandingFeatures } from '@/components/landing-features'
import { LandingSocialProof } from '@/components/landing-social-proof'
import { LandingPricing } from '@/components/landing-pricing'
import { LandingCta } from '@/components/landing-cta'
import { LandingFooter } from '@/components/landing-footer'

/** Web pública getblox.io — solo componentes landing; sin admin ni blox-app. */
export default function LandingHome() {
  return (
    <div className="min-h-screen bg-background">
      <LandingNavbar />
      <main className="mt-[110px]">
        <LandingHero />
        <LandingSocialProof />
        <LandingQuote />
        <LandingWhy />
        <LandingFeatures />
        <LandingPricing />
        <LandingCta />
      </main>
      <LandingFooter />
    </div>
  )
}
