"use client"

/** Opens the submit form, which lives in the header (components/header.tsx) */
export function SubmitPoolLink({ className = "" }: { className?: string }) {
  return <button type="button" className={className} onClick={() => window.dispatchEvent(new Event("pa:submit-pool"))}>Submit a pool</button>
}
