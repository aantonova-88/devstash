"use client"

import { Copy, Download, Pencil, Pin } from "lucide-react"
import { Button, buttonVariants } from "@/components/ui/button"
import { FavoriteButton } from "@/components/favorites/FavoriteButton"
import { useFavorite } from "@/components/favorites/useFavorite"
import { DeleteItemDialog } from "@/components/items/DeleteItemDialog"
import { usePin } from "@/components/items/usePin"
import { cn } from "@/lib/utils"
import type { ItemDetail } from "@/lib/db/items"

interface ItemActionBarProps {
  item: ItemDetail
  onCopy: () => void
  onEdit: () => void
  onDeleted: () => void
  onFavoriteSaved: (isFavorite: boolean) => void
  onPinSaved: (isPinned: boolean) => void
}

/** Footer actions of the drawer's view mode. */
export function ItemActionBar({
  item,
  onCopy,
  onEdit,
  onDeleted,
  onFavoriteSaved,
  onPinSaved,
}: ItemActionBarProps) {
  const hasCopyableContent = Boolean(item.content ?? item.url)
  const { isFavorite, toggleFavorite } = useFavorite({
    kind: "item",
    id: item.id,
    isFavorite: item.isFavorite,
    onSaved: onFavoriteSaved,
  })
  const { isPinned, togglePin } = usePin({
    id: item.id,
    isPinned: item.isPinned,
    onSaved: onPinSaved,
  })

  return (
    <div className="flex items-center gap-2 border-t border-border p-4">
      <FavoriteButton
        name={item.title}
        isFavorite={isFavorite}
        onToggle={toggleFavorite}
        variant="outline"
        size="icon"
      />
      <Button
        variant="outline"
        size="icon"
        // The name stays fixed: `aria-pressed` already announces the state.
        aria-label={`Pin ${item.title}`}
        aria-pressed={isPinned}
        title={isPinned ? "Unpin" : "Pin"}
        onClick={togglePin}
      >
        <Pin className={cn(isPinned && "fill-primary text-primary")} />
      </Button>

      {item.fileUrl ? (
        <a
          href={`${item.fileUrl}?download=1`}
          download={item.fileName ?? true}
          className={cn(buttonVariants({ variant: "outline" }), "flex-1")}
        >
          <Download />
          Download
        </a>
      ) : (
        <Button
          variant="outline"
          className="flex-1"
          onClick={onCopy}
          disabled={!hasCopyableContent}
        >
          <Copy />
          Copy
        </Button>
      )}
      <Button className="flex-1" onClick={onEdit}>
        <Pencil />
        Edit
      </Button>

      <DeleteItemDialog itemId={item.id} title={item.title} onDeleted={onDeleted} />
    </div>
  )
}
