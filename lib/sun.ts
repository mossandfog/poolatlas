// Where the sun is over each pool this minute. Pure math from the date and the pool's
// coordinates (good to a few minutes), so there's no service to call and nothing to maintain.
import { pools, type Pool } from "@/lib/pool-data"
import { poolCoordinates } from "@/lib/pool-coordinates"
import { subsolar } from "@/lib/map-projection"
import { isClosed, seasons } from "@/lib/seasons"

const rad = Math.PI / 180
const DAY = 1440

export interface Sun {
  /** Minutes until the next sunset. Runs a little below zero while the glow lasts. */
  toSunset: number
  toSunrise: number
  phase: "sunset" | "day" | "dawn" | "night"
}

/** How long after sunset we still call it sunset */
const GLOW = 24

export function sunAt(poolId: number, now = new Date()): Sun | null {
  const at = poolCoordinates[poolId]
  if (!at) return null
  const s = subsolar(now)
  // Half the length of the day, in degrees of turn, allowing for refraction and the sun's width
  const cos = (Math.sin(-0.833 * rad) - Math.sin(at.lat * rad) * Math.sin(s.lat * rad)) / (Math.cos(at.lat * rad) * Math.cos(s.lat * rad))
  if (cos < -1 || cos > 1) return null // midnight sun or polar night
  const half = Math.acos(cos) / rad
  const hour = ((((at.lng - s.lng) % 360) + 540) % 360) - 180 // 0 at solar noon, positive after
  const wrap = (m: number, floor: number) => ((((m - floor) % DAY) + DAY) % DAY) + floor
  const toSunset = Math.round(wrap((half - hour) * 4, -GLOW))
  const toSunrise = Math.round(wrap((-half - hour) * 4, -GLOW))
  const up = Math.abs(hour) < half
  const phase = toSunset <= 70 ? "sunset" : toSunrise <= 40 || toSunrise > DAY - 50 ? "dawn" : up ? "day" : "night"
  return { toSunset, toSunrise, phase }
}

export function span(minutes: number) {
  const m = Math.max(1, Math.round(minutes))
  if (m < 60) return `${m} min`
  const h = Math.floor(m / 60)
  return h >= 6 || m % 60 < 5 ? `${Math.round(m / 60)} hr` : `${h} hr ${m % 60} min`
}

export function sunLine(sun: Sun) {
  if (sun.toSunset <= 0) return "The sun just went down"
  if (sun.phase === "sunset") return `Sunset in ${span(sun.toSunset)}`
  if (sun.toSunrise <= 0) return "The sun just came up"
  if (sun.toSunrise < sun.toSunset) return `Dark now, sunrise in ${span(sun.toSunrise)}`
  return `Sunset in ${span(sun.toSunset)}`
}

// Photos taken in evening light. When several pools share a sunset, one of these leads.
const DUSK = new Set([2, 5, 8, 19, 29, 35, 40, 45, 46, 49, 53, 60, 62, 64, 69, 71, 81, 84, 87, 88, 91, 94, 104, 107, 111, 112, 124, 128, 130, 131, 136, 137, 140])

/** Outdoor, open pools with a real photo, in the order the sun sets on them from now: a line running west */
export function sunsetOrder(now = new Date()): { pool: Pool; sun: Sun }[] {
  const line = pools
    .filter((p) => !p.photoPending && !seasons[p.id]?.indoor && !isClosed(p))
    .map((pool) => ({ pool, sun: sunAt(pool.id, now) }))
    .filter((x): x is { pool: Pool; sun: Sun } => !!x.sun)
    .sort((a, b) => a.sun.toSunset - b.sun.toSunset || a.pool.rank - b.pool.rank)
  const lead = line
    .filter((x) => x.sun.toSunset <= 60)
    .sort((a, b) => Number(DUSK.has(b.pool.id)) - Number(DUSK.has(a.pool.id)) || a.pool.rank - b.pool.rank)[0]
  return lead ? [lead, ...line.filter((x) => x !== lead)] : line
}
