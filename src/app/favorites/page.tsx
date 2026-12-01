import Link from "next/link"
import { redirect } from "next/navigation"
import { FolderOpen, Star } from "lucide-react"
import { auth } from "@/auth"
import { getRecentCollections } from "@/lib/db/collections"
import { getFavoriteItems } from "@/lib/db/items"
import { relativeDay } from "@/lib/utils"
import { FavoriteItems } from "@/components/favorites/FavoriteItems"
import { FAVORITE_ROW, FavoritesSection } from "@/components/favorites/FavoritesSection"

export default async function FavoritesPage() {
  const session = await auth()
  if (!session?.user?.id) redirect("/sign-in")

  // The shell layout already loads every collection for the sidebar, and
  // `getRecentCollections` is cached per request, so filtering costs no query.
  const [items, allCollections] = await Promise.all([
    getFavoriteItems(session.user.id),
    getRecentCollections(session.user.id),
  ])
  const collections = allCollections.filter((collection) => collection.isFavorite)
  const total = items.length + collections.length

  return (
    <main className="flex-1 overflow-auto p-6">
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex items-center gap-2">
          <Star className="h-5 w-5 shrink-0 fill-yellow-400 text-yellow-400" />
          <h1 className="text-xl font-bold tracking-tight">Favorites</h1>
          <span className="text-sm text-muted-foreground">({total})</span>
        </div>

        {total === 0 && (
          <div className="rounded-lg border border-dashed border-border p-12 flex flex-col items-center gap-2 text-center">
            <Star className="h-6 w-6 text-muted-foreground" />
            <p className="text-sm font-medium">No favorites yet</p>
            <p className="text-sm text-muted-foreground">
              Star an item or a collection to find it here.
            </p>
          </div>
        )}

        {/* Rendered even when empty: it owns the drawer, which must stay open
            when the last favorite item is unstarred from inside it. Day labels
            are made here because they depend on the time zone, so rendering
            them in a client component could mismatch on hydration. */}
        <FavoriteItems
          items={items.map(({ updatedAt, ...item }) => ({
            ...item,
            dateLabel: relativeDay(updatedAt),
          }))}
        />

        {collections.length > 0 && (
          <FavoritesSection title="Collections" count={collections.length}>
            {collections.map((collection) => (
              <li key={collection.id}>
                <Link href={`/collections/${collection.id}`} className={FAVORITE_ROW}>
                  <FolderOpen className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  <span className="min-w-0 flex-1 truncate">{collection.name}</span>
                  <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[10px] text-muted-foreground">
                    {collection.itemCount} {collection.itemCount === 1 ? "item" : "items"}
                  </span>
                  <span className="shrink-0 text-[11px] text-muted-foreground">
                    {relativeDay(collection.updatedAt)}
                  </span>
                </Link>
              </li>
            ))}
          </FavoritesSection>
        )}
      </div>
    </main>
  )
}
