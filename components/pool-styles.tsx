"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { pools, type Pool } from "@/lib/pool-data"
import { tagsFor, type Mood, type View } from "@/lib/pool-tags"
import { honeymoonPoolIds } from "@/lib/honeymoon"
import { PoolCard } from "@/components/pool-card"

const has = (p: Pool, words: string[]) => p.features.some((f) => words.some((w) => f.toLowerCase().includes(w)))
const view = (v: View) => (p: Pool) => tagsFor(p).views.includes(v)
const mood = (m: Mood) => (p: Pool) => tagsFor(p).moods.includes(m)

const STYLES: { id: string; label: string; match: (p: Pool) => boolean; guide?: { href: string; label: string } }[] = [
  { id: "infinity", label: "Infinity edge", match: (p) => has(p, ["infinity"]) || /infinity/i.test(p.name), guide: { href: "/blog/ultimate-guide-to-infinity-pools", label: "The guide to infinity pools" } },
  { id: "rooftop", label: "Rooftop", match: (p) => has(p, ["rooftop"]) || /rooftop/i.test(p.name), guide: { href: "/blog/rooftop-pools-city-views", label: "Rooftop pools with city views" } },
  { id: "plunge", label: "A plunge pool of your own", match: mood("private") },
  { id: "jungle", label: "Jungle", match: view("jungle") },
  { id: "desert", label: "Desert", match: view("desert") },
  { id: "safari", label: "Wildlife", match: view("safari"), guide: { href: "/destinations/safari", label: "Safari lodges with pools" } },
  { id: "lakes", label: "Lakes", match: view("lake") },
  { id: "laps", label: "Proper laps", match: mood("laps") },
  { id: "spa", label: "Spa and thermal", match: mood("spa") },
  { id: "families", label: "Families", match: (p) => p.kids === "yes", guide: { href: "/blog/best-pools-for-families", label: "The best pools for families" } },
  { id: "slides", label: "Waterslides", match: (p) => has(p, ["waterslide"]) },
  { id: "two", label: "For two", match: (p) => honeymoonPoolIds.includes(p.id), guide: { href: "/honeymoon", label: "All the honeymoon pools" } },
]
const FIRST = 8

export function PoolStyles() {
  const [id, setId] = useState("infinity")
  const [all, setAll] = useState(false)
  const style = STYLES.find((s) => s.id === id)!
  const matches = useMemo(() => pools.filter((p) => !p.photoPending && style.match(p)), [style])
  const shown = all ? matches : matches.slice(0, FIRST)

  return (
    <section id="categories" className="scroll-mt-20 py-16 md:py-20 bg-secondary/40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="font-[family-name:var(--font-display)] text-3xl md:text-4xl font-semibold tracking-[-0.025em] text-foreground">By style</h2>
        <div role="group" aria-label="Choose a style" className="mt-6 flex flex-wrap gap-2">
          {STYLES.map((s) => (
            <button
              key={s.id}
              type="button"
              aria-pressed={s.id === id}
              onClick={() => { setId(s.id); setAll(false) }}
              className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors ${s.id === id ? "border-foreground bg-foreground text-background" : "border-border bg-card text-foreground hover:border-foreground/40"}`}
            >
              {s.label}
            </button>
          ))}
        </div>
        <p className="mt-6 text-muted-foreground" aria-live="polite">
          {matches.length} pools, best ranked first.
          {style.guide ? <> <Link href={style.guide.href} className="font-medium text-primary underline-offset-4 hover:underline">{style.guide.label}</Link></> : null}
        </p>
        <div className="mt-6 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-8 sm:gap-x-6">
          {shown.map((p) => <PoolCard key={p.id} pool={p} sizes="(min-width: 1024px) 22vw, (min-width: 768px) 30vw, 45vw" />)}
        </div>
        {matches.length > FIRST && !all ? (
          <div className="mt-8 text-center">
            <button type="button" onClick={() => setAll(true)} className="rounded-full border border-border bg-card px-5 py-2.5 text-sm font-medium text-foreground hover:border-foreground/40 transition-colors">Show all {matches.length}</button>
          </div>
        ) : null}
      </div>
    </section>
  )
}
