"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { ArrowLeft, CalendarCheck, Check, Link2, RotateCcw } from "lucide-react"
import { pools } from "@/lib/pool-data"
import { bookingFor, bookingForMonth } from "@/lib/booking"
import { BOOKING_REL } from "@/lib/affiliate"
import { currentMonth, monthName } from "@/lib/seasons"
import { decodeAnswers, encodeAnswers, findMatches, MOOD_CHOICES, REGIONS, VIEW_CHOICES, WHO, type Answers } from "@/lib/matchmaker"
import { DiamondButton } from "@/components/diamond-button"

const STEPS = ["who", "view", "mood", "month", "region"] as const
const QUESTIONS = {
  who: "Who's swimming?",
  view: "What do you want to look at?",
  mood: "What's the pool like?",
  month: "When could you go?",
  region: "How far would you fly?",
}
const choice = "rounded-2xl border border-border bg-card text-left text-foreground transition-colors hover:border-primary hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
const skip = "mt-6 text-sm font-medium text-muted-foreground underline underline-offset-4 hover:text-foreground"

export function Finder() {
  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState<Partial<Answers>>({})
  const [copied, setCopied] = useState(false)
  const [now, setNow] = useState(1)
  const heading = useRef<HTMLHeadingElement>(null)
  const done = step >= STEPS.length

  // A shared link opens straight on its matches; Back steps through the questions
  useEffect(() => {
    setNow(currentMonth())
    const open = () => {
      const a = decodeAnswers(new URLSearchParams(location.search).get("a"))
      const who = new URLSearchParams(location.search).get("who")
      if (a) { setAnswers(a); setStep(STEPS.length) }
      // From the homepage, with the first question already answered
      else if (WHO.some((w) => w.id === who)) { setAnswers({ who: who as Answers["who"] }); setStep(1) }
      else setStep((s) => (s >= STEPS.length ? 0 : s))
    }
    open()
    window.addEventListener("popstate", open)
    return () => window.removeEventListener("popstate", open)
  }, [])

  const answer = (value: Partial<Answers>) => {
    const next = { ...answers, ...value }
    setAnswers(next)
    setStep(step + 1)
    if (step + 1 >= STEPS.length) history.pushState(null, "", `?a=${encodeAnswers(next as Answers)}`)
    setTimeout(() => heading.current?.focus({ preventScroll: true }), 0)
    if (window.scrollY > 200) window.scrollTo({ top: 0 })
  }
  const restart = () => { history.pushState(null, "", location.pathname); setAnswers({}); setStep(0) }

  const matches = useMemo(() => (done ? findMatches(answers as Answers) : []), [done, answers])
  const key = STEPS[step]

  if (done) {
    const month = (answers as Answers).month
    return (
      <div>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 ref={heading} tabIndex={-1} className="font-[family-name:var(--font-display)] text-3xl font-semibold tracking-[-0.025em] text-foreground outline-none md:text-4xl">Three pools for you</h2>
          <div className="flex gap-2">
            <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(location.href); setCopied(true); setTimeout(() => setCopied(false), 2000) } catch { /* no clipboard */ } }} className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-secondary">
              {copied ? <Check className="h-4 w-4" /> : <Link2 className="h-4 w-4" />}{copied ? "Copied" : "Copy the link"}
            </button>
            <button type="button" onClick={restart} className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-secondary"><RotateCcw className="h-4 w-4" />Start over</button>
          </div>
        </div>
        <ol className="mt-8 space-y-10">
          {matches.map(({ pool, reasons }, i) => {
            const link = month && month !== now ? bookingForMonth(pool, month, "find_match") ?? bookingFor(pool, "find_match") : bookingFor(pool, "find_match")
            return (
              <li key={pool.id} data-pool-card className="pa-headline-in grid gap-5 md:grid-cols-[1.25fr_1fr] md:items-center md:gap-10" style={{ animationDelay: `${i * 120}ms` }}>
                <Link href={`/pools/${pool.slug}`} data-pool-photo className="relative block aspect-[3/2] overflow-hidden rounded-2xl bg-muted"><Image src={pool.image} alt={`${pool.name} at ${pool.hotel}`} fill sizes="(min-width: 768px) 55vw, 100vw" className="object-cover" priority={i === 0} /></Link>
                <div>
                  <p className="text-sm font-semibold text-primary">{i === 0 ? "Your best match" : i === 1 ? "Close behind" : "The wild card"}</p>
                  <h3 className="mt-1 font-[family-name:var(--font-display)] text-2xl font-semibold leading-tight tracking-[-0.02em] text-foreground md:text-3xl"><Link href={`/pools/${pool.slug}`} className="hover:text-primary">{pool.hotel}</Link></h3>
                  <p className="mt-1 text-muted-foreground">{pool.location}, {pool.country}. No. {pool.rank} in the world.</p>
                  {reasons.length ? <ul className="mt-4 space-y-1.5">{reasons.map((r) => <li key={r} className="flex items-center gap-2 text-sm font-medium text-foreground"><Check className="h-4 w-4 text-primary" aria-hidden="true" />{r}</li>)}</ul> : null}
                  <p className="mt-4 text-sm leading-relaxed text-foreground/80 line-clamp-4">{pool.description}</p>
                  <div className="mt-5 flex items-center gap-2">
                    {link ? <a href={link.href} target="_blank" rel={BOOKING_REL} className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90"><CalendarCheck className="h-4 w-4" aria-hidden="true" />{link.label}</a> : null}
                    <Link href={`/pools/${pool.slug}`} className="rounded-full border border-border px-5 py-2.5 text-sm font-semibold text-foreground hover:bg-secondary">See the pool</Link>
                    <DiamondButton poolId={pool.id} />
                  </div>
                </div>
              </li>
            )
          })}
        </ol>
        <p className="mt-10 text-xs text-muted-foreground">Matched from our own listings and rankings. We may earn a commission when you book, at no cost to you.</p>
      </div>
    )
  }

  return (
    <div className="min-h-[26rem]">
      <div className="flex items-center gap-4">
        {step > 0 ? <button type="button" onClick={() => setStep(step - 1)} aria-label="Back a question" className="grid h-10 w-10 place-items-center rounded-full border border-border text-foreground hover:bg-secondary"><ArrowLeft className="h-4 w-4" /></button> : null}
        <div className="grid flex-1 grid-cols-5 gap-1.5" role="progressbar" aria-valuemin={1} aria-valuemax={5} aria-valuenow={step + 1} aria-label="Question">
          {STEPS.map((s, i) => <span key={s} className={`h-1.5 rounded-full ${i <= step ? "bg-primary" : "bg-border"}`} />)}
        </div>
      </div>
      <h2 key={key} ref={heading} tabIndex={-1} className="pa-headline-in mt-8 font-[family-name:var(--font-display)] text-3xl font-semibold tracking-[-0.025em] text-foreground outline-none md:text-4xl">{QUESTIONS[key]}</h2>

      {key === "who" ? (
        <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {WHO.map((w) => <button key={w.id} type="button" onClick={() => answer({ who: w.id })} className={`${choice} px-5 py-8 font-[family-name:var(--font-display)] text-xl font-semibold leading-tight`}>{w.label}</button>)}
        </div>
      ) : key === "view" ? (
        <>
          <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
            {VIEW_CHOICES.map((v) => {
              const p = pools.find((x) => x.id === v.poolId)!
              return (
                <button key={v.id} type="button" onClick={() => answer({ view: v.id })} className="group relative aspect-[4/3] overflow-hidden rounded-2xl bg-muted text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background">
                  <Image src={p.image} alt="" fill sizes="(min-width: 768px) 24vw, 48vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
                  <span className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                  <span className="absolute inset-x-4 bottom-3 font-[family-name:var(--font-display)] text-lg font-semibold leading-tight text-white sm:text-xl">{v.label}</span>
                </button>
              )
            })}
          </div>
          <button type="button" onClick={() => answer({ view: "any" })} className={skip}>Surprise me</button>
        </>
      ) : key === "mood" ? (
        <>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {MOOD_CHOICES.map((m) => (
              <button key={m.id} type="button" onClick={() => answer({ mood: m.id })} className={`${choice} px-5 py-5`}>
                <span className="block font-[family-name:var(--font-display)] text-xl font-semibold leading-tight">{m.label}</span>
                <span className="mt-1 block text-sm text-muted-foreground">{m.note}</span>
              </button>
            ))}
          </div>
          <button type="button" onClick={() => answer({ mood: "any" })} className={skip}>No preference</button>
        </>
      ) : key === "month" ? (
        <>
          <div className="mt-6 grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6 sm:gap-3">
            {Array.from({ length: 12 }, (_, i) => ((now - 1 + i) % 12) + 1).map((m) => <button key={m} type="button" onClick={() => answer({ month: m })} className={`${choice} px-3 py-5 text-center text-base font-semibold`}>{monthName(m)}</button>)}
          </div>
          <button type="button" onClick={() => answer({ month: 0 })} className={skip}>Any time at all</button>
        </>
      ) : (
        <>
          <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-3">
            {REGIONS.map((r) => <button key={r} type="button" onClick={() => answer({ region: r })} className={`${choice} px-5 py-6 font-[family-name:var(--font-display)] text-xl font-semibold leading-tight`}>{r === "Americas" ? "The Americas" : r === "Middle East" ? "The Middle East" : r}</button>)}
          </div>
          <button type="button" onClick={() => answer({ region: "any" })} className="mt-4 w-full rounded-2xl bg-primary px-5 py-5 font-[family-name:var(--font-display)] text-xl font-semibold text-primary-foreground hover:bg-primary/90">Anywhere in the world</button>
        </>
      )}
    </div>
  )
}
