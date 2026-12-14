import { cache } from "react"
import { prisma } from "@/lib/prisma"
import { isProUser } from "@/lib/features"
import { FREE_COLLECTION_LIMIT, FREE_ITEM_LIMIT } from "@/lib/plan-limits"

export {
  FREE_COLLECTION_LIMIT,
  FREE_ITEM_LIMIT,
  UPGRADE_COLLECTIONS_MESSAGE,
  UPGRADE_FILES_MESSAGE,
  UPGRADE_ITEMS_MESSAGE,
} from "@/lib/plan-limits"

export interface UserPlan {
  isPro: boolean
}

export interface Usage {
  items: number
  collections: number
}

/**
 * The user's effective plan, read from the database rather than the session so
 * enforcement never depends on how recently the JWT was refreshed. A missing
 * user is Free.
 */
export const getUserPlan = cache(async (userId: string): Promise<UserPlan> => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { isPro: true },
  })
  return { isPro: isProUser({ isPro: user?.isPro ?? false }) }
})

export async function canCreateItem(userId: string): Promise<boolean> {
  if ((await getUserPlan(userId)).isPro) return true
  return (await prisma.item.count({ where: { userId } })) < FREE_ITEM_LIMIT
}

export async function canCreateCollection(userId: string): Promise<boolean> {
  if ((await getUserPlan(userId)).isPro) return true
  return (await prisma.collection.count({ where: { userId } })) < FREE_COLLECTION_LIMIT
}

export async function getUsage(userId: string): Promise<Usage> {
  const [items, collections] = await Promise.all([
    prisma.item.count({ where: { userId } }),
    prisma.collection.count({ where: { userId } }),
  ])
  return { items, collections }
}
