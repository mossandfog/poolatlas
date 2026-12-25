"use client"

import { useEffect, useRef, type ReactNode } from "react"
import type { Edge } from "@/lib/water"

const EDGE = (w: number): Edge => (w < 700 ? { side: -1, base: 34, amp: 12, freq: 4.6, phase: 0.4 } : { side: -1, base: 54, amp: 30, freq: 5.4, phase: 3.4 })

// Every page ends in deep water, with the name on the bottom of the pool. The water only starts when someone gets this far.
export function DeepEnd({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const box = root.current!, el = canvas.current!
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    let undo = () => {}
    let gone = false
    const near = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      near.disconnect()
      const mark = new Image()
      mark.src = "/images/poolatlas-logotype-white.png"
      Promise.all([import("@/lib/water"), mark.decode()]).then(([{ start }]) => {
        if (gone) return
        let idle = 0
        const pool = start(el, {
          light: "deep",
          edge: () => EDGE(el.clientWidth),
          paint: (ctx) => {
            const spot = box.querySelector<HTMLElement>("[data-mark]")!.getBoundingClientRect(), r = el.getBoundingClientRect()
            ctx.drawImage(mark, spot.left - r.left, spot.top - r.top, spot.width, spot.height)
          },
          onFrame: (dt) => { idle += dt; if (idle > 3.4) { idle = 0; pool!.drop(el.clientWidth * Math.random(), el.clientHeight * (0.2 + Math.random() * 0.75), 24) } },
        })
        if (!pool) return
        box.dataset.live = ""
        let last: [number, number] | null = null
        const at = (e: PointerEvent): [number, number] => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] }
        const move = (e: PointerEvent) => {
          const p = at(e)
          if (last) { const far = Math.hypot(p[0] - last[0], p[1] - last[1]); if (far < 7) return; if (far < 260) pool.stroke(last[0], last[1], p[0], p[1], Math.min(17, 9 + far * 0.12)) }
          last = p; idle = 0
        }
        const leave = () => { last = null }
        const down = (e: PointerEvent) => { if (!(e.target as Element).closest("a, button")) { const p = at(e); pool.drop(p[0], p[1], 44) } }
        box.addEventListener("pointermove", move, { passive: true }); box.addEventListener("pointerleave", leave); box.addEventListener("pointerdown", down, { passive: true })
        undo = () => { box.removeEventListener("pointermove", move); box.removeEventListener("pointerleave", leave); box.removeEventListener("pointerdown", down); pool.stop(); delete box.dataset.live }
      }).catch(() => { /* the still version is fine */ })
    }, { rootMargin: "300px" })
    near.observe(box)
    return () => { gone = true; near.disconnect(); undo() }
  }, [])

  return (
    <div ref={root} className="pa-deep dark">
      <div aria-hidden="true" className="pa-deep-still" />
      <canvas ref={canvas} aria-hidden="true" className="pa-pool-water" />
      {children}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img data-mark src="/images/poolatlas-logotype-white.png" alt="" width={2942} height={635} loading="lazy" className="pa-deep-mark" />
    </div>
  )
}
