import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Database types (for reference)
// not_users: id, email, password, name, role, created_at
// not_meetings: id, title, description, date, location, agenda, notes, created_by, created_at
// not_attendances: id, meeting_id, name, nip, position, unit, signature, created_at
// not_share_links: id, meeting_id, token, expires_at, is_active, created_at
