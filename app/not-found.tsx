import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Header } from "@/components/header"
import { HomePool } from "@/components/water/home-pool"

export const metadata = { title: "Page not found | Pool Atlas" }

export default function NotFound() {
  return (
    <main className="min-h-screen bg-background">
      <Header />
      <div className="pt-16">
        <HomePool deck={<p className="text-sm text-muted-foreground">Error 404, for the record.</p>}>
          <h1 data-floor className="pa-pool-title">Nothing down here.</h1>
          <p className="pa-pool-line max-w-md">This page has moved, or it never had any water in it.</p>
          <div data-dry className="mt-5 flex flex-wrap gap-3">
            <Button asChild size="lg" className="rounded-full"><Link href="/#rankings">See the rankings</Link></Button>
            <Button asChild size="lg" variant="secondary" className="rounded-full"><Link href="/">Back to dry land</Link></Button>
          </div>
        </HomePool>
      </div>
    </main>
  )
}
