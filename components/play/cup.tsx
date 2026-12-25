"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { CalendarCheck, Check, Share2, Trophy, Undo2 } from "lucide-react"
import { pools, type Pool } from "@/lib/pool-data"
import { decodeBracket, DUELS, encodeBracket, fieldFor, LANES, newBracket, play, roundName, tasteFrom, type Bracket, type Lane } from "@/lib/pool-cup"
import { similarPools } from "@/lib/pool-tags"
import { bookingFor } from "@/lib/booking"
import { BOOKING_REL } from "@/lib/affiliate"
import { DiamondButton } from "@/components/diamond-button"
import { PoolCard } from "@/components/pool-card"

const KEY = "poolatlas-cup"
const readShelf = (): number[] => {
  try { const v = JSON.parse(localStorage.getItem(KEY) || "[]"); return Array.isArray(v) ? v.filter((n) => typeof n === "number") : [] } catch { return [] }
}
const display = "font-[family-name:var(--font-display)] tracking-[-0.025em]"
const byId = (id: number) => pools.find((p) => p.id === id)

export function Cup() {
  const [bracket, setBracket] = useState<Bracket | null>(null)
  const [friend, setFriend] = useState<Pool | null>(null)
  const [invited, setInvited] = useState(false)
  const [picks, setPicks] = useState<(0 | 1)[]>([])
  const [chosen, setChosen] = useState<0 | 1 | null>(null)
  const [shelf, setShelf] = useState<number[]>([])
  const [copied, setCopied] = useState(false)
  const top = useRef<HTMLDivElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    const q = new URLSearchParams(location.search)
    const shared = decodeBracket(q.get("b"))
    setBracket(shared ?? newBracket("open"))
    setInvited(!!shared)
    setFriend(shared ? byId(Number(q.get("c"))) ?? null : null)
    setShelf(readShelf())
    return () => { if (timer.current) clearTimeout(timer.current) }
  }, [])

  const field = useMemo(() => (bracket ? fieldFor(bracket) : []), [bracket])
  const state = useMemo(() => (field.length ? play(field, picks) : null), [field, picks])

  const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches
  const toTop = () => top.current?.scrollIntoView({ block: "start", behavior: calm() ? "auto" : "smooth" })

  const choose = (side: 0 | 1) => {
    if (chosen !== null || !state?.current) return
    const next = [...picks, side]
    const settle = () => {
      setPicks(next)
      setChosen(null)
      const end = play(field, next).champion
      if (end) {
        const s = [end.id, ...readShelf()].slice(0, 60)
        setShelf(s)
        try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* private window: no shelf, still a champion */ }
        toTop()
      }
    }
    if (calm()) return settle()
    setChosen(side)
    timer.current = setTimeout(settle, 620)
  }

  // Left and right arrows pick a side
  const latest = useRef(choose)
  latest.current = choose
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || (e.target as Element)?.closest?.("input, textarea, select, [role=dialog]")) return
      if (e.key === "ArrowLeft") latest.current(0)
      if (e.key === "ArrowRight") latest.current(1)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  const start = (lane: Lane) => {
    if (timer.current) clearTimeout(timer.current)
    setBracket(newBracket(lane)); setPicks([]); setChosen(null); setFriend(null); setInvited(false)
    history.replaceState(null, "", "/play/cup")
    if (state?.champion) toTop()
  }

  const heading = (
    <h1 className={`${display} text-3xl font-semibold leading-[1.02] text-foreground md:text-5xl`}>The Pool Cup</h1>
  )

  if (!bracket || !state)
    return <div>{heading}<div className="mt-6 h-[70svh] animate-pulse rounded-3xl bg-muted" aria-label="Dealing sixteen pools" /></div>

  if (state.champion) return (
    <div ref={top} className="scroll-mt-20">
      <Result champion={state.champion} duels={state.duels} field={field} bracket={bracket} friend={friend} shelf={shelf} copied={copied} setCopied={setCopied} start={start} />
    </div>
  )

  const duel = state.current!
  return (
    <div ref={top} className="scroll-mt-20">
      <div className="flex flex-col justify-between gap-x-8 gap-y-3 sm:flex-row sm:items-end">
        <div>
          {heading}
          <p className="mt-1.5 text-muted-foreground md:text-lg">{invited && picks.length === 0 ? "A friend sent you these. Do you agree?" : "Which one would you rather be in?"}</p>
        </div>
        {picks.length === 0 ? (
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Which pools are playing">
            {(Object.keys(LANES) as Lane[]).map((l) => (
              <button key={l} type="button" onClick={() => start(l)} aria-pressed={bracket.lane === l} className={`shrink-0 whitespace-nowrap rounded-full border px-3.5 py-2 text-sm font-medium transition-colors ${bracket.lane === l ? "border-foreground bg-foreground text-background" : "border-border text-foreground hover:bg-secondary"}`}>{LANES[l].label}</button>
            ))}
          </div>
        ) : (
          <button type="button" onClick={() => { if (chosen === null) setPicks(picks.slice(0, -1)) }} className="inline-flex items-center gap-2 self-start py-2 text-sm sm:self-auto font-medium text-foreground hover:text-primary"><Undo2 className="h-4 w-4" />Take that back</button>
        )}
      </div>

      <div className="mt-4 flex items-center gap-3 text-sm md:mt-6">
        <p className="shrink-0 font-semibold text-foreground" aria-live="polite">{roundName(duel)}{duel.of > 1 ? <span className="font-normal text-muted-foreground"> {duel.index + 1} of {duel.of}</span> : null}</p>
        <div className="flex flex-1 gap-1" aria-hidden="true">
          {Array.from({ length: DUELS }, (_, i) => <span key={i} className={`h-1.5 flex-1 rounded-full transition-colors duration-500 ${i < picks.length ? "bg-primary" : i === picks.length ? "bg-accent" : "bg-border"} ${i === 8 || i === 12 || i === 14 ? "ml-2" : ""}`} />)}
        </div>
      </div>

      <div className="relative mt-3 grid gap-2 md:mt-4 md:grid-cols-2 md:gap-4">
        {[duel.a, duel.b].map((p, i) => (
          <button
            key={`${picks.length}-${p.id}`}
            type="button"
            onClick={() => choose(i as 0 | 1)}
            data-duel={chosen === null ? undefined : chosen === i ? "won" : "sunk"}
            className="pa-duel group relative block h-[calc((100svh-17.5rem)/2)] min-h-[11.5rem] w-full overflow-hidden rounded-2xl bg-[oklch(0.42_0.085_220)] text-left focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background md:h-[min(62vh,600px)] md:rounded-3xl"
          >
            <Image src={p.image} alt="" fill priority sizes="(min-width: 768px) 50vw, 100vw" className="object-cover transition-transform duration-[900ms] ease-out md:group-hover:scale-[1.03]" />
            <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
            <span className="absolute inset-x-4 bottom-3.5 text-white md:inset-x-7 md:bottom-6">
              <span className={`${display} block text-xl font-semibold leading-tight text-balance md:text-3xl`}>{p.hotel}</span>
              <span className="mt-0.5 block text-sm text-white/85 md:mt-1 md:text-base">{p.location.includes(p.country) ? p.location : `${p.location}, ${p.country}`}</span>
            </span>
          </button>
        ))}
        <span aria-hidden="true" className={`${display} pointer-events-none absolute left-1/2 top-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-background text-lg font-semibold text-foreground shadow-lg transition-opacity md:h-16 md:w-16 md:text-2xl ${chosen === null ? "" : "opacity-0"}`}>or</span>
        {/* The next pair, fetched early so it's there when you are */}
        <NextUp field={field} picks={picks} />
      </div>
      <p className="mt-4 hidden text-sm text-muted-foreground md:block">Tap a photo, or use the left and right arrow keys.</p>
    </div>
  )
}

function NextUp({ field, picks }: { field: Pool[]; picks: (0 | 1)[] }) {
  const next = [0, 1].map((s) => play(field, [...picks, s as 0 | 1]).current).find(Boolean)
  if (!next) return null
  return (
    <span className="pointer-events-none absolute h-px w-px overflow-hidden opacity-0" aria-hidden="true">
      {[next.a, next.b].map((p) => <Image key={p.id} src={p.image} alt="" width={1} height={1} loading="eager" sizes="(min-width: 768px) 50vw, 100vw" />)}
    </span>
  )
}

interface ResultProps {
  champion: Pool; duels: { a: Pool; b: Pool; winner?: Pool }[]; field: Pool[]; bracket: Bracket; friend: Pool | null
  shelf: number[]; copied: boolean; setCopied: (v: boolean) => void; start: (l: Lane) => void
}

function Result({ champion, duels, field, bracket, friend, shelf, copied, setCopied, start }: ResultProps) {
  const last = duels[duels.length - 1]
  const runnerUp = last.a.id === champion.id ? last.b : last.a
  const booking = bookingFor(champion, "pool_cup")
  const also = similarPools(champion, pools.filter((p) => !field.includes(p) || p.id === champion.id))
  const wins = shelf.filter((id) => id === champion.id).length
  const trophies = [...new Set(shelf)].map((id) => ({ pool: byId(id), n: shelf.filter((x) => x === id).length })).filter((t): t is { pool: Pool; n: number } => !!t.pool)
  const played = shelf.length

  const share = async () => {
    const url = `https://poolatlas.io/play/cup?b=${encodeBracket(bracket)}&c=${champion.id}`
    const text = `My Pool Cup champion is in, out of 16 pools. Play the same 16 and see if you agree:`
    try {
      if (navigator.share && window.matchMedia("(pointer: coarse)").matches) await navigator.share({ text, url })
      else {
        await navigator.clipboard.writeText(`${text}\n${url}`)
        setCopied(true)
        setTimeout(() => setCopied(false), 2200)
      }
    } catch { /* closed the share sheet */ }
  }

  return (
    <div>
      <div className="relative overflow-hidden rounded-3xl bg-muted">
        <Link href={`/pools/${champion.slug}`} data-pool-photo className="pa-cover-in relative block h-[62svh] min-h-[26rem] md:h-[70vh] md:max-h-[720px]">
          <Image src={champion.image} alt={`${champion.name} at ${champion.hotel}`} fill priority sizes="(min-width: 1280px) 1216px, 100vw" className="object-cover" />
          <span className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
          <span className="pa-headline-in absolute inset-x-5 bottom-6 text-white md:inset-x-10 md:bottom-9">
            <span className="flex items-center gap-2 font-semibold text-white"><Trophy className="h-5 w-5" aria-hidden="true" />{wins > 1 ? `Champion again, that's ${wins} times` : "Your champion"}</span>
            <span className={`${display} mt-2 block text-4xl font-semibold leading-[1.02] text-balance md:text-6xl`}>{champion.hotel}</span>
            <span className="mt-2 block text-white/85 md:text-lg">{champion.location}, {champion.country}. It beat {runnerUp.hotel} in the final.</span>
          </span>
        </Link>
        <div className="absolute right-4 top-4"><DiamondButton poolId={champion.id} className="h-11 w-11" /></div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button type="button" onClick={share} className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground hover:bg-primary/90">
          {copied ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}{copied ? "Copied, now paste it somewhere" : "Send a friend the same 16"}
        </button>
        {booking ? (
          <a href={booking.href} target="_blank" rel={BOOKING_REL} className="inline-flex items-center gap-2 rounded-full border border-border px-5 py-3 text-sm font-semibold text-foreground hover:bg-secondary"><CalendarCheck className="h-4 w-4" />{booking.label}</a>
        ) : null}
        <button type="button" onClick={() => start(bracket.lane)} className="px-3 py-3 text-sm font-semibold text-primary underline-offset-4 hover:underline">Play another 16</button>
      </div>

      <div className="mt-10 grid gap-10 border-t border-border pt-10 md:grid-cols-[1.4fr_1fr] md:gap-16">
        <div>
          {friend ? (
            <p className={`${display} mb-6 text-2xl font-semibold leading-snug text-foreground md:text-3xl`}>
              {friend.id === champion.id ? "You and your friend crowned the same pool. Book two rooms!" : <>Your friend crowned <Link href={`/pools/${friend.slug}`} className="text-primary underline-offset-4 hover:underline">{friend.hotel}</Link>. You two should talk.</>}
            </p>
          ) : null}
          <p className={`${display} font-semibold leading-snug text-balance text-foreground ${friend ? "text-xl" : "text-2xl md:text-3xl"}`}>{tasteFrom(duels)}</p>
        </div>
        <div>
          <h2 className="font-semibold text-foreground">{played === 1 ? "Your trophy shelf" : `Your trophy shelf, ${played} cups`}</h2>
          <ul className="mt-3 flex flex-wrap gap-2.5">
            {trophies.slice(0, 12).map(({ pool, n }) => (
              <li key={pool.id}>
                <Link href={`/pools/${pool.slug}`} data-pool-photo title={pool.hotel} className="relative block h-16 w-16 rounded-full bg-muted ring-2 ring-accent ring-offset-2 ring-offset-background transition-transform hover:scale-105">
                  <Image src={pool.image} alt={pool.hotel} fill sizes="64px" className="rounded-full object-cover" />
                  {n > 1 ? <span className="absolute -bottom-1 -right-1 flex h-6 min-w-6 items-center justify-center rounded-full bg-foreground px-1 text-xs font-bold text-background">{n}<span className="sr-only"> wins</span></span> : null}
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm text-muted-foreground">Champions stay here, on this device.</p>
        </div>
      </div>

      <h2 className={`${display} mt-14 text-2xl font-semibold text-foreground`}>If you like {champion.hotel}</h2>
      <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {also.map((p) => <PoolCard key={p.id} pool={p} />)}
      </div>
    </div>
  )
}
