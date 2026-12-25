"use client"

import { useRouter } from "next/navigation"
import { Shuffle } from "lucide-react"
import { pools } from "@/lib/pool-data"

// One tap, one random pool. Never the same one twice in a row.
export function SurpriseMe() {
  const router = useRouter()
  const go = () => {
    let last = 0
    try { last = Number(sessionStorage.getItem("pa-surprise")) } catch { /* no storage, no problem */ }
    const options = pools.filter((p) => !p.photoPending && p.id !== last)
    const pick = options[Math.floor(Math.random() * options.length)]
    try { sessionStorage.setItem("pa-surprise", String(pick.id)) } catch { /* same */ }
    router.push(`/pools/${pick.slug}`)
  }
  return (
    <button type="button" onClick={go} className="inline-flex items-center gap-2 text-sm font-medium text-foreground hover:text-primary transition-colors">
      <Shuffle className="w-4 h-4" />
      Surprise me
    </button>
  )
}
