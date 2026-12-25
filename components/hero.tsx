import Link from "next/link"
import { PoolSearch } from "@/components/pool-search"
import { HomePool } from "@/components/water/home-pool"
import { siteStats, RANKINGS_REVIEWED, getSeasonNote, type Edition } from "@/lib/editorial-calendar"

// The cover is a pool, with the headline painted on the bottom. See components/water/home-pool.tsx
export function Hero({ edition }: { edition: Edition }) {
  const note = getSeasonNote()

  return (
    <HomePool
      deck={
        <p className="text-sm text-muted-foreground">
          <span className="font-medium text-foreground max-sm:hidden">{edition.season} {edition.seasonYear}.</span>{" "}
          {note ? <Link href={note.href} className="underline decoration-border underline-offset-4 hover:text-foreground">{note.label}</Link> : <>Rankings reviewed {RANKINGS_REVIEWED}.</>}
        </p>
      }
    >
      <h1 data-floor className="pa-pool-title">The world’s best hotel pools, ranked.</h1>
      <p className="pa-pool-line">
        {siteStats.poolCount} pools in {siteStats.countryCount} countries.{" "}
        <a href="#rankings" className="max-sm:block max-sm:w-fit max-sm:py-1 underline decoration-1 underline-offset-4">See the rankings</a>
      </p>
      <div data-dry className="mt-6 max-w-xl [&>div]:mx-0 [&>div]:max-w-none">
        <PoolSearch />
      </div>
    </HomePool>
  )
}
