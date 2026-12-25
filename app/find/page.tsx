import type { Metadata } from "next"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { CookieConsent } from "@/components/cookie-consent"
import { Finder } from "@/components/find/finder"
import { siteStats } from "@/lib/editorial-calendar"

const description = `Answer five quick questions and get matched with three of the world's best hotel pools, picked from the ${siteStats.poolCount} we rank, in season for your dates.`

export const metadata: Metadata = {
  title: "Find Your Pool: Which Hotel Pool Should You Swim In? | Pool Atlas",
  description,
  alternates: { canonical: "/find" },
  openGraph: { title: "Find your pool", description, images: [{ url: "/images/share-find.jpg", width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image", title: "Find your pool", description, images: ["/images/share-find.jpg"] },
}

export default function FindPage() {
  return (
    <main className="min-h-screen bg-background">
      <Header />
      <div className="pt-16">
        <div className="mx-auto max-w-6xl px-4 pb-20 pt-10 sm:px-6 md:pt-14 lg:px-8">
          <h1 className="font-[family-name:var(--font-display)] text-4xl font-semibold leading-[1.02] tracking-[-0.035em] text-foreground md:text-5xl">Find your pool</h1>
          <p className="mb-8 mt-2 max-w-2xl text-muted-foreground md:text-lg">Five taps, three matches, out of {siteStats.poolCount} pools.</p>
          <Finder />
        </div>
      </div>
      <Footer />
      <CookieConsent />
    </main>
  )
}
