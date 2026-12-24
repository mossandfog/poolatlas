// Find Your Pool: five answers in, three pools out. Plain scoring over our own listings, no AI.
import { pools, type Pool } from "@/lib/pool-data"
import { MOODS, tagsFor, VIEWS, type Mood, type View } from "@/lib/pool-tags"
import { isClosed, isInSeason, monthName, seasonFor } from "@/lib/seasons"

export interface Answers {
  who: "two" | "kids" | "friends" | "solo"
  view: View | "any"
  mood: Mood | "any"
  month: number | 0
  region: string
}

export const WHO = [
  { id: "two", label: "Two of us" },
  { id: "kids", label: "The whole family" },
  { id: "friends", label: "A group of friends" },
  { id: "solo", label: "Just me" },
] as const

export const VIEW_CHOICES: { id: View; label: string; poolId: number }[] = [
  { id: "ocean", label: "Open ocean", poolId: 3 },
  { id: "city", label: "City lights", poolId: 124 },
  { id: "jungle", label: "Jungle", poolId: 66 },
  { id: "desert", label: "Desert", poolId: 125 },
  { id: "mountain", label: "Mountains", poolId: 106 },
  { id: "lake", label: "A lake", poolId: 75 },
  { id: "safari", label: "Wildlife", poolId: 22 },
  { id: "garden", label: "Countryside", poolId: 58 },
]

export const MOOD_CHOICES: { id: Mood; label: string; note: string }[] = [
  { id: "quiet", label: "Nobody talks", note: "Still water, a good book" },
  { id: "scene", label: "The place to be", note: "Music, cocktails, sunglasses" },
  { id: "private", label: "All mine", note: "A plunge pool with the room" },
  { id: "history", label: "Old glamour", note: "Grand hotels, good stories" },
  { id: "design", label: "Beautifully designed", note: "You came for the architecture" },
  { id: "spa", label: "Warm and restful", note: "Spas and thermal water" },
  { id: "laps", label: "A real swim", note: "Long enough to do lengths" },
]

export const REGIONS = ["Europe", "Americas", "Asia", "Middle East", "Africa", "Oceania"] as const

export interface Match { pool: Pool; reasons: string[] }

export function findMatches(a: Answers, n = 3): Match[] {
  const scored = pools
    .filter((p) => !p.photoPending)
    .filter((p) => (a.who === "kids" ? p.kids !== "adults" : true))
    .filter((p) => (a.region === "any" ? true : p.region === a.region))
    .filter((p) => !(a.month && isClosed(p, a.month)))
    .map((p) => {
      const t = tagsFor(p)
      const reasons: string[] = []
      let s = 0
      if (a.view !== "any" && t.views.includes(a.view)) {
        s += t.views[0] === a.view ? 10 : 7
        reasons.push(`${VIEWS[a.view]} view`)
      }
      if (a.mood !== "any" && t.moods.includes(a.mood)) {
        s += 9 - Math.min(t.moods.indexOf(a.mood), 2)
        reasons.push(MOODS[a.mood] === "Two of you" ? "Made for two" : MOODS[a.mood])
      }
      if (a.who === "kids") {
        if (p.kids === "yes") { s += 9; reasons.push("Kids welcome") } else s -= 4
      }
      if (a.who === "two" && t.moods.includes("romance")) { s += 4; reasons.push("Made for two") }
      if (a.who === "friends" && t.moods.includes("scene")) s += 4
      if (a.who === "solo" && t.moods.includes("quiet")) s += 3
      if (a.month) {
        if (isInSeason(p, a.month)) {
          s += 8
          reasons.push(seasonFor(p)?.indoor ? "Indoors, so any month works" : `At its best in ${monthName(a.month)}`)
        } else s -= 7
      }
      // A better rank breaks ties, and nudges a little more than that
      return { pool: p, reasons: [...new Set(reasons)], s: s - p.rank / 45 }
    })
    .sort((x, y) => y.s - x.s)

  // Three different trips, not three hotels in one town
  const out: typeof scored = []
  for (const m of scored) {
    if (out.length === n) break
    if (out.filter((o) => o.pool.country === m.pool.country).length >= (a.region === "any" ? 1 : 2)) continue
    out.push(m)
  }
  for (const m of scored) if (out.length < n && !out.includes(m)) out.push(m)
  return out.map(({ pool, reasons }) => ({ pool, reasons }))
}

export const encodeAnswers = (a: Answers) => [a.who, a.view, a.mood, a.month, a.region.replace(" ", "-")].join(".")
export function decodeAnswers(s: string | null): Answers | null {
  const [who, view, mood, month, region] = (s ?? "").split(".")
  const r = region?.replace("-", " ")
  const m = Number(month)
  if (!WHO.some((w) => w.id === who) || !(view === "any" || view in VIEWS) || !(mood === "any" || mood in MOODS)) return null
  if (!(m >= 0 && m <= 12) || !(r === "any" || (REGIONS as readonly string[]).includes(r))) return null
  return { who, view, mood, month: m, region: r } as Answers
}
