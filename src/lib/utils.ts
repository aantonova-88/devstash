export { cn } from "cn";

export function relativeTime(date: Date | string) {
  const diff = Date.now() - new Date(date).getTime()
  const m = Math.floor(diff / 60000)
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  return `${Math.floor(h / 24)}d ago`
}

/**
 * Calendar-day label: "Today", "Yesterday" or "6 days ago". Days are counted in
 * the runtime's time zone, so call it on the server only — a client component
 * could render a different day while hydrating.
 */
export function relativeDay(date: Date | string) {
  const startOfDay = (d: Date) =>
    new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  // Rounded because a day is 23 or 25 hours long when the clocks change.
  const days = Math.round(
    (startOfDay(new Date()) - startOfDay(new Date(date))) / 86_400_000
  )
  if (days <= 0) return "Today"
  if (days === 1) return "Yesterday"
  return `${days} days ago`
}

/** Absolute date for detail views, e.g. "May 03, 2026". */
export function formatDate(date: Date | string) {
  return new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  })
}

export function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  const kb = bytes / 1024
  if (kb < 1024) return `${kb.toFixed(1)} KB`
  return `${(kb / 1024).toFixed(1)} MB`
}
