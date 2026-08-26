import { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '../lib/supabase';
import { ContentCache, supabaseTableCacheLogicalKey } from '../lib/cache';

interface FetchOptions {
  order?: { column: string; ascending?: boolean };
  eq?: [string, unknown][];
  cache?: boolean;
  cacheTTL?: number;
}

export function useFetch<T = unknown>(table: string, options?: FetchOptions) {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const optionsKey = JSON.stringify(options);

  const refetch = useCallback(async (skipCache = false) => {
    setLoading(true);
    setError(null);

    const cacheKey = supabaseTableCacheLogicalKey(table, optionsKey);
    const shouldUseCache = options?.cache !== false && !skipCache;

    if (shouldUseCache) {
      const cached = ContentCache.get<T[]>(cacheKey, options?.cacheTTL);
      if (cached) {
        setData(cached);
        setLoading(false);
        return;
      }
    }

    try {
      let query = supabase.from(table).select('*');

      if (options?.eq) {
        for (const [col, val] of options.eq) {
          query = query.eq(col, val);
        }
      }

      if (options?.order) {
        query = query.order(options.order.column, {
          ascending: options.order.ascending ?? true,
        });
      }

      const { data: rows, error: err } = await query;
      if (err) throw err;
      const result = (rows ?? []) as T[];
      setData(result);
      if (shouldUseCache) ContentCache.set(cacheKey, result);
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : 'Failed to fetch data';
      setError(message);
      console.error(`useFetch(${table}):`, e);
    } finally {
      setLoading(false);
    }
  }, [table, optionsKey]);

  useEffect(() => {
    void refetch();
  }, [refetch]);

  return {
    data,
    loading,
    error,
    refetch: (skipCache = false) => refetch(skipCache),
  };
}

export function useFetchSingle<T = unknown>(table: string, cacheTTL?: number) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refetch = useCallback(async (skipCache = false) => {
    setLoading(true);
    setError(null);

    const cacheKey = supabaseTableCacheLogicalKey(table, 'single');

    if (!skipCache && cacheTTL) {
      const cached = ContentCache.get<T>(cacheKey, cacheTTL);
      if (cached) {
        setData(cached);
        setLoading(false);
        return;
      }
    }

    try {
      const { data: rows, error: err } = await supabase.from(table).select('*').limit(1);
      if (err) throw err;
      const result = rows && rows.length > 0 ? (rows[0] as T) : null;
      setData(result);
      if (cacheTTL && result) ContentCache.set(cacheKey, result);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to fetch');
    } finally {
      setLoading(false);
    }
  }, [table, cacheTTL]);

  useEffect(() => {
    void refetch();
  }, [refetch]);

  return {
    data,
    loading,
    error,
    refetch: (skipCache = false) => refetch(skipCache),
  };
}

export function useUpsert<T = unknown>(table: string) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const upsert = async (row: Partial<T>, onConflict?: string): Promise<T | null> => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: err } = await supabase
        .from(table)
        .upsert(row as never, onConflict ? { onConflict } : undefined)
        .select()
        .single();
      if (err) throw err;
      ContentCache.removeAllForTable(table);
      return data as T;
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to save');
      console.error(`useUpsert(${table}):`, e);
      return null;
    } finally {
      setLoading(false);
    }
  };

  return { upsert, loading, error };
}

export function useDelete(table: string) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const remove = async (id: string) => {
    setLoading(true);
    setError(null);
    try {
      const { error: err } = await supabase.from(table).delete().eq('id', id);
      if (err) throw err;
      ContentCache.removeAllForTable(table);
      return true;
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to delete');
      console.error(`useDelete(${table}):`, e);
      return false;
    } finally {
      setLoading(false);
    }
  };

  return { remove, loading, error };
}

export function useSettings() {
  const { data: rows, loading, error, refetch } = useFetch<{
    id: string;
    key: string;
    value: string;
  }>('site_settings');

  const settings = useMemo<Record<string, string>>(() => {
    const obj: Record<string, string> = {};
    for (const r of rows) obj[r.key] = r.value;
    return obj;
  }, [rows]);

  const updateSetting = async (key: string, value: string) => {
    try {
      const { data: existing, error: fetchError } = await supabase
        .from('site_settings')
        .select('id, key, value')
        .eq('key', key)
        .maybeSingle();

      if (fetchError) {
        console.error(`[${key}] lookup error:`, fetchError);
        return false;
      }

      if (existing) {
        const { data: updated, error: updateError } = await supabase
          .from('site_settings')
          .update({ value })
          .eq('id', existing.id)
          .select();

        if (updateError) return false;
        if (!updated || updated.length === 0) return false;
      } else {
        const { error: insertError } = await supabase
          .from('site_settings')
          .insert({ key, value })
          .select();

        if (insertError) return false;
      }

      return true;
    } catch (e) {
      console.error(`[${key}] exception:`, e);
      return false;
    }
  };

  const updateAll = async (pairs: Record<string, string>) => {
    try {
      const results = await Promise.all(
        Object.entries(pairs).map(([k, v]) => updateSetting(k, v)),
      );
      await refetch(true);
      return results.every(Boolean);
    } catch (e) {
      console.error('updateAll error:', e);
      return false;
    }
  };

  return { settings, loading, error, refetch, updateSetting, updateAll };
}
