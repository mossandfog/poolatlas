import type { Metadata } from "next"
import { Dive } from "@/components/dive/dive"

const title = "Dive In: Chase the Sunset Around the World's Best Pools | Pool Atlas"
const description = "One pool at a time, full screen. Start where the sun is setting this minute and swipe west around the world."

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/dive" },
  openGraph: { title: "Dive in", description, images: [{ url: "/images/share-dive.jpg", width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image", title: "Dive in", description, images: ["/images/share-dive.jpg"] },
}

export default function DivePage() {
  return <Dive />
}
