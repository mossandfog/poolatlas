"use client"

import { useEffect, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { Star, Baby, Award, ChevronDown, ChevronUp, ExternalLink, CalendarCheck, LayoutGrid, List } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { pools, countries, continents, features as allFeatures, type Pool } from "@/lib/pool-data"
import { PoolSign } from "@/components/pool-sign"
import { DiamondButton } from "@/components/diamond-button"
import { RANKINGS_REVIEWED } from "@/lib/editorial-calendar"
import { EditedBy } from "@/components/edited-by"
import { BOOKING_REL } from "@/lib/affiliate"
import { bookingFor } from "@/lib/booking"
import { isInSeason } from "@/lib/seasons"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

// Photos come in bands of five: one large, four small. The list shows a longer first page.
const BAND = 5
const FIRST_PAGE = { photos: 15, list: 25 } as const
type View = keyof typeof FIRST_PAGE
const VIEW_KEY = "pa-rankings-view"

export function Top100List() {
  const [expandedPool, setExpandedPool] = useState<number | null>(null)
  const [view, setView] = useState<View>("photos")
  const [shown, setShown] = useState<number>(FIRST_PAGE.photos)
  const [selectedRegion, setSelectedRegion] = useState("All Regions")
  const [selectedCountry, setSelectedCountry] = useState("All Countries")
  const [kidFriendlyOnly, setKidFriendlyOnly] = useState(false)
  const [selectedFeature, setSelectedFeature] = useState<string | null>(null)

  useEffect(() => {
    try { if (localStorage.getItem(VIEW_KEY) === "list") { setView("list"); setShown(FIRST_PAGE.list) } } catch { /* photos, then */ }
  }, [])
  const changeView = (v: View) => {
    setView(v)
    setShown((n) => Math.max(n, FIRST_PAGE[v]))
    try { localStorage.setItem(VIEW_KEY, v) } catch { /* fine, just for this visit */ }
  }

  const filteredPools = pools.filter((pool) => {
    if (selectedRegion !== "All Regions" && pool.region !== selectedRegion) return false
    if (selectedCountry !== "All Countries" && pool.country !== selectedCountry) return false
    if (kidFriendlyOnly && !pool.kidFriendly) return false
    if (selectedFeature && !pool.features.includes(selectedFeature)) return false
    return true
  })

  const availableCountries = selectedRegion === "All Regions" 
    ? countries 
    : [...new Set(pools.filter(p => p.region === selectedRegion).map(p => p.country))].sort()

  const displayedPools = filteredPools.slice(0, shown)
  const left = filteredPools.length - displayedPools.length
  const filtersOff = filteredPools.length === pools.length

  return (
    <section id="rankings" className="scroll-mt-20 py-20 md:py-28 px-4 sm:px-6 lg:px-8 bg-secondary/40">
      {/* Old links pointed at #top-100; keep them landing here */}
      <span id="top-100" className="block relative -top-20" aria-hidden="true" />
      <div className="max-w-7xl mx-auto">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-[family-name:var(--font-display)] text-3xl md:text-4xl font-semibold tracking-[-0.025em] text-foreground">
              The rankings
            </h2>
            <p className="mt-2 text-muted-foreground max-w-xl">
              Every pool, in order, with no hard feelings. We judge the setting, the design and the swim, then check the travel press and guest reviews. Reviewed {RANKINGS_REVIEWED}. <EditedBy />.
            </p>
          </div>
          <div className="flex items-center gap-6 max-sm:w-full max-sm:justify-between">
            <Link href="/about#how-we-rank" className="text-sm font-medium text-primary hover:underline underline-offset-4">
              How we rank
            </Link>
            <div className="flex shrink-0 rounded-full border border-border bg-card p-1" role="group" aria-label="How to show the rankings">
              {([["photos", LayoutGrid, "Photos"], ["list", List, "List"]] as const).map(([v, Icon, label]) => (
                <button key={v} type="button" aria-pressed={view === v} onClick={() => changeView(v)} className={`inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-semibold transition-colors ${view === v ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"}`}>
                  <Icon className="h-4 w-4" aria-hidden="true" /><span className="max-sm:sr-only">{label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="-mx-4 mb-6 flex items-center gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0 [&>*]:shrink-0">
          <span className="sr-only">Filter the rankings</span>

          <Select value={selectedRegion} onValueChange={(v) => { setSelectedRegion(v); setSelectedCountry("All Countries"); }}>
            <SelectTrigger className="w-[150px] rounded-full">
              <SelectValue placeholder="Region" />
            </SelectTrigger>
            <SelectContent>
              {continents.map((region) => (
                <SelectItem key={region} value={region}>{region}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={selectedCountry} onValueChange={setSelectedCountry}>
            <SelectTrigger className="w-[160px] rounded-full">
              <SelectValue placeholder="Country" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="All Countries">All Countries</SelectItem>
              {availableCountries.map((country) => (
                <SelectItem key={country} value={country}>{country}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={selectedFeature || "all"} onValueChange={(v) => setSelectedFeature(v === "all" ? null : v)}>
            <SelectTrigger className="w-[160px] rounded-full">
              <SelectValue placeholder="Feature" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Features</SelectItem>
              {allFeatures.map((feature) => (
                <SelectItem key={feature} value={feature}>{feature}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button
            variant={kidFriendlyOnly ? "default" : "outline"}
            size="sm"
            className={`rounded-full gap-1.5 ${kidFriendlyOnly ? "shadow-sm" : ""}`}
            onClick={() => setKidFriendlyOnly(!kidFriendlyOnly)}
          >
            <Baby className="w-4 h-4" />
            Good for kids
          </Button>

          <p className="px-2 text-sm text-muted-foreground tabular-nums" aria-live="polite">
            {filteredPools.length} {filteredPools.length === 1 ? "pool" : "pools"}
          </p>
        </div>

        {view === "photos" ? (
          <ol className="pa-surface grid grid-flow-dense grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">
            {displayedPools.map((pool, i) => {
              const band = Math.floor(i / BAND)
              // A band that isn't full stays even, so a short result never leaves holes
              const big = i % BAND === 0 && band * BAND + BAND <= displayedPools.length
              return <RankPhoto key={pool.id} pool={pool} big={big} right={band % 2 === 1} />
            })}
          </ol>
        ) : null}

        {/* List */}
        {view === "list" ? <ol className="pa-surface mx-auto max-w-5xl bg-card rounded-2xl border border-border divide-y divide-border overflow-clip">
          {displayedPools.map((pool) => {
            const link = bookingFor(pool, "home_rankings")
            const inSeason = isInSeason(pool)
            return (
            <li
              key={pool.id}
              data-pool-card
              className={`transition-colors ${expandedPool === pool.id ? 'bg-secondary/40' : ''}`}
            >
              <div
                role="button"
                tabIndex={0}
                aria-expanded={expandedPool === pool.id}
                className="w-full px-3 py-3 sm:px-5 sm:py-4 flex items-center gap-2.5 sm:gap-5 text-left cursor-pointer hover:bg-secondary/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                onClick={() => setExpandedPool(expandedPool === pool.id ? null : pool.id)}
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setExpandedPool(expandedPool === pool.id ? null : pool.id) } }}
              >
                <span
                  className={`w-7 sm:w-12 shrink-0 text-right font-[family-name:var(--font-display)] text-xl sm:text-2xl font-semibold tabular-nums tracking-tight ${
                    pool.rank <= 3 ? 'text-primary' : 'text-foreground/35'
                  }`}
                >
                  {pool.rank}
                </span>

                <div data-pool-photo className="relative w-12 h-12 sm:w-16 sm:h-16 rounded-lg overflow-hidden shrink-0 bg-muted">
                  <Image
                    src={pool.image}
                    alt={pool.name}
                    fill
                    sizes="64px"
                    className="object-cover"
                  />
                </div>

                <div className="flex-grow min-w-0">
                  <Link
                    href={`/pools/${pool.slug}`}
                    onClick={(e) => e.stopPropagation()}
                    className="font-[family-name:var(--font-display)] font-semibold leading-snug text-foreground line-clamp-2 hover:text-primary transition-colors"
                  >
                    {pool.name}
                    {pool.kidFriendly && (
                      <Baby className="inline-block w-3.5 h-3.5 ml-1.5 -mt-0.5 text-chart-3" aria-label="Good for kids" />
                    )}
                  </Link>
                  <p className="text-sm text-muted-foreground truncate">{pool.hotel}</p>
                  <p className="text-xs text-muted-foreground mt-0.5 truncate">
                    {inSeason ? (
                      <span className="mr-1.5 inline-flex items-center gap-1 font-semibold text-chart-3">
                        <span className="h-1.5 w-1.5 rounded-full bg-chart-3" aria-hidden="true" />
                        In season
                        <span className="font-normal text-muted-foreground" aria-hidden="true">·</span>
                      </span>
                    ) : null}
                    {pool.location}, {pool.country}
                  </p>
                </div>

                {link ? (
                  <a
                    href={link.href}
                    target="_blank"
                    rel={BOOKING_REL}
                    onClick={(e) => e.stopPropagation()}
                    title={`${link.label} at ${pool.hotel}`}
                    aria-label={`${link.label} at ${pool.hotel}`}
                    className="shrink-0 inline-flex h-9 w-9 sm:h-auto sm:w-auto items-center justify-center gap-1.5 rounded-full border border-primary/30 text-primary sm:px-3.5 sm:py-1.5 text-sm font-semibold hover:bg-primary hover:text-primary-foreground transition-colors"
                  >
                    <CalendarCheck className="w-4 h-4" aria-hidden="true" />
                    <span className="hidden sm:inline">{link.label}</span>
                  </a>
                ) : null}

                <div className="hidden sm:flex items-center gap-1 shrink-0 tabular-nums">
                  <Star className="w-4 h-4 fill-accent text-accent" aria-hidden="true" />
                  <span className="font-semibold text-foreground">{pool.rating.toFixed(1)}</span>
                </div>

                <div className="shrink-0">
                  {expandedPool === pool.id ? (
                    <ChevronUp className="w-5 h-5 text-muted-foreground" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-muted-foreground" />
                  )}
                </div>
              </div>

              {expandedPool === pool.id && (
                <div className="px-4 sm:pl-[10.75rem] sm:pr-5 pb-5 pt-0">
                  <div className="pt-4 grid sm:grid-cols-2 gap-4">
                    <div>
                      <p className="sm:hidden mb-2 flex items-center gap-1 text-sm tabular-nums">
                        <Star className="w-4 h-4 fill-accent text-accent" aria-hidden="true" />
                        <span className="font-semibold text-foreground">{pool.rating.toFixed(1)}</span>
                        <span className="text-muted-foreground">editors' score</span>
                      </p>
                      <p className="text-sm text-foreground/80 leading-relaxed">
                        {pool.description}
                      </p>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <h4 className="text-sm font-medium text-foreground mb-2">Features</h4>
                        <div className="flex flex-wrap gap-1.5">
                          {pool.features.map((feature) => (
                            <Badge key={feature} variant="secondary" className="text-xs rounded-full">
                              {feature}
                            </Badge>
                          ))}
                        </div>
                      </div>

                      {pool.awards && pool.awards.length > 0 && (
                        <div>
                          <h4 className="text-sm font-medium text-foreground mb-2">Awards</h4>
                          <div className="flex flex-wrap gap-1.5">
                            {pool.awards.map((award) => (
                              <div key={award} className="flex items-center gap-1 bg-accent/20 rounded-full px-2 py-1">
                                <Award className="w-3 h-3 text-accent-foreground" />
                                <span className="text-xs font-medium text-accent-foreground">{award}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      <div>
                        <h4 className="text-sm font-medium text-foreground mb-1">Sources</h4>
                        <p className="text-sm text-muted-foreground">{pool.sources.join(', ')}</p>
                      </div>

                      {/* Links */}
                      <div className="pt-3 border-t border-border space-y-2">
                        {link ? (
                          <a href={link.href} target="_blank" rel={BOOKING_REL} className="block">
                            <Button variant="default" size="sm" className="w-full rounded-full gap-1.5">
                              <CalendarCheck className="w-3.5 h-3.5" />
                              {link.label === "Check dates" ? "Check dates & rates" : link.label}
                            </Button>
                          </a>
                        ) : null}
                        <Link
                          href={`/pools/${pool.slug}`}
                          className="block"
                        >
                          <Button variant="outline" size="sm" className="w-full rounded-full gap-1.5">
                            See the pool
                          </Button>
                        </Link>
                        <a
                          href={pool.websiteUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block"
                        >
                          <Button variant="ghost" size="sm" className="w-full rounded-full gap-1.5 text-muted-foreground">
                            <ExternalLink className="w-3.5 h-3.5" />
                            Visit the hotel
                          </Button>
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </li>
            )
          })}
        </ol> : null}
        <p className="mt-4 text-xs text-muted-foreground">Booking links open with dates in each pool's best season. We may earn a commission when you book, at no cost to you.</p>

        {left > 0 ? (
          <div className="mt-10 flex flex-col items-center gap-6">
            {filtersOff ? (
              <PoolSign title={shown <= 40 ? "No running." : "Still scrolling?"} className="w-full max-w-sm text-center">
                {shown <= 40 ? `${left} more to go, and they aren't going anywhere.` : "We're flattered. Remember to drink some water."}
              </PoolSign>
            ) : null}
            <Button variant="outline" size="lg" className="rounded-full gap-2 px-8" onClick={() => setShown(shown + (view === "photos" ? 20 : 40))}>
              <ChevronDown className="w-4 h-4" />
              Keep going, {left} more
            </Button>
          </div>
        ) : null}

        {left <= 0 && filtersOff ? (
          <PoolSign title="That's the bottom." className="mx-auto mt-10 max-w-sm text-center">
            No. {filteredPools.length} is still one of the best pools on Earth. Tough crowd up top.
          </PoolSign>
        ) : null}

        {filteredPools.length === 0 && (
          <div className="text-center py-12">
            <p className="font-[family-name:var(--font-display)] text-2xl font-semibold text-foreground">Nobody has built that one yet.</p>
            <p className="mt-2 text-muted-foreground">No pool matches all of those filters. Loosen one and try again.</p>
            <Button 
              variant="outline" 
              className="mt-4 rounded-full"
              onClick={() => {
                setSelectedRegion("All Regions")
                setSelectedCountry("All Countries")
                setSelectedFeature(null)
                setKidFriendlyOnly(false)
              }}
            >
              Clear filters
            </Button>
          </div>
        )}
      </div>
    </section>
  )
}

function RankPhoto({ pool, big, right }: { pool: Pool; big: boolean; right: boolean }) {
  const link = big ? bookingFor(pool, "home_rankings") : null
  return (
    <li data-pool-card className={`group relative overflow-hidden rounded-2xl bg-muted ${big ? `col-span-2 aspect-[4/5] sm:aspect-[4/3] lg:row-span-2 lg:aspect-auto ${right ? "lg:col-start-3" : "lg:col-start-1"}` : "aspect-[4/5]"}`}>
      <Link href={`/pools/${pool.slug}`} data-pool-photo className="absolute inset-0 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-ring">
        <Image src={pool.image} alt={`${pool.name} at ${pool.hotel}`} fill sizes={big ? "(min-width: 1280px) 600px, (min-width: 1024px) 50vw, 100vw" : "(min-width: 1280px) 300px, (min-width: 1024px) 25vw, 50vw"} className="object-cover transition-transform duration-[900ms] ease-out group-hover:scale-[1.04]" />
        <span className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 via-55% to-transparent" />
        <span className={`absolute text-white ${big ? "inset-x-5 bottom-5 sm:inset-x-7 sm:bottom-6" : "inset-x-3 bottom-3 sm:inset-x-4 sm:bottom-4"}`}>
          <span className={`block font-[family-name:var(--font-display)] font-semibold leading-none tabular-nums tracking-[-0.03em] ${big ? "text-7xl sm:text-8xl" : "text-4xl sm:text-5xl"}`}>{pool.rank}</span>
          <span className={`mt-1.5 block font-[family-name:var(--font-display)] font-semibold leading-tight text-balance ${big ? "text-2xl sm:text-3xl" : "text-base sm:text-lg"}`}>{pool.hotel}</span>
          <span className={`mt-0.5 block text-white/85 ${big ? "" : "truncate text-sm"}`}>{big ? `${pool.location}, ${pool.country}` : pool.country}</span>
        </span>
      </Link>
      <div className="absolute right-2.5 top-2.5 sm:right-3 sm:top-3"><DiamondButton poolId={pool.id} className={big ? "h-11 w-11" : ""} /></div>
      {link ? (
        <a href={link.href} target="_blank" rel={BOOKING_REL} aria-label={`${link.label} at ${pool.hotel}`} className="absolute bottom-6 right-6 hidden items-center gap-1.5 rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-[oklch(0.24_0.045_230)] xl:inline-flex">
          <CalendarCheck className="h-4 w-4" aria-hidden="true" />{link.label}
        </a>
      ) : null}
    </li>
  )
}
