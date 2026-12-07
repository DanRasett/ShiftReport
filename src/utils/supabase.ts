import { appConfig, isSupabaseConfigured } from '../config/env';

const memoryCache: Record<string, { data: any; timestamp: number }> = {};
const tableErrors: Record<string, Error | undefined> = {};
const CACHE_TTL = 60_000;

const clearTableCache = (table: string) => {
  Object.keys(memoryCache).forEach((key) => {
    if (key.startsWith(`${table}:`)) delete memoryCache[key];
  });
};

const getUrl = (table: string, query = '') => {
  if (!isSupabaseConfigured) throw new Error('Supabase is not configured');
  return `${appConfig.supabaseUrl}/rest/v1/${table}${query ? `?${query}` : ''}`;
};

const fetchWithRetry = async (url: string, options: RequestInit = {}, retries = 2): Promise<Response> => {
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10_000);
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
        headers: {
          apikey: appConfig.supabaseAnonKey,
          Authorization: `Bearer ${appConfig.supabaseAnonKey}`,
          'Content-Type': 'application/json',
          ...options.headers,
        },
      });
      clearTimeout(timeout);
      if (!response.ok) {
        const details = await response.text();
        throw new Error(`Supabase ${response.status}: ${details || response.statusText}`);
      }
      return response;
    } catch (error) {
      if (attempt === retries) throw error;
      await new Promise((resolve) => setTimeout(resolve, 400 * 2 ** attempt));
    }
  }
  throw new Error('Supabase request failed');
};

const readResponse = async (response: Response): Promise<any> => {
  const text = await response.text();
  return text ? JSON.parse(text) : null;
};

export const supabase = {
  select: async (table: string, query = ''): Promise<any> => {
    const cacheKey = `${table}:${query}`;
    const cached = memoryCache[cacheKey];
    if (cached && Date.now() - cached.timestamp < CACHE_TTL) return cached.data;
    try {
      const data = await readResponse(await fetchWithRetry(getUrl(table, query)));
      tableErrors[table] = undefined;
      if (data) memoryCache[cacheKey] = { data, timestamp: Date.now() };
      return data;
    } catch (error: any) {
      tableErrors[table] = error instanceof Error ? error : new Error(String(error));
      console.log('Supabase select error:', error?.message || error);
      return cached?.data ?? [];
    }
  },

  insert: async (table: string, data: any): Promise<any> => {
    try {
      const response = await fetchWithRetry(getUrl(table), {
        method: 'POST',
        headers: { Prefer: 'return=minimal' },
        body: JSON.stringify(data),
      });
      clearTableCache(table);
      return readResponse(response);
    } catch (error: any) {
      console.log('Supabase insert error:', error?.message || error);
      throw error;
    }
  },

  upsert: async (table: string, data: any, onConflict?: string): Promise<any> => {
    try {
      const query = onConflict ? `on_conflict=${encodeURIComponent(onConflict)}` : '';
      const response = await fetchWithRetry(getUrl(table, query), {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify(data),
      });
      clearTableCache(table);
      return readResponse(response);
    } catch (error: any) {
      console.log('Supabase upsert error:', error?.message || error);
      throw error;
    }
  },

  update: async (table: string, query: string, data: any): Promise<any> => {
    try {
      const response = await fetchWithRetry(getUrl(table, query), {
        method: 'PATCH',
        headers: { Prefer: 'return=minimal' },
        body: JSON.stringify(data),
      });
      clearTableCache(table);
      return readResponse(response);
    } catch (error: any) {
      console.log('Supabase update error:', error?.message || error);
      throw error;
    }
  },

  remove: async (table: string, query: string): Promise<void> => {
    await fetchWithRetry(getUrl(table, query), {
      method: 'DELETE',
      headers: { Prefer: 'return=minimal' },
    });
    clearTableCache(table);
  },

  clearCache: () => {
    Object.keys(memoryCache).forEach((key) => delete memoryCache[key]);
  },
  getLastError: (table: string): Error | undefined => tableErrors[table],
};
