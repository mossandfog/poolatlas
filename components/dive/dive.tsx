"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { CalendarCheck, ChevronDown, ChevronUp, Shuffle, Sunset, X } from "lucide-react"
import { pools, type Pool } from "@/lib/pool-data"
import { sunAt, sunsetOrder, type Sun } from "@/lib/sun"
import { bookingFor } from "@/lib/booking"
import { BOOKING_REL } from "@/lib/affiliate"
import { DiamondButton } from "@/components/diamond-button"
import { SunLabel, useNow } from "@/components/sun-now"

type Mode = "sunset" | "any"
const KEY = "pa-dive"
const KEEP = 45 * 60000
const display = "font-[family-name:var(--font-display)] tracking-[-0.03em]"

// The light over each photo follows the sun at that pool, so swiping west runs from gold to noon to night
const LIGHT: Record<Sun["phase"], string> = {
  sunset: "from-[oklch(0.17_0.04_48/.92)] via-[oklch(0.35_0.08_55/.22)] to-[oklch(0.78_0.12_70/.14)]",
  day: "from-[oklch(0.18_0.04_230/.9)] via-[oklch(0.25_0.05_230/.15)] to-transparent",
  dawn: "from-[oklch(0.24_0.07_350/.92)] via-[oklch(0.45_0.09_350/.25)] to-[oklch(0.8_0.07_30/.12)]",
  night: "from-[oklch(0.13_0.05_265/.97)] via-[oklch(0.16_0.06_265/.55)] to-[oklch(0.18_0.06_265/.4)]",
}

function shuffled(): number[] {
  const ids = pools.filter((p) => !p.photoPending).map((p) => p.id)
  for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]] }
  return ids
}
const orderFor = (mode: Mode) => (mode === "any" ? shuffled() : sunsetOrder().map((x) => x.pool.id))

export function Dive() {
  const [mode, setMode] = useState<Mode>("sunset")
  const [order, setOrder] = useState<number[]>([])
  const [at, setAt] = useState(0)
  const box = useRef<HTMLDivElement>(null)
  const now = useNow()
  const list = useMemo(() => order.map((id) => pools.find((p) => p.id === id)).filter((p): p is Pool => !!p), [order])

  // Come back from a pool's page and you surface where you left off
  useEffect(() => {
    const want: Mode = new URLSearchParams(location.search).get("go") === "any" ? "any" : "sunset"
    let start = 0
    let ids: number[] | null = null
    try {
      const s = JSON.parse(sessionStorage.getItem(KEY) || "null")
      if (s && s.mode === want && Date.now() - s.t < KEEP && Array.isArray(s.ids) && s.back) { ids = s.ids; start = s.at }
    } catch { /* a fresh dive, then */ }
    setMode(want)
    setOrder(ids ?? orderFor(want))
    setAt(start)
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const el = box.current
      if (el) { el.scrollTo({ top: start * el.clientHeight, behavior: "instant" }); el.focus({ preventScroll: true }) }
    }))
  }, [])

  const save = useCallback((back: boolean) => {
    try { sessionStorage.setItem(KEY, JSON.stringify({ mode, ids: order, at, t: Date.now(), back })) } catch { /* no storage, no problem */ }
  }, [mode, order, at])

  const step = useCallback((d: number) => {
    const el = box.current
    if (!el) return
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    el.scrollTo({ top: (Math.round(el.scrollTop / el.clientHeight) + d) * el.clientHeight, behavior: calm ? "instant" : "smooth" })
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const onControl = (e.target as Element)?.closest?.("a, button")
      const down = e.key === "ArrowDown" || e.key === "PageDown" || (e.key === " " && !onControl)
      const up = e.key === "ArrowUp" || e.key === "PageUp"
      if (down || up) { e.preventDefault(); step(down ? 1 : -1) }
      if (e.key === "Escape") location.href = "/"
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [step])

  const change = (m: Mode) => {
    if (m === mode && m === "sunset") return step(-at)
    setMode(m)
    setOrder(orderFor(m))
    setAt(0)
    box.current?.scrollTo({ top: 0, behavior: "instant" })
    history.replaceState(null, "", m === "any" ? "/dive?go=any" : "/dive")
  }

  const chip = (on: boolean) => `inline-flex h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold backdrop-blur-md transition-colors ${on ? "bg-white text-[oklch(0.22_0.04_230)]" : "bg-black/30 text-white hover:bg-black/50"}`

  return (
    <main className="fixed inset-0 z-[60] bg-[oklch(0.16_0.04_240)] text-white">
      <h1 className="sr-only">Dive in: the world&apos;s best hotel pools, one at a time</h1>
      <div
        ref={box}
        tabIndex={0}
        aria-label="Pools, one per screen"
        onScroll={(e) => { const el = e.currentTarget; const i = Math.round(el.scrollTop / el.clientHeight); if (i !== at) setAt(i) }}
        className="h-full snap-y snap-mandatory overflow-y-auto overscroll-contain outline-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {list.map((pool, i) => (
          <section key={i} aria-label={pool.hotel} className="relative h-full w-full snap-start snap-always overflow-hidden">
            {Math.abs(i - at) <= 2 ? <Slide key={pool.id} pool={pool} sun={now ? sunAt(pool.id, now) : null} current={i === at} eager={i <= at + 1} onLeave={() => save(true)} /> : null}
          </section>
        ))}
        {list.length ? (
          <section className="flex h-full snap-start flex-col items-center justify-center gap-6 px-6 text-center">
            <p className={`${display} max-w-[16ch] text-5xl font-semibold leading-[1.02] text-balance`}>{mode === "sunset" ? "That's once around the world." : "That's all of them."}</p>
            <div className="flex flex-wrap justify-center gap-3">
              <button type="button" onClick={() => change(mode === "sunset" ? "any" : "sunset")} className="rounded-full bg-white px-6 py-3.5 font-semibold text-[oklch(0.22_0.04_230)]">{mode === "sunset" ? "Go again, shuffled" : "Chase the sunset instead"}</button>
              <Link href="/play/cup" className="rounded-full border border-white/40 px-6 py-3.5 font-semibold hover:bg-white/10">Play the Pool Cup</Link>
            </div>
          </section>
        ) : null}
      </div>

      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-3 bg-gradient-to-b from-black/40 to-transparent p-4 pb-12 pt-[max(1rem,env(safe-area-inset-top))] sm:p-6 [&>*]:pointer-events-auto">
        <div className="flex flex-wrap gap-2" role="group" aria-label="What to swim through">
          <button type="button" onClick={() => change("sunset")} aria-pressed={mode === "sunset"} className={chip(mode === "sunset")}><Sunset className="h-4 w-4" aria-hidden="true" />Sunsets</button>
          <button type="button" onClick={() => change("any")} aria-pressed={mode === "any"} className={chip(mode === "any")}><Shuffle className="h-4 w-4" aria-hidden="true" />Surprise me</button>
        </div>
        <Link href="/" aria-label="Back to Pool Atlas" className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-black/30 backdrop-blur-md transition-colors hover:bg-black/50"><X className="h-5 w-5" /></Link>
      </div>

      <div className="absolute right-6 top-1/2 hidden -translate-y-1/2 flex-col gap-2 md:flex">
        <button type="button" onClick={() => step(-1)} disabled={at === 0} aria-label="Previous pool" className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-black/30 backdrop-blur-md transition hover:bg-black/50 disabled:opacity-30"><ChevronUp className="h-6 w-6" /></button>
        <button type="button" onClick={() => step(1)} disabled={at >= list.length} aria-label="Next pool" className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-black/30 backdrop-blur-md transition hover:bg-black/50 disabled:opacity-30"><ChevronDown className="h-6 w-6" /></button>
      </div>
      {at === 0 && list.length ? <p className="pa-nudge pointer-events-none absolute inset-x-0 bottom-3 flex items-center justify-center gap-1.5 text-sm text-white/85 md:hidden"><ChevronUp className="h-4 w-4" aria-hidden="true" />Swipe up</p> : null}
    </main>
  )
}

function Slide({ pool, sun, current, eager, onLeave }: { pool: Pool; sun: Sun | null; current: boolean; eager: boolean; onLeave: () => void }) {
  const booking = bookingFor(pool, "dive")
  return (
    <>
      <div className="pa-drift absolute inset-0 overflow-hidden" data-on={current || undefined}>
        <Image src={pool.image} alt={`${pool.name} at ${pool.hotel}`} width={1800} height={1200} loading={eager ? "eager" : "lazy"} sizes="(orientation: portrait) 85vw, 100vw" />
      </div>
      <div className={`absolute inset-0 bg-gradient-to-t via-50% md:via-45% ${LIGHT[sun?.phase ?? "day"]}`} />
      <div className="absolute inset-x-0 bottom-0 px-5 pb-[max(3.5rem,calc(env(safe-area-inset-bottom)+2.75rem))] sm:px-8 md:pb-12 md:pl-12 md:pr-28">
        <div className="pa-surfaced" data-on={current || undefined}>
          {sun ? <SunLabel sun={sun} className="font-semibold" /> : null}
          <p className={`${display} mt-2 max-w-[15ch] text-[2.75rem] font-semibold leading-[1] text-balance sm:text-6xl lg:text-7xl`}>{pool.hotel}</p>
          <p className="mt-3 text-lg text-white/90">{pool.location.includes(pool.country) ? pool.location : `${pool.location}, ${pool.country}`}. No. {pool.rank} in the world.</p>
          <div className="mt-6 flex items-center gap-2.5">
            <Link href={`/pools/${pool.slug}`} onClick={onLeave} className="inline-flex h-12 items-center rounded-full bg-white px-6 font-semibold text-[oklch(0.22_0.04_230)]">See the pool</Link>
            {booking ? <a href={booking.href} target="_blank" rel={BOOKING_REL} aria-label={`${booking.label} at ${pool.hotel}`} className="inline-flex h-12 items-center gap-2 rounded-full border border-white/50 px-4 font-semibold backdrop-blur-sm hover:bg-white/10"><CalendarCheck className="h-5 w-5" aria-hidden="true" /><span className="max-sm:sr-only">{booking.label}</span></a> : null}
            <DiamondButton poolId={pool.id} className="h-12 w-12 [&_svg]:h-5 [&_svg]:w-5" />
          </div>
          {booking ? <p className="mt-3 text-xs text-white/75">We may earn a commission when you book.</p> : null}
        </div>
      </div>
    </>
  )
}
