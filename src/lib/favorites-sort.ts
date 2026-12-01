export type CollectionSort = "newest" | "oldest" | "name-asc" | "name-desc"
export type ItemSort = CollectionSort | "type"

export interface SortOption<T extends string> {
  value: T
  label: string
}

export const COLLECTION_SORT_OPTIONS: SortOption<CollectionSort>[] = [
  { value: "newest", label: "Newest" },
  { value: "oldest", label: "Oldest" },
  { value: "name-asc", label: "Name A-Z" },
  { value: "name-desc", label: "Name Z-A" },
]

/** Collections have no item type, so only items can be sorted by it. */
export const ITEM_SORT_OPTIONS: SortOption<ItemSort>[] = [
  ...COLLECTION_SORT_OPTIONS,
  { value: "type", label: "Type" },
]

// A fixed locale, so the order does not depend on the browser's language.
const collator = new Intl.Collator("en", { numeric: true, sensitivity: "base" })

/**
 * Sort rows without changing the input, which must be newest first, as the
 * server returns it: that is the "newest" order, "oldest" reverses it, and it
 * breaks ties between equal names.
 */
function sortRows<T>(rows: T[], sort: CollectionSort, nameOf: (row: T) => string): T[] {
  switch (sort) {
    case "newest":
      return rows
    case "oldest":
      return rows.toReversed()
    case "name-asc":
      return rows.toSorted((a, b) => collator.compare(nameOf(a), nameOf(b)))
    case "name-desc":
      return rows.toSorted((a, b) => collator.compare(nameOf(b), nameOf(a)))
  }
}

/** Sort favorite items, given newest first; "type" sorts by type, then by name. */
export function sortFavoriteItems<T extends { title: string; type: { name: string } }>(
  items: T[],
  sort: ItemSort
): T[] {
  if (sort === "type") {
    return items.toSorted(
      (a, b) =>
        collator.compare(a.type.name, b.type.name) || collator.compare(a.title, b.title)
    )
  }
  return sortRows(items, sort, (item) => item.title)
}

/** Sort favorite collections, given newest first. */
export function sortFavoriteCollections<T extends { name: string }>(
  collections: T[],
  sort: CollectionSort
): T[] {
  return sortRows(collections, sort, (collection) => collection.name)
}
