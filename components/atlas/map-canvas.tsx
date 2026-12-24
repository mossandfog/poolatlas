"use client"

// The world map everything else is built on: /explore, the daily game and the matchmaker results.
// Plain SVG, no map service and no tiles. Drag to move, pinch or use the buttons to zoom,
// tap a group to open it. The page still scrolls normally until the reader zooms in.

import { forwardRef, memo, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from "react"
import { Minus, Plus, Globe2 } from "lucide-react"
import { project, unproject, WORLD_H, WORLD_W } from "@/lib/map-projection"

export interface MapPin {
  id: number
  lat: number
  lng: number
  label: string
  /** Bright pins group together; dim ones sit underneath as small dots */
  dim?: boolean
}

export interface MapMarker {
  key: string
  lat: number
  lng: number
  kind: "guess" | "answer" | "you"
  label?: string
}

export interface MapHandle {
  flyTo: (points: { lat: number; lng: number }[], opts?: { maxScale?: number; pad?: number; /** Screen pixels at the bottom to keep clear */ bottom?: number }) => void
  reset: () => void
}

interface Props {
  pins?: MapPin[]
  markers?: MapMarker[]
  /** Dashed lines between markers, as pairs of coordinates */
  lines?: { from: { lat: number; lng: number }; to: { lat: number; lng: number } }[]
  selectedId?: number | null
  onPin?: (id: number) => void
  /** Called with coordinates when the reader taps the map itself */
  onTap?: (lat: number, lng: number) => void
  /** Night side of the world, as an SVG path in world units */
  shade?: string | null
  className?: string
  label: string
}

interface View {
  /** Screen pixels per world unit */
  s: number
  cx: number
  cy: number
}

let worldCache: Promise<{ land: string; borders: string }> | null = null
const loadWorld = () => (worldCache ??= fetch("/map/world-v1.json").then((r) => r.json()).catch((e) => { worldCache = null; throw e }))

const Land = memo(function Land({ land, borders }: { land: string; borders: string }) {
  return (
    <g transform="scale(.1)">
      <path d={land} className="fill-card stroke-foreground/15" strokeWidth={0.75} vectorEffect="non-scaling-stroke" />
      <path d={borders} fill="none" className="stroke-foreground/12" strokeWidth={0.75} vectorEffect="non-scaling-stroke" />
    </g>
  )
})

export const MapCanvas = forwardRef<MapHandle, Props>(function MapCanvas(
  { pins = [], markers = [], lines = [], selectedId, onPin, onTap, shade, className = "", label },
  ref,
) {
  const box = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [world, setWorld] = useState<{ land: string; borders: string } | null>(null)
  const [view, setView] = useState<View | null>(null)
  const viewRef = useRef<View | null>(null)
  const raf = useRef(0)

  const minScale = size.w ? size.w / WORLD_W : 1
  const maxScale = Math.max(minScale * 60, 60)

  const clamp = useCallback(
    (v: View): View => {
      const s = Math.min(maxScale, Math.max(minScale, v.s))
      const hw = size.w / s / 2
      const hh = size.h / s / 2
      return {
        s,
        cx: hw * 2 >= WORLD_W ? WORLD_W / 2 : Math.min(WORLD_W - hw, Math.max(hw, v.cx)),
        cy: hh * 2 >= WORLD_H ? WORLD_H / 2 : Math.min(WORLD_H - hh, Math.max(hh, v.cy)),
      }
    },
    [maxScale, minScale, size.h, size.w],
  )

  const apply = useCallback((v: View) => {
    const c = clamp(v)
    viewRef.current = c
    setView(c)
  }, [clamp])

  // Load the coastline only when the map is about to be seen
  useEffect(() => {
    const el = box.current
    if (!el) return
    const io = new IntersectionObserver(
      (es) => {
        if (es.some((e) => e.isIntersecting)) {
          io.disconnect()
          loadWorld().then(setWorld).catch(() => {})
        }
      },
      { rootMargin: "400px" },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    const measure = () => setSize({ w: el.clientWidth, h: el.clientHeight })
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    if (!size.w) return
    apply(viewRef.current ?? { s: minScale, cx: WORLD_W / 2, cy: WORLD_H / 2 })
  }, [apply, minScale, size.w, size.h])

  const animateTo = useCallback(
    (to: View) => {
      cancelAnimationFrame(raf.current)
      const from = viewRef.current
      const target = clamp(to)
      if (!from || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return apply(target)
      const t0 = performance.now()
      const dur = 620
      const step = (now: number) => {
        const t = Math.min(1, (now - t0) / dur)
        const e = 1 - Math.pow(1 - t, 3)
        const s = from.s * Math.pow(target.s / from.s, e)
        // Move in step with the zoom so the destination slides in instead of whipping past
        const k = target.s === from.s ? e : (1 / from.s - 1 / s) / (1 / from.s - 1 / target.s)
        apply({ s, cx: from.cx + (target.cx - from.cx) * k, cy: from.cy + (target.cy - from.cy) * k })
        if (t < 1) raf.current = requestAnimationFrame(step)
      }
      raf.current = requestAnimationFrame(step)
    },
    [apply, clamp],
  )
  useEffect(() => () => cancelAnimationFrame(raf.current), [])

  const fit = useCallback(
    (pts: { x: number; y: number }[], cap = maxScale, pad = 70, bottom = 0) => {
      if (!pts.length || !size.w) return
      const xs = pts.map((p) => p.x)
      const ys = pts.map((p) => p.y)
      const w = Math.max(...xs) - Math.min(...xs)
      const h = Math.max(...ys) - Math.min(...ys)
      const s = Math.min(cap, Math.max(80, size.w - pad * 2) / Math.max(w, 1e-6), Math.max(60, size.h - bottom - pad * 1.5) / Math.max(h, 1e-6))
      animateTo({ s, cx: (Math.max(...xs) + Math.min(...xs)) / 2, cy: (Math.max(...ys) + Math.min(...ys)) / 2 + (bottom / 2 - pad / 6) / s })
    },
    [animateTo, maxScale, size.h, size.w],
  )

  const reset = useCallback(() => animateTo({ s: minScale, cx: WORLD_W / 2, cy: WORLD_H / 2 }), [animateTo, minScale])

  useImperativeHandle(
    ref,
    () => ({
      flyTo: (points, opts) => fit(points.map((p) => project(p.lat, p.lng)), opts?.maxScale ? opts.maxScale * minScale : undefined, opts?.pad, opts?.bottom),
      reset,
    }),
    [fit, minScale, reset],
  )

  const zoomBy = (f: number, at?: { x: number; y: number }, animate = true) => {
    const v = viewRef.current
    if (!v) return
    const s = Math.min(maxScale, Math.max(minScale, v.s * f))
    const px = at ? at.x - size.w / 2 : 0
    const py = at ? at.y - size.h / 2 : 0
    const next = { s, cx: v.cx + px / v.s - px / s, cy: v.cy + py / v.s - py / s }
    if (animate) animateTo(next)
    else apply(next)
  }

  // Pointers: one finger or the mouse drags, two fingers pinch, a still tap counts as a tap
  const pointers = useRef(new Map<number, { x: number; y: number }>())
  const moved = useRef(false)
  const start = useRef({ x: 0, y: 0 })
  const pinch = useRef(0)
  const local = (e: { clientX: number; clientY: number }) => {
    const r = box.current!.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return
    cancelAnimationFrame(raf.current)
    pointers.current.set(e.pointerId, local(e))
    if (pointers.current.size === 1) {
      moved.current = false
      start.current = local(e)
    } else {
      moved.current = true
      const [a, b] = [...pointers.current.values()]
      pinch.current = Math.hypot(a.x - b.x, a.y - b.y)
    }
  }
  const onPointerMove = (e: React.PointerEvent) => {
    const prev = pointers.current.get(e.pointerId)
    const v = viewRef.current
    if (!prev || !v) return
    const p = local(e)
    if (pointers.current.size === 1) {
      if (!moved.current && Math.hypot(p.x - start.current.x, p.y - start.current.y) < 6) return
      if (!moved.current) {
        moved.current = true
        box.current?.setPointerCapture?.(e.pointerId)
      }
      pointers.current.set(e.pointerId, p)
      apply({ s: v.s, cx: v.cx - (p.x - prev.x) / v.s, cy: v.cy - (p.y - prev.y) / v.s })
    } else {
      pointers.current.set(e.pointerId, p)
      const [a, b] = [...pointers.current.values()]
      const d = Math.hypot(a.x - b.x, a.y - b.y)
      if (pinch.current) zoomBy(d / pinch.current, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, false)
      pinch.current = d
    }
  }
  const onPointerUp = (e: React.PointerEvent) => {
    const had = pointers.current.delete(e.pointerId)
    pinch.current = 0
    if (!had || moved.current || e.type !== "pointerup" || !onTap) return
    if ((e.target as Element).closest("[data-map-control]")) return
    const v = viewRef.current
    if (!v) return
    const p = local(e)
    const at = unproject(v.cx + (p.x - size.w / 2) / v.s, v.cy + (p.y - size.h / 2) / v.s)
    onTap(at.lat, at.lng)
  }

  // Ctrl or Cmd with the wheel (and trackpad pinches) zoom; a plain wheel keeps scrolling the page
  const zoomRef = useRef(zoomBy)
  zoomRef.current = zoomBy
  useEffect(() => {
    const el = box.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return
      e.preventDefault()
      const r = el.getBoundingClientRect()
      zoomRef.current(Math.exp(-e.deltaY * 0.01), { x: e.clientX - r.left, y: e.clientY - r.top }, false)
    }
    el.addEventListener("wheel", onWheel, { passive: false })
    return () => el.removeEventListener("wheel", onWheel)
  }, [])

  const placed = useMemo(() => pins.map((p) => ({ ...p, ...project(p.lat, p.lng) })), [pins])

  // Group bright pins that would overlap at this zoom
  const groups = useMemo(() => {
    if (!view) return []
    const r = view.s >= maxScale * 0.98 ? 0 : 28
    const out: { x: number; y: number; items: typeof placed }[] = []
    for (const p of placed) {
      if (p.dim && p.id !== selectedId) continue
      const near = p.id === selectedId ? undefined : out.find((g) => g.items[0].id !== selectedId && Math.hypot(g.x - p.x, g.y - p.y) * view.s < r)
      if (near) {
        near.items.push(p)
        near.x += (p.x - near.x) / near.items.length
        near.y += (p.y - near.y) / near.items.length
      } else out.push({ x: p.x, y: p.y, items: [p] })
    }
    return out
  }, [maxScale, placed, selectedId, view])

  const sx = (x: number) => (view ? (x - view.cx) * view.s + size.w / 2 : 0)
  const sy = (y: number) => (view ? (y - view.cy) * view.s + size.h / 2 : 0)
  const inView = (x: number, y: number) => x > -40 && y > -40 && x < size.w + 40 && y < size.h + 40
  const zoomed = view ? view.s > minScale * 1.02 : false
  const activate = (fn: () => void) => ({
    onClick: () => { if (!moved.current) fn() },
    onKeyDown: (e: React.KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fn() } },
  })

  return (
    <div
      ref={box}
      role="group"
      aria-label={label}
      className={`pa-map relative overflow-hidden select-none ${onTap ? "cursor-crosshair" : "cursor-grab active:cursor-grabbing"} ${className}`}
      style={{ touchAction: zoomed ? "none" : "pan-y" }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onPointerLeave={(e) => { if (e.pointerType === "mouse" && !moved.current) pointers.current.delete(e.pointerId) }}
    >
      {view ? (
        <svg width={size.w} height={size.h} className="block" aria-hidden={pins.length ? undefined : true}>
          <g transform={`translate(${size.w / 2 - view.cx * view.s} ${size.h / 2 - view.cy * view.s}) scale(${view.s})`}>
            {world ? <Land land={world.land} borders={world.borders} /> : null}
            {shade ? <path d={shade} className="pa-night" /> : null}
          </g>

          {lines.map((l, i) => {
            const a = project(l.from.lat, l.from.lng)
            const b = project(l.to.lat, l.to.lng)
            return <line key={i} x1={sx(a.x)} y1={sy(a.y)} x2={sx(b.x)} y2={sy(b.y)} className="stroke-foreground/70" strokeWidth={2} strokeDasharray="2 6" strokeLinecap="round" />
          })}

          {placed.map((p) => {
            const x = sx(p.x), y = sy(p.y)
            if (!p.dim || p.id === selectedId || !inView(x, y)) return null
            return <circle key={p.id} cx={x} cy={y} r={2.5} className="fill-foreground/30" />
          })}

          {groups.map((g) => {
            const x = sx(g.x), y = sy(g.y)
            if (!inView(x, y)) return null
            const one = g.items.length === 1 ? g.items[0] : null
            if (one) {
              const on = one.id === selectedId
              return (
                <g key={one.id} role="button" tabIndex={0} aria-label={one.label} aria-pressed={on} className="pa-pin cursor-pointer outline-none" transform={`translate(${x} ${y})`} {...activate(() => onPin?.(one.id))}>
                  <title>{one.label}</title>
                  <circle r={16} fill="transparent" />
                  {on ? <circle r={15} className="fill-accent/30" /> : null}
                  <circle r={on ? 9 : 6.5} className={`${on ? "fill-accent" : "fill-primary"} stroke-card`} strokeWidth={2} />
                </g>
              )
            }
            const r = 11 + Math.min(9, g.items.length * 0.7)
            return (
              <g
                key={`g${g.items[0].id}`}
                role="button"
                tabIndex={0}
                aria-label={`${g.items.length} pools here. Zoom in.`}
                className="pa-pin cursor-pointer outline-none"
                transform={`translate(${x} ${y})`}
                {...activate(() => fit(g.items, Math.min(maxScale, view.s * 9), Math.min(90, size.w * 0.18)))}
              >
                <circle r={r + 4} className="fill-primary/20" />
                <circle r={r} className="fill-primary stroke-card" strokeWidth={2} />
                <text textAnchor="middle" dy=".35em" className="fill-primary-foreground text-[12px] font-bold tabular-nums">{g.items.length}</text>
              </g>
            )
          })}

          {markers.map((m) => {
            const p = project(m.lat, m.lng)
            const x = sx(p.x), y = sy(p.y)
            if (m.kind === "you") return <g key={m.key} transform={`translate(${x} ${y})`}><circle r={12} className="fill-accent/25" /><circle r={6} className="fill-foreground stroke-card" strokeWidth={2} /></g>
            const answer = m.kind === "answer"
            return (
              <g key={m.key} transform={`translate(${x} ${y})`} className="pointer-events-none">
                <path d="M0 0C-3-9-12-13-12-23a12 12 0 0 1 24 0C12-13 3-9 0 0z" className={`${answer ? "fill-primary" : "fill-accent"} stroke-card`} strokeWidth={2} />
                <circle cy={-23} r={4.5} className="fill-card" />
              </g>
            )
          })}
        </svg>
      ) : null}

      <div data-map-control className="absolute right-3 top-3 flex flex-col overflow-hidden rounded-full border border-border bg-card shadow-sm">
        <button type="button" aria-label="Zoom in" onClick={() => zoomBy(2.2)} className="grid h-10 w-10 place-items-center text-foreground hover:bg-secondary"><Plus className="h-4 w-4" /></button>
        <button type="button" aria-label="Zoom out" onClick={() => zoomBy(1 / 2.2)} disabled={!zoomed} className="grid h-10 w-10 place-items-center border-t border-border text-foreground hover:bg-secondary disabled:text-muted-foreground/40"><Minus className="h-4 w-4" /></button>
        {zoomed ? <button type="button" aria-label="See the whole world" onClick={reset} className="grid h-10 w-10 place-items-center border-t border-border text-foreground hover:bg-secondary"><Globe2 className="h-4 w-4" /></button> : null}
      </div>
    </div>
  )
})
