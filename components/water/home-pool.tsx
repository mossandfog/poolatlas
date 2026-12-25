"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Moon, Sun, Sunset } from "lucide-react"
import type { Edge, Light, Water } from "@/lib/water"

const EDGE = (w: number): Edge => (w < 700 ? { side: 1, base: 78, amp: 11, freq: 4.4, phase: 2.5 } : { side: 1, base: 102, amp: 32, freq: 5.6, phase: 0.5 })
type Hour = Exclude<Light, "deep">
const lightNow = (): Hour => { const h = new Date().getHours(); return h >= 7 && h < 16 ? "day" : (h >= 16 && h < 19) || h === 6 ? "sunset" : "night" }
const NEXT: Record<Hour, { to: Hour; label: string; Icon: typeof Sun }> = {
  day: { to: "sunset", label: "Skip to sunset", Icon: Sunset },
  sunset: { to: "night", label: "Turn on the pool lights", Icon: Moon },
  night: { to: "day", label: "Bring back the sun", Icon: Sun },
}

// The front of the site is a pool. The headline is painted on its floor, the water answers a finger or a mouse,
// the light follows the visitor's own clock, and the swim ring is the way into /dive.
export function HomePool({ children, deck }: { children: ReactNode; deck: ReactNode }) {
  const root = useRef<HTMLElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const ring = useRef<HTMLAnchorElement>(null)
  const water = useRef<Water | null>(null)
  const [light, setLight] = useState<Hour | null>(null)
  const router = useRouter()

  useEffect(() => {
    const box = root.current!, el = canvas.current!, float = ring.current!
    const first = lightNow()
    setLight(first)
    box.dataset.light = first
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    let gone = false
    let undo = () => {}

    Promise.all([import("@/lib/water"), document.fonts.ready]).then(([{ start, paintText, edgeAt }]) => {
      if (gone) return
      const words = box.querySelector<HTMLElement>("[data-floor]")!
      const home = { x: 0, y: 0 }, at = { x: 0, y: 0, vx: 0, vy: 0, a: 0, va: 0 }
      let held = false, moved = 0, wake = 0, idle = 0
      const stripes = float.querySelector<SVGGElement>("g")!
      const R = () => float.offsetWidth / 2
      const settle = () => { const r = box.getBoundingClientRect(), f = float.getBoundingClientRect(); home.x = f.left - r.left + f.width / 2 - at.x; home.y = f.top - r.top + f.height / 2 - at.y }
      settle()

      const pool = start(el, {
        light: first,
        edge: () => EDGE(el.clientWidth),
        paint: (ctx) => { paintText(ctx, words, el.getBoundingClientRect()); settle() },
        onFrame: (dt, t) => {
          const w = el.clientWidth, h = el.clientHeight, r = R()
          if (!held) {
            // Drifts on a slow current, with a gentle pull home
            at.vx += (-at.x * 0.55 + Math.sin(t * 0.37) * 16) * dt; at.vy += (-at.y * 0.55 + Math.cos(t * 0.29) * 12) * dt
            const drag = Math.exp(-dt * 0.9); at.vx *= drag; at.vy *= drag
            at.x += at.vx * dt; at.y += at.vy * dt
          }
          at.va += (at.vx * 0.05 - at.va) * Math.min(1, dt * 2); at.a += at.va * dt
          let x = home.x + at.x, y = home.y + at.y
          const top = r * 0.8, floor = (w < 700 ? home.y + 14 : edgeAt(EDGE(w), x, w, h) - r - 4)
          if (x < r) { at.x += r - x; at.vx = Math.abs(at.vx) * 0.6 } else if (x > w - r) { at.x -= x - (w - r); at.vx = -Math.abs(at.vx) * 0.6 }
          if (y < top) { at.y += top - y; at.vy = Math.abs(at.vy) * 0.6 } else if (y > floor) { at.y -= y - floor; at.vy = -Math.abs(at.vy) * 0.6 }
          x = home.x + at.x; y = home.y + at.y
          float.style.transform = `translate3d(${at.x}px,${at.y}px,0) scale(${1 + Math.sin(t * 1.7) * 0.008})`
          stripes.style.transform = `rotate(${at.a}rad)`
          pool!.setFloat(x, y, r * 0.76, r * 0.24)
          wake += Math.hypot(at.vx, at.vy) * dt
          if (wake > 26) { wake = 0; pool!.drop(x + at.vx * 0.06, y + at.vy * 0.06, r * 0.5, 1) }
          // Left alone, the odd drop falls
          idle += dt
          if (idle > 4.5) { idle = 0; pool!.drop(w * (0.1 + Math.random() * 0.8), h * (0.1 + Math.random() * 0.6), 18) }
        },
      })
      if (!pool) return
      water.current = pool
      box.dataset.live = ""
      const hello = setTimeout(() => pool.drop(el.clientWidth * 0.62, el.clientHeight * 0.4, 46), 500)

      const spot = (e: PointerEvent) => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] as const }
      const push = (x: number, y: number, k: number) => {
        const dx = home.x + at.x - x, dy = home.y + at.y - y, d = Math.hypot(dx, dy) + 1
        const f = k * Math.exp(-d / 260); at.vx += (dx / d) * f; at.vy += (dy / d) * f
      }
      let last: readonly [number, number] | null = null
      const move = (e: PointerEvent) => {
        const p = spot(e)
        idle = 0
        if (last) {
          const far = Math.hypot(p[0] - last[0], p[1] - last[1])
          if (far < 7) return
          if (far < 260 && !held) { pool.stroke(last[0], last[1], p[0], p[1], Math.min(17, 9 + far * 0.12)); push(p[0], p[1], Math.min(26, far * 0.5)) }
        }
        last = p
      }
      const leave = () => { last = null }
      const down = (e: PointerEvent) => {
        if ((e.target as Element).closest("a, button, input, [data-dry]")) return
        const p = spot(e)
        if (p[1] > edgeAt(EDGE(el.clientWidth), p[0], el.clientWidth, el.clientHeight)) return
        idle = 0; pool.drop(p[0], p[1], 40); push(p[0], p[1], 190)
      }
      box.addEventListener("pointermove", move, { passive: true }); box.addEventListener("pointerleave", leave); box.addEventListener("pointerdown", down, { passive: true })

      // The ring can be picked up and thrown. A plain tap still opens /dive
      let grab = { x: 0, y: 0, t: 0 }
      const hold = (e: PointerEvent) => { if (e.button) return; held = true; moved = 0; grab = { x: e.clientX, y: e.clientY, t: performance.now() }; at.vx = at.vy = 0; float.setPointerCapture(e.pointerId) }
      const drag = (e: PointerEvent) => {
        if (!held) return
        const dx = e.clientX - grab.x, dy = e.clientY - grab.y, dt = Math.max(8, performance.now() - grab.t) / 1000
        moved += Math.hypot(dx, dy); at.x += dx; at.y += dy
        at.vx = at.vx * 0.5 + (dx / dt) * 0.5; at.vy = at.vy * 0.5 + (dy / dt) * 0.5
        grab = { x: e.clientX, y: e.clientY, t: performance.now() }
      }
      const release = () => { if (!held) return; held = false; const v = Math.hypot(at.vx, at.vy), m = 900; if (v > m) { at.vx *= m / v; at.vy *= m / v } }
      const click = (e: MouseEvent) => {
        if (moved > 8) { e.preventDefault(); moved = 0; return }
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return
        e.preventDefault()
        for (const [k, s] of [[0, 70], [90, 54], [190, 40]]) setTimeout(() => pool.drop(home.x + at.x, home.y + at.y, s), k)
        box.dataset.leaving = ""
        setTimeout(() => router.push("/dive"), 520)
      }
      const nodrag = (e: Event) => e.preventDefault()
      float.addEventListener("pointerdown", hold); float.addEventListener("pointermove", drag); float.addEventListener("pointerup", release); float.addEventListener("pointercancel", release)
      float.addEventListener("click", click); float.addEventListener("dragstart", nodrag)

      undo = () => {
        clearTimeout(hello)
        box.removeEventListener("pointermove", move); box.removeEventListener("pointerleave", leave); box.removeEventListener("pointerdown", down)
        float.removeEventListener("pointerdown", hold); float.removeEventListener("pointermove", drag); float.removeEventListener("pointerup", release); float.removeEventListener("pointercancel", release)
        float.removeEventListener("click", click); float.removeEventListener("dragstart", nodrag)
        pool.stop(); water.current = null; delete box.dataset.live; delete box.dataset.leaving
      }
    }).catch(() => { /* the still pool is fine */ })

    return () => { gone = true; undo() }
  }, [router])

  const flip = () => {
    const to = NEXT[light ?? "day"].to
    setLight(to)
    root.current!.dataset.light = to
    water.current?.setLight(to)
  }
  const next = NEXT[light ?? "day"]

  return (
    <section ref={root} data-light="day" className="pa-pool" suppressHydrationWarning>
      <script dangerouslySetInnerHTML={{ __html: "try{var h=new Date().getHours();document.currentScript.parentNode.dataset.light=h>=7&&h<16?'day':h>=16&&h<19||h==6?'sunset':'night'}catch(e){}" }} />
      <div aria-hidden="true" className="pa-pool-still" />
      <canvas ref={canvas} aria-hidden="true" className="pa-pool-water" />
      <div className="pa-pool-body">{children}</div>
      <Link ref={ring} href="/dive" prefetch className="pa-ring" draggable={false}>
        <svg viewBox="0 0 200 200" aria-hidden="true">
          <defs>
            <radialGradient id="pa-tube" cx="50%" cy="50%" r="50%">
              <stop offset=".5" stopColor="#000" stopOpacity=".3" /><stop offset=".6" stopColor="#000" stopOpacity=".06" /><stop offset=".73" stopColor="#fff" stopOpacity=".5" /><stop offset=".84" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".32" />
            </radialGradient>
          </defs>
          <g fill="none" strokeWidth="48">
            <circle cx="100" cy="100" r="75" stroke="#fffaf0" />
            <circle cx="100" cy="100" r="75" stroke="#ff5a43" pathLength="12" strokeDasharray="1.5 1.5" />
          </g>
          <path fillRule="evenodd" fill="url(#pa-tube)" d="M100 1a99 99 0 1 0 0 198 99 99 0 0 0 0-198Zm0 48a51 51 0 1 1 0 102 51 51 0 0 1 0-102Z" />
          <path d="M35 62A75 75 0 0 1 82 27" fill="none" stroke="#fff" strokeOpacity=".8" strokeWidth="7" strokeLinecap="round" />
        </svg>
        <span>Dive in</span>
      </Link>
      <div className="pa-pool-deck">
        {deck}
        <button type="button" onClick={flip} className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full border border-border bg-card px-4 text-sm font-semibold text-foreground transition-colors hover:bg-secondary">
          <next.Icon className="h-4 w-4" aria-hidden="true" />{next.label}
        </button>
      </div>
    </section>
  )
}
