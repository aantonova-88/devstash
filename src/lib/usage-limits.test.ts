import { describe, it, expect, vi, beforeEach } from "vitest"
import { FREE_PLAN_FEATURES } from "@/components/homepage/content"

const findUnique = vi.fn()
const itemCount = vi.fn()
const collectionCount = vi.fn()

vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: { findUnique },
    item: { count: itemCount },
    collection: { count: collectionCount },
  },
}))

const {
  FREE_COLLECTION_LIMIT,
  FREE_ITEM_LIMIT,
  UPGRADE_COLLECTIONS_MESSAGE,
  UPGRADE_FILES_MESSAGE,
  UPGRADE_ITEMS_MESSAGE,
  canCreateCollection,
  canCreateItem,
  getUsage,
  getUserPlan,
} = await import("@/lib/usage-limits")

beforeEach(() => {
  findUnique.mockReset()
  itemCount.mockReset()
  collectionCount.mockReset()
  vi.stubEnv("BILLING_ENABLED", "true")
})

function asFree() {
  findUnique.mockResolvedValue({ isPro: false })
}

function asPro() {
  findUnique.mockResolvedValue({ isPro: true })
}

describe("limits and messages", () => {
  it("has the plan's limits", () => {
    expect(FREE_ITEM_LIMIT).toBe(50)
    expect(FREE_COLLECTION_LIMIT).toBe(3)
  })

  it("builds the upgrade messages from the limits", () => {
    expect(UPGRADE_ITEMS_MESSAGE).toContain(`${FREE_ITEM_LIMIT} items`)
    expect(UPGRADE_COLLECTIONS_MESSAGE).toContain(`${FREE_COLLECTION_LIMIT} collections`)
    expect(UPGRADE_FILES_MESSAGE).toMatch(/Pro/)
  })

  it("keeps the homepage's Free plan text in step with the limits", () => {
    expect(FREE_PLAN_FEATURES).toContain(`${FREE_ITEM_LIMIT} items`)
    expect(FREE_PLAN_FEATURES).toContain(`${FREE_COLLECTION_LIMIT} collections`)
  })
})

describe("getUserPlan", () => {
  it("reads only isPro for the given user from the database", async () => {
    asFree()
    await getUserPlan("user_1")
    expect(findUnique).toHaveBeenCalledWith({
      where: { id: "user_1" },
      select: { isPro: true },
    })
  })

  it.each([
    [{ isPro: true }, true],
    [{ isPro: false }, false],
    [null, false],
  ])("with billing on, %j is Pro: %s", async (row, expected) => {
    findUnique.mockResolvedValue(row)
    expect(await getUserPlan("user_1")).toEqual({ isPro: expected })
  })

  it("treats a Free user as Pro while billing is off", async () => {
    vi.stubEnv("BILLING_ENABLED", "false")
    asFree()
    expect(await getUserPlan("user_1")).toEqual({ isPro: true })
  })
})

describe("canCreateItem", () => {
  it("allows a Pro user without counting", async () => {
    asPro()
    expect(await canCreateItem("user_1")).toBe(true)
    expect(itemCount).not.toHaveBeenCalled()
  })

  it("allows everyone without counting while billing is off", async () => {
    vi.stubEnv("BILLING_ENABLED", "false")
    asFree()
    expect(await canCreateItem("user_1")).toBe(true)
    expect(itemCount).not.toHaveBeenCalled()
  })

  it.each([
    [49, true],
    [50, false],
    [51, false],
  ])("a Free user with %i items may create one: %s", async (count, expected) => {
    asFree()
    itemCount.mockResolvedValue(count)
    expect(await canCreateItem("user_1")).toBe(expected)
  })

  it("counts only the user's own items", async () => {
    asFree()
    itemCount.mockResolvedValue(0)
    await canCreateItem("user_1")
    expect(itemCount).toHaveBeenCalledWith({ where: { userId: "user_1" } })
  })

  it("treats a missing user as Free", async () => {
    findUnique.mockResolvedValue(null)
    itemCount.mockResolvedValue(50)
    expect(await canCreateItem("missing")).toBe(false)
  })
})

describe("canCreateCollection", () => {
  it("allows a Pro user without counting", async () => {
    asPro()
    expect(await canCreateCollection("user_1")).toBe(true)
    expect(collectionCount).not.toHaveBeenCalled()
  })

  it("allows everyone without counting while billing is off", async () => {
    vi.stubEnv("BILLING_ENABLED", "false")
    asFree()
    expect(await canCreateCollection("user_1")).toBe(true)
    expect(collectionCount).not.toHaveBeenCalled()
  })

  it.each([
    [2, true],
    [3, false],
    [4, false],
  ])("a Free user with %i collections may create one: %s", async (count, expected) => {
    asFree()
    collectionCount.mockResolvedValue(count)
    expect(await canCreateCollection("user_1")).toBe(expected)
  })

  it("counts only the user's own collections", async () => {
    asFree()
    collectionCount.mockResolvedValue(0)
    await canCreateCollection("user_1")
    expect(collectionCount).toHaveBeenCalledWith({ where: { userId: "user_1" } })
  })

  it("treats a missing user as Free", async () => {
    findUnique.mockResolvedValue(null)
    collectionCount.mockResolvedValue(3)
    expect(await canCreateCollection("missing")).toBe(false)
  })
})

describe("getUsage", () => {
  it("returns both counts, scoped to the user", async () => {
    itemCount.mockResolvedValue(12)
    collectionCount.mockResolvedValue(2)

    expect(await getUsage("user_1")).toEqual({ items: 12, collections: 2 })
    expect(itemCount).toHaveBeenCalledWith({ where: { userId: "user_1" } })
    expect(collectionCount).toHaveBeenCalledWith({ where: { userId: "user_1" } })
  })
})
