import Image from "next/image"
import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { gameNumber, poolsForGame } from "@/lib/daily-game"
import { WHO } from "@/lib/matchmaker"
import { CupStrip } from "@/components/play/cup-strip"

// Homepage: today's mystery pool, and the first question of Find Your Pool.
// The two look nothing alike on purpose: one is a photo to guess, the other a question to answer.
export function PlayBand() {
  const n = gameNumber(new Date(new Date().toLocaleString("en-US", { timeZone: "America/Los_Angeles" })))
  const mystery = poolsForGame(n)[1]

  return (
    <section aria-label="Play and find" className="pb-20 md:pb-28">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid gap-4 lg:grid-cols-[1.35fr_1fr] lg:gap-6">
        <Link href="/play" className="group relative block overflow-hidden rounded-3xl bg-muted aspect-[4/5] sm:aspect-[16/10] lg:aspect-auto lg:min-h-[30rem] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background">
          <Image src={mystery.image} alt="Today's mystery pool" fill sizes="(min-width: 1024px) 57vw, 100vw" className="object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.03]" />
          <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
          <span className="absolute inset-x-6 bottom-6 flex flex-wrap items-end justify-between gap-4 text-white sm:inset-x-8 sm:bottom-8">
            <span>
              <span className="block font-[family-name:var(--font-display)] text-4xl font-semibold leading-none tracking-[-0.03em] sm:text-5xl">Where&apos;s this pool?</span>
              <span className="mt-3 block max-w-sm text-white/85">Five new photos a day. Drop a pin, then find out how wrong you were.</span>
            </span>
            <span className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-semibold text-[oklch(0.24_0.045_230)] transition-transform group-hover:translate-x-1">Take a guess <ArrowRight className="h-4 w-4" /></span>
          </span>
        </Link>

        <div className="flex flex-col justify-between gap-10 rounded-3xl border border-border bg-card p-6 sm:p-8">
          <div>
            <h2 className="font-[family-name:var(--font-display)] text-3xl font-semibold leading-[1.05] tracking-[-0.03em] text-foreground sm:text-4xl">Find your pool</h2>
            <p className="mt-3 text-muted-foreground">Five taps, three matches, all in season for your dates. First question: who&apos;s swimming?</p>
          </div>
          <ul className="divide-y divide-border border-y border-border">
            {WHO.map((w) => (
              <li key={w.id}>
                <Link href={`/find?who=${w.id}`} className="group flex items-center justify-between py-4 font-[family-name:var(--font-display)] text-xl font-semibold text-foreground hover:text-primary transition-colors">
                  {w.label}
                  <ArrowRight className="h-5 w-5 text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-primary" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <CupStrip className="lg:col-span-2" />
      </div>
    </section>
  )
}
