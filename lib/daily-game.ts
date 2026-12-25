// Where's This Pool? Five photos a day, the same five for everyone, picked by date.
// Nothing to schedule: the list shuffles itself and runs for weeks before a photo repeats.
import { pools, type Pool } from "@/lib/pool-data"
import { poolCoordinates, calculateDistance } from "@/lib/pool-coordinates"

export const ROUNDS = 5
export const MAX_SCORE = ROUNDS * 1000
/** Game No. 1 */
const LAUNCH = Date.UTC(2026, 11, 23)

// Photos that give no fair clue (close-ups, people, interiors that could be anywhere) sit out.
// The day's five come from shuffling everything that's left, so changing the list reshuffles every
// game. To change it, add a line that starts a few days after you publish: games already played, or
// open on someone's phone, keep their pools. The last line that has started is the one in use.
const SIT_OUT: { from: number; ids: number[] }[] = [
  { from: 1, ids: [21, 25, 44, 50, 85, 91, 97, 98, 102, 103, 104, 112, 113, 114, 115, 116, 117] },
  // Dec 29, 2026: seven pools with new photos join
  { from: 7, ids: [21, 25, 44, 85, 97, 113, 114, 115, 116, 117] },
]
const eraFor = (n: number) => SIT_OUT.reduce((a, b) => (n >= b.from ? b : a))
const playable = (ids: number[]) => pools.filter((p) => !p.photoPending && !ids.includes(p.id) && poolCoordinates[p.id])

function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function shuffle<T>(list: T[], rand: () => number): T[] {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** Split into fives with no country twice in the same five */
function deal(list: Pool[]): Pool[][] {
  const left = [...list]
  const out: Pool[][] = []
  while (left.length >= ROUNDS) {
    const hand: Pool[] = []
    while (hand.length < ROUNDS) {
      const i = Math.max(0, left.findIndex((p) => !hand.some((h) => h.country === p.country)))
      hand.push(...left.splice(i, 1))
    }
    out.push(hand)
  }
  return out
}

/** The reader's own calendar day, like a crossword */
export function gameNumber(date = new Date()): number {
  return Math.max(1, Math.round((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - LAUNCH) / 86400000) + 1)
}

export function poolsForGame(n: number): Pool[] {
  const era = eraFor(n)
  const list = playable(era.ids)
  const day = n - era.from
  const perCycle = Math.floor(list.length / ROUNDS)
  const cycle = Math.floor(day / perCycle)
  // Best-known pool first, so every game opens with a fair one
  return deal(shuffle(list, rng(9301 + (era.from - 1) * 131 + cycle * 7919)))[day % perCycle].sort((a, b) => a.rank - b.rank)
}

export function practicePools(): Pool[] {
  return deal(shuffle(playable(SIT_OUT[SIT_OUT.length - 1].ids), Math.random))[0]
}

export function distanceKm(pool: Pick<Pool, "id">, at: { lat: number; lng: number }) {
  const c = poolCoordinates[pool.id]
  return calculateDistance(at.lat, at.lng, c.lat, c.lng)
}

/** Full marks within 50 km, about 600 for a country or two out, close to nothing an ocean away */
export function scoreFor(km: number, hinted: boolean): number {
  const base = km <= 50 ? 1000 : Math.round(1000 * Math.exp(-(km - 50) / 2000))
  return Math.round(base * (hinted ? 0.75 : 1))
}

export const markFor = (score: number) => (score >= 950 ? "🎯" : score >= 700 ? "🟦" : score >= 400 ? "🟩" : score >= 150 ? "🟨" : "⬜")
