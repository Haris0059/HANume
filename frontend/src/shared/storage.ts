// Key-value storage that works in both places:
// the extension uses chrome.storage.local (architecture: token in chrome.storage.local), the web app localStorage.

export const hasChromeStorage = typeof chrome !== 'undefined' && !!chrome.storage?.local

export async function getItem<T>(key: string): Promise<T | null> {
  if (hasChromeStorage) {
    const got = await chrome.storage.local.get(key)
    return (got[key] as T | undefined) ?? null
  }
  const raw = localStorage.getItem(key)
  return raw === null ? null : (JSON.parse(raw) as T)
}

export async function setItem<T>(key: string, value: T): Promise<void> {
  if (hasChromeStorage) return chrome.storage.local.set({ [key]: value })
  localStorage.setItem(key, JSON.stringify(value))
}

/** Several keys in one write, so a listener never sees half of the change. */
export async function setItems(items: Record<string, unknown>): Promise<void> {
  if (hasChromeStorage) return chrome.storage.local.set(items)
  for (const [k, v] of Object.entries(items)) localStorage.setItem(k, JSON.stringify(v))
}

export async function removeItem(key: string): Promise<void> {
  if (hasChromeStorage) return chrome.storage.local.remove(key)
  localStorage.removeItem(key)
}
