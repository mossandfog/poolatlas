"use client"

import { useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { CalendarCheck } from "lucide-react"
import { pools, type Pool } from "@/lib/pool-data"
import { MOODS, tagsFor, VIEWS } from "@/lib/pool-tags"
import { bestTimeLabel, monthName, seasonFor } from "@/lib/seasons"
import { bookingFor } from "@/lib/booking"
import { BOOKING_REL } from "@/lib/affiliate"
import { poolCoordinates, calculateDistance, formatDistance } from "@/lib/pool-coordinates"

const byName = [...pools].sort((a, b) => a.hotel.localeCompare(b.hotel))
const KIDS = { yes: "Welcome", adults: "Adults preferred", ask: "Ask the hotel" } as const

function verdict(a: Pool, b: Pool): string {
  const best = (p: Pool) => seasonFor(p)?.best ?? []
  const both = best(a).filter((m) => best(b).includes(m))
  const km = calculateDistance(poolCoordinates[a.id].lat, poolCoordinates[a.id].lng, poolCoordinates[b.id].lat, poolCoordinates[b.id].lng)
  const apart = `They're ${formatDistance(km)} apart`
  if (both.length === 12) return `${apart}, and both are good all year. Go with your gut!`
  if (both.length) return `${apart}, and ${both.length === 1 ? `${monthName(both[0])} is the one month` : `there are ${both.length} months when`} both are at their best.`
  return `${apart}, and their best months never overlap. So the honest answer is one now, one later!`
}

export function ComparePools() {
  const [ids, setIds] = useState<[number, number]>([1, 5])
  const pair = ids.map((id) => pools.find((p) => p.id === id)!) as [Pool, Pool]
  const rows: { label: string; get: (p: Pool) => string }[] = [
    { label: "World rank", get: (p) => `No. ${p.rank}` },
    { label: "Our score", get: (p) => p.rating.toFixed(1) },
    { label: "Where", get: (p) => `${p.location}, ${p.country}` },
    { label: "Best months", get: (p) => bestTimeLabel(p) ?? "Any time" },
    { label: "The view", get: (p) => tagsFor(p).views.map((v) => VIEWS[v]).join(", ") },
    { label: "Good for", get: (p) => tagsFor(p).moods.map((m) => MOODS[m]).join(", ") || "A good swim" },
    { label: "Kids", get: (p) => KIDS[p.kids] },
  ]

  return (
    <section id="compare" className="scroll-mt-20 py-16 md:py-20 bg-secondary/40">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="font-[family-name:var(--font-display)] text-3xl md:text-4xl font-semibold tracking-[-0.025em] text-foreground">Compare two pools</h2>
        <p className="mt-2 text-muted-foreground">Pick any two of the {pools.length}.</p>

        <div className="mt-8 overflow-hidden rounded-2xl border border-border bg-card">
          <div className="grid grid-cols-2 divide-x divide-border">
            {pair.map((pool, i) => (
              <div key={i} className="min-w-0">
                <label className="sr-only" htmlFor={`compare-${i}`}>{i === 0 ? "First pool" : "Second pool"}</label>
                <select
                  id={`compare-${i}`}
                  value={pool.id}
                  onChange={(e) => setIds((cur) => (i === 0 ? [Number(e.target.value), cur[1]] : [cur[0], Number(e.target.value)]))}
                  className="h-12 w-full min-w-0 truncate bg-card px-3 text-sm font-semibold text-foreground sm:px-5"
                >
                  {byName.map((p) => <option key={p.id} value={p.id} disabled={p.id === ids[1 - i]}>{p.hotel}</option>)}
                </select>
                <Link href={`/pools/${pool.slug}`} data-pool-photo className="relative block aspect-[4/3] bg-muted">
                  <Image src={pool.image} alt={`${pool.name} at ${pool.hotel}`} fill sizes="(min-width: 1024px) 480px, 50vw" className="object-cover" />
                </Link>
              </div>
            ))}
          </div>
          <dl className="divide-y divide-border border-t border-border">
            {rows.map((r) => (
              <div key={r.label} className="px-3 py-3 sm:px-5">
                <dt className="text-xs font-medium text-muted-foreground">{r.label}</dt>
                <div className="mt-1 grid grid-cols-2 gap-6">
                  {pair.map((p, i) => <dd key={i} className="min-w-0 text-sm font-medium leading-snug text-foreground sm:text-base">{r.get(p)}</dd>)}
                </div>
              </div>
            ))}
          </dl>
          <div className="grid grid-cols-2 gap-3 border-t border-border p-3 sm:px-5">
            {pair.map((p, i) => {
              const link = bookingFor(p, "compare")
              return link ? (
                <a key={i} href={link.href} target="_blank" rel={BOOKING_REL} className="inline-flex min-w-0 items-center justify-center gap-1.5 rounded-full border border-primary/40 px-2 py-2 text-center text-sm font-semibold text-primary hover:bg-primary hover:text-primary-foreground transition-colors">
                  <CalendarCheck className="h-4 w-4 shrink-0 max-sm:hidden" aria-hidden="true" />{link.label}
                </a>
              ) : <span key={i} className="self-center text-center text-sm text-muted-foreground">Closed for now</span>
            })}
          </div>
        </div>
        <p className="mt-5 font-[family-name:var(--font-display)] text-xl leading-snug text-foreground text-balance" aria-live="polite">{verdict(...pair)}</p>
      </div>
    </section>
  )
}
