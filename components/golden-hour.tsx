"use client"

import Image from "next/image"
import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { span, sunsetOrder } from "@/lib/sun"
import { useNow } from "@/components/sun-now"

const display = "font-[family-name:var(--font-display)] tracking-[-0.03em]"

// Homepage: the pool where the sun is going down this minute, and who's next.
// It's a different picture every time you come back.
export function GoldenHour() {
  const now = useNow()
  const line = now ? sunsetOrder(now) : []
  const first = line[0]
  // The next stops, spaced out so the row moves around the world and not down one coast
  const next: typeof line = []
  for (const x of line.slice(1)) {
    if (next.length === 4) break
    if (x.sun.toSunset - (next[next.length - 1] ?? first).sun.toSunset >= 25) next.push(x)
  }
  const live = first && first.sun.toSunset <= 60

  return (
    <section aria-label="Sunset right now" className="relative isolate min-h-[42rem] overflow-hidden bg-[oklch(0.24_0.05_40)] text-white md:min-h-[min(88vh,820px)]">
      {first ? (
        <>
          <Image key={first.pool.id} src={first.pool.image} alt={`${first.pool.name} at ${first.pool.hotel}`} fill sizes="100vw" className="pa-cover-in -z-10 object-cover" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[oklch(0.17_0.04_48/.94)] via-[oklch(0.3_0.07_55/.42)] via-45% to-[oklch(0.75_0.12_70/.14)]" />
          <div className="absolute inset-0 bg-gradient-to-r from-[oklch(0.17_0.04_48/.6)] to-transparent to-55% max-md:hidden" />
          <div className="mx-auto flex min-h-[inherit] max-w-7xl flex-col justify-end px-4 pb-8 pt-28 sm:px-6 md:pb-12 lg:px-8">
            <h2 className={`${display} max-w-[17ch] text-[2.6rem] font-semibold leading-[1.02] text-balance sm:text-6xl lg:text-7xl`}>
              {live ? (first.sun.toSunset > 30 ? "The sun is about to set here." : "The sun is setting here right now.") : `Next sunset: ${first.pool.hotel}.`}
            </h2>
            <p className="mt-4 max-w-xl text-lg text-white/90">
              {live ? <><Link href={`/pools/${first.pool.slug}`} className="font-semibold underline decoration-white/50 underline-offset-4 hover:decoration-white">{first.pool.hotel}</Link>, {first.pool.location}, {first.pool.country}. {first.sun.toSunset > 0 ? `${first.sun.toSunset} ${first.sun.toSunset === 1 ? "minute" : "minutes"} to go.` : "Down just now, and the sky is at its best."}</>
                : <>{first.pool.location}, {first.pool.country}, in {span(first.sun.toSunset)}.{first.sun.toSunset > 120 ? " It’s a long way across the Pacific." : ""}</>}
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link href="/dive" className="group inline-flex items-center gap-2 rounded-full bg-white px-6 py-3.5 font-semibold text-[oklch(0.24_0.05_40)]">Chase it west <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></Link>
              <Link href={`/pools/${first.pool.slug}`} className="rounded-full px-4 py-3.5 font-semibold text-white underline-offset-4 hover:underline">See this pool</Link>
            </div>
            <ol className="-mx-4 mt-10 flex gap-3 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0 md:mt-14 md:grid md:grid-cols-4 md:gap-5" aria-label="Where the sun sets next">
              {next.map(({ pool, sun }) => (
                <li key={pool.id} className="w-64 shrink-0 md:w-auto">
                  <Link href={`/pools/${pool.slug}`} data-pool-card className="group flex items-center gap-3 rounded-2xl bg-black/25 p-2 pr-4 backdrop-blur-md transition-colors hover:bg-black/40">
                    <span data-pool-photo className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-white/10"><Image src={pool.image} alt="" fill sizes="64px" className="object-cover" /></span>
                    <span className="min-w-0">
                      <span className="block text-sm text-white/80">in {span(sun.toSunset)}</span>
                      <span className={`${display} block truncate text-lg font-semibold leading-tight`}>{pool.hotel}</span>
                      <span className="block truncate text-sm text-white/80">{pool.country}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        </>
      ) : null}
    </section>
  )
}
