// Mercator, cropped to the latitudes people actually go on holiday.
// Must match the crop used to draw public/map/world-v1.json (Natural Earth 1:50m, public domain).
export const WORLD_W = 1000
export const WORLD_H = 513.8075316732236
const TOP = 75
const K = WORLD_W / (2 * Math.PI)
const merc = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360))

export function project(lat: number, lng: number) {
  return { x: ((lng + 180) / 360) * WORLD_W, y: (merc(TOP) - merc(Math.max(-84, Math.min(84, lat)))) * K }
}

export function unproject(x: number, y: number) {
  const lng = Math.max(-180, Math.min(180, (x / WORLD_W) * 360 - 180))
  const lat = (Math.atan(Math.exp(merc(TOP) - y / K)) * 360) / Math.PI - 90
  return { lat, lng }
}

/** Where the sun is directly overhead right now (good to about a degree) */
export function subsolar(date: Date) {
  const day = (Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) - Date.UTC(date.getUTCFullYear(), 0, 0)) / 86400000
  const b = (2 * Math.PI * (day - 81)) / 364
  const eot = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b)
  const mins = date.getUTCHours() * 60 + date.getUTCMinutes()
  return { lat: 23.44 * Math.sin((2 * Math.PI * (day - 81)) / 365), lng: -((mins + eot) / 4 - 180) }
}

const rad = Math.PI / 180

export function isDaylight(lat: number, lng: number, date = new Date()) {
  const s = subsolar(date)
  return Math.sin(lat * rad) * Math.sin(s.lat * rad) + Math.cos(lat * rad) * Math.cos(s.lat * rad) * Math.cos((lng - s.lng) * rad) > -0.0145
}

/** The night side of the map as a path in world units */
export function nightPath(date = new Date()) {
  const s = subsolar(date)
  const dec = Math.abs(s.lat) < 0.3 ? 0.3 : s.lat
  let d = ""
  for (let lng = -180; lng <= 180; lng += 3) {
    const lat = Math.atan(-Math.cos((lng - s.lng) * rad) / Math.tan(dec * rad)) / rad
    const p = project(lat, lng)
    d += `${d ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`
  }
  // Night covers the pole that's tilted away from the sun
  const edge = dec > 0 ? WORLD_H + 200 : -200
  return `${d}L${WORLD_W} ${edge}L0 ${edge}z`
}
