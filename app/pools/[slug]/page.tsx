import { notFound } from "next/navigation"
import Image from "next/image"
import Link from "next/link"
import type { Metadata } from "next"
import {
  MapPin, Star, Award, ExternalLink,
  ArrowLeft, ArrowRight, ChevronRight, CalendarCheck, Moon
} from "lucide-react"
import { bestTimeLabel, isInSeason, isClosed, closureFor, reopeningStay, monthName } from "@/lib/seasons"
import { pools } from "@/lib/pool-data"
import { similarPools } from "@/lib/pool-tags"
import { destinations } from "@/lib/destinations"
import { PoolSign } from "@/components/pool-sign"
import { EditedBy } from "@/components/edited-by"
import { getStaysMapSrc, BOOKING_REL } from "@/lib/affiliate"
import { bookingFor } from "@/lib/booking"
import { SwimCalendar } from "@/components/swim-calendar"
import { PoolPass } from "@/components/pool-pass"
import { poolCoordinates } from "@/lib/pool-coordinates"
import { StaysMap } from "@/components/stays-map"
import { GettingThere } from "@/components/getting-there"
import { windowSeatGuidesForPool } from "@/lib/window-seat"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { Button } from "@/components/ui/button"
import { NewsletterInline } from "@/components/newsletter-inline"
import { PoolDreamListButton } from "@/components/pool-dream-list-button"
import { PoolCard } from "@/components/pool-card"
import { PoolShareButton } from "@/components/pool-share-button"
import { Splash } from "@/components/splash"
import { DiamondButton } from "@/components/diamond-button"
import { SunNow } from "@/components/sun-now"

interface Props {
  params: Promise<{ slug: string }>
}

// Re-render daily so "In season now" and seasonal-closure notices follow the calendar
export const revalidate = 86400

export async function generateStaticParams() {
  return pools.map((pool) => ({ slug: pool.slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const pool = pools.find((p) => p.slug === slug)
  if (!pool) return {}
  return {
    title: `${pool.name} at ${pool.hotel} | Pool Atlas`,
    description: pool.description,
    alternates: { canonical: `/pools/${pool.slug}` },
    openGraph: {
      title: `${pool.name} at ${pool.hotel}`,
      description: pool.description,
      images: [{ url: pool.image }],
    },
  }
}

export default async function PoolPage({ params }: Props) {
  const { slug } = await params
  const pool = pools.find((p) => p.slug === slug)
  if (!pool) notFound()

  const similar = similarPools(pool, pools)
  const [above, below] = [pools.find((p) => p.rank === pool.rank - 1), pools.find((p) => p.rank === pool.rank + 1)]

  const bestTime = bestTimeLabel(pool)
  const inSeason = isInSeason(pool)
  // Closed for the season: point the booking buttons at the reopening month instead
  const reopening = reopeningStay(pool)
  // Closed with no reopening date (a renovation): no booking buttons, just the hotel's own site
  const shutNoDate = !reopening && isClosed(pool) ? closureFor(pool) : undefined
  const closure = reopening ? closureFor(pool) : shutNoDate
  // Out of season but open: the buttons open on the pool's next best month ("Check June dates")
  const cta = bookingFor(pool, "pool_cta")
  const mobileCta = bookingFor(pool, "pool_mobile_bar")
  const bookingUrl = cta?.href ?? pool.websiteUrl
  const mobileBookingUrl = mobileCta?.href ?? pool.websiteUrl
  const ctaLabel = cta && cta.kind === "season" ? cta.label : null
  const reopenName = reopening ? monthName(reopening.month) : null
  // Hedge projected dates, and name the year for anything past the coming season
  const reopenPhrase = reopening
    ? `${reopening.tentative ? "is expected to reopen" : "reopens"} in ${reopenName} ${reopening.year}`
    : shutNoDate
      ? "hasn't announced a reopening date yet"
      : null
  const coords = poolCoordinates[pool.id]

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "LodgingBusiness",
    name: pool.hotel,
    description: pool.description,
    address: {
      "@type": "PostalAddress",
      addressLocality: pool.location,
      addressCountry: pool.country,
    },
    // No aggregateRating: our score is an editors' score, not ratings we collected,
    // and Google only allows ratings a site gathers itself.
    url: pool.websiteUrl,
  }
  // Home > destination guide (when one covers this pool) or Explore > this pool
  const guide = destinations.find((d) => d.match(pool))
  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Pool Atlas", item: "https://poolatlas.io" },
      guide
        ? { "@type": "ListItem", position: 2, name: guide.name, item: `https://poolatlas.io/destinations/${guide.slug}` }
        : { "@type": "ListItem", position: 2, name: "Explore", item: "https://poolatlas.io/explore" },
      { "@type": "ListItem", position: 3, name: pool.hotel, item: `https://poolatlas.io/pools/${pool.slug}` },
    ],
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />
      <Header />

      <main className="min-h-screen bg-background pt-16">
        {/* Cover: the photo, clean, with the name on it. "Make a splash" clears even the name. */}
        <div className="group/cover relative h-[74svh] min-h-[460px] max-h-[860px] w-full overflow-hidden bg-muted">
          <Image
            data-pool-cover
            src={pool.image}
            alt={`${pool.name} at ${pool.hotel}`}
            fill
            sizes="100vw"
            className="object-cover"
            priority
          />
          {pool.photoPending ? null : <Splash />}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 via-40% to-transparent to-65% transition-opacity duration-700 group-data-[splash]/cover:opacity-0" />

          <div className="absolute inset-x-4 top-4 flex items-start justify-between sm:inset-x-8 sm:top-6">
            <Link href="/#rankings" aria-label="Back to the rankings" className="inline-flex h-11 items-center gap-2 rounded-full bg-background/90 px-4 text-sm font-semibold text-foreground transition-colors hover:bg-background max-sm:w-11 max-sm:justify-center max-sm:px-0">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span className="max-sm:hidden">Rankings</span>
            </Link>
            <DiamondButton poolId={pool.id} className="h-11 w-11" />
          </div>

          <div className="pointer-events-none absolute inset-x-0 bottom-0 pb-7 text-white transition-opacity duration-700 group-data-[splash]/cover:opacity-0 sm:pb-10">
            <div className="mx-auto max-w-6xl px-4 sm:px-8">
              <p className="font-semibold">No. {pool.rank} in the world</p>
              <h1 className="mt-3 max-w-[16ch] font-[family-name:var(--font-display)] text-[2.75rem] font-bold leading-[1] tracking-[-0.03em] text-balance sm:text-6xl lg:text-7xl">
                {pool.name}
              </h1>
              <p className="mt-3 text-lg text-white/90 sm:text-xl">{pool.hotel}, {pool.location}{pool.location.includes(pool.country) ? "" : `, ${pool.country}`}</p>
            </div>
          </div>
        </div>

        {/* Four facts, once */}
        <div className="border-b border-border bg-card">
          <dl className="mx-auto grid max-w-6xl grid-cols-2 gap-x-6 gap-y-5 px-4 py-6 sm:px-8 lg:grid-cols-[auto_auto_auto_auto] lg:justify-between">
            <div>
              <dt className="text-sm text-muted-foreground">Our score</dt>
              <dd className="mt-1 font-semibold text-foreground"><Link href="/about#how-we-rank" className="inline-flex items-center gap-1.5 underline-offset-4 hover:underline"><Star className="h-4 w-4 fill-accent text-accent" aria-hidden="true" />{pool.rating.toFixed(1)} out of 10</Link></dd>
            </div>
            {bestTime ? (
              <div>
                <dt className="text-sm text-muted-foreground">Best months</dt>
                <dd className="mt-1 font-semibold text-foreground">{bestTime}{inSeason ? <span className="block text-sm text-chart-3 sm:ml-2 sm:inline">In season now</span> : null}</dd>
              </div>
            ) : null}
            <div>
              <dt className="text-sm text-muted-foreground">Kids</dt>
              <dd className="mt-1 font-semibold text-foreground">{pool.kids === "yes" ? "Welcome" : pool.kids === "adults" ? "Adults preferred" : "Ask the hotel"}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">Right now</dt>
              <dd className="mt-1 font-semibold text-foreground"><SunNow poolId={pool.id} /></dd>
            </div>
          </dl>
        </div>

        {/* Main content */}
        <div className="max-w-6xl mx-auto px-4 sm:px-8 py-12 md:py-16">
          <div className="grid lg:grid-cols-[minmax(0,1fr)_20rem] gap-10 lg:gap-16">

            {/* Left: editorial content */}
            <div className="space-y-12 min-w-0">

              {/* Closed for the season (phones and tablets; the sidebar shows it on desktop) */}
              {closure && reopenPhrase ? (
                <p className="lg:hidden flex items-start gap-2 rounded-2xl border border-border bg-secondary/60 p-4 text-sm leading-relaxed text-foreground">
                  <Moon className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <span><span className="font-semibold">{closure.label}.</span> {pool.hotel} {reopenPhrase}{shutNoDate ? "." : ", and you can already look at rooms for then."}</span>
                </p>
              ) : null}

              {/* Book (phones and tablets; the sidebar handles desktop) */}
              {shutNoDate ? null : <a
                href={mobileBookingUrl}
                target="_blank"
                rel={BOOKING_REL}
                className="lg:hidden flex items-center gap-3 rounded-2xl bg-primary p-4 text-primary-foreground shadow-sm active:opacity-90"
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">{reopenName ? "Plan ahead" : "Swim here yourself"}</span>
                  <span className="block text-xs opacity-85 truncate">Rooms at {pool.hotel}</span>
                </span>
                <span className="inline-flex shrink-0 items-center gap-2 rounded-full bg-background px-4 py-2 text-sm font-semibold text-foreground">
                  <CalendarCheck className="w-4 h-4 text-primary" aria-hidden="true" />
                  {reopenName ? `Book for ${reopenName}` : ctaLabel ?? "Check dates"}
                </span>
              </a>}

              {/* The story, with what it's known for and who says so */}
              <div>
                <h2 className="sr-only">About this pool</h2>
                <p className="font-[family-name:var(--font-display)] text-2xl leading-[1.4] text-foreground text-pretty md:text-[1.7rem]">
                  {pool.description}
                </p>
                <dl className="mt-7 space-y-2.5 text-foreground">
                  {pool.features.length ? <div className="sm:flex sm:gap-4"><dt className="w-28 shrink-0 text-muted-foreground">Known for</dt><dd>{pool.features.join(", ")}</dd></div> : null}
                  {pool.awards?.length ? <div className="sm:flex sm:gap-4"><dt className="w-28 shrink-0 text-muted-foreground">Recognition</dt><dd>{pool.awards.join(", ")}</dd></div> : null}
                  {pool.sources.length ? <div className="sm:flex sm:gap-4"><dt className="w-28 shrink-0 text-muted-foreground">Featured in</dt><dd>{pool.sources.join(", ")}</dd></div> : null}
                </dl>
                <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm">
                  <Link href={`/explore?pool=${pool.id}#map`} className="inline-flex items-center gap-1.5 font-medium text-foreground hover:text-primary"><MapPin className="h-4 w-4 text-primary" aria-hidden="true" />See it on the map</Link>
                  <PoolShareButton
                    title={`${pool.name} at ${pool.hotel}, No. ${pool.rank} | Pool Atlas`}
                    url={`https://poolatlas.io/pools/${pool.slug}`}
                  />
                  <EditedBy className="text-muted-foreground" />
                </div>
              </div>

              {/* Pool Pass: the quickest yes, with dates already filled in */}
              <PoolPass pool={pool} placement="pool_pass" />

              {/* When to swim: every month is a door to rooms for that month */}
              <SwimCalendar pool={pool} />

              {/* Getting there, from The Window Seat */}
              <GettingThere guides={windowSeatGuidesForPool(pool)} placement="pa_pool" />

              {/* Places to stay nearby */}
              {coords && (
                <StaysMap
                  id="stay-nearby"
                  src={getStaysMapSrc(coords, { placement: "pool_nearby_map", tag: `pool_${pool.slug}`, venue: pool.hotel })}
                  title={`Where to stay near ${pool.hotel}`}
                  intro={`Book ${pool.hotel} itself, or compare other stays around ${pool.location} on the map. Handy when the dream pool is booked up, or a base nearby suits the trip better.`}
                />
              )}
            </div>

            {/* Right: sticky sidebar */}
            <div className="space-y-5">
              <div className="sticky top-24 space-y-8">

                {/* CTA: booking first (it can earn), the hotel's own site second */}
                <div className="space-y-3">
                  <p className="font-[family-name:var(--font-display)] text-2xl font-semibold leading-tight text-foreground max-lg:hidden">Swim here</p>
                  {closure && reopenPhrase ? (
                    <p className="max-lg:hidden flex items-start gap-2 rounded-xl border border-border bg-secondary/60 p-3 text-sm leading-relaxed text-foreground">
                      <Moon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                      <span><span className="font-semibold">{closure.label}.</span> {pool.hotel} {reopenPhrase}.</span>
                    </p>
                  ) : null}
                  {shutNoDate ? null : (
                    <a href={bookingUrl} target="_blank" rel={BOOKING_REL} className="block max-lg:hidden">
                      <Button className="w-full rounded-full gap-2" size="lg">
                        <CalendarCheck className="w-4 h-4" />
                        {reopenName ? `Book for ${reopenName}` : ctaLabel ?? <>Check dates &amp; rates</>}
                      </Button>
                    </a>
                  )}
                  <a href={pool.websiteUrl} target="_blank" rel="noopener noreferrer" className="block">
                    <Button variant={shutNoDate ? "default" : "outline"} className="w-full rounded-full gap-2" size="lg">
                      <ExternalLink className="w-4 h-4" />
                      Visit official website
                    </Button>
                  </a>
                  <PoolDreamListButton poolId={pool.id} />
                  <p className="text-xs leading-snug text-muted-foreground text-center px-2">
                    We may earn a commission when you book, at no cost to you.{coords ? <> <a href="#stay-nearby" className="underline underline-offset-2 hover:text-foreground">See stays nearby</a></> : null}
                  </p>
                </div>

                {/* Newsletter */}
                <NewsletterInline compact />

                {/* Back link */}
                <Link
                  href="/#rankings"
                  className="flex items-center justify-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors py-2"
                >
                  <ArrowLeft className="w-4 h-4" />
                  View all {pools.length} ranked pools
                </Link>
              </div>
            </div>
          </div>

          {/* Pools that feel like this one, then the neighbors in the rankings */}
          <div className="mt-16 pt-12 border-t border-border">
            <h2 className="font-[family-name:var(--font-display)] text-2xl md:text-3xl font-semibold tracking-[-0.02em] text-foreground">
              If you like this pool
            </h2>
            <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 gap-4 sm:gap-6 max-sm:[&>*:last-child]:hidden">
              {similar.map((p) => (
                <PoolCard key={p.id} pool={p} sizes="(min-width: 1024px) 320px, 45vw" />
              ))}
            </div>
            <nav aria-label="Nearby in the rankings" className="mt-14 grid gap-3 sm:grid-cols-2 sm:gap-4">
              {[above, below].map((p, i) => p ? (
                <Link key={p.id} href={`/pools/${p.slug}`} data-pool-photo className="group relative block h-44 overflow-hidden rounded-2xl bg-muted sm:h-56">
                  <Image src={p.image} alt="" fill sizes="(min-width: 640px) 560px, 100vw" className="object-cover transition-transform duration-[900ms] ease-out group-hover:scale-[1.04]" />
                  <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-black/10" />
                  <span className={`absolute inset-x-5 bottom-5 text-white ${i ? "sm:text-right" : ""}`}>
                    <span className={`flex items-center gap-1.5 text-sm font-semibold ${i ? "sm:justify-end" : ""}`}>{i ? null : <ArrowLeft className="h-4 w-4" aria-hidden="true" />}No. {p.rank}{i ? <ArrowRight className="h-4 w-4" aria-hidden="true" /> : null}</span>
                    <span className="mt-1 block font-[family-name:var(--font-display)] text-2xl font-semibold leading-tight text-balance">{p.hotel}</span>
                  </span>
                </Link>
              ) : null)}
            </nav>
            <PoolSign title={pool.rank === 1 ? "Overrated?" : pool.rank <= 25 ? "Too high?" : "Robbed?"} className="mx-auto mt-10 max-w-md text-center">
              No. {pool.rank} is our opinion, and we&apos;re open to arguments. <a href={`mailto:hello@poolatlas.io?subject=${encodeURIComponent(`About No. ${pool.rank}, ${pool.hotel}`)}`}>Make your case</a>.
            </PoolSign>
          </div>
        </div>

        {/* For the hotel's own team. Last on the page: readers come first. */}
        <div className="max-w-6xl mx-auto px-4 sm:px-8 pb-16">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 p-4 sm:p-5 bg-primary/5 border border-primary/20 rounded-2xl">
            <div className="w-9 h-9 rounded-xl bg-primary/15 flex items-center justify-center shrink-0">
              <Award className="w-5 h-5 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-foreground">Are you the {pool.hotel.replace(/^the\s+/i, "")} team?</p>
              <p className="text-xs text-muted-foreground mt-0.5">Claim your official Pool Atlas badge and embed it on your website or press kit.</p>
            </div>
            <Link href={`/for-hotels/${pool.slug}`} className="shrink-0 w-full sm:w-auto">
              <Button variant="outline" size="sm" className="rounded-full gap-2 w-full sm:w-auto border-primary/30 text-primary hover:bg-primary/10">
                Claim your badge
                <ChevronRight className="w-3.5 h-3.5" />
              </Button>
            </Link>
          </div>
        </div>

      </main>

      <Footer />
    </>
  )
}
