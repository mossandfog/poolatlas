import type { Metadata } from "next"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { Newsletter } from "@/components/newsletter"
import { CookieConsent } from "@/components/cookie-consent"
import { Cup } from "@/components/play/cup"

const title = "The Pool Cup: 16 Hotel Pools, One Winner | Pool Atlas"
const description = "Two hotel pools at a time, pick the one you'd rather be in. Fifteen choices later, you have a champion. Then send the same sixteen to a friend."

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/play/cup" },
  openGraph: { title: "The Pool Cup", description, images: [{ url: "/images/share-cup.jpg", width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image", title: "The Pool Cup", description, images: ["/images/share-cup.jpg"] },
}

export default function CupPage() {
  return (
    <main className="min-h-screen bg-background">
      <Header />
      <div className="pt-16">
        <div className="mx-auto max-w-7xl px-4 pb-16 pt-5 sm:px-6 md:pt-10 lg:px-8">
          <Cup />
        </div>
        <Newsletter />
      </div>
      <Footer />
      <CookieConsent />
    </main>
  )
}
