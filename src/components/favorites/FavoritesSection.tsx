/** Shared by the item rows (buttons) and the collection rows (links). */
export const FAVORITE_ROW =
  "flex w-full cursor-pointer items-center gap-2.5 px-3 py-1.5 text-left font-mono text-xs transition-colors hover:bg-muted/60 focus-visible:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"

interface FavoritesSectionProps {
  title: string
  count: number
  /** Shown at the right of the heading. */
  action: React.ReactNode
  /** `<li>` rows. */
  children: React.ReactNode
}

/** One titled, bordered list on the favorites page. */
export function FavoritesSection({ title, count, action, children }: FavoritesSectionProps) {
  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          {title} ({count})
        </h2>
        {action}
      </div>
      <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
        {children}
      </ul>
    </section>
  )
}
