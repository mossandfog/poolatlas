"use client"

/** Opens the submit form, which lives in the header (components/header.tsx) */
export function SubmitPoolLink({ className = "", children = "Submit a pool" }: { className?: string; children?: string }) {
  return <button type="button" className={className} onClick={() => window.dispatchEvent(new Event("pa:submit-pool"))}>{children}</button>
}
