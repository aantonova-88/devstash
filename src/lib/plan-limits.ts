// Free-plan limits and their upgrade messages. Kept free of server imports so
// client components (the homepage pricing cards) can read the same numbers the
// server enforces.

export const FREE_ITEM_LIMIT = 50
export const FREE_COLLECTION_LIMIT = 3

export const UPGRADE_ITEMS_MESSAGE = `Free accounts can store ${FREE_ITEM_LIMIT} items. Upgrade to Pro for unlimited items.`
export const UPGRADE_COLLECTIONS_MESSAGE = `Free accounts can have ${FREE_COLLECTION_LIMIT} collections. Upgrade to Pro for unlimited collections.`
export const UPGRADE_FILES_MESSAGE = "File and image uploads are a Pro feature."
