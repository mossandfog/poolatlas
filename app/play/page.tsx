import type { Metadata } from "next"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { Newsletter } from "@/components/newsletter"
import { CookieConsent } from "@/components/cookie-consent"
import { Game } from "@/components/play/game"
import { CupStrip } from "@/components/play/cup-strip"

const title = "Where's This Pool? A Daily Travel Guessing Game | Pool Atlas"
const description = "Five beautiful hotel pools a day. Look at the photo, drop a pin on the world map, and see how close you got. Free, and new every midnight."

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/play" },
  openGraph: { title: "Where's This Pool?", description, images: [{ url: "/images/share-play.jpg", width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image", title: "Where's This Pool?", description, images: ["/images/share-play.jpg"] },
}

export default function PlayPage() {
  return (
    <main className="min-h-screen bg-background">
      <Header />
      <div className="pt-16">
        <div className="mx-auto max-w-7xl px-4 pb-16 pt-8 sm:px-6 md:pt-12 lg:px-8">
          <h1 className="font-[family-name:var(--font-display)] text-4xl font-semibold leading-[1.02] tracking-[-0.035em] text-foreground md:text-5xl">Where&apos;s this pool?</h1>
          <p className="mt-2 mb-6 max-w-2xl text-muted-foreground md:text-lg">Five hotel pools a day. Drop a pin where you think each one is.</p>
          <Game />
          <CupStrip className="mt-14" />
        </div>
        <Newsletter />
      </div>
      <Footer />
      <CookieConsent />
    </main>
  )
}
