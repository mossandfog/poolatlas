// What each pool looks out on, and what a day there feels like. One line per pool id,
// read from our own listings. Powers Find Your Pool, "By style" on /explore and the
// "If you like this pool" row. Add a line for every new pool.
import type { Pool } from "@/lib/pool-data"

export const VIEWS = {
  ocean: "Ocean",
  city: "City skyline",
  jungle: "Jungle and rice fields",
  desert: "Desert",
  mountain: "Mountains",
  lake: "Lakes",
  safari: "Wildlife",
  garden: "Gardens and countryside",
} as const
export type View = keyof typeof VIEWS

export const MOODS = {
  quiet: "Quiet",
  scene: "A scene",
  family: "Families",
  private: "Private plunge pool",
  romance: "Two of you",
  laps: "Proper laps",
  spa: "Spa and thermal",
  design: "Design",
  history: "Old glamour",
} as const
export type Mood = keyof typeof MOODS

const V: Record<string, View> = { o: "ocean", c: "city", j: "jungle", d: "desert", m: "mountain", l: "lake", s: "safari", g: "garden" }
const M: Record<string, Mood> = { q: "quiet", p: "scene", f: "family", v: "private", r: "romance", L: "laps", w: "spa", a: "design", h: "history" }

// id: "views|moods", first letter is the strongest
const RAW: Record<number, string> = {
  1: "o|rq", 2: "co|pa", 3: "o|rqa", 4: "o|hr", 5: "d|qar", 6: "og|rq", 7: "og|rh", 8: "l|hrq", 9: "m|wqr", 10: "c|Lqwa",
  11: "gm|qrL", 12: "o|rq", 13: "l|hr", 14: "j|qr", 15: "co|pa", 16: "oc|ph", 17: "g|qrvw", 18: "o|qr", 19: "j|qr", 20: "oj|vq",
  21: "c|p", 22: "s|qr", 23: "m|wah", 24: "jm|vrw", 25: "d|vqr", 26: "og|vrq", 27: "o|vr", 28: "o|vh", 29: "d|vqr", 30: "c|q",
  31: "j|vrw", 32: "o|v", 33: "oj|vrq", 34: "o|vr", 35: "d|vq", 36: "ds|vh", 37: "cg|hw", 38: "cm|ap", 39: "c|qa", 40: "c|p",
  41: "l|r", 42: "oc|p", 43: "o|p", 44: "l|r", 45: "o|p", 46: "o|p", 47: "c|p", 48: "c|p", 49: "dc|p", 50: "j|q",
  51: "l|hr", 52: "o|vrq", 53: "o|qva", 54: "g|qrh", 55: "o|pa", 56: "o|p", 57: "j|qr", 58: "g|qra", 59: "c|rah", 60: "c|pa",
  61: "o|pL", 62: "o|vhra", 63: "c|pa", 64: "s|vaq", 65: "o|hr", 66: "j|q", 67: "j|var", 68: "oj|vqw", 69: "so|a", 70: "o|qr",
  71: "c|aq", 72: "o|vrw", 73: "c|h", 74: "o|arL", 75: "l|ar", 76: "g|qaL", 77: "o|vr", 78: "o|qr", 79: "o|awL", 80: "o|vq",
  81: "o|vra", 82: "o|vrq", 83: "g|rqa", 84: "o|rq", 85: "o|r", 86: "dm|qw", 87: "ds|q", 88: "m|rwqa", 89: "c|hLa", 90: "c|pa",
  91: "o|r", 92: "o|wr", 93: "g|hqa", 94: "o|wq", 96: "o|hr", 97: "g|aw", 98: "o|q", 99: "o|hq", 100: "jm|r",
  101: "o|fp", 102: "g|f", 103: "o|fp", 104: "g|fp", 105: "o|hr", 106: "md|qra", 107: "o|qr", 108: "o|ar", 110: "co|p",
  111: "dm|var", 112: "c|ph", 113: "c|La", 114: "c|wa", 115: "c|wah", 116: "m|qwL", 117: "s|vrq", 118: "o|rwq", 119: "mg|qhr", 120: "om|qw",
  121: "om|qrw", 122: "c|pa", 123: "c|Lqa", 124: "c|q", 125: "d|qra", 126: "o|hfq", 127: "o|f", 128: "o|qrLa", 129: "o|qr", 130: "o|rf",
  131: "om|qr", 132: "o|fp", 133: "o|f", 134: "o|fq", 135: "o|pa", 136: "o|qw", 137: "oc|p", 138: "o|hf", 139: "o|pfh", 140: "od|rq",
}

export function tagsFor(pool: Pick<Pool, "id">): { views: View[]; moods: Mood[] } {
  const [v = "", m = ""] = (RAW[pool.id] ?? "").split("|")
  return { views: [...v].map((c) => V[c]), moods: [...m].map((c) => M[c]) }
}

/** Indoors, whatever the view */
export const isPlunge = (pool: Pick<Pool, "id">) => tagsFor(pool).moods.includes("private")

/** Pools that feel like this one: shared views and moods, then rank. Never two from the same hotel group of rooms. */
export function similarPools(pool: Pool, all: Pool[], n = 3): Pool[] {
  const a = tagsFor(pool)
  return all
    .filter((p) => p.id !== pool.id && !p.photoPending)
    .map((p) => {
      const b = tagsFor(p)
      let s = 0
      a.views.forEach((v, i) => { if (b.views.includes(v)) s += i === 0 ? 5 : 2; if (i === 0 && b.views[0] === v) s += 2 })
      a.moods.forEach((m, i) => { if (b.moods.includes(m)) s += 3 - Math.min(i, 2) })
      if (p.country !== pool.country) s += 0.5
      return { p, s: s - p.rank / 200 }
    })
    .sort((x, y) => y.s - x.s)
    .slice(0, n)
    .map((x) => x.p)
}
