"use client"

import { useState } from "react"
import { File } from "lucide-react"
import { ICON_MAP } from "@/lib/icons"
import { fileIconFor } from "@/lib/file-icons"
import { ImageCard } from "@/components/dashboard/ImageCard"
import { FileRow } from "@/components/items/FileRow"
import { ItemCard } from "@/components/dashboard/ItemCard"
import { ItemDrawer } from "@/components/items/ItemDrawer"
import type { ItemWithMeta } from "@/lib/db/items"

interface ItemGridProps {
  items: ItemWithMeta[]
  /** `list` renders file rows (name, size, date, download) instead of cards. */
  layout?: "grid" | "list"
  /** Shown above the items, and hidden with them when there are none. */
  heading?: React.ReactNode
  className?: string
}

/**
 * Client wrapper around a grid of item cards: the pages that render items are
 * server components, so drawer state lives here.
 *
 * Render it even when `items` may be empty: pinning or unpinning from the
 * drawer can move the last item out of the list, and unmounting the grid would
 * close the drawer.
 */
export function ItemGrid({
  items,
  layout = "grid",
  heading,
  className = "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4",
}: ItemGridProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [open, setOpen] = useState(false)

  function select(id: string) {
    setSelectedId(id)
    setOpen(true)
  }

  const selected = items.find((item) => item.id === selectedId)
  const list =
    layout === "list" ? (
      <div className="overflow-hidden rounded-lg border border-border bg-card">
        {/* Mirrors FileRow's structure so the column headings line up. */}
        <div className="hidden items-center gap-3 border-b border-border px-4 py-2 text-xs font-medium text-muted-foreground sm:flex">
          <span className="w-9 shrink-0" />
          <div className="flex flex-1 gap-4">
            <span className="flex-1">Name</span>
            <span className="w-20 shrink-0 text-right">Size</span>
            <span className="w-28 shrink-0">Uploaded</span>
          </div>
          {/* Favorite and download buttons. */}
          <span className="w-8 shrink-0" />
          <span className="w-8 shrink-0" />
        </div>
        <div className="divide-y divide-border">
          {items.map((item) => (
            <FileRow
              key={item.id}
              item={item}
              icon={fileIconFor(item.fileName)}
              onSelect={() => select(item.id)}
            />
          ))}
        </div>
      </div>
    ) : (
      <div className={className}>
        {items.map((item) => {
          const icon = ICON_MAP[item.type.icon] ?? File
          const onSelect = () => select(item.id)

          return item.type.slug === "images" && item.fileUrl ? (
            <ImageCard
              key={item.id}
              item={{ ...item, fileUrl: item.fileUrl }}
              icon={icon}
              onSelect={onSelect}
            />
          ) : (
            <ItemCard key={item.id} item={item} icon={icon} onSelect={onSelect} />
          )
        })}
      </div>
    )

  return (
    <>
      {items.length > 0 &&
        (heading ? (
          <section className="space-y-3">
            {/* Wrapped because React warns about a missing key when an element
                passed from a server component has siblings here. */}
            <div>{heading}</div>
            {list}
          </section>
        ) : (
          list
        ))}

      {/* selectedId is kept on close so the drawer doesn't blank mid-animation */}
      <ItemDrawer
        itemId={selectedId}
        open={open}
        onOpenChange={setOpen}
        isFavorite={selected?.isFavorite}
        isPinned={selected?.isPinned}
      />
    </>
  )
}
