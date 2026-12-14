"use client"

import { useState } from "react"
import { Sidebar, type SidebarUser } from "@/components/layout/Sidebar"
import { TopBar } from "@/components/layout/TopBar"
import { CollectionOptionsProvider } from "@/components/collections/CollectionOptions"
import { EditorPreferencesProvider } from "@/components/settings/EditorPreferencesContext"
import { PlanProvider } from "@/components/billing/PlanContext"
import type { SearchItem, SidebarItemType } from "@/lib/db/items"
import type { CollectionWithMeta } from "@/lib/db/collections"
import type { EditorPreferences } from "@/lib/validation/editor-preferences"

interface DashboardShellProps {
  children: React.ReactNode
  itemTypes: SidebarItemType[]
  collections: CollectionWithMeta[]
  searchItems: SearchItem[]
  editorPreferences: EditorPreferences
  /** Effective plan, for UI hints only; the server enforces the limits. */
  isPro: boolean
  user: SidebarUser
}

export function DashboardShell({
  children,
  itemTypes,
  collections,
  searchItems,
  editorPreferences,
  isPro,
  user,
}: DashboardShellProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)

  return (
    <PlanProvider isPro={isPro}>
      <CollectionOptionsProvider collections={collections}>
        <EditorPreferencesProvider serverPreferences={editorPreferences}>
          <div className="flex h-full overflow-hidden">
            <Sidebar
              collapsed={sidebarCollapsed}
              onToggleCollapse={() => setSidebarCollapsed((v) => !v)}
              mobileOpen={mobileSidebarOpen}
              onMobileOpenChange={setMobileSidebarOpen}
              itemTypes={itemTypes}
              collections={collections}
              user={user}
            />
            <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
              <TopBar
                itemTypes={itemTypes}
                searchItems={searchItems}
                collections={collections}
                onMobileMenuClick={() => setMobileSidebarOpen(true)}
              />
              {children}
            </div>
          </div>
        </EditorPreferencesProvider>
      </CollectionOptionsProvider>
    </PlanProvider>
  )
}
