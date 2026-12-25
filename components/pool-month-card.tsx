import Image from "next/image"
import Link from "next/link"
import { CalendarCheck } from "lucide-react"
import { pools } from "@/lib/pool-data"
import { BOOKING_REL } from "@/lib/affiliate"
import { bookingFor, bookingForMonth } from "@/lib/booking"
import { currentMonth } from "@/lib/seasons"

// One pool, one month, inside a story: {{pool:16:1}} is Copacabana Palace in January.
export function PoolMonthCard({ id, month }: { id: number; month: number }) {
  const pool = pools.find((p) => p.id === id)
  if (!pool) return null
  const link = month === currentMonth() ? bookingFor(pool, "blog_box") : bookingForMonth(pool, month, "blog_box")
  return (
    <figure className="not-prose my-6">
      <Link href={`/pools/${pool.slug}`} data-pool-photo className="relative block aspect-[3/2] overflow-hidden rounded-2xl bg-muted">
        <Image src={pool.image} alt={`${pool.name} at ${pool.hotel}, ${pool.location}`} fill sizes="(min-width: 768px) 768px, 100vw" className="object-cover" />
      </Link>
      <figcaption className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
        <span><Link href={`/pools/${pool.slug}`} className="font-semibold text-foreground hover:text-primary">{pool.hotel}</Link>, {pool.location}. No. {pool.rank} in the world.</span>
        {link ? (
          <a href={link.href} target="_blank" rel={BOOKING_REL} className="inline-flex items-center gap-1.5 rounded-full border border-primary/40 px-4 py-2 font-semibold text-primary hover:bg-primary hover:text-primary-foreground transition-colors">
            <CalendarCheck className="h-4 w-4" aria-hidden="true" />{link.label}
          </a>
        ) : null}
      </figcaption>
    </figure>
  )
}
