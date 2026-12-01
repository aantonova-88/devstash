"use client"

import { useState } from "react"
import { File } from "lucide-react"
import { FAVORITE_ROW, FavoritesSection } from "@/components/favorites/FavoritesSection"
import { SortSelect } from "@/components/favorites/SortSelect"
import { ItemDrawer } from "@/components/items/ItemDrawer"
import { ITEM_SORT_OPTIONS, sortFavoriteItems, type ItemSort } from "@/lib/favorites-sort"
import { ICON_MAP } from "@/lib/icons"
import type { FavoriteItem } from "@/lib/db/items"

interface FavoriteItemsProps {
  /** Newest first; see `sortFavoriteItems`. */
  items: (Omit<FavoriteItem, "updatedAt"> & { dateLabel: string })[]
}

/** The favorite items list, its sort, and the drawer its rows open. */
export function FavoriteItems({ items }: FavoriteItemsProps) {
  const [sort, setSort] = useState<ItemSort>("newest")
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [open, setOpen] = useState(false)

  function select(id: string) {
    setSelectedId(id)
    setOpen(true)
  }

  return (
    <>
      {items.length > 0 && (
        <FavoritesSection
          title="Items"
          count={items.length}
          action={
            <SortSelect
              label="Sort items by"
              value={sort}
              options={ITEM_SORT_OPTIONS}
              onChange={setSort}
            />
          }
        >
          {sortFavoriteItems(items, sort).map((item) => {
            const Icon = ICON_MAP[item.type.icon] ?? File
            return (
              <li key={item.id}>
                <button type="button" className={FAVORITE_ROW} onClick={() => select(item.id)}>
                  <Icon className="h-3.5 w-3.5 shrink-0" style={{ color: item.type.color }} />
                  <span className="min-w-0 flex-1 truncate">{item.title}</span>
                  <span
                    className="shrink-0 rounded-full border px-2 py-0.5 text-[10px] capitalize"
                    style={{
                      color: item.type.color,
                      borderColor: item.type.color,
                      backgroundColor: `${item.type.color}20`,
                    }}
                  >
                    {item.type.name}
                  </span>
                  <span className="shrink-0 text-[11px] text-muted-foreground">
                    {item.dateLabel}
                  </span>
                </button>
              </li>
            )
          })}
        </FavoritesSection>
      )}

      {/* Everything listed is a favorite. An item unstarred from the drawer
          leaves the list, so the drawer falls back to its own copy. */}
      <ItemDrawer
        itemId={selectedId}
        open={open}
        onOpenChange={setOpen}
        isFavorite={items.some((item) => item.id === selectedId) ? true : undefined}
      />
    </>
  )
}
