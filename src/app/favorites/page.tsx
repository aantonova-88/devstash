import { redirect } from "next/navigation"
import { Star } from "lucide-react"
import { auth } from "@/auth"
import { getRecentCollections } from "@/lib/db/collections"
import { getFavoriteItems } from "@/lib/db/items"
import { relativeDay } from "@/lib/utils"
import { FavoriteCollections } from "@/components/favorites/FavoriteCollections"
import { FavoriteItems } from "@/components/favorites/FavoriteItems"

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

        {/* Both are rendered even when empty, to keep their chosen sort.
            FavoriteItems also owns the drawer, which must stay open when the
            last favorite item is unstarred from inside it. Both lists are
            already newest first, which the client's sorting relies on. Day
            labels are made here because they depend on the time zone, so
            making them in a client component could mismatch on hydration. */}
        <FavoriteItems
          items={items.map(({ updatedAt, ...item }) => ({
            ...item,
            dateLabel: relativeDay(updatedAt),
          }))}
        />
        <FavoriteCollections
          collections={collections.map(({ id, name, itemCount, updatedAt }) => ({
            id,
            name,
            itemCount,
            dateLabel: relativeDay(updatedAt),
          }))}
        />
      </div>
    </main>
  )
}
