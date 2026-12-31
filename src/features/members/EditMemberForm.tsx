import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/features/auth/useAuth'
import { supabase } from '@/lib/supabase'
import type { Database } from '@/types/database'

type MemberRow = Database['public']['Tables']['members']['Row']

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const

type EditMemberFormProps = {
  member: MemberRow
  onClose: () => void
  onSaved: (message: string) => void
}

export function EditMemberForm({ member, onClose, onSaved }: EditMemberFormProps) {
  const client = useQueryClient()
  const { member: currentAdmin } = useAuth()

  const [name, setName] = useState(member.name)
  const [address, setAddress] = useState(member.address ?? '')
  const [bloodGroup, setBloodGroup] = useState(member.blood_group ?? '')
  const [monthlyPledge, setMonthlyPledge] = useState(
    member.monthly_pledge !== null ? String(member.monthly_pledge) : '',
  )
  const [errorMsg, setErrorMsg] = useState('')
  const [consentOverride, setConsentOverride] = useState<boolean | null>(null)
  const [availabilityOverride, setAvailabilityOverride] = useState<boolean | null>(null)
  const donorQuery = useQuery({
    queryKey: ['member-blood-donor', member.id],
    queryFn: async () => {
      const { data, error } = await supabase.from('blood_donors').select('blood_group, consent, consented_at, is_available').eq('member_id', member.id).maybeSingle()
      if (error) throw error
      return data
    },
  })
  const donorConsent = consentOverride ?? donorQuery.data?.consent ?? false
  const donorAvailable = availabilityOverride ?? donorQuery.data?.is_available ?? true

  const saveMember = useMutation({
    mutationFn: async () => {
      const trimmedName = name.trim()
      if (!trimmedName) {
        throw new Error('সদস্যের নাম লেখা বাধ্যতামূলক।')
      }

      if (donorConsent && !bloodGroup) {
        throw new Error('রক্তদাতা হিসেবে তালিকাভুক্ত করতে রক্তের গ্রুপ নির্বাচন করুন।')
      }

      let nextPledge: number | null = null
      if (monthlyPledge.trim() !== '') {
        const parsed = Number(monthlyPledge)
        if (!Number.isFinite(parsed) || parsed < 0) {
          throw new Error('মাসিক অঙ্গীকার ০ বা তার বেশি হতে হবে।')
        }
        nextPledge = parsed
      }

      const { error: updateError } = await supabase
        .from('members')
        .update({
          name: trimmedName,
          address: address.trim() || null,
          blood_group: bloodGroup || null,
          monthly_pledge: nextPledge,
        })
        .eq('id', member.id)

      if (updateError) throw updateError

      if (donorConsent && bloodGroup) {
        const { error: donorError } = await supabase.from('blood_donors').upsert({
          member_id: member.id,
          blood_group: bloodGroup,
          consent: true,
          is_available: donorAvailable,
          consented_at: donorQuery.data?.consent && donorQuery.data.consented_at
            ? donorQuery.data.consented_at
            : new Date().toISOString(),
        }, { onConflict: 'member_id' })
        if (donorError) throw donorError
      } else if (donorQuery.data) {
        const { error: donorError } = await supabase.from('blood_donors').update({ consent: false }).eq('member_id', member.id)
        if (donorError) throw donorError
      }

      const prevPledge = member.monthly_pledge
      if (nextPledge !== prevPledge && nextPledge !== null) {
        const { error: pledgeError } = await supabase
          .from('member_pledge_history')
          .insert({
            member_id: member.id,
            amount: nextPledge,
            changed_by: currentAdmin?.id ?? null,
          })
        if (pledgeError) throw pledgeError
      }

      return trimmedName
    },
    onSuccess: (savedName) => {
      setErrorMsg('')
      void client.invalidateQueries({ queryKey: ['admin-members'] })
      void client.invalidateQueries({ queryKey: ['member-blood-donor', member.id] })
      void client.invalidateQueries({ queryKey: ['public-blood-donors'] })
      void client.invalidateQueries({ queryKey: ['admin-dashboard-overview'] })
      onSaved(`"${savedName}"-এর তথ্য হালনাগাদ হয়েছে।`)
    },
    onError: (err) => {
      setErrorMsg(err instanceof Error ? err.message : 'তথ্য হালনাগাদ করা যায়নি।')
    },
  })

  return (
    <section className="mt-6 border border-teal/50 bg-paper p-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl text-ink">সদস্য সম্পাদনা: {member.name}</h2>
          <p className="mt-0.5 font-body text-xs text-ink-soft">
            মোবাইল নম্বর ({member.phone}) লগইন আইডি হিসেবে ব্যবহৃত হওয়ায় পরিবর্তনযোগ্য নয়।
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-sm border border-line px-3 py-1.5 font-body text-xs text-ink-soft hover:border-teal hover:text-teal"
        >
          বন্ধ করুন
        </button>
      </div>

      {errorMsg && (
        <p
          role="alert"
          className="mt-4 border border-maroon/40 bg-maroon/10 p-3 font-body text-sm text-maroon"
        >
          {errorMsg}
        </p>
      )}

      <form
        className="mt-4 grid gap-4 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault()
          saveMember.mutate()
        }}
      >
        <label className="grid gap-1 font-body text-sm text-ink-soft">
          নাম *
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="rounded-sm border border-line bg-paper px-3 py-2 text-ink focus:border-teal focus:outline-none"
          />
        </label>

        <label className="grid gap-1 font-body text-sm text-ink-soft">
          রক্তের গ্রুপ
          <select
            value={bloodGroup}
            onChange={(e) => setBloodGroup(e.target.value)}
            className="rounded-sm border border-line bg-paper px-3 py-2 text-ink focus:border-teal focus:outline-none"
          >
            <option value="">নির্বাচন করুন</option>
            {BLOOD_GROUPS.map((bg) => (
              <option key={bg} value={bg}>
                {bg}
              </option>
            ))}
          </select>
        </label>

        <fieldset className="grid gap-2 font-body text-sm text-ink-soft sm:col-span-2">
          <legend className="font-medium text-ink">রক্তদাতা তালিকা</legend>
          {donorQuery.isError && <p role="alert" className="text-maroon">রক্তদাতার তথ্য আনা যায়নি।</p>}
          <label className="flex min-h-11 items-center gap-3">
            <input type="checkbox" checked={donorConsent} disabled={donorQuery.isLoading} onChange={(e) => setConsentOverride(e.target.checked)} className="size-5 accent-teal" />
            সম্মতি আছে — পাবলিক রক্তদাতা তালিকায় দেখান
          </label>
          <label className="flex min-h-11 items-center gap-3">
            <input type="checkbox" checked={donorAvailable} disabled={!donorConsent || donorQuery.isLoading} onChange={(e) => setAvailabilityOverride(e.target.checked)} className="size-5 accent-teal disabled:opacity-50" />
            বর্তমানে রক্তদানের জন্য উপলব্ধ
          </label>
          {donorConsent && <p className="text-xs text-ink-soft">নাম ও রক্তের গ্রুপ প্রকাশ্য তালিকায় দেখানো হবে; ফোন নম্বর দেখানো হবে না।</p>}
        </fieldset>

        <label className="grid gap-1 font-body text-sm text-ink-soft">
          মাসিক অঙ্গীকার (টাকা)
          <input
            type="number"
            min={0}
            step="1"
            value={monthlyPledge}
            onChange={(e) => setMonthlyPledge(e.target.value)}
            className="rounded-sm border border-line bg-paper px-3 py-2 text-ink focus:border-teal focus:outline-none"
          />
        </label>

        <label className="grid gap-1 font-body text-sm text-ink-soft">
          ঠিকানা
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="rounded-sm border border-line bg-paper px-3 py-2 text-ink focus:border-teal focus:outline-none"
          />
        </label>

        <div className="flex gap-2 sm:col-span-2">
          <button
            type="submit"
            disabled={saveMember.isPending || donorQuery.isLoading || donorQuery.isError}
            className="rounded-sm bg-teal px-5 py-2 font-body text-sm font-medium text-paper transition-colors hover:bg-teal-deep disabled:opacity-60"
          >
            {saveMember.isPending ? 'সংরক্ষণ হচ্ছে…' : 'সংরক্ষণ করুন'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-sm border border-line px-4 py-2 font-body text-sm text-ink-soft hover:border-teal hover:text-teal"
          >
            বাতিল
          </button>
        </div>
      </form>
    </section>
  )
}
