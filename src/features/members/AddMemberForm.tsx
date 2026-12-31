import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { UserPlus } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { normalizePhone } from '@/utils/phone'

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const

function mapCreateMemberError(rawMessage: string): string {
  const lower = rawMessage.toLowerCase()
  if (
    lower.includes('already been registered') ||
    lower.includes('already exists') ||
    lower.includes('duplicate') ||
    lower.includes('members_phone_key')
  ) {
    return 'এই মোবাইল নম্বর দিয়ে ইতিমধ্যে একটি সদস্য অ্যাকাউন্ট রয়েছে।'
  }
  if (lower.includes('phone')) {
    return 'সঠিক ১১ সংখ্যার মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)।'
  }
  if (lower.includes('password')) {
    return 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।'
  }
  if (lower.includes('name')) {
    return 'সদস্যের নাম লেখা বাধ্যতামূলক।'
  }
  if (lower.includes('monthly_pledge')) {
    return 'মাসিক অঙ্গীকার ০ বা তার বেশি হতে হবে।'
  }
  if (lower.includes('admin')) {
    return 'এই কাজটি করার জন্য অ্যাডমিন অনুমতি প্রয়োজন।'
  }
  return 'সদস্য যোগ করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।'
}

export function AddMemberForm({ onCreated }: { onCreated?: (name: string) => void }) {
  const client = useQueryClient()
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [address, setAddress] = useState('')
  const [bloodGroup, setBloodGroup] = useState('')
  const [donorConsent, setDonorConsent] = useState(false)
  const [donorAvailable, setDonorAvailable] = useState(true)
  const [monthlyPledge, setMonthlyPledge] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const [errorMsg, setErrorMsg] = useState('')

  const createMember = useMutation({
    mutationFn: async () => {
      const trimmedName = name.trim()
      if (!trimmedName) {
        throw new Error('সদস্যের নাম লেখা বাধ্যতামূলক।')
      }

      const canonicalPhone = normalizePhone(phone)
      if (!canonicalPhone) {
        throw new Error('সঠিক ১১ সংখ্যার মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)।')
      }

      if (password.length < 6) {
        throw new Error('পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।')
      }

      if (donorConsent && !bloodGroup) {
        throw new Error('রক্তদাতা হিসেবে তালিকাভুক্ত করতে রক্তের গ্রুপ নির্বাচন করুন।')
      }

      let pledgeValue: number | null = null
      if (monthlyPledge.trim() !== '') {
        const parsed = Number(monthlyPledge)
        if (!Number.isFinite(parsed) || parsed < 0) {
          throw new Error('মাসিক অঙ্গীকার ০ বা তার বেশি হতে হবে।')
        }
        pledgeValue = parsed
      }

      const { data, error } = await supabase.functions.invoke('create-member', {
        body: {
          name: trimmedName,
          phone: canonicalPhone,
          password,
          address: address.trim() || null,
          blood_group: bloodGroup || null,
          monthly_pledge: pledgeValue,
          blood_donor_consent: donorConsent,
          blood_donor_available: donorAvailable,
        },
      })

      if (error) {
        const context = (error as { context?: Response }).context
        if (context) {
          try {
            const payload = (await context.json()) as { error?: string }
            if (payload?.error) {
              throw new Error(mapCreateMemberError(payload.error))
            }
          } catch (inner) {
            if (inner instanceof Error && inner.message !== 'Unexpected end of JSON input') {
              throw inner
            }
          }
        }
        throw new Error(mapCreateMemberError(error.message))
      }

      if (data && typeof data === 'object' && 'error' in data && typeof data.error === 'string') {
        throw new Error(mapCreateMemberError(data.error))
      }

      return trimmedName
    },
    onSuccess: (createdName) => {
      setErrorMsg('')
      setSuccessMsg(`নতুন সদস্য "${createdName}" সফলভাবে যুক্ত হয়েছে।`)
      setName('')
      setPhone('')
      setPassword('')
      setAddress('')
      setBloodGroup('')
      setDonorConsent(false)
      setDonorAvailable(true)
      setMonthlyPledge('')
      void client.invalidateQueries({ queryKey: ['admin-members'] })
      onCreated?.(createdName)
    },
    onError: (err) => {
      setSuccessMsg('')
      setErrorMsg(err instanceof Error ? err.message : 'সদস্য যোগ করা যায়নি।')
    },
  })

  return (
    <section className="mt-6 border border-line bg-paper p-5">
      <h2 className="flex items-center gap-2 font-display text-xl text-ink">
        <UserPlus className="size-5 text-teal" aria-hidden="true" />
        নতুন সদস্য যোগ করুন
      </h2>
      <p className="mt-1 font-body text-xs text-ink-soft">
        নতুন সদস্যের জন্য ফোন নম্বর ও অস্থায়ী পাসওয়ার্ড নির্ধারণ করুন।
      </p>

      {successMsg && (
        <p
          role="status"
          className="mt-4 border border-teal/40 bg-teal/5 p-3 font-body text-sm text-teal"
        >
          {successMsg}
        </p>
      )}
      {errorMsg && (
        <p
          role="alert"
          className="mt-4 border border-maroon/40 bg-maroon/10 p-3 font-body text-sm text-maroon"
        >
          {errorMsg}
        </p>
      )}

      <form
        className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        onSubmit={(e) => {
          e.preventDefault()
          createMember.mutate()
        }}
      >
        <label className="grid gap-1 font-body text-sm text-ink-soft">
          নাম *
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="সদস্যের পূর্ণ নাম"
            className="rounded-sm border border-line bg-paper px-3 py-2 text-ink focus:border-teal focus:outline-none"
          />
        </label>

        <label className="grid gap-1 font-body text-sm text-ink-soft">
          মোবাইল নম্বর *
          <input
            type="tel"
            inputMode="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="017XXXXXXXX"
            className="rounded-sm border border-line bg-paper px-3 py-2 text-ink focus:border-teal focus:outline-none"
          />
        </label>

        <label className="grid gap-1 font-body text-sm text-ink-soft">
          অস্থায়ী পাসওয়ার্ড *
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="কমপক্ষে ৬ অক্ষর"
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

        <fieldset className="grid gap-2 font-body text-sm text-ink-soft sm:col-span-2 lg:col-span-3">
          <legend className="font-medium text-ink">রক্তদাতা তালিকা</legend>
          <label className="flex min-h-11 items-center gap-3">
            <input type="checkbox" checked={donorConsent} onChange={(e) => setDonorConsent(e.target.checked)} className="size-5 accent-teal" />
            সম্মতি আছে — পাবলিক রক্তদাতা তালিকায় দেখান
          </label>
          <label className="flex min-h-11 items-center gap-3">
            <input type="checkbox" checked={donorAvailable} onChange={(e) => setDonorAvailable(e.target.checked)} disabled={!donorConsent} className="size-5 accent-teal disabled:opacity-50" />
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
            placeholder="যেমন: 200"
            className="rounded-sm border border-line bg-paper px-3 py-2 text-ink focus:border-teal focus:outline-none"
          />
        </label>

        <label className="grid gap-1 font-body text-sm text-ink-soft">
          ঠিকানা
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="এলাকা বা ঠিকানা"
            className="rounded-sm border border-line bg-paper px-3 py-2 text-ink focus:border-teal focus:outline-none"
          />
        </label>

        <div className="flex items-center gap-2 sm:col-span-2 lg:col-span-3">
          <button
            type="submit"
            disabled={createMember.isPending}
            className="rounded-sm bg-teal px-5 py-2.5 font-body text-sm font-medium text-paper transition-colors hover:bg-teal-deep disabled:opacity-60"
          >
            {createMember.isPending ? 'যুক্ত হচ্ছে…' : 'সদস্য যোগ করুন'}
          </button>
        </div>
      </form>
    </section>
  )
}
