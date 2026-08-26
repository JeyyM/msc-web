/**
 * Client-side caching for Supabase reads.
 * Scoped so it does not collide with other apps on the same origin.
 */

interface CacheEntry<T> {
  data: T;
  timestamp: number;
  version: string;
}

const CACHE_VERSION = '1.0';
const DEFAULT_TTL = 5 * 60 * 1000;
const STORAGE_PREFIX = 'msc:sb:content:v1:';
const TABLE_SEP = '\u001e';

export function supabaseTableCacheLogicalKey(table: string, suffix: string): string {
  return `${table}${TABLE_SEP}${suffix}`;
}

export class ContentCache {
  private static lsKey(logicalKey: string): string {
    return `${STORAGE_PREFIX}${logicalKey}`;
  }

  static get<T>(key: string, ttl: number = DEFAULT_TTL): T | null {
    try {
      const item = localStorage.getItem(ContentCache.lsKey(key));
      if (!item) return null;

      const entry: CacheEntry<T> = JSON.parse(item);
      if (entry.version !== CACHE_VERSION) {
        this.remove(key);
        return null;
      }

      if (Date.now() - entry.timestamp > ttl) {
        this.remove(key);
        return null;
      }

      return entry.data;
    } catch {
      return null;
    }
  }

  static set<T>(key: string, data: T): void {
    try {
      const entry: CacheEntry<T> = {
        data,
        timestamp: Date.now(),
        version: CACHE_VERSION,
      };
      localStorage.setItem(ContentCache.lsKey(key), JSON.stringify(entry));
    } catch (error) {
      if (error instanceof DOMException && error.name === 'QuotaExceededError') {
        this.clearOldest();
        try {
          const entry: CacheEntry<T> = {
            data,
            timestamp: Date.now(),
            version: CACHE_VERSION,
          };
          localStorage.setItem(ContentCache.lsKey(key), JSON.stringify(entry));
        } catch {
          /* ignore */
        }
      }
    }
  }

  static remove(key: string): void {
    localStorage.removeItem(ContentCache.lsKey(key));
  }

  static removeAllForTable(table: string): void {
    try {
      for (const lsKey of Object.keys(localStorage)) {
        if (!lsKey.startsWith(STORAGE_PREFIX)) continue;
        const logical = lsKey.slice(STORAGE_PREFIX.length);
        const sep = logical.indexOf(TABLE_SEP);
        if (sep === -1) continue;
        if (logical.slice(0, sep) === table) localStorage.removeItem(lsKey);
      }
    } catch {
      /* ignore */
    }
  }

  static clearOldest(): void {
    const cacheEntries: Array<{ key: string; timestamp: number }> = [];

    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith(STORAGE_PREFIX)) continue;
      try {
        const item = localStorage.getItem(key);
        if (item) {
          const entry = JSON.parse(item);
          cacheEntries.push({ key, timestamp: entry.timestamp || 0 });
        }
      } catch {
        localStorage.removeItem(key);
      }
    }

    cacheEntries.sort((a, b) => a.timestamp - b.timestamp);
    const toRemove = Math.ceil(cacheEntries.length * 0.25);
    for (let i = 0; i < toRemove; i++) {
      localStorage.removeItem(cacheEntries[i].key);
    }
  }
}
