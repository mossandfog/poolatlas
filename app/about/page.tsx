import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { FAQSection } from "@/components/faq-section"
import { PoolSign } from "@/components/pool-sign"
import { SubmitPoolLink } from "@/components/submit-pool-link"
import { HomePool } from "@/components/water/home-pool"
import { EDITOR, editorLd } from "@/lib/editor"
import { siteStats } from "@/lib/editorial-calendar"

const title = "About Pool Atlas: We Rank Hotel Swimming Pools"
const description = `It isn't a real job. We checked. How Pool Atlas started in a pool in Mexico, and how we rank ${siteStats.poolCount} hotel pools in ${siteStats.countryCount} countries.`
export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/about" },
  openGraph: { title: "We rank swimming pools.", description, images: [{ url: "/images/share-about.jpg", width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image", title: "We rank swimming pools.", description, images: ["/images/share-about.jpg"] },
}

const wrap = "mx-auto max-w-[86rem] px-4 sm:px-8"
const h2 = "font-[family-name:var(--font-display)] text-4xl sm:text-6xl font-medium leading-[.98] tracking-[-0.04em] text-foreground text-balance"

const NUMBERS = [
  [siteStats.poolCount, "pools, in order"],
  [siteStats.countryCount, "countries"],
  [0, "hotels that paid to be here"],
  [0, "lifeguards"],
] as const

const OUT_OF_HAND = [
  ["First it was a list.", "Reasonable. People make lists.", "/#rankings", "The rankings"],
  ["The list wanted a map.", "So we drew the world, and taught it which pools are in season.", "/explore", "The map"],
  ["The map wanted a game.", "Five photos a day, for anyone who enjoys being wrong about geography.", "/play", "Where's This Pool?"],
  ["Nobody could choose.", "So there are five questions that will choose for you.", "/find", "Find Your Pool"],
  ["Then we held a tournament.", "Sixteen pools, one trophy, no prize money.", "/play/cup", "The Pool Cup"],
  ["Then we filled the homepage with water.", "You can throw a swim ring across it. Nobody asked us to do this.", "/", "Go and splash"],
] as const

const CRITERIA = [
  ["Setting and view", "Where the water meets the place. A view of the parking lot will cost you."],
  ["Design and architecture", "Shape, materials, how it was built, and whether somebody cared."],
  ["The swim itself", "Size, temperature, and room to do more than stand there holding a drink."],
  ["Service and atmosphere", "Loungers, shade, crowds and staff. Also towels. Never underestimate towels."],
  ["Reputation over time", "What guests and the travel press keep saying once the opening party is over."],
] as const

export default function AboutPage() {
  return (
    <main className="min-h-screen bg-background">
      <Header />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "AboutPage",
            url: "https://poolatlas.io/about",
            mainEntity: { "@type": "Organization", name: "Pool Atlas", url: "https://poolatlas.io", founder: editorLd },
          }),
        }}
      />

      <div className="pt-16">
        <HomePool deck={<p className="text-sm text-muted-foreground">Look, the water&apos;s lovely.</p>}>
          <h1 data-floor className="pa-pool-title">We rank swimming pools.</h1>
          <p className="pa-pool-line">It isn&apos;t a real job. We checked.</p>
        </HomePool>
      </div>

      <dl className={`${wrap} grid grid-cols-2 gap-x-8 gap-y-10 py-16 sm:py-20 lg:grid-cols-4`}>
        {NUMBERS.map(([n, label]) => (
          <div key={label} className="flex flex-col-reverse justify-end">
            <dt className="mt-2 text-muted-foreground">{label}</dt>
            <dd className="font-[family-name:var(--font-display)] text-7xl font-medium leading-none tracking-[-0.05em] tabular-nums text-foreground sm:text-8xl">{n}</dd>
          </div>
        ))}
      </dl>

      {/* The editor's own words */}
      <section id="editor" className="scroll-mt-20 border-t border-border">
        <div className={`${wrap} grid gap-10 py-16 sm:py-24 lg:grid-cols-[1fr_1.15fr] lg:gap-20`}>
          <h2 className={`${h2} lg:sticky lg:top-28 lg:self-start`}>It started in a pool in Mexico.</h2>
          <div>
            <div className="max-w-[62ch] space-y-5 text-lg leading-relaxed text-foreground/90">
              <p className="font-[family-name:var(--font-display)] text-2xl leading-snug text-foreground sm:text-[1.75rem]">
                I was standing chest deep in a pool in Mexico, with the water at the exact temperature of the air and
                nothing between me and the horizon but a line of palms. I remember thinking two things at once. First,
                this is about as good as it gets. Second, is it, though?
              </p>
              <p>
                Somewhere out there was a pool carved into a desert cliff. Another hanging off a rooftop over Tokyo.
                Another sitting on a reef in the middle of the ocean. I wanted to see them all, or at least know where
                they were. So I started a list. That list became Pool Atlas!
              </p>
              <p>
                I&apos;ve spent my career as a designer, and I still look at a pool the way I&apos;d look at a building or a
                chair. Where it sits, how it was made, what it feels like to actually swim in it. Those are the things we
                rank on here. Nobody pays to be on the list, and we recheck seasons, closures and facts through the year
                so you aren&apos;t planning a trip around a pool that&apos;s drained for the winter.
              </p>
              <p>
                If you&apos;ve been chest deep in one that belongs here,{" "}
                <a href="mailto:hello@poolatlas.io" className="text-primary underline underline-offset-2">tell me</a>. Some of
                the best pools on this list came from readers who couldn&apos;t stop talking about one.
              </p>
            </div>
            <p className="mt-8 font-[family-name:var(--font-display)] text-xl text-foreground">{EDITOR.name}</p>
            <p className="text-sm text-muted-foreground">
              {EDITOR.role}, Pool Atlas ·{" "}
              <a href={EDITOR.site} className="underline-offset-2 hover:text-primary hover:underline" rel="me">benvanderveen.com</a>
            </p>
          </div>
        </div>
      </section>

      <section className="bg-secondary/40">
        <div className={`${wrap} py-16 sm:py-24`}>
          <h2 className={h2}>It got out of hand.</h2>
          <ol className="pa-surface mt-10 grid border-t border-border sm:grid-cols-2 sm:gap-x-12 lg:grid-cols-3">
            {OUT_OF_HAND.map(([what, why, href, label]) => (
              <li key={href} className="flex flex-col border-b border-border py-7">
                <h3 className="font-[family-name:var(--font-display)] text-2xl font-semibold leading-tight tracking-[-0.025em] text-foreground">{what}</h3>
                <p className="mb-4 mt-2 max-w-[38ch] text-muted-foreground">{why}</p>
                <Link href={href} className="mt-auto inline-flex w-fit items-center gap-1.5 py-1 font-semibold text-primary underline-offset-4 hover:underline">{label} <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="how-we-rank" className="scroll-mt-20">
        <div className={`${wrap} grid gap-10 py-16 sm:py-24 lg:grid-cols-[1fr_1.15fr] lg:gap-20`}>
          <div className="lg:sticky lg:top-28 lg:self-start">
            <h2 className={h2}>How we rank, with a straight face</h2>
            <p className="mt-5 max-w-[46ch] text-lg text-muted-foreground">
              The jokes stop here for a minute. Our editors judge every pool on the same five things, then check the listing against the hotel&apos;s own site, Travel + Leisure, Condé Nast Traveler, Forbes Travel Guide and guest reviews.
            </p>
            <Link href="/blog/what-makes-world-class-hotel-pool" className="mt-5 inline-flex items-center gap-1.5 py-1 font-semibold text-primary underline-offset-4 hover:underline">What makes a world-class pool <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
          </div>
          <dl className="divide-y divide-border border-y border-border">
            {CRITERIA.map(([what, how]) => (
              <div key={what} className="py-6">
                <dt className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-[-0.025em] text-foreground">{what}</dt>
                <dd className="mt-1.5 max-w-[56ch] text-lg text-muted-foreground">{how}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="bg-secondary/40">
        <div className={`${wrap} py-16 sm:py-24`}>
          <h2 className={h2}>House rules</h2>
          <div className="pa-surface mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <PoolSign as="h3" title="No cutting the line.">Rankings aren&apos;t for sale, at any price. Ads and paid pieces are labeled.</PoolSign>
            <PoolSign as="h3" title="No dry dives.">We track closures and seasons, so you don&apos;t arrive in a swimsuit at an empty hole.</PoolSign>
            <PoolSign as="h3" title="No running.">The good ones will still be there. Most have been there for years.</PoolSign>
            <PoolSign as="h3" title="Splashing encouraged.">Think we got one wrong? <a href="mailto:hello@poolatlas.io?subject=You%20got%20one%20wrong">Say so</a>. We change our minds.</PoolSign>
          </div>
        </div>
      </section>

      <FAQSection />

      <section>
        <div className={`${wrap} py-16 sm:py-24`}>
          <h2 className={h2}>Seen a better one?</h2>
          <p className="mt-5 max-w-[52ch] text-lg text-muted-foreground">
            Of course you have. <SubmitPoolLink className="font-semibold text-primary underline underline-offset-4">Submit the pool</SubmitPoolLink>, or write to{" "}
            <a href="mailto:hello@poolatlas.io" className="font-semibold text-primary underline underline-offset-4">hello@poolatlas.io</a>. Hotels and brands can start with <Link href="/advertise" className="font-semibold text-primary underline underline-offset-4">working with us</Link>.
          </p>
        </div>
      </section>

      <Footer />
    </main>
  )
}
