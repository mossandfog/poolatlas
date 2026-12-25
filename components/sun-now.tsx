"use client"

import { useEffect, useState } from "react"
import { Moon, Sunset } from "lucide-react"
import { sunAt, sunLine, type Sun } from "@/lib/sun"

/** Re-reads the clock every half minute, and only once the page is in the reader's hands */
export function useNow() {
  const [now, setNow] = useState<Date | null>(null)
  useEffect(() => {
    setNow(new Date())
    const t = setInterval(() => setNow(new Date()), 30000)
    return () => clearInterval(t)
  }, [])
  return now
}

export function SunLabel({ sun, className = "" }: { sun: Sun; className?: string }) {
  const Icon = sun.phase === "night" ? Moon : Sunset
  return <span className={`inline-flex items-center gap-2 ${className}`}><Icon className="h-4 w-4 shrink-0" aria-hidden="true" />{sunLine(sun)}</span>
}

/** "Sunset in 2 hr 10 min", live, for one pool */
export function SunNow({ poolId, fallback = "" }: { poolId: number; fallback?: string }) {
  const now = useNow()
  const sun = now ? sunAt(poolId, now) : null
  return sun ? <SunLabel sun={sun} /> : <span>{fallback || "\u00a0"}</span>
}
