import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Pool Atlas Badges for Ranked Hotels | Pool Atlas",
  description:
    "Ranked hotels can embed an official Pool Atlas badge on their website, in press kits and in email signatures.",
  alternates: { canonical: "/badges" },
}

export default function BadgesLayout({ children }: { children: React.ReactNode }) {
  return children
}
