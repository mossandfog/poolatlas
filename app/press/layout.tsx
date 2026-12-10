import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Press Kit | Pool Atlas",
  description:
    "News, press releases and media resources from Pool Atlas, the editors' ranking of the world's best hotel pools.",
  alternates: { canonical: "/press" },
}

export default function PressLayout({ children }: { children: React.ReactNode }) {
  return children
}
