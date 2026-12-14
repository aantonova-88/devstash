import { prisma } from "@/lib/prisma"
import {
  parseEditorPreferences,
  type EditorPreferences,
  type UpdateEditorPreferencesInput,
} from "@/lib/validation/editor-preferences"

export interface ProfileUser {
  id: string
  name: string | null
  email: string
  image: string | null
  createdAt: Date
  hasPassword: boolean
}

export interface BillingUser {
  email: string
  isPro: boolean
  stripeCustomerId: string | null
  stripeSubscriptionId: string | null
}

// The password hash is read only to derive `hasPassword` and never leaves this
// function.
export async function getProfileUser(userId: string): Promise<ProfileUser | null> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true, image: true, password: true, createdAt: true },
  })
  if (!user) return null

  const { password, ...rest } = user
  return { ...rest, hasPassword: password !== null }
}

/** The user's editor preferences, with defaults for anything not stored. */
export async function getEditorPreferences(userId: string): Promise<EditorPreferences> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { editorPreferences: true },
  })
  return parseEditorPreferences(user?.editorPreferences)
}

/**
 * Merge `patch` into the stored preferences and return the result, or `null`
 * when the user no longer exists.
 */
export async function updateEditorPreferences(
  userId: string,
  patch: UpdateEditorPreferencesInput
): Promise<EditorPreferences | null> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { editorPreferences: true },
  })
  if (!user) return null

  const editorPreferences = {
    ...parseEditorPreferences(user.editorPreferences),
    ...patch,
  }
  await prisma.user.update({
    where: { id: userId },
    data: { editorPreferences },
    select: { id: true },
  })
  return editorPreferences
}

/**
 * The user's email, stored plan flag and Stripe ids, or `null` when the user no
 * longer exists. `isPro` is the stored flag, not the effective plan — see
 * `getUserPlan()` for that.
 */
export async function getBillingUser(userId: string): Promise<BillingUser | null> {
  return prisma.user.findUnique({
    where: { id: userId },
    select: { email: true, isPro: true, stripeCustomerId: true, stripeSubscriptionId: true },
  })
}
