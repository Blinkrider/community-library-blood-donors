import { createContext } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import type { Database } from '@/types/database'

export type MemberProfile = Database['public']['Tables']['members']['Row']

export type AuthContextValue = {
  session: Session | null
  user: User | null
  member: MemberProfile | null
  isAdmin: boolean
  isLoading: boolean
  authError: string | null
  signInWithPhone: (rawPhone: string, password: string) => Promise<{ error: string | null }>
  signOut: () => Promise<void>
  refreshMember: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)
