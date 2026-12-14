import { notFound, redirect } from "next/navigation"
import Link from "next/link"
import { File, Lock } from "lucide-react"
import { auth } from "@/auth"
import { getItemTypeBySlug, getItemsByType, getSystemItemTypes } from "@/lib/db/items"
import { ICON_MAP } from "@/lib/icons"
import { ITEMS_PER_PAGE, pageHref, pageWindow, parsePage, totalPages } from "@/lib/pagination"
import { CreateItemDialog } from "@/components/items/CreateItemDialog"
import { ItemGrid } from "@/components/items/ItemGrid"
import { Pagination } from "@/components/layout/Pagination"
import { buttonVariants } from "@/components/ui/button"
import { getUserPlan } from "@/lib/usage-limits"

export default async function ItemsByTypePage({
  params,
  searchParams,
}: {
  params: Promise<{ type: string }>
  searchParams: Promise<{ page?: string | string[] }>
}) {
  const session = await auth()
  if (!session?.user?.id) redirect("/sign-in")

  const [{ type: slug }, { page: rawPage }] = await Promise.all([params, searchParams])
  const page = parsePage(rawPage)
  const type = await getItemTypeBySlug(slug)
  if (!type) notFound()

  // `getSystemItemTypes` is cache()-wrapped and the shell layout already called
  // it this request, so the create dialog's type list — and the per-type count
  // that sizes the pagination — cost no extra queries.
  const [items, itemTypes, plan] = await Promise.all([
    getItemsByType(session.user.id, type.id, pageWindow(page, ITEMS_PER_PAGE)),
    getSystemItemTypes(session.user.id),
    getUserPlan(session.user.id),
  ])
  // File and Image need Pro to create; Free users keep and open what they have.
  const locked = !plan.isPro && type.category === "FILE"
  const total = itemTypes.find((t) => t.id === type.id)?.count ?? 0
  const pages = totalPages(total, ITEMS_PER_PAGE)
  const basePath = `/items/${slug}`
  if (page > pages) redirect(pageHref(basePath, pages))
  const Icon = ICON_MAP[type.icon] ?? File

  return (
    <main className="flex-1 overflow-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <span
          className="flex h-9 w-9 items-center justify-center rounded-lg shrink-0"
          style={{ color: type.color, backgroundColor: `${type.color}20` }}
        >
          <Icon className="h-4.5 w-4.5" />
        </span>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{type.name}s</h1>
          <p className="text-sm text-muted-foreground">
            {total} {total === 1 ? "item" : "items"}
          </p>
        </div>

        {!locked && (
          <div className="ml-auto">
            <CreateItemDialog
              itemTypes={itemTypes}
              initialTypeId={type.id}
              label={`New ${type.name.toLowerCase()}`}
            />
          </div>
        )}
      </div>

      {locked && (
        <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-center">
          <Lock className="h-4 w-4 shrink-0 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">
            {type.name} uploads are a Pro feature. Upgrade to add new {type.name.toLowerCase()}s;
            anything you already have stays available.
          </p>
          <Link href="/settings" className={buttonVariants({ size: "sm", className: "sm:ml-auto shrink-0" })}>
            Upgrade to Pro
          </Link>
        </div>
      )}

      {/* Items */}
      {items.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border p-12 flex flex-col items-center gap-2 text-center">
          <Icon className="h-6 w-6 text-muted-foreground" />
          <p className="text-sm font-medium">No {type.name.toLowerCase()}s yet</p>
          <p className="text-sm text-muted-foreground">
            Items you save as {type.name.toLowerCase()}s will show up here.
          </p>
        </div>
      ) : (
        <>
          <ItemGrid items={items} layout={slug === "files" ? "list" : "grid"} />
          <Pagination basePath={basePath} page={page} totalPages={pages} />
        </>
      )}
    </main>
  )
}
