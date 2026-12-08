import { createClient } from '@supabase/supabase-js'

export const supabase = createClient(
  'https://dlvgeyadizldzznpqngn.supabase.co',
  'sb_publishable__GPXaDmYM3aj23mAsBhckA_FgG3yfoY',
  { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } },
)
