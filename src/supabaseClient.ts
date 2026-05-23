import { createClient, SupabaseClient } from '@supabase/supabase-js';

export interface SupabaseConfig {
  url: string;
  anonKey: string;
  isConfigured: boolean;
}

// Keys used in localStorage to persist Supabase setup
export const LOCAL_SUPABASE_URL_KEY = 'wargaluyu_supabase_url';
export const LOCAL_SUPABASE_KEY_KEY = 'wargaluyu_supabase_anon_key';
export const TABLE_NAME = 'wargaluyu_app_state';

// Retrieve credentials safely
export function getSupabaseConfig(): SupabaseConfig {
  // Clear any old manual local storage configuration to prevent multi-device mismatch
  localStorage.removeItem(LOCAL_SUPABASE_URL_KEY);
  localStorage.removeItem(LOCAL_SUPABASE_KEY_KEY);

  const url = (import.meta as any).env.VITE_SUPABASE_URL || 
              'https://cdeawryxbbemigtoqvbj.supabase.co';
              
  const anonKey = (import.meta as any).env.VITE_SUPABASE_ANON_KEY || 
                  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNkZWF3cnl4YmJlbWlndG9xdmJqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk1MTA5MzksImV4cCI6MjA5NTA4NjkzOX0.AWtB4vb6dNwVQkGnTpv4asUIsIPFrsFx4_QJAb9e78w';
  
  return {
    url: url.trim(),
    anonKey: anonKey.trim(),
    isConfigured: !!(url.trim() && anonKey.trim()),
  };
}

let cachedClient: SupabaseClient | null = null;
let cachedConfigKey = '';

export function getSupabaseClient(): SupabaseClient | null {
  const config = getSupabaseConfig();
  if (!config.isConfigured) {
    cachedClient = null;
    return null;
  }
  
  const configKey = `${config.url}::${config.anonKey}`;
  if (cachedClient && cachedConfigKey === configKey) {
    return cachedClient;
  }
  
  try {
    cachedClient = createClient(config.url, config.anonKey, {
      auth: {
        persistSession: false,
      },
    });
    cachedConfigKey = configKey;
    return cachedClient;
  } catch (error) {
    console.error('Failed to initialize Supabase client:', error);
    return null;
  }
}

// Fetch a single configuration state key
export async function fetchState(key: string): Promise<any> {
  const client = getSupabaseClient();
  if (!client) return null;
  
  try {
    const { data, error } = await client
      .from(TABLE_NAME)
      .select('value')
      .eq('key', key)
      .single();
      
    if (error) {
      if (error.code === 'PGRST116') {
        // Record does not exist yet (completely normal)
        return null;
      }
      throw error;
    }
    return data?.value ?? null;
  } catch (error: any) {
    console.warn(`Supabase fetchState failed for key "${key}":`, error.message);
    throw error;
  }
}

// Save/Upsert a single configuration state key
export async function saveState(key: string, value: any): Promise<boolean> {
  const client = getSupabaseClient();
  if (!client) return false;
  
  try {
    const { error } = await client
      .from(TABLE_NAME)
      .upsert({ 
        key, 
        value, 
        updated_at: new Date().toISOString() 
      }, { onConflict: 'key' });
      
    if (error) throw error;
    return true;
  } catch (error: any) {
    console.error(`Supabase saveState failed for key "${key}":`, error.message);
    throw error;
  }
}

// Helper to push all local state to Supabase when first connecting
export async function pushAllLocalToSupabase(): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;

  const cachedQueue = localStorage.getItem('wargaluyu_queue_flow');
  const cachedSchedule = localStorage.getItem('wargaluyu_schedule_flow');
  const cachedStock = localStorage.getItem('wargaluyu_stock_flow');
  const cachedMute = localStorage.getItem('wargaluyu_mute_flow');

  if (cachedQueue) await saveState('queue_items', JSON.parse(cachedQueue)).catch(() => {});
  if (cachedSchedule) await saveState('schedule', JSON.parse(cachedSchedule)).catch(() => {});
  if (cachedStock) await saveState('stock', JSON.parse(cachedStock)).catch(() => {});
  if (cachedMute) await saveState('is_muted', JSON.parse(cachedMute)).catch(() => {});
}
