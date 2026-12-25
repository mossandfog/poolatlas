"use client"

import { useEffect, useRef, useState } from "react"

const TOP = 0.9
const BOTTOM = 3.8

// The tile you find on a pool's edge. It counts the metres down the homepage, and a tap brings you back up.
export function DepthMarker() {
  const [depth, setDepth] = useState(TOP)
  const [shown, setShown] = useState(false)
  const frame = useRef(0)

  useEffect(() => {
    const read = () => {
      frame.current = 0
      const max = document.documentElement.scrollHeight - innerHeight
      const down = Math.min(1, Math.max(0, scrollY / Math.max(1, max)))
      setDepth(Math.round((TOP + (BOTTOM - TOP) * (down > 0.995 ? 1 : down)) * 10) / 10)
      setShown(scrollY > innerHeight * 0.8)
    }
    const onScroll = () => { if (!frame.current) frame.current = requestAnimationFrame(read) }
    read()
    addEventListener("scroll", onScroll, { passive: true }); addEventListener("resize", onScroll)
    return () => { removeEventListener("scroll", onScroll); removeEventListener("resize", onScroll); cancelAnimationFrame(frame.current) }
  }, [])

  const bottom = depth >= BOTTOM
  return (
    <button
      type="button"
      onClick={() => scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" })}
      aria-label="Back up to the surface"
      title="Back up to the surface"
      tabIndex={shown ? 0 : -1}
      data-shown={shown || undefined}
      className="pa-depth"
    >
      <span className="pa-depth-tile"><b>{depth.toFixed(1)}</b><i>m</i></span>
      {bottom ? <span className="pa-depth-note">You touched the bottom. Swim back up?</span> : null}
    </button>
  )
}
