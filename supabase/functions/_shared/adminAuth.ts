import { createClient, type SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { jsonResponse } from './cors.ts'

export type AdminContext = {
  serviceClient: SupabaseClient
  adminMemberId: string | null
}

export async function requireAdmin(
  req: Request,
): Promise<{ ok: true; ctx: AdminContext } | { ok: false; response: Response }> {
  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')

  if (!supabaseUrl || !supabaseAnonKey || !serviceRoleKey) {
    return {
      ok: false,
      response: jsonResponse({ error: 'Server configuration is incomplete.' }, 500),
    }
  }

  const authHeader = req.headers.get('Authorization')
  if (!authHeader?.startsWith('Bearer ')) {
    return {
      ok: false,
      response: jsonResponse({ error: 'Missing or invalid Authorization header.' }, 401),
    }
  }

  const callerClient = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false, autoRefreshToken: false },
  })

  const {
    data: { user },
    error: userError,
  } = await callerClient.auth.getUser()

  if (userError || !user) {
    return {
      ok: false,
      response: jsonResponse({ error: 'Unauthorized.' }, 401),
    }
  }

  const { data: isAdmin, error: adminError } = await callerClient.rpc('is_admin')
  if (adminError || !isAdmin) {
    return {
      ok: false,
      response: jsonResponse({ error: 'Admin privileges required.' }, 403),
    }
  }

  const { data: adminMemberId } = await callerClient.rpc('current_member_id')

  const serviceClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  return {
    ok: true,
    ctx: {
      serviceClient,
      adminMemberId: typeof adminMemberId === 'string' ? adminMemberId : null,
    },
  }
}
