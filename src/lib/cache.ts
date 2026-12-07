// Simple in-memory cache with TTL
const store = new Map<string, { v: any; exp: number }>();
export function cacheGet<T>(key: string): T | null {
  const e = store.get(key);
  if (!e) return null;
  if (Date.now() > e.exp) { store.delete(key); return null; }
  return e.v as T;
}
export function cacheSet(key: string, value: any, ttlMs = 3600000) {
  store.set(key, { v: value, exp: Date.now() + ttlMs });
}
