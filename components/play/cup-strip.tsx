import Image from "next/image"
import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { pools } from "@/lib/pool-data"
import { cn } from "@/lib/utils"

// A slim invitation to the Pool Cup. Two photos leaning into each other, nothing like the big
// photo and the question card it sits under.
const PAIR = [98, 104].map((id) => pools.find((p) => p.id === id)!)

export function CupStrip({ className }: { className?: string }) {
  return (
    <Link href="/play/cup" className={cn("group flex flex-col gap-5 rounded-3xl bg-[oklch(0.24_0.045_230)] p-5 text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background sm:flex-row sm:items-center sm:gap-8 sm:p-6", className)}>
      <span className="flex shrink-0 items-center" aria-hidden="true">
        {PAIR.map((p, i) => (
          <span key={p.id} className={cn("relative block h-24 w-36 overflow-hidden rounded-2xl ring-4 ring-[oklch(0.24_0.045_230)] transition-transform duration-500 sm:h-28 sm:w-44", i ? "-ml-6 rotate-2 group-hover:translate-x-2 group-hover:rotate-3" : "-rotate-2 group-hover:-translate-x-1 group-hover:-rotate-3")}>
            <Image src={p.image} alt="" fill sizes="180px" className="object-cover" />
          </span>
        ))}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-[family-name:var(--font-display)] text-3xl font-semibold leading-none tracking-[-0.03em]">The Pool Cup</span>
        <span className="mt-2 block max-w-lg text-white/80">Sixteen pools, two at a time. Keep the one you&apos;d rather be in until a single champion is left.</span>
      </span>
      <span className="inline-flex shrink-0 items-center gap-2 self-start font-semibold sm:self-auto">Play a cup <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></span>
    </Link>
  )
}
