import { useCallback, useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import { normalizePhone, phoneToSyntheticEmail } from '@/utils/phone'
import { AuthContext, type MemberProfile } from './authContext'

async function fetchMemberProfile(authUserId: string): Promise<{
  member: MemberProfile | null
  error: string | null
}> {
  const { data, error } = await supabase
    .from('members')
    .select('*')
    .eq('auth_user_id', authUserId)
    .maybeSingle()

  if (error) {
    return {
      member: null,
      error: 'সদস্যের তথ্য লোড করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।',
    }
  }

  if (!data) {
    await supabase.auth.signOut()
    return {
      member: null,
      error: 'আপনার সদস্যপদ নিষ্ক্রিয় রয়েছে অথবা অ্যাকাউন্টের সাথে কোনো সক্রিয় সদস্য প্রোফাইল যুক্ত নেই। অনুগ্রহ করে অ্যাডমিনের সাথে যোগাযোগ করুন।',
    }
  }

  if (!data.is_active) {
    await supabase.auth.signOut()
    return {
      member: null,
      error: 'আপনার সদস্যপদ বর্তমানে নিষ্ক্রিয় রয়েছে। অনুগ্রহ করে অ্যাডমিনের সাথে যোগাযোগ করুন।',
    }
  }

  return { member: data, error: null }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [memberState, setMemberState] = useState<{
    authUserId: string
    profile: MemberProfile | null
  } | null>(null)
  const [sessionReady, setSessionReady] = useState(false)
  const [authError, setAuthError] = useState<string | null>(null)

  useEffect(() => {
    let active = true

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!active) return
        if (error) {
          setAuthError('সেশন যাচাই করতে সমস্যা হয়েছে।')
        }
        setSession(data.session ?? null)
        setSessionReady(true)
      })
      .catch(() => {
        if (!active) return
        setAuthError('সেশন যাচাই করতে সমস্যা হয়েছে।')
        setSessionReady(true)
      })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return
      setSession(nextSession)
      if (!nextSession) {
        setMemberState(null)
      }
      setSessionReady(true)
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  const authUserId = session?.user?.id ?? null

  useEffect(() => {
    if (!authUserId) return

    let active = true

    fetchMemberProfile(authUserId).then(({ member: profile, error }) => {
      if (!active) return
      setMemberState({ authUserId, profile })
      setAuthError(error)
    })

    return () => {
      active = false
    }
  }, [authUserId])

  const refreshMember = useCallback(async () => {
    if (!authUserId) return
    const { member: profile, error } = await fetchMemberProfile(authUserId)
    setMemberState({ authUserId, profile })
    setAuthError(error)
  }, [authUserId])

  const signInWithPhone = useCallback(async (rawPhone: string, password: string) => {
    const normalized = normalizePhone(rawPhone)
    if (!normalized) {
      return {
        error: 'সঠিক ১১ সংখ্যার মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)।',
      }
    }

    setAuthError(null)
    const email = phoneToSyntheticEmail(normalized)
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })

    if (error) {
      return {
        error: 'ফোন নম্বর বা পাসওয়ার্ড সঠিক নয়। অনুগ্রহ করে আবার চেষ্টা করুন।',
      }
    }

    if (data.user) {
      const { member: profile, error: profileError } = await fetchMemberProfile(data.user.id)
      if (profileError) {
        setAuthError(profileError)
        return { error: profileError }
      }
      setMemberState({ authUserId: data.user.id, profile })
    }

    return { error: null }
  }, [])

  const signOut = useCallback(async () => {
    setAuthError(null)
    await supabase.auth.signOut()
    setSession(null)
    setMemberState(null)
  }, [])

  const member = authUserId && memberState?.authUserId === authUserId ? memberState.profile : null
  const memberLoading = Boolean(authUserId && memberState?.authUserId !== authUserId)
  const isLoading = !sessionReady || memberLoading
  const isAdmin = Boolean(member?.is_admin && member?.is_active)

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        member,
        isAdmin,
        isLoading,
        authError,
        signInWithPhone,
        signOut,
        refreshMember,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
