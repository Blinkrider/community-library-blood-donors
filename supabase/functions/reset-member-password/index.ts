import { requireAdmin } from '../_shared/adminAuth.ts'
import { corsHeaders, jsonResponse } from '../_shared/cors.ts'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

type ResetPasswordBody = {
  memberId?: unknown
  newPassword?: unknown
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed.' }, 405)
  }

  const auth = await requireAdmin(req)
  if (!auth.ok) {
    return auth.response
  }

  let body: ResetPasswordBody
  try {
    body = (await req.json()) as ResetPasswordBody
  } catch {
    return jsonResponse({ error: 'Invalid JSON payload.' }, 400)
  }

  const memberId = typeof body.memberId === 'string' ? body.memberId.trim() : ''
  const newPassword = typeof body.newPassword === 'string' ? body.newPassword : ''

  if (!UUID_RE.test(memberId)) {
    return jsonResponse({ error: 'Valid memberId UUID is required.' }, 400)
  }

  if (newPassword.length < 6) {
    return jsonResponse({ error: 'newPassword must be at least 6 characters.' }, 400)
  }

  const { serviceClient, adminMemberId } = auth.ctx

  const { data: member, error: lookupError } = await serviceClient
    .from('members')
    .select('id, auth_user_id')
    .eq('id', memberId)
    .maybeSingle()

  if (lookupError || !member) {
    return jsonResponse({ error: 'Member not found.' }, 404)
  }

  if (!member.auth_user_id) {
    return jsonResponse({ error: 'Member does not have a linked auth account.' }, 400)
  }

  const { error: updateError } = await serviceClient.auth.admin.updateUserById(
    member.auth_user_id,
    { password: newPassword },
  )

  if (updateError) {
    return jsonResponse({ error: updateError.message }, 400)
  }

  await serviceClient.from('activity_logs').insert({
    admin_id: adminMemberId,
    action: 'reset_member_password',
    table_name: 'members',
    record_id: member.id,
    new_data: { password_reset: true },
  })

  return jsonResponse({ success: true, memberId: member.id }, 200)
})
