import type { Metadata } from "next"
import { Header } from "@/components/header"
import { Hero } from "@/components/hero"
import { GoldenHour } from "@/components/golden-hour"
import { FeaturedPool } from "@/components/featured-pool"
import { TrendingPools } from "@/components/trending-pools"
import { PlayBand } from "@/components/play-band"
import { Top100List } from "@/components/top-100-list"
import { TravelGuides } from "@/components/travel-guides"
import { Newsletter } from "@/components/newsletter"
import { Footer } from "@/components/footer"
import { DepthMarker } from "@/components/water/depth-marker"
import { CookieConsent } from "@/components/cookie-consent"
import { AdBanner } from "@/components/ad-unit"
import { getCurrentEdition } from "@/lib/editorial-calendar"

export const metadata: Metadata = { alternates: { canonical: "/" } }

// Re-render hourly so the monthly cover and picks flip on their own without a deploy
export const revalidate = 3600

// The homepage does eight things: the cover, the sunset happening right now, the Pool of the Month, this month's picks,
// the daily game and Find Your Pool, the rankings, The Deep End and the newsletter. Everything else lives on /explore.
export default function Home() {
  const edition = getCurrentEdition()

  return (
    <main className="min-h-screen bg-background">
      <Header />

      <div className="pt-16">
        <Hero edition={edition} />
      </div>

      <GoldenHour />

      <FeaturedPool edition={edition} />

      <TrendingPools edition={edition} />

      <PlayBand />

      <Top100List />

      <AdBanner className="py-10" />

      <TravelGuides />

      <Newsletter />

      <Footer />

      <DepthMarker />

      <CookieConsent />
    </main>
  )
}
