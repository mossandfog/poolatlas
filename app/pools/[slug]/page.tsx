import { notFound } from "next/navigation"
import Image from "next/image"
import Link from "next/link"
import type { Metadata } from "next"
import {
  MapPin, Star, Award, Users, Baby, ExternalLink,
  ArrowLeft, CheckCircle2, Waves, ChevronRight, CalendarCheck, CalendarDays, Moon
} from "lucide-react"
import { bestTimeLabel, isInSeason, isClosed, closureFor, reopeningStay, monthName } from "@/lib/seasons"
import { pools } from "@/lib/pool-data"
import { destinations } from "@/lib/destinations"
import { EditedBy } from "@/components/edited-by"
import { editorLd } from "@/lib/editor"
import { getStaysMapSrc, BOOKING_REL } from "@/lib/affiliate"
import { bookingFor } from "@/lib/booking"
import { SwimCalendar } from "@/components/swim-calendar"
import { PoolPass } from "@/components/pool-pass"
import { snippet } from "@/lib/seo"
import { poolCoordinates } from "@/lib/pool-coordinates"
import { StaysMap } from "@/components/stays-map"
import { GettingThere } from "@/components/getting-there"
import { windowSeatGuidesForPool } from "@/lib/window-seat"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { NewsletterInline } from "@/components/newsletter-inline"
import { PoolDreamListButton } from "@/components/pool-dream-list-button"
import { PoolShareButton } from "@/components/pool-share-button"

interface Props {
  params: Promise<{ slug: string }>
}

// Re-render daily so "In season now" and seasonal-closure notices follow the calendar
export const revalidate = 86400

export async function generateStaticParams() {
  return pools.map((pool) => ({ slug: pool.slug }))
}

// Hotel first, because that is how people search ("Marina Bay Sands pool")
function poolTitle(pool: { hotel: string; name: string }): string {
  const base = `${pool.hotel}: ${pool.name}`
  return base.length <= 50 ? `${base} | Pool Atlas` : base
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const pool = pools.find((p) => p.slug === slug)
  if (!pool) return {}
  const description = snippet(pool.description)
  return {
    title: poolTitle(pool),
    description,
    alternates: { canonical: `/pools/${pool.slug}` },
    openGraph: {
      type: "website",
      url: `/pools/${pool.slug}`,
      siteName: "Pool Atlas",
      title: `${pool.hotel}: ${pool.name}, ranked No. ${pool.rank}`,
      description,
      images: [{ url: pool.image }],
    },
  }
}

export default async function PoolPage({ params }: Props) {
  const { slug } = await params
  const pool = pools.find((p) => p.slug === slug)
  if (!pool) notFound()

  const nearbyPools = pools
    .filter((p) => p.region === pool.region && p.id !== pool.id)
    .slice(0, 3)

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

  const pageUrl = `https://poolatlas.io/pools/${pool.slug}`
  const imageUrl = `https://poolatlas.io${pool.image}`
  // The rating is our editors' score, so it is marked up as an editorial review, never as reader reviews
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "LodgingBusiness",
    "@id": `${pageUrl}#hotel`,
    name: pool.hotel,
    description: pool.description,
    image: imageUrl,
    address: {
      "@type": "PostalAddress",
      addressLocality: pool.location,
      addressCountry: pool.country,
    },
    // No aggregateRating: our score is an editors' score, not ratings we collected,
    // and Google only allows ratings a site gathers itself.
    ...(coords ? { geo: { "@type": "GeoCoordinates", latitude: coords.lat, longitude: coords.lng } } : {}),
    url: pool.websiteUrl,
    review: {
      "@type": "Review",
      name: `${pool.name} at ${pool.hotel}`,
      url: pageUrl,
      author: editorLd,
      publisher: { "@type": "Organization", name: "Pool Atlas", url: "https://poolatlas.io" },
      reviewRating: { "@type": "Rating", ratingValue: pool.rating, bestRating: 10, worstRating: 0 },
      reviewBody: pool.description,
    },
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
        {/* Hero */}
        <div className="relative h-[55vh] min-h-[400px] w-full overflow-hidden">
          <Image
            data-pool-cover
            src={pool.image}
            alt={`${pool.name} at ${pool.hotel}`}
            fill
            sizes="100vw"
            className="object-cover"
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/50 to-transparent" />

          {/* Back link */}
          <div className="absolute top-6 left-4 sm:left-8">
            <Link
              href="/#rankings"
              className="inline-flex items-center gap-2 px-4 py-2 bg-background/80 backdrop-blur-sm rounded-full text-sm font-medium text-foreground hover:bg-background transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Rankings
            </Link>
          </div>

          {/* Rank badge */}
          <div className="absolute top-6 right-4 sm:right-8">
            <div className="w-14 h-14 rounded-full bg-primary flex items-center justify-center shadow-lg">
              <span className="text-primary-foreground font-bold text-xl">#{pool.rank}</span>
            </div>
          </div>

          {/* Title overlay */}
          <div className="absolute bottom-0 left-0 right-0 px-4 sm:px-8 pb-8">
            <div className="max-w-5xl mx-auto">
              {pool.awards && pool.awards.length > 0 && (
                <div className="inline-flex items-center gap-1.5 bg-accent text-accent-foreground rounded-full px-3 py-1.5 text-sm font-semibold mb-3 shadow">
                  <Award className="w-4 h-4" />
                  {pool.awards[0]}
                </div>
              )}
              <h1 className="font-[family-name:var(--font-display)] text-3xl sm:text-4xl md:text-5xl font-bold text-foreground mb-1">
                {pool.name}
              </h1>
              <p className="text-lg text-primary font-semibold">{pool.hotel}</p>
            </div>
          </div>
        </div>

        {/* Hotel claim banner */}
        <div className="max-w-5xl mx-auto px-4 sm:px-8 pt-8">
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

        {/* Main content */}
        <div className="max-w-5xl mx-auto px-4 sm:px-8 py-12">
          <div className="grid lg:grid-cols-3 gap-10">

            {/* Left: editorial content */}
            <div className="lg:col-span-2 space-y-10 min-w-0">

              {/* Location + quick stats */}
              <div className="flex flex-wrap items-center gap-4 pb-6 border-b border-border">
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <MapPin className="w-4 h-4 text-primary" />
                  <span>{pool.location}, {pool.country}</span>
                  <span className="mx-1 text-border">·</span>
                  <span className="px-2 py-0.5 bg-secondary rounded-full text-xs font-medium">{pool.region}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Star className="w-4 h-4 fill-accent text-accent" />
                  <span className="font-bold text-foreground">{pool.rating}</span>
                  <span className="text-muted-foreground text-sm">/ 10</span>
                </div>
                {pool.kidFriendly ? (
                  <div className="flex items-center gap-1.5 text-sm font-medium text-chart-3">
                    <Baby className="w-4 h-4" />
                    Family friendly
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                    <Users className="w-4 h-4" />
                    Adults preferred
                  </div>
                )}
                {bestTime ? (
                  <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                    <CalendarDays className="w-4 h-4" />
                    <span>Best: {bestTime}</span>
                    {inSeason ? (
                      <span className="ml-1 rounded-full bg-chart-3/15 px-2 py-0.5 text-xs font-semibold text-chart-3">In season now</span>
                    ) : null}
                  </div>
                ) : null}
              </div>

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

              {/* About */}
              <div>
                <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-foreground mb-4">
                  About This Pool
                </h2>
                <p className="text-foreground/80 leading-relaxed text-base">
                  {pool.description}
                </p>
              </div>

              {/* Pool Pass: the quickest yes, with dates already filled in */}
              <PoolPass pool={pool} placement="pool_pass" />

              {/* When to swim: every month is a door to rooms for that month */}
              <SwimCalendar pool={pool} />

              {/* Features */}
              <div>
                <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-foreground mb-4">
                  Pool Features
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {pool.features.map((feature) => (
                    <div
                      key={feature}
                      className="flex items-center gap-2 px-3 py-2.5 bg-primary/10 rounded-xl text-sm font-medium text-foreground"
                    >
                      <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                      {feature}
                    </div>
                  ))}
                </div>
              </div>

              {/* Awards */}
              {pool.awards && pool.awards.length > 0 && (
                <div>
                  <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-foreground mb-4">
                    Awards & Recognition
                  </h2>
                  <div className="space-y-2.5">
                    {pool.awards.map((award) => (
                      <div
                        key={award}
                        className="flex items-center gap-3 px-4 py-3 bg-accent/10 rounded-xl border border-accent/20"
                      >
                        <div className="w-8 h-8 rounded-full bg-accent/20 flex items-center justify-center shrink-0">
                          <Award className="w-4 h-4 text-accent-foreground" />
                        </div>
                        <span className="text-sm font-medium text-foreground">{award}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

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

              {/* Sources + Share */}
              <div className="pt-2 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                    As featured in
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {pool.sources.map((source) => (
                      <Badge key={source} variant="secondary" className="rounded-full text-xs px-3 py-1">
                        {source}
                      </Badge>
                    ))}
                  </div>
                </div>
                <PoolShareButton
                  title={`${pool.name} at ${pool.hotel}, Ranked #${pool.rank} | Pool Atlas`}
                  url={`https://poolatlas.io/pools/${pool.slug}`}
                />
              </div>
            </div>

            {/* Right: sticky sidebar */}
            <div className="space-y-5">
              <div className="sticky top-24 space-y-5">

                {/* Rating card */}
                <div className="bg-card rounded-2xl border border-border p-6 text-center shadow-sm">
                  <div className="w-16 h-16 rounded-full bg-primary flex items-center justify-center mx-auto mb-4 shadow">
                    <span className="text-primary-foreground font-bold text-2xl">#{pool.rank}</span>
                  </div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Global Ranking</p>
                  <div className="flex items-center justify-center gap-2 mb-1">
                    <Star className="w-5 h-5 fill-accent text-accent" />
                    <span className="text-3xl font-bold text-foreground">{pool.rating}</span>
                    <span className="text-muted-foreground">/ 10</span>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Pool Atlas editors&apos; score
                  </p>
                  <EditedBy className="block mt-1 text-xs text-muted-foreground" />
                </div>

                {/* Quick facts */}
                <div className="bg-card rounded-2xl border border-border p-5 space-y-3">
                  <h3 className="font-semibold text-foreground text-sm">Quick Facts</h3>
                  <div className="space-y-2.5 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Hotel</span>
                      <span className="font-medium text-foreground text-right max-w-[160px]">{pool.hotel}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Location</span>
                      <span className="font-medium text-foreground">{pool.location}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Country</span>
                      <span className="font-medium text-foreground">{pool.country}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Region</span>
                      <span className="font-medium text-foreground">{pool.region}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Family friendly</span>
                      <span className="font-medium text-foreground">{pool.kidFriendly ? "Yes" : "Adults preferred"}</span>
                    </div>
                    {bestTime ? (
                      <div className="flex items-start justify-between gap-4">
                        <span className="text-muted-foreground shrink-0">Best time</span>
                        <span className="font-medium text-foreground text-right">{bestTime}</span>
                      </div>
                    ) : null}
                  </div>
                </div>

                {/* CTA: booking first (it can earn), the hotel's own site second */}
                <div className="space-y-3">
                  {closure && reopenPhrase ? (
                    <p className="flex items-start gap-2 rounded-xl border border-border bg-secondary/60 p-3 text-xs leading-relaxed text-foreground">
                      <Moon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                      <span><span className="font-semibold">{closure.label}.</span> {pool.hotel} {reopenPhrase}.</span>
                    </p>
                  ) : null}
                  {shutNoDate ? null : (
                    <a href={bookingUrl} target="_blank" rel={BOOKING_REL} className="block">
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
                  <p className="text-[11px] leading-snug text-muted-foreground text-center px-2">
                    We may earn a commission when you book, at no cost to you.{coords ? <> <a href="#stay-nearby" className="underline underline-offset-2 hover:text-foreground">See stays nearby</a></> : null}
                  </p>
                </div>

                {/* Newsletter */}
                <NewsletterInline />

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

          {/* Nearby pools */}
          {nearbyPools.length > 0 && (
            <div className="mt-16 pt-12 border-t border-border">
              <div className="flex items-center justify-between mb-8">
                <div>
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-primary/10 rounded-full mb-3">
                    <Waves className="w-4 h-4 text-primary" />
                    <span className="text-sm font-semibold text-primary">More from {pool.region}</span>
                  </div>
                  <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold text-foreground">
                    You Might Also Love
                  </h2>
                </div>
                <Link
                  href="/#rankings"
                  className="hidden sm:flex items-center gap-1 text-sm text-primary hover:text-primary/80 font-medium"
                >
                  See all rankings <ChevronRight className="w-4 h-4" />
                </Link>
              </div>

              <div className="pa-surface grid sm:grid-cols-3 gap-5">
                {nearbyPools.map((nearby) => (
                  <Link key={nearby.id} href={`/pools/${nearby.slug}`}>
                    <div className="group bg-card rounded-2xl border border-border hover:border-primary/50 hover:shadow-lg transition-all duration-300 overflow-hidden">
                      <div data-pool-photo className="relative aspect-[4/3] overflow-hidden">
                        <Image
                          src={nearby.image}
                          sizes="(min-width: 640px) 30vw, 100vw"
                          alt={nearby.name}
                          fill
                          className="object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-background/80 to-transparent" />
                        <div className="absolute top-3 left-3 w-9 h-9 rounded-full bg-primary flex items-center justify-center shadow">
                          <span className="text-primary-foreground font-bold text-sm">#{nearby.rank}</span>
                        </div>
                        <div className="absolute bottom-3 left-3 right-3">
                          <p className="font-semibold text-foreground text-sm truncate">{nearby.name}</p>
                          <p className="text-xs text-muted-foreground truncate">{nearby.hotel}</p>
                        </div>
                      </div>
                      <div className="p-3 flex items-center justify-between">
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <MapPin className="w-3 h-3" />
                          {nearby.country}
                        </div>
                        <div className="flex items-center gap-1">
                          <Star className="w-3 h-3 fill-accent text-accent" />
                          <span className="text-xs font-semibold">{nearby.rating}</span>
                        </div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </>
  )
}
