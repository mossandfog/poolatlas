// The Pool Cup: sixteen pools, fifteen choices, one winner. No server and nothing to schedule.
// A bracket is a lane and a number ("ocean-4821"), so a link deals the same sixteen
// (until a pool is added or retired).
import { pools, type Pool } from "@/lib/pool-data"
import { tagsFor, VIEWS, MOODS, type Mood, type View } from "@/lib/pool-tags"

export const FIELD = 16
export const DUELS = FIELD - 1

export const LANES = {
  open: { label: "All pools", views: null },
  ocean: { label: "By the sea", views: ["ocean"] },
  city: { label: "In the city", views: ["city"] },
  wild: { label: "Out in the wild", views: ["jungle", "desert", "mountain", "safari"] },
} as const satisfies Record<string, { label: string; views: readonly View[] | null }>
export type Lane = keyof typeof LANES

// Photos that show a person, a room or a garden more than the pool don't get a fair fight
const SIT_OUT = new Set([11, 21, 25, 86, 114, 117])

function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export interface Bracket { lane: Lane; seed: number }
export const encodeBracket = (b: Bracket) => `${b.lane}-${b.seed}`
export function decodeBracket(s: string | null): Bracket | null {
  const [lane, n] = (s ?? "").split("-")
  const seed = Number(n)
  return lane in LANES && Number.isInteger(seed) && seed > 0 && seed < 100000 ? { lane: lane as Lane, seed } : null
}
export const newBracket = (lane: Lane): Bracket => ({ lane, seed: 1 + Math.floor(Math.random() * 9999) })

export function fieldFor({ lane, seed }: Bracket): Pool[] {
  const views: readonly View[] | null = LANES[lane].views
  // By id, not rank, so a rerank doesn't change a bracket someone already shared
  const list = pools
    .filter((p) => !p.photoPending && !SIT_OUT.has(p.id) && (!views || tagsFor(p).views.some((v) => views.includes(v))))
    .sort((a, b) => a.id - b.id)
  const rand = rng(seed * 7919)
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[list[i], list[j]] = [list[j], list[i]]
  }
  // A spread of places: two per country at most, unless the lane runs short
  const out: Pool[] = []
  for (const p of list) if (out.length < FIELD && out.filter((o) => o.country === p.country).length < 2) out.push(p)
  for (const p of list) if (out.length < FIELD && !out.includes(p)) out.push(p)
  return out
}

export interface Duel { a: Pool; b: Pool; round: number; index: number; of: number }

/** Replay the choices so far (0 = first pool, 1 = second) and return where things stand */
export function play(field: Pool[], picks: (0 | 1)[]) {
  const duels: (Duel & { winner?: Pool })[] = []
  let left = field
  let n = 0
  for (let round = 0; left.length > 1; round++) {
    const through: Pool[] = []
    const of = left.length / 2
    for (let i = 0; i < of; i++) {
      const duel: Duel & { winner?: Pool } = { a: left[i * 2], b: left[i * 2 + 1], round, index: i, of }
      duels.push(duel)
      if (n >= picks.length) return { duels, current: duel, champion: null }
      duel.winner = picks[n++] ? duel.b : duel.a
      through.push(duel.winner)
    }
    left = through
  }
  return { duels, current: null, champion: left[0] }
}

export const roundName = (d: Pick<Duel, "of">) => (d.of === 1 ? "The final" : d.of === 2 ? "Semifinals" : d.of === 4 ? "Quarterfinals" : "First round")

const VIEW_WORDS: Record<View, string> = { ocean: "the ocean", city: "a skyline", jungle: "the jungle", desert: "the desert", mountain: "mountains", lake: "a lake", safari: "wildlife", garden: "a garden" }
const MOOD_WORDS: Record<Mood, string> = { quiet: "peace and quiet", scene: "a lively crowd", family: "family pools", private: "a pool to yourself", romance: "romance", laps: "a proper swim", spa: "a spa", design: "great design", history: "old glamour" }

/** What fifteen choices say about you, counting only the duels that offered a real choice */
export function tasteFrom(duels: { a: Pool; b: Pool; winner?: Pool }[]): string {
  const tally = <K extends string>(keys: K[], has: (p: Pool, k: K) => boolean) =>
    keys.map((k) => {
      const split = duels.filter((d) => has(d.a, k) !== has(d.b, k))
      return { k, met: split.length, won: split.filter((d) => d.winner && has(d.winner, k)).length }
    }).filter((x) => x.met >= 3)
  const views = tally(Object.keys(VIEWS) as View[], (p, k) => tagsFor(p).views.includes(k))
  const moods = tally(Object.keys(MOODS) as Mood[], (p, k) => tagsFor(p).moods.includes(k))
  const all = [
    ...views.map((x) => ({ ...x, word: VIEW_WORDS[x.k] })),
    ...moods.map((x) => ({ ...x, word: MOOD_WORDS[x.k] })),
  ].sort((x, y) => y.won / y.met - x.won / x.met || y.met - x.met)
  const top = all[0]
  const low = all[all.length - 1]
  if (!top || top.won / top.met < 0.6) return "You refuse to be pinned down. A little of everything, please!"
  const first = top.won === top.met ? `Every time ${top.word} was on offer, you took it.` : `You chose ${top.word} ${top.won} times out of ${top.met}.`
  if (low === top || low.won / low.met > 0.34) return first
  return `${first} ${low.won === 0 ? `You never once picked ${low.word}.` : `${low.word[0].toUpperCase()}${low.word.slice(1)}, not so much.`}`
}
