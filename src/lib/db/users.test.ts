import { describe, it, expect, vi, beforeEach } from "vitest"
import { DEFAULT_EDITOR_PREFERENCES } from "@/lib/validation/editor-preferences"

const findUnique = vi.fn()
const update = vi.fn()

vi.mock("@/lib/prisma", () => ({
  prisma: { user: { findUnique, update } },
}))

const { getBillingUser, getEditorPreferences, getProfileUser, updateEditorPreferences } = await import(
  "@/lib/db/users"
)

const ROW = {
  id: "user_1",
  name: "Demo User",
  email: "demo@devstash.io",
  image: null,
  password: "$2b$12$hash",
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
}

beforeEach(() => {
  findUnique.mockReset()
  update.mockReset()
})

describe("getProfileUser", () => {
  it("looks the user up by id", async () => {
    findUnique.mockResolvedValue(ROW)
    await getProfileUser("user_1")
    expect(findUnique.mock.calls[0][0].where).toEqual({ id: "user_1" })
  })

  it("reports hasPassword and never returns the hash", async () => {
    findUnique.mockResolvedValue(ROW)
    const user = await getProfileUser("user_1")

    expect(user).toEqual({
      id: "user_1",
      name: "Demo User",
      email: "demo@devstash.io",
      image: null,
      createdAt: ROW.createdAt,
      hasPassword: true,
    })
    expect(user).not.toHaveProperty("password")
  })

  it("reports no password for an OAuth-only user", async () => {
    findUnique.mockResolvedValue({ ...ROW, password: null })
    expect((await getProfileUser("user_1"))?.hasPassword).toBe(false)
  })

  it("returns null for an unknown user", async () => {
    findUnique.mockResolvedValue(null)
    expect(await getProfileUser("missing")).toBeNull()
  })
})

describe("getEditorPreferences", () => {
  it("reads only the preferences column of the given user", async () => {
    findUnique.mockResolvedValue({ editorPreferences: null })
    await getEditorPreferences("user_1")

    expect(findUnique).toHaveBeenCalledWith({
      where: { id: "user_1" },
      select: { editorPreferences: true },
    })
  })

  it("returns stored values, with defaults for the rest", async () => {
    findUnique.mockResolvedValue({ editorPreferences: { theme: "monokai", tabSize: 3 } })

    expect(await getEditorPreferences("user_1")).toEqual({
      ...DEFAULT_EDITOR_PREFERENCES,
      theme: "monokai",
    })
  })

  it.each([null, { editorPreferences: null }])("returns the defaults for %j", async (row) => {
    findUnique.mockResolvedValue(row)
    expect(await getEditorPreferences("user_1")).toEqual(DEFAULT_EDITOR_PREFERENCES)
  })
})

describe("updateEditorPreferences", () => {
  it("merges the change into the stored preferences and returns the result", async () => {
    findUnique.mockResolvedValue({ editorPreferences: { theme: "monokai", fontSize: 16 } })
    const expected = {
      ...DEFAULT_EDITOR_PREFERENCES,
      theme: "monokai",
      fontSize: 16,
      wordWrap: false,
    }

    expect(await updateEditorPreferences("user_1", { wordWrap: false })).toEqual(expected)
    expect(findUnique.mock.calls[0][0].where).toEqual({ id: "user_1" })
    expect(update.mock.calls[0][0]).toMatchObject({
      where: { id: "user_1" },
      data: { editorPreferences: expected },
    })
  })

  it("starts from the defaults on the first save", async () => {
    findUnique.mockResolvedValue({ editorPreferences: null })

    expect(await updateEditorPreferences("user_1", { minimap: true })).toEqual({
      ...DEFAULT_EDITOR_PREFERENCES,
      minimap: true,
    })
  })

  it("returns null for an unknown user without writing", async () => {
    findUnique.mockResolvedValue(null)

    expect(await updateEditorPreferences("missing", { minimap: true })).toBeNull()
    expect(update).not.toHaveBeenCalled()
  })

  it("lets a failed write throw", async () => {
    findUnique.mockResolvedValue({ editorPreferences: null })
    update.mockRejectedValue(new Error("connection lost"))

    await expect(updateEditorPreferences("user_1", { minimap: true })).rejects.toThrow(
      "connection lost"
    )
  })
})

describe("getBillingUser", () => {
  it("selects only the billing fields of the given user", async () => {
    const row = {
      email: "demo@devstash.io",
      isPro: true,
      stripeCustomerId: "cus_1",
      stripeSubscriptionId: "sub_1",
    }
    findUnique.mockResolvedValue(row)

    expect(await getBillingUser("user_1")).toEqual(row)
    expect(findUnique).toHaveBeenCalledWith({
      where: { id: "user_1" },
      select: { email: true, isPro: true, stripeCustomerId: true, stripeSubscriptionId: true },
    })
  })

  it("returns null for an unknown user", async () => {
    findUnique.mockResolvedValue(null)
    expect(await getBillingUser("missing")).toBeNull()
  })
})
