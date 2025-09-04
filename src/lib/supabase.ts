import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Database types
export interface Player {
  id: string
  name: string
  elo: number
  created_at?: string
  updated_at?: string
}

export interface Match {
  id: string
  team1_players: string[]
  team2_players: string[]
  winner: 1 | 2
  created_at?: string
  team1_elo_before: number[]
  team2_elo_before: number[]
  team1_elo_after: number[]
  team2_elo_after: number[]
  k_factor: number
}