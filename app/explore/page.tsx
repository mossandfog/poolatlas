import type { Metadata } from "next"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { Atlas } from "@/components/atlas/atlas"
import { PoolStyles } from "@/components/pool-styles"
import { PopularDestinations } from "@/components/popular-destinations"
import { RecordHolders } from "@/components/record-holders"
import { ComparePools } from "@/components/compare-pools"
import { CookieConsent } from "@/components/cookie-consent"
import { getCurrentEdition, siteStats } from "@/lib/editorial-calendar"

export const revalidate = 3600

export const metadata: Metadata = {
  title: "World Map of the Best Hotel Pools, Month by Month | Pool Atlas",
  description:
    "Every pool in our rankings on one world map. Pick a month to see where to swim, find the pools nearest you, and compare any two side by side.",
  alternates: { canonical: "/explore" },
}

const sections = [
  { id: "map", label: "Map" },
  { id: "categories", label: "By style" },
  { id: "destinations", label: "By destination" },
  { id: "records", label: "Record holders" },
  { id: "compare", label: "Compare two pools" },
]

export default function ExplorePage() {
  const edition = getCurrentEdition()

  return (
    <main className="min-h-screen bg-background">
      <Header />

      <div className="pt-16">
        <section className="pt-12 pb-10 md:pt-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
            <div>
              <h1 className="font-[family-name:var(--font-display)] text-4xl md:text-6xl font-semibold tracking-[-0.035em] leading-[1.02] text-foreground">
                The atlas
              </h1>
              <p className="mt-4 text-lg text-muted-foreground max-w-xl leading-relaxed">
                All {siteStats.poolCount} pools in {siteStats.countryCount} countries. Press play and watch the swimming season move around the world. It&apos;s oddly soothing!
              </p>
            </div>
            <nav aria-label="On this page" className="flex flex-wrap gap-2">
              {sections.map((s) => (
                <a key={s.id} href={`#${s.id}`} className="rounded-full border border-border px-4 py-2 text-sm text-foreground hover:border-foreground/40 hover:bg-secondary transition-colors">
                  {s.label}
                </a>
              ))}
            </nav>
          </div>
        </section>

        <Atlas initialMonth={edition.month + 1} year={edition.year} />
        <PoolStyles />
        <PopularDestinations />
        <RecordHolders />
        <ComparePools />
      </div>

      <Footer />
      <CookieConsent />
    </main>
  )
}
