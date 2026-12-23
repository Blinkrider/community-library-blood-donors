import { createClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  // Fails loudly in development rather than silently calling an undefined backend.
  // Copy .env.example to .env.local and fill in your Supabase project's values.
  throw new Error(
    'Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY. Copy .env.example to .env.local and set them.',
  )
}

// Single shared client, imported wherever a feature needs to read or write
// to Supabase. Never import the service-role key here or anywhere in src/ --
// that key belongs only in server-side Supabase functions (supabase/functions).
export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey)
