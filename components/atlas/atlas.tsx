"use client"

// The atlas: every ranked pool on one map, a year you can scrub through, and the month's list below.
// Replaced three separate Explore sections (region tiles, near me, the month picker) in December 2026.

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { CalendarCheck, LocateFixed, Loader2, Pause, Play, Star, Sun, X } from "lucide-react"
import { pools } from "@/lib/pool-data"
import { poolCoordinates, calculateDistance, formatDistance } from "@/lib/pool-coordinates"
import { bestTimeLabel, isInSeason, monthName, swimmableNow } from "@/lib/seasons"
import { bookingFor, bookingForMonth } from "@/lib/booking"
import { BOOKING_REL } from "@/lib/affiliate"
import { isDaylight, nightPath } from "@/lib/map-projection"
import { PoolCard } from "@/components/pool-card"
import { DiamondButton } from "@/components/diamond-button"
import { MapCanvas, type MapHandle } from "@/components/atlas/map-canvas"

const SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
const FIRST = 8

export function Atlas({ initialMonth, year }: { initialMonth: number; year: number }) {
  const [month, setMonth] = useState(initialMonth)
  const [playing, setPlaying] = useState(false)
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [showAll, setShowAll] = useState(false)
  const [you, setYou] = useState<{ lat: number; lng: number } | null>(null)
  const [locating, setLocating] = useState<"idle" | "busy" | "failed">("idle")
  const [sun, setSun] = useState<{ shade: string; count: number } | null>(null)
  const map = useRef<MapHandle>(null)

  const yearFor = month < initialMonth ? year + 1 : year
  const list = useMemo(() => swimmableNow(pools, month), [month])
  const shown = showAll ? list : list.slice(0, FIRST)
  const pins = useMemo(
    () =>
      pools.map((p) => ({
        id: p.id,
        ...poolCoordinates[p.id],
        label: `No. ${p.rank}, ${p.name} at ${p.hotel}, ${p.country}`,
        dim: !isInSeason(p, month),
      })),
    [month],
  )
  const selected = pools.find((p) => p.id === selectedId) ?? null
  const link = selected ? (month === initialMonth ? bookingFor(selected, "map_card") : bookingForMonth(selected, month, "map_card") ?? bookingFor(selected, "map_card")) : null

  const nearest = useMemo(() => {
    if (!you) return []
    return pools
      .map((pool) => ({ pool, km: calculateDistance(you.lat, you.lng, poolCoordinates[pool.id].lat, poolCoordinates[pool.id].lng) }))
      .sort((a, b) => a.km - b.km)
      .slice(0, 5)
  }, [you])

  // Which pools have the sun on them this minute
  useEffect(() => {
    const tick = () => {
      const now = new Date()
      setSun({ shade: nightPath(now), count: pools.filter((p) => isDaylight(poolCoordinates[p.id].lat, poolCoordinates[p.id].lng, now)).length })
    }
    tick()
    const t = setInterval(tick, 60000)
    return () => clearInterval(t)
  }, [])

  // Links from pool pages open the map on that pool: /explore?pool=5#map
  useEffect(() => {
    const id = Number(new URLSearchParams(location.search).get("pool"))
    if (!id || !poolCoordinates[id]) return
    setSelectedId(id)
    const t = setTimeout(() => map.current?.flyTo([poolCoordinates[id]], { maxScale: 5 }), 700)
    return () => clearTimeout(t)
  }, [])

  // Play the year: one month a beat, all the way round, then stop where it started
  useEffect(() => {
    if (!playing) return
    const t = setInterval(() => {
      setMonth((m) => {
        const next = m === 12 ? 1 : m + 1
        if (next === initialMonth) setPlaying(false)
        return next
      })
    }, 1100)
    return () => clearInterval(t)
  }, [playing, initialMonth])

  const pick = useCallback((m: number) => {
    setPlaying(false)
    setMonth(m)
    setShowAll(false)
  }, [])

  const findMe = () => {
    if (!navigator.geolocation) return setLocating("failed")
    setLocating("busy")
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const here = { lat: coords.latitude, lng: coords.longitude }
        setYou(here)
        setLocating("idle")
        const close = pools
          .map((p) => ({ ...poolCoordinates[p.id], km: calculateDistance(here.lat, here.lng, poolCoordinates[p.id].lat, poolCoordinates[p.id].lng) }))
          .sort((a, b) => a.km - b.km)
          .slice(0, 5)
        map.current?.flyTo([here, ...close], { maxScale: 20 })
      },
      () => setLocating("failed"),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    )
  }

  return (
    <section id="map" className="scroll-mt-20 pb-16 md:pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
          <div>
            <h2 className="font-[family-name:var(--font-display)] text-3xl md:text-4xl font-semibold tracking-[-0.025em] text-foreground">
              Where to swim in {monthName(month)}
            </h2>
            <p className="mt-2 text-muted-foreground" aria-live={playing ? "off" : "polite"}>
              {list.length} outdoor pools are at their best in {monthName(month)} {yearFor}. The small dots are waiting for their season.
            </p>
          </div>
          <button
            type="button"
            onClick={findMe}
            disabled={locating === "busy"}
            className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm font-medium text-foreground hover:border-foreground/40 hover:bg-secondary transition-colors"
          >
            {locating === "busy" ? <Loader2 className="h-4 w-4 animate-spin" /> : <LocateFixed className="h-4 w-4 text-primary" />}
            Pools near me
          </button>
        </div>
        {locating === "failed" ? (
          <p className="mt-3 text-sm text-muted-foreground" role="status">We couldn&apos;t get your location. Check that your browser allows it, or drag the map to your part of the world.</p>
        ) : null}

        {/* The year */}
        <div id="seasonal" className="scroll-mt-24 mt-6 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? "Pause the year" : "Play the year"}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-foreground text-background hover:bg-foreground/85 transition-colors"
          >
            {playing ? <Pause className="h-4 w-4" /> : <Play className="ml-0.5 h-4 w-4" />}
          </button>
          <div role="group" aria-label="Choose a month" className="grid min-w-0 flex-1 grid-cols-6 gap-1 sm:grid-cols-12">
            {SHORT.map((label, i) => {
              const m = i + 1
              const active = m === month
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => pick(m)}
                  aria-pressed={active}
                  aria-label={m === initialMonth ? `${monthName(m)}, this month` : monthName(m)}
                  className={`relative rounded-full py-2 text-sm font-medium transition-colors ${active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-secondary hover:text-foreground"}`}
                >
                  {label}
                  {m === initialMonth ? <span aria-hidden="true" className={`absolute bottom-0.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full ${active ? "bg-primary-foreground" : "bg-primary"}`} /> : null}
                </button>
              )
            })}
          </div>
        </div>

        {/* The map */}
        <div className="relative mt-4">
          <MapCanvas
            ref={map}
            label="World map of the ranked pools. The same pools are listed below."
            pins={pins}
            markers={you ? [{ key: "you", ...you, kind: "you" }] : []}
            shade={sun?.shade}
            selectedId={selectedId}
            onPin={(id) => setSelectedId((cur) => (cur === id ? null : id))}
            className="aspect-[4/3] sm:aspect-[16/9] lg:aspect-[1000/514] rounded-2xl border border-border"
          />

          {selected ? (
            <aside className="mt-3 rounded-2xl border border-border bg-card p-3 shadow-lg sm:absolute sm:bottom-4 sm:left-4 sm:mt-0 sm:w-[23rem]" aria-label={`${selected.name} at ${selected.hotel}`}>
              <div data-pool-card className="flex gap-3">
                <Link href={`/pools/${selected.slug}`} data-pool-photo className="relative h-28 w-24 shrink-0 overflow-hidden rounded-xl bg-muted">
                  <Image src={selected.image} alt="" fill sizes="96px" className="object-cover" />
                </Link>
                <div className="min-w-0 flex-1 pr-7">
                  <p className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                    <span className="text-primary">No. {selected.rank}</span>
                    <span className="inline-flex items-center gap-1"><Star className="h-3 w-3 fill-accent text-accent" aria-hidden="true" />{selected.rating.toFixed(1)}</span>
                  </p>
                  <Link href={`/pools/${selected.slug}`} className="mt-0.5 block font-[family-name:var(--font-display)] text-lg font-semibold leading-tight text-foreground line-clamp-2 hover:text-primary">{selected.name}</Link>
                  <p className="mt-0.5 text-sm text-muted-foreground line-clamp-2">{selected.hotel}, {selected.country}</p>
                  <p className="mt-1 text-xs text-muted-foreground">Best: {bestTimeLabel(selected)}</p>
                </div>
              </div>
              <div className="mt-3 flex items-center gap-2">
                {link ? (
                  <a href={link.href} target="_blank" rel={BOOKING_REL} className="inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90">
                    <CalendarCheck className="h-4 w-4" aria-hidden="true" />{link.label}
                  </a>
                ) : null}
                <Link href={`/pools/${selected.slug}`} className="inline-flex items-center justify-center whitespace-nowrap rounded-full border border-border px-4 py-2 text-sm font-semibold text-foreground hover:bg-secondary">See the pool</Link>
                <DiamondButton poolId={selected.id} />
              </div>
              <button type="button" onClick={() => setSelectedId(null)} aria-label="Close" className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full text-muted-foreground hover:bg-secondary max-sm:hidden"><X className="h-4 w-4" /></button>
            </aside>
          ) : null}
        </div>

        <p className="mt-3 flex items-start gap-2 text-sm text-muted-foreground min-h-10 sm:min-h-5">
          {sun ? (
            <>
              <Sun className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
              <span>Right now the sun is up over {sun.count} of our {pools.length} pools. The shaded part of the map is in the dark.</span>
            </>
          ) : null}
        </p>

        {/* Near you */}
        {nearest.length ? (
          <div className="mt-8 rounded-2xl border border-border bg-card p-5" role="status">
            <h3 className="font-[family-name:var(--font-display)] text-xl font-semibold text-foreground">Closest to you</h3>
            <ol className="mt-3 divide-y divide-border">
              {nearest.map(({ pool, km }) => (
                <li key={pool.id}>
                  <Link href={`/pools/${pool.slug}`} data-pool-card className="group flex items-center gap-4 py-3">
                    <span data-pool-photo className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-muted"><Image src={pool.image} alt="" fill sizes="56px" className="object-cover" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-[family-name:var(--font-display)] font-semibold text-foreground group-hover:text-primary">{pool.name}</span>
                      <span className="block truncate text-sm text-muted-foreground">{pool.hotel}, {pool.location}</span>
                    </span>
                    <span className="shrink-0 text-sm font-semibold tabular-nums text-foreground">{formatDistance(km)}</span>
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        ) : null}

        {/* The month's list */}
        <h3 className="mt-12 font-[family-name:var(--font-display)] text-2xl font-semibold tracking-[-0.02em] text-foreground">Ranked for {monthName(month)}</h3>
        <div className="mt-6 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-8 sm:gap-x-6">
          {shown.map((pool) => (
            <PoolCard key={pool.id} pool={pool} sizes="(min-width: 1024px) 22vw, (min-width: 768px) 30vw, 45vw" booking="season_month" month={month} />
          ))}
        </div>
        {list.length > FIRST && !showAll ? (
          <div className="mt-8 text-center">
            <button type="button" onClick={() => setShowAll(true)} className="rounded-full border border-border px-5 py-2.5 text-sm font-medium text-foreground hover:border-foreground/40 hover:bg-secondary transition-colors">
              Show all {list.length} for {monthName(month)}
            </button>
          </div>
        ) : null}
      </div>
    </section>
  )
}
