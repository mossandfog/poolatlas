import Image from "next/image"
import Link from "next/link"
import { pools } from "@/lib/pool-data"

// Numbers worth telling someone at dinner. Every one is a pool on our list, and every figure
// is in that pool's own listing. Checked December 2026 (height: The National; length: Marina Bay Sands).
const RECORDS = [
  { id: 110, stat: "310 m", title: "The highest", line: "Tattu Sky Pool, on the 76th floor in Dubai, took the title in late 2025." },
  { id: 2, stat: "150 m", title: "The longest on a roof", line: "Three towers, 57 floors up, and you still need a room key to get in." },
  { id: 133, stat: "2,000 ft", title: "The longest way down", line: "Nine pools over six levels in Maui, with a water elevator back to the top." },
  { id: 126, stat: "1.2 million", title: "The most tiles", line: "Glass pieces in the orchid on Halekulani's pool floor, give or take." },
  { id: 127, stat: "1,000+", title: "The most company", line: "Tropical fish in King's Pond, plus the spotted eagle rays." },
  { id: 89, stat: "1898", title: "The oldest", line: "A Berlin public bathhouse, vaulted ceiling and all, that you can now sleep in." },
]

export function RecordHolders() {
  return (
    <section id="records" className="scroll-mt-20 py-16 md:py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="font-[family-name:var(--font-display)] text-3xl md:text-4xl font-semibold tracking-[-0.025em] text-foreground">Record holders</h2>
        <p className="mt-2 text-muted-foreground">Six pools on our list with a number to brag about.</p>
        <ul className="mt-8 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
          {RECORDS.map((r) => {
            const pool = pools.find((p) => p.id === r.id)
            if (!pool) return null
            return (
              <li key={r.id} className="border-t border-border">
                <Link href={`/pools/${pool.slug}`} data-pool-card className="group flex gap-4 py-6">
                  <span data-pool-photo className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-muted">
                    <Image src={pool.image} alt="" fill sizes="96px" className="object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-[family-name:var(--font-display)] text-3xl font-medium leading-none tracking-[-0.02em] text-foreground group-hover:text-primary transition-colors">{r.stat}</span>
                    <span className="mt-1.5 block text-sm font-semibold text-foreground">{r.title}</span>
                    <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">{r.line}</span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
