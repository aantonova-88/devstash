import { describe, it, expect, vi, beforeEach } from "vitest"
import { DEFAULT_EDITOR_PREFERENCES } from "@/lib/validation/editor-preferences"

const auth = vi.fn()
const updateQuery = vi.fn()
const revalidatePath = vi.fn()

vi.mock("@/auth", () => ({ auth }))
vi.mock("@/lib/db/users", () => ({ updateEditorPreferences: updateQuery }))
vi.mock("next/cache", () => ({ revalidatePath }))

const { updateEditorPreferences } = await import("@/actions/editor-preferences")

const SAVED = { ...DEFAULT_EDITOR_PREFERENCES, minimap: true }

beforeEach(() => {
  auth.mockReset()
  updateQuery.mockReset()
  revalidatePath.mockReset()
  auth.mockResolvedValue({ user: { id: "user_1" } })
  updateQuery.mockResolvedValue(SAVED)
})

describe("updateEditorPreferences", () => {
  it("returns the saved preferences", async () => {
    expect(await updateEditorPreferences({ minimap: true })).toEqual({
      success: true,
      data: SAVED,
    })
  })

  it("passes the session user id and the parsed (not raw) input to the query", async () => {
    await updateEditorPreferences({ minimap: true, userId: "attacker" } as never)

    expect(updateQuery).toHaveBeenCalledWith("user_1", { minimap: true })
  })

  it("revalidates the whole layout tree so every shell gets the new value", async () => {
    await updateEditorPreferences({ minimap: true })

    expect(revalidatePath).toHaveBeenCalledWith("/", "layout")
  })

  it.each([null, {}, { user: {} }])(
    "rejects an unauthenticated session (%j) without touching the DB",
    async (session) => {
      auth.mockResolvedValue(session)

      expect(await updateEditorPreferences({ minimap: true })).toEqual({
        success: false,
        error: "Not authenticated",
      })
      expect(updateQuery).not.toHaveBeenCalled()
      expect(revalidatePath).not.toHaveBeenCalled()
    }
  )

  it.each([
    [{ theme: "solarized" }, "Invalid theme"],
    [{}, "No preferences to update"],
  ])("returns the validation message and skips the DB for %j", async (input, error) => {
    expect(await updateEditorPreferences(input as never)).toEqual({ success: false, error })
    expect(updateQuery).not.toHaveBeenCalled()
    expect(revalidatePath).not.toHaveBeenCalled()
  })

  it("reports a deleted user without revalidating", async () => {
    updateQuery.mockResolvedValue(null)

    expect(await updateEditorPreferences({ minimap: true })).toEqual({
      success: false,
      error: "User not found.",
    })
    expect(revalidatePath).not.toHaveBeenCalled()
  })

  it("logs a DB error and returns a generic message without revalidating", async () => {
    const error = new Error("connection lost")
    updateQuery.mockRejectedValue(error)
    const log = vi.spyOn(console, "error").mockImplementation(() => {})

    expect(await updateEditorPreferences({ minimap: true })).toEqual({
      success: false,
      error: "Could not save editor preferences.",
    })
    expect(log).toHaveBeenCalledWith("updateEditorPreferences failed", error)
    expect(revalidatePath).not.toHaveBeenCalled()
  })
})
