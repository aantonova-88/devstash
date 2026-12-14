import { redirect } from "next/navigation"
import { auth } from "@/auth"
import { DashboardShell } from "@/components/layout/DashboardShell"
import { getSearchItems, getSystemItemTypes } from "@/lib/db/items"
import { getRecentCollections } from "@/lib/db/collections"
import { getEditorPreferences } from "@/lib/db/users"
import { getUserPlan } from "@/lib/usage-limits"

export default async function CollectionsLayout({ children }: { children: React.ReactNode }) {
  const session = await auth()
  if (!session?.user?.id) redirect("/sign-in")

  const [itemTypes, collections, searchItems, editorPreferences, plan] = await Promise.all([
    getSystemItemTypes(session.user.id),
    getRecentCollections(session.user.id),
    getSearchItems(session.user.id),
    getEditorPreferences(session.user.id),
    getUserPlan(session.user.id),
  ])

  return (
    <DashboardShell
      itemTypes={itemTypes}
      collections={collections}
      searchItems={searchItems}
      editorPreferences={editorPreferences}
      isPro={plan.isPro}
      user={session.user}
    >
      {children}
    </DashboardShell>
  )
}
