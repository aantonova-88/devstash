import { Pin } from "lucide-react"

/** Static marker on pinned items; pinning itself happens in the item drawer. */
export function PinnedIcon() {
  return (
    <span role="img" aria-label="Pinned" title="Pinned" className="shrink-0">
      <Pin className="h-3.5 w-3.5 fill-primary text-primary" />
    </span>
  )
}
