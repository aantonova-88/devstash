"use client"

import { Copy, type LucideIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { FavoriteButton } from "@/components/favorites/FavoriteButton"
import { useFavorite } from "@/components/favorites/useFavorite"
import { PinnedIcon } from "@/components/items/PinnedIcon"
import { cn, relativeTime } from "@/lib/utils"
import { copyToClipboard } from "@/lib/clipboard"
import { PHONE_TOUCH_TARGET } from "@/lib/touch-target"

interface ItemCardProps {
  item: {
    id: string
    title: string
    isFavorite: boolean
    isPinned: boolean
    content?: string | null
    url?: string | null
    language?: string | null
    type: { name: string; icon: string; color: string }
    tags: { tag: { name: string } }[]
    lastUsedAt?: string | null
    updatedAt: string
  }
  icon: LucideIcon
  /** Opens the item drawer. Omit to render a static, non-interactive card. */
  onSelect?: () => void
}


/** Blank lines waste preview rows, so drop them; CSS clamps the rest. */
function contentPreview(content: string) {
  return content
    .split("\n")
    .filter((line) => line.trim() !== "")
    .join("\n")
    .slice(0, 300)
}

export function ItemCard({ item, icon: Icon, onSelect }: ItemCardProps) {
  const preview = item.content ? contentPreview(item.content) : null
  const copyValue = item.content || item.url
  const { isFavorite, toggleFavorite } = useFavorite({
    kind: "item",
    id: item.id,
    isFavorite: item.isFavorite,
  })

  function handleKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (!onSelect) return
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault()
      onSelect()
    }
  }

  return (
    <div
      className={cn(
        "rounded-lg border border-border border-l-4 bg-card p-4 flex flex-col gap-3",
        onSelect &&
          "cursor-pointer transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      )}
      style={{ borderLeftColor: item.type.color }}
      role={onSelect ? "button" : undefined}
      tabIndex={onSelect ? 0 : undefined}
      onClick={onSelect}
      onKeyDown={handleKeyDown}
    >
      <div className="flex items-center justify-between gap-2">
        <div
          className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider px-2 py-1 rounded"
          style={{ color: item.type.color, backgroundColor: `${item.type.color}20` }}
        >
          <Icon className="h-3 w-3" />
          {item.type.name}
        </div>
        <div className="-my-1 flex shrink-0 items-center gap-1 max-sm:-my-2.5">
          {item.isPinned && <PinnedIcon />}
          {copyValue && <CopyButton value={copyValue} title={item.title} />}
          <FavoriteButton
            name={item.title}
            isFavorite={isFavorite}
            onToggle={toggleFavorite}
            className={PHONE_TOUCH_TARGET}
          />
        </div>
      </div>

      <h3 className="text-sm font-semibold leading-tight">{item.title}</h3>

      {preview && (
        // Padding lives on the wrapper: `overflow-hidden` clips at the padding
        // box, so padding on the clamped element itself leaks the next line.
        <div className="bg-muted/50 rounded p-2 overflow-hidden">
          <pre className="text-[11px] font-mono text-muted-foreground line-clamp-3 whitespace-pre-wrap leading-relaxed">
            {preview}
          </pre>
        </div>
      )}

      <div className="flex items-center justify-between mt-auto pt-1">
        <div className="flex items-center gap-1.5 flex-wrap">
          {item.tags.map(({ tag }) => (
            <span
              key={tag.name}
              className="text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded"
            >
              {tag.name}
            </span>
          ))}
        </div>
        <span className="text-[11px] text-muted-foreground shrink-0 ml-2">
          {relativeTime(item.lastUsedAt ?? item.updatedAt)}
        </span>
      </div>
    </div>
  )
}

function CopyButton({ value, title }: { value: string; title: string }) {
  async function copy(e: React.MouseEvent) {
    e.stopPropagation()
    await copyToClipboard(value)
  }

  return (
    <Button
      variant="ghost"
      size="icon-xs"
      className={cn("text-muted-foreground hover:text-foreground", PHONE_TOUCH_TARGET)}
      aria-label={`Copy ${title}`}
      onClick={copy}
      // The card's Enter/Space handler would otherwise open the drawer.
      onKeyDown={(e) => e.stopPropagation()}
    >
      <Copy />
    </Button>
  )
}
