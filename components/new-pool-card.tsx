import Image from "next/image"
import { ArrowUpRight, CalendarCheck } from "lucide-react"
import { newPools } from "@/lib/new-pools"
import { BOOKING_REL, getHotelBookingUrl } from "@/lib/affiliate"

// One new hotel pool: where, when it opened, the pool in a few facts, and a rates link.
// It shows a photo only when we have a real one; otherwise the card is text alone.

export function NewPoolCard({ id, tag }: { id: string; tag?: string }) {
  const pool = newPools[id]
  if (!pool) return null
  const ratesUrl = getHotelBookingUrl(pool.hotel, "blog_newpool", { tag: tag ?? id })

  return (
    <section className="not-prose my-6 overflow-hidden rounded-2xl border border-border bg-card text-foreground shadow-sm">
      <div className={pool.image ? "grid sm:grid-cols-[240px_minmax(0,1fr)]" : undefined}>
        {pool.image ? (
          <div className="relative aspect-[16/10] sm:aspect-auto sm:min-h-full">
            <Image src={pool.image} alt={`The pool at ${pool.name}`} fill sizes="(min-width: 640px) 240px, 100vw" className="object-cover" />
            {pool.imageCredit ? (
              <span className="absolute bottom-2 right-2 rounded bg-background/80 px-1.5 py-0.5 text-[10px] text-muted-foreground">
                Photo: {pool.imageCredit}
              </span>
            ) : null}
          </div>
        ) : null}

        <div className="min-w-0 p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold uppercase tracking-[0.12em]">
            <span className="text-muted-foreground">{pool.place}</span>
            <span className="text-accent">{pool.opened}</span>
          </div>
          <ul className="mt-3 space-y-1.5 text-[15px] leading-relaxed text-foreground/85">
            {pool.facts.map((f) => (
              <li key={f} className="flex gap-2">
                <span aria-hidden="true" className="text-primary">·</span>
                {f}
              </li>
            ))}
          </ul>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <a
              href={ratesUrl}
              target="_blank"
              rel={BOOKING_REL}
              className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
            >
              <CalendarCheck className="h-4 w-4" aria-hidden="true" />
              Check rates
            </a>
            {pool.officialUrl ? (
              <a
                href={pool.officialUrl}
                target="_blank"
                rel="noopener"
                className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 px-4 py-2 text-sm font-semibold text-primary hover:bg-primary/10 transition-colors"
              >
                The hotel&apos;s site
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  )
}
