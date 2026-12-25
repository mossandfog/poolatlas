"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { Check, Flame, Lightbulb, Share2 } from "lucide-react"
import type { Pool } from "@/lib/pool-data"
import { poolCoordinates, formatDistance } from "@/lib/pool-coordinates"
import { tagsFor, type View } from "@/lib/pool-tags"
import { distanceKm, gameNumber, markFor, MAX_SCORE, poolsForGame, practicePools, ROUNDS, scoreFor } from "@/lib/daily-game"
import { MapCanvas, type MapHandle } from "@/components/atlas/map-canvas"
import { DiamondButton } from "@/components/diamond-button"

interface Guess { lat: number; lng: number; km: number; score: number; hinted: boolean }
interface Saved { day: number; guesses: Guess[]; streak: number; lastWon: number; best: number; played: number }
const KEY = "poolatlas-game"
const EMPTY: Saved = { day: 0, guesses: [], streak: 0, lastWon: 0, best: 0, played: 0 }

const read = (): Saved => {
  try { return { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY) || "{}") } } catch { return EMPTY }
}
const write = (s: Saved) => { try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* private window: play on without saving */ } }

const SETTING: Record<View, string> = { ocean: "the coast", city: "a city", jungle: "the jungle", desert: "the desert", mountain: "the mountains", lake: "a lake", safari: "the bush", garden: "the countryside" }

const cheer = (s: number) =>
  s >= 950 ? "Right on the water!" : s >= 700 ? "Very close." : s >= 400 ? "Right part of the world." : s >= 150 ? "A fair swim away." : "Wrong ocean!"
const verdict = (t: number) =>
  t >= 4500 ? "You've clearly done this for a living." : t >= 3500 ? "Pack your goggles, you know your pools!" : t >= 2200 ? "A solid lap. Tomorrow's five are waiting." : "Plenty of world left to swim."

export function Game() {
  const [number, setNumber] = useState(0)
  const [practice, setPractice] = useState<Pool[] | null>(null)
  const [saved, setSaved] = useState<Saved>(EMPTY)
  const [guesses, setGuesses] = useState<Guess[]>([])
  const [round, setRound] = useState(0)
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(null)
  const [hint, setHint] = useState(false)
  const [done, setDone] = useState(false)
  const [copied, setCopied] = useState(false)
  const map = useRef<MapHandle>(null)
  const top = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const n = gameNumber()
    const s = read()
    setNumber(n)
    setSaved(s)
    if (s.day === n && s.guesses.length) {
      setGuesses(s.guesses)
      if (s.guesses.length >= ROUNDS) setDone(true)
      else setRound(s.guesses.length)
    }
  }, [])

  const five = useMemo(() => practice ?? (number ? poolsForGame(number) : []), [practice, number])
  const pool = five[round]
  const guess = guesses[round]
  const total = guesses.reduce((n, g) => n + g.score, 0)
  const streakAlive = saved.lastWon >= number - 1 ? saved.streak : 0

  const lock = () => {
    if (!pin || !pool || guess) return
    const km = distanceKm(pool, pin)
    const g: Guess = { ...pin, km, score: scoreFor(km, hint), hinted: hint }
    const next = [...guesses, g]
    setGuesses(next)
    if (!practice) {
      const finished = next.length === ROUNDS
      const sum = next.reduce((n, x) => n + x.score, 0)
      const s: Saved = {
        ...saved,
        day: number,
        guesses: next,
        ...(finished
          ? { streak: saved.lastWon === number - 1 ? saved.streak + 1 : 1, lastWon: number, best: Math.max(saved.best, sum), played: saved.played + 1 }
          : {}),
      }
      setSaved(s)
      write(s)
    }
    map.current?.flyTo([pin, poolCoordinates[pool.id]], { maxScale: 10, pad: 56, bottom: 84 })
  }

  const go = useCallback((then: () => void) => {
    then()
    setPin(null)
    setHint(false)
    map.current?.reset()
    top.current?.scrollIntoView({ block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })
  }, [])
  const next = () => go(() => (round + 1 >= ROUNDS ? setDone(true) : setRound(round + 1)))
  const startPractice = () => go(() => { setPractice(practicePools()); setGuesses([]); setRound(0); setDone(false) })

  const share = async () => {
    const text = `Where's This Pool? No. ${number}\n${total.toLocaleString("en-US")} / ${MAX_SCORE.toLocaleString("en-US")}\n${guesses.map((g) => markFor(g.score)).join("")}\nhttps://poolatlas.io/play`
    try {
      if (navigator.share && window.matchMedia("(pointer: coarse)").matches) await navigator.share({ text })
      else {
        await navigator.clipboard.writeText(text)
        setCopied(true)
        setTimeout(() => setCopied(false), 2200)
      }
    } catch { /* closed the share sheet */ }
  }

  if (!pool) return <div className="aspect-[4/3] animate-pulse rounded-2xl bg-muted lg:aspect-[2/1]" aria-label="Loading today's pools" />

  if (done)
    return (
      <div ref={top} className="scroll-mt-24">
        <div className="rounded-3xl bg-[oklch(0.24_0.045_230)] px-6 py-10 text-white sm:px-10 lg:flex lg:items-end lg:justify-between lg:gap-10">
          <div>
            <p className="text-sm font-medium text-white/70">{practice ? "Practice round" : `Today's score, No. ${number}`}</p>
            <p className="mt-1 font-[family-name:var(--font-display)] text-6xl font-medium leading-none tracking-[-0.03em] sm:text-7xl">
              {total.toLocaleString("en-US")}<span className="text-2xl text-white/60 sm:text-3xl"> / {MAX_SCORE.toLocaleString("en-US")}</span>
            </p>
            <p className="mt-4 text-3xl tracking-[0.15em]" aria-hidden="true">{guesses.map((g) => markFor(g.score)).join("")}</p>
            <p className="mt-3 text-lg text-white/85">{verdict(total)}</p>
          </div>
          <div className="mt-8 lg:mt-0">
            {!practice ? (
              <dl className="flex gap-8 text-white">
                <div><dt className="text-sm text-white/70">Days in a row</dt><dd className="mt-0.5 flex items-center gap-1.5 text-2xl font-semibold tabular-nums"><Flame className="h-5 w-5 text-accent" aria-hidden="true" />{saved.streak}</dd></div>
                <div><dt className="text-sm text-white/70">Your best</dt><dd className="mt-0.5 text-2xl font-semibold">{saved.best.toLocaleString("en-US")}</dd></div>
              </dl>
            ) : null}
            <div className="mt-6 flex flex-wrap gap-3">
              {!practice ? (
                <button type="button" onClick={share} className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground hover:bg-primary/90">
                  {copied ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}{copied ? "Copied, now paste it somewhere" : "Share your score"}
                </button>
              ) : null}
              <button type="button" onClick={startPractice} className="rounded-full border border-white/35 px-5 py-3 text-sm font-semibold text-white hover:bg-white/10">Play a practice round</button>
            </div>
            <p className="mt-4 text-sm text-white/70">{practice ? "Practice doesn't count toward your streak." : "Five new pools at midnight."}</p>
          </div>
        </div>

        <h2 className="mt-12 font-[family-name:var(--font-display)] text-2xl font-semibold tracking-[-0.02em] text-foreground">The five you just visited</h2>
        <ol className="mt-4 divide-y divide-border border-y border-border">
          {five.map((p, i) => (
            <li key={p.id} data-pool-card className="flex items-center gap-4 py-4">
              <Link href={`/pools/${p.slug}`} data-pool-photo className="relative h-20 w-24 shrink-0 overflow-hidden rounded-xl bg-muted sm:w-32"><Image src={p.image} alt="" fill sizes="128px" className="object-cover" /></Link>
              <div className="min-w-0 flex-1">
                <Link href={`/pools/${p.slug}`} className="font-[family-name:var(--font-display)] text-lg font-semibold leading-snug text-foreground hover:text-primary">{p.hotel}</Link>
                <p className="text-sm text-muted-foreground">{p.location}, {p.country}. No. {p.rank} in the world.</p>
                {guesses[i] ? <p className="mt-1 text-sm font-medium text-foreground">{markFor(guesses[i].score)} {guesses[i].score} points, {formatDistance(guesses[i].km)} off</p> : null}
              </div>
              <DiamondButton poolId={p.id} />
            </li>
          ))}
        </ol>
        <p className="mt-6 text-muted-foreground">Fell for one? Tap the heart to keep it on your dream list, or <Link href="/find" className="font-medium text-primary underline-offset-4 hover:underline">let us match you with a pool</Link>.</p>
      </div>
    )

  const tags = tagsFor(pool)
  return (
    <div ref={top} className="scroll-mt-24">
      <div className="mb-4 flex items-center justify-between gap-4 text-sm">
        <p className="font-semibold text-foreground">{practice ? "Practice" : `No. ${number}`} <span className="font-normal text-muted-foreground">Pool {round + 1} of {ROUNDS}</span></p>
        <div className="flex items-center gap-4">
          {!practice && streakAlive > 0 ? <span className="inline-flex items-center gap-1 font-semibold tabular-nums text-foreground"><Flame className="h-4 w-4 text-accent" aria-hidden="true" />{streakAlive}<span className="sr-only"> days in a row</span></span> : null}
          <span className="font-semibold text-foreground">{total.toLocaleString("en-US")} <span className="font-normal text-muted-foreground">points</span></span>
        </div>
      </div>
      <div className="mb-4 grid grid-cols-5 gap-1.5" aria-hidden="true">
        {five.map((p, i) => <span key={p.id} className={`h-1.5 rounded-full ${i < guesses.length ? "bg-primary" : i === round ? "bg-accent" : "bg-border"}`} />)}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <figure className="relative m-0 aspect-[4/3] overflow-hidden rounded-2xl bg-muted lg:aspect-auto lg:h-[min(62vh,540px)]">
          <Image key={pool.id} src={pool.image} alt={guess ? `${pool.name} at ${pool.hotel}` : "Today's mystery pool"} fill priority sizes="(min-width: 1024px) 600px, 100vw" className="pa-cover-in object-cover" />
        </figure>

        <div className="flex min-w-0 flex-col gap-3">
          <div className="relative">
          <MapCanvas
            ref={map}
            label="World map. Tap where you think the pool is."
            onTap={guess ? undefined : (lat, lng) => setPin({ lat, lng })}
            markers={[
              ...(guess ? [{ key: "g", lat: guess.lat, lng: guess.lng, kind: "guess" as const }] : pin ? [{ key: "g", ...pin, kind: "guess" as const }] : []),
              ...(guess ? [{ key: "a", ...poolCoordinates[pool.id], kind: "answer" as const }] : []),
            ]}
            lines={guess ? [{ from: guess, to: poolCoordinates[pool.id] }] : []}
            className="aspect-[4/3] rounded-2xl border border-border lg:aspect-auto lg:min-h-0 lg:h-[calc(min(62vh,540px)-4.25rem)]"
          />
          {guess ? (
            <div className="pa-headline-in pointer-events-none absolute inset-x-2 bottom-2 flex items-center justify-between gap-4 rounded-xl border border-border bg-card px-4 py-3 shadow-md">
              <div className="min-w-0">
                <p className="truncate font-[family-name:var(--font-display)] text-lg font-semibold leading-tight text-foreground">{pool.hotel}</p>
                <p className="truncate text-sm text-muted-foreground">{pool.location}, {pool.country}</p>
              </div>
              <p className="shrink-0 text-right text-sm text-muted-foreground"><span className="block text-xl font-semibold leading-tight text-primary">+{guess.score}</span>{formatDistance(guess.km)} off</p>
            </div>
          ) : null}
          </div>
          {!guess ? (
            <div className="flex items-center gap-2">
              <button type="button" onClick={lock} disabled={!pin} className="h-14 flex-1 rounded-full bg-primary px-5 text-base font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:bg-secondary disabled:text-muted-foreground">
                {pin ? "Lock it in" : "Tap the map to guess"}
              </button>
              <button type="button" onClick={() => setHint(true)} disabled={hint} className="inline-flex h-14 items-center gap-2 rounded-full border border-border px-5 text-sm font-semibold text-foreground hover:bg-secondary disabled:text-muted-foreground"><Lightbulb className="h-4 w-4" />Hint</button>
            </div>
          ) : (
            <button type="button" onClick={next} autoFocus className="h-14 rounded-full bg-foreground px-5 text-base font-semibold text-background hover:bg-foreground/85">
              {round + 1 >= ROUNDS ? "See your score" : "Next pool"}
            </button>
          )}
        </div>
      </div>

      <div className="mt-5 min-h-24" aria-live="polite">
        {guess ? (
          <div className="pa-headline-in max-w-3xl">
            <p className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-[-0.02em] text-foreground">{cheer(guess.score)}</p>
            <p className="mt-2 leading-relaxed text-foreground/80 line-clamp-4">{pool.description}</p>
          </div>
        ) : hint ? (
          <p className="text-foreground"><span className="font-semibold">Hint:</span> it&apos;s in {pool.region === "Middle East" ? "the Middle East" : pool.region === "Americas" ? "the Americas" : pool.region}, and the setting is {tags.views.map((v) => SETTING[v]).join(" and ")}. This one is now worth 750.</p>
        ) : (
          <p className="text-muted-foreground">Look for clues: the light, the plants, the roofline. Zoom in for a closer guess. The nearer you land, the more points you get, up to 1,000.</p>
        )}
      </div>
    </div>
  )
}
