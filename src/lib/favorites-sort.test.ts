import { describe, it, expect } from "vitest"
import {
  COLLECTION_SORT_OPTIONS,
  ITEM_SORT_OPTIONS,
  sortFavoriteCollections,
  sortFavoriteItems,
} from "@/lib/favorites-sort"

function item(title: string, type = "Snippet", id = title) {
  return { id, title, type: { name: type } }
}

const titles = (items: { title: string }[]) => items.map(({ title }) => title)
const names = (collections: { name: string }[]) => collections.map(({ name }) => name)

const ITEM_SORTS = ITEM_SORT_OPTIONS.map(({ value }) => value)
const COLLECTION_SORTS = COLLECTION_SORT_OPTIONS.map(({ value }) => value)

describe("sort options", () => {
  it("lists the item options in menu order", () => {
    expect(ITEM_SORT_OPTIONS.map(({ label }) => label)).toEqual([
      "Newest",
      "Oldest",
      "Name A-Z",
      "Name Z-A",
      "Type",
    ])
  })

  it("offers collections the same options except Type", () => {
    expect(COLLECTION_SORTS).toEqual(ITEM_SORTS.filter((sort) => sort !== "type"))
  })
})

describe("sortFavoriteItems", () => {
  it("keeps the server's order for newest and reverses it for oldest", () => {
    const items = [item("b"), item("c"), item("a")]
    expect(titles(sortFavoriteItems(items, "newest"))).toEqual(["b", "c", "a"])
    expect(titles(sortFavoriteItems(items, "oldest"))).toEqual(["a", "c", "b"])
  })

  it("sorts by name in both directions, ignoring case and type", () => {
    const items = [
      item("banana", "Command"),
      item("Cherry", "Note"),
      item("apple", "Snippet"),
      item("Blueberry", "Command"),
    ]
    const sorted = ["apple", "banana", "Blueberry", "Cherry"]
    expect(titles(sortFavoriteItems(items, "name-asc"))).toEqual(sorted)
    expect(titles(sortFavoriteItems(items, "name-desc"))).toEqual(sorted.toReversed())
  })

  it("sorts numbers in names naturally", () => {
    const items = [item("Item 10"), item("Item 2"), item("Item 1")]
    expect(titles(sortFavoriteItems(items, "name-asc"))).toEqual(["Item 1", "Item 2", "Item 10"])
    expect(titles(sortFavoriteItems(items, "name-desc"))).toEqual(["Item 10", "Item 2", "Item 1"])
  })

  it("groups by type name, then sorts by name within each type", () => {
    const items = [
      item("z", "Snippet"),
      item("Item 10", "Command"),
      item("a", "Snippet"),
      item("m", "Note"),
      item("item 2", "Command"),
    ]
    expect(titles(sortFavoriteItems(items, "type"))).toEqual([
      "item 2",
      "Item 10",
      "m",
      "a",
      "z",
    ])
  })

  it.each(["name-asc", "name-desc", "type"] as const)(
    "keeps equal entries newest first for %s",
    (sort) => {
      const items = [item("Same", "Note", "newest"), item("same", "note", "oldest")]
      expect(sortFavoriteItems(items, sort).map(({ id }) => id)).toEqual(["newest", "oldest"])
    }
  )

  it.each(ITEM_SORTS)("does not change the input for %s", (sort) => {
    const items = [item("b", "Note"), item("c", "Snippet"), item("a", "Command")]
    sortFavoriteItems(items, sort)
    expect(titles(items)).toEqual(["b", "c", "a"])
  })

  it.each(ITEM_SORTS)("handles an empty list for %s", (sort) => {
    expect(sortFavoriteItems([], sort)).toEqual([])
  })
})

describe("sortFavoriteCollections", () => {
  it.each([
    ["newest", ["Set 10", "docs", "Set 2", "API"]],
    ["oldest", ["API", "Set 2", "docs", "Set 10"]],
    ["name-asc", ["API", "docs", "Set 2", "Set 10"]],
    ["name-desc", ["Set 10", "Set 2", "docs", "API"]],
  ] as const)("sorts by %s without changing the input", (sort, expected) => {
    const collections = [{ name: "Set 10" }, { name: "docs" }, { name: "Set 2" }, { name: "API" }]

    expect(names(sortFavoriteCollections(collections, sort))).toEqual(expected)
    expect(names(collections)).toEqual(["Set 10", "docs", "Set 2", "API"])
  })
})
