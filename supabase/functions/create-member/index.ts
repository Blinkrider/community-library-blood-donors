import { requireAdmin } from '../_shared/adminAuth.ts'
import { corsHeaders, jsonResponse } from '../_shared/cors.ts'
import { normalizePhone, phoneToSyntheticEmail } from '../_shared/phone.ts'

const VALID_BLOOD_GROUPS = new Set(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'])

type CreateMemberBody = {
  name?: unknown
  phone?: unknown
  password?: unknown
  address?: unknown
  blood_group?: unknown
  monthly_pledge?: unknown
  blood_donor_consent?: unknown
  blood_donor_available?: unknown
  is_admin?: unknown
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

  let body: CreateMemberBody
  try {
    body = (await req.json()) as CreateMemberBody
  } catch {
    return jsonResponse({ error: 'Invalid JSON payload.' }, 400)
  }

  const name = typeof body.name === 'string' ? body.name.trim() : ''
  const rawPhone = typeof body.phone === 'string' ? body.phone : ''
  const password = typeof body.password === 'string' ? body.password : ''
  const address = typeof body.address === 'string' && body.address.trim() ? body.address.trim() : null
  const bloodGroup =
    typeof body.blood_group === 'string' && body.blood_group.trim()
      ? body.blood_group.trim()
      : null
  const isAdmin = body.is_admin === true
  const donorConsent = body.blood_donor_consent === true
  const donorAvailable = body.blood_donor_available !== false

  let monthlyPledge: number | null = null
  if (body.monthly_pledge !== null && body.monthly_pledge !== undefined && body.monthly_pledge !== '') {
    const parsed = Number(body.monthly_pledge)
    if (!Number.isFinite(parsed) || parsed < 0) {
      return jsonResponse({ error: 'monthly_pledge must be a non-negative number.' }, 400)
    }
    monthlyPledge = parsed
  }

  if (!name) {
    return jsonResponse({ error: 'Name is required.' }, 400)
  }

  const phone = normalizePhone(rawPhone)
  if (!phone) {
    return jsonResponse({ error: 'Phone must be a valid 11-digit Bangladesh number.' }, 400)
  }

  if (password.length < 6) {
    return jsonResponse({ error: 'Password must be at least 6 characters.' }, 400)
  }

  if (bloodGroup && !VALID_BLOOD_GROUPS.has(bloodGroup)) {
    return jsonResponse({ error: 'Invalid blood_group.' }, 400)
  }

  const { serviceClient, adminMemberId } = auth.ctx
  const email = phoneToSyntheticEmail(phone)

  const { data: authData, error: authCreateError } = await serviceClient.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  })

  if (authCreateError || !authData.user) {
    return jsonResponse(
      { error: authCreateError?.message ?? 'Failed to create auth account.' },
      400,
    )
  }

  const { data: member, error: memberInsertError } = await serviceClient
    .from('members')
    .insert({
      auth_user_id: authData.user.id,
      name,
      phone,
      address,
      blood_group: bloodGroup,
      monthly_pledge: monthlyPledge,
      is_admin: isAdmin,
      is_active: true,
    })
    .select('*')
    .single()

  if (memberInsertError || !member) {
    await serviceClient.auth.admin.deleteUser(authData.user.id)
    return jsonResponse(
      { error: memberInsertError?.message ?? 'Failed to create member profile.' },
      400,
    )
  }

  if (donorConsent && bloodGroup) {
    const { error: donorInsertError } = await serviceClient.from('blood_donors').insert({
      member_id: member.id,
      blood_group: bloodGroup,
      consent: true,
      is_available: donorAvailable,
      consented_at: new Date().toISOString(),
    })

    if (donorInsertError) {
      await serviceClient.from('members').delete().eq('id', member.id)
      await serviceClient.auth.admin.deleteUser(authData.user.id)
      return jsonResponse({ error: donorInsertError.message }, 400)
    }
  }

  if (monthlyPledge !== null) {
    await serviceClient.from('member_pledge_history').insert({
      member_id: member.id,
      amount: monthlyPledge,
      changed_by: adminMemberId,
    })
  }

  await serviceClient.from('activity_logs').insert({
    admin_id: adminMemberId,
    action: 'create_member',
    table_name: 'members',
    record_id: member.id,
    new_data: {
      name: member.name,
      phone: member.phone,
      is_admin: member.is_admin,
      monthly_pledge: member.monthly_pledge,
    },
  })

  return jsonResponse({ member }, 201)
})
