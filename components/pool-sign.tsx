import type { ReactNode } from "react"

// The enamel sign on the wall by the pool. Our one place to be cheeky in the layout, so use one per page (the house rules on /about are the exception).
// Title: a short order. Line: the punchline. Never use it for closures, prices, bookings or anything a traveler relies on.
export function PoolSign({ title, children, as: Tag = "p", className = "" }: { title: string; children?: ReactNode; as?: "p" | "h3"; className?: string }) {
  return (
    <div className={`pa-sign ${className}`}>
      <Tag className="pa-sign-title">{title}</Tag>
      {children ? <div className="pa-sign-line">{children}</div> : null}
    </div>
  )
}
