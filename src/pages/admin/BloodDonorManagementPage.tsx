import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus, Search, X } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { Button, Input, Select, StatusBadge } from '@/components/ui'
import { supabase } from '@/lib/supabase'
import { normalizePhone } from '@/utils/phone'
import type { Database } from '@/types/database'

type Donor = Database['public']['Tables']['blood_donors']['Row']
type MemberSummary = Pick<Database['public']['Tables']['members']['Row'], 'id' | 'name' | 'phone' | 'address'>
type AvailabilityFilter = 'all' | 'available' | 'unavailable'
type ActivityFilter = 'active' | 'inactive' | 'all'
type ConsentFilter = 'all' | 'consented' | 'not-consented'

const groups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']

function localToday() {
  const date = new Date()
  const offset = date.getTimezoneOffset() * 60_000
  return new Date(date.getTime() - offset).toISOString().slice(0, 10)
}

function isoDate(value: string) {
  return value ? new Date(`${value}T12:00:00.000Z`).toISOString() : null
}

function toDateInput(value: string | null) {
  return value ? value.slice(0, 10) : ''
}

function bengaliDate(value: string | null) {
  if (!value) return 'দেওয়া হয়নি'
  return new Intl.DateTimeFormat('bn-BD', { dateStyle: 'medium' }).format(new Date(value))
}

export function BloodDonorManagementPage() {
  const queryClient = useQueryClient()
  const [searchParams] = useSearchParams()
  const [search, setSearch] = useState('')
  const [group, setGroup] = useState('')
  const [availability, setAvailability] = useState<AvailabilityFilter>(() => searchParams.get('availability') === 'available' ? 'available' : 'all')
  const [activity, setActivity] = useState<ActivityFilter>('active')
  const [consentFilter, setConsentFilter] = useState<ConsentFilter>(() => searchParams.get('filter') === 'consented' ? 'consented' : 'all')
  const [formDonor, setFormDonor] = useState<Donor | null | undefined>(() => searchParams.get('new') === '1' ? null : undefined)
  const [message, setMessage] = useState('')

  const donorsQuery = useQuery({
    queryKey: ['admin-blood-donors'],
    queryFn: async (): Promise<Donor[]> => {
      const { data, error } = await supabase.from('blood_donors').select('*').order('updated_at', { ascending: false })
      if (error) throw error
      return data ?? []
    },
  })

  const memberIds = useMemo(() => [...new Set((donorsQuery.data ?? []).flatMap((donor) => donor.member_id ? [donor.member_id] : []))], [donorsQuery.data])
  const membersQuery = useQuery({
    queryKey: ['admin-blood-donor-members', memberIds],
    enabled: memberIds.length > 0,
    queryFn: async (): Promise<MemberSummary[]> => {
      const { data, error } = await supabase.from('members').select('id,name,phone,address').in('id', memberIds)
      if (error) throw error
      return data ?? []
    },
  })

  const toggleActive = useMutation({
    mutationFn: async (donor: Donor) => {
      const next = !donor.is_active
      const label = donor.name || membersQuery.data?.find((member) => member.id === donor.member_id)?.name || 'এই রক্তদাতা'
      if (!next && !window.confirm(`${label}-কে তালিকা থেকে নিষ্ক্রিয় করবেন?`)) return { changed: false, active: donor.is_active }
      const { error } = await supabase.from('blood_donors').update({ is_active: next }).eq('id', donor.id)
      if (error) throw error
      return { changed: true, active: next }
    },
    onSuccess: ({ changed, active }) => {
      if (!changed) return
      setMessage(active ? 'রক্তদাতাকে সক্রিয় করা হয়েছে।' : 'রক্তদাতাকে নিষ্ক্রিয় করা হয়েছে।')
      void queryClient.invalidateQueries({ queryKey: ['admin-blood-donors'] })
      void queryClient.invalidateQueries({ queryKey: ['admin-dashboard-stats'] })
      void queryClient.invalidateQueries({ queryKey: ['public-blood-donors'] })
    },
    onError: () => setMessage('অবস্থা পরিবর্তন করা যায়নি। আবার চেষ্টা করুন।'),
  })

  const memberMap = useMemo(() => new Map((membersQuery.data ?? []).map((member) => [member.id, member])), [membersQuery.data])
  const donors = useMemo(() => (donorsQuery.data ?? []).filter((donor) => {
    const member = donor.member_id ? memberMap.get(donor.member_id) : undefined
    const name = donor.member_id ? member?.name ?? '' : donor.name ?? ''
    const phone = donor.member_id ? member?.phone ?? '' : donor.phone ?? ''
    const term = search.trim().toLocaleLowerCase()
    return (!term || `${name} ${phone} ${donor.area ?? member?.address ?? ''}`.toLocaleLowerCase().includes(term))
      && (!group || donor.blood_group === group)
      && (availability === 'all' || donor.is_available === (availability === 'available'))
      && (consentFilter === 'all' || donor.consent === (consentFilter === 'consented'))
      && (activity === 'all' || donor.is_active === (activity === 'active'))
  }), [activity, availability, consentFilter, donorsQuery.data, group, memberMap, search])

  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-body text-sm text-gold">অ্যাডমিন প্যানেল</p>
          <h1 className="mt-1 font-display text-3xl text-ink sm:text-4xl">রক্তদাতা ব্যবস্থাপনা</h1>
          <p className="mt-2 max-w-2xl font-body text-base leading-7 text-ink-soft">সদস্য ও স্বতন্ত্র রক্তদাতাদের তথ্য, সম্মতি এবং উপলব্ধতার অবস্থা পরিচালনা করুন। প্রকাশ্য তালিকায় ফোন নম্বর দেখানো হয় না।</p>
        </div>
        <Button type="button" onClick={() => { setMessage(''); setFormDonor(null) }}>
          <Plus className="mr-2 size-4" aria-hidden="true" />নতুন রক্তদাতা
        </Button>
      </div>

      {message && <p role="status" className="mt-5 border border-teal/30 bg-teal/5 p-3 font-body text-base text-teal">{message}</p>}
      {formDonor !== undefined && <DonorForm donor={formDonor} member={formDonor?.member_id ? memberMap.get(formDonor.member_id) : undefined} onClose={() => setFormDonor(undefined)} onSaved={(text) => { setFormDonor(undefined); setMessage(text); void queryClient.invalidateQueries({ queryKey: ['admin-blood-donors'] }); void queryClient.invalidateQueries({ queryKey: ['admin-dashboard-stats'] }); void queryClient.invalidateQueries({ queryKey: ['public-blood-donors'] }) }} />}

      <div className="mt-6 grid gap-3 border border-line bg-paper-dim/40 p-4 sm:grid-cols-2 lg:grid-cols-[minmax(200px,1fr)_150px_170px_150px_150px]">
        <label className="relative">
          <span className="sr-only">নাম, ফোন বা এলাকা দিয়ে খুঁজুন</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-soft" aria-hidden="true" />
          <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="নাম, ফোন বা এলাকা" className="w-full pl-9" />
        </label>
        <label className="sr-only" htmlFor="donor-filter-group">রক্তের গ্রুপ</label>
        <Select id="donor-filter-group" value={group} onChange={(event) => setGroup(event.target.value)}>
          <option value="">সব রক্তের গ্রুপ</option>{groups.map((bloodGroup) => <option key={bloodGroup} value={bloodGroup}>{bloodGroup}</option>)}
        </Select>
        <label className="sr-only" htmlFor="donor-filter-availability">উপলব্ধতার অবস্থা</label>
        <Select id="donor-filter-availability" value={availability} onChange={(event) => setAvailability(event.target.value as AvailabilityFilter)}>
          <option value="all">সব উপলব্ধতা</option><option value="available">উপলব্ধ</option><option value="unavailable">এই মুহূর্তে উপলব্ধ নন</option>
        </Select>
        <label className="sr-only" htmlFor="donor-filter-activity">তালিকাভুক্তির অবস্থা</label>
        <Select id="donor-filter-activity" value={activity} onChange={(event) => setActivity(event.target.value as ActivityFilter)}>
          <option value="active">সক্রিয়</option><option value="inactive">নিষ্ক্রিয়</option><option value="all">সব অবস্থা</option>
        </Select>
        <label className="sr-only" htmlFor="donor-filter-consent">সম্মতির অবস্থা</label>
        <Select id="donor-filter-consent" value={consentFilter} onChange={(event) => setConsentFilter(event.target.value as ConsentFilter)}>
          <option value="all">সব সম্মতি</option><option value="consented">সম্মতি আছে</option><option value="not-consented">সম্মতি নেই</option>
        </Select>
      </div>

      {donorsQuery.isLoading || membersQuery.isLoading ? <p role="status" className="mt-6 font-body text-base text-ink-soft">রক্তদাতার তথ্য লোড হচ্ছে…</p> : donorsQuery.isError || membersQuery.isError ? <p role="alert" className="mt-6 border border-maroon/30 bg-maroon/5 p-4 font-body text-base text-maroon">তথ্য আনা যায়নি। সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।</p> : donors.length === 0 ? <p className="mt-6 border border-line bg-paper p-5 font-body text-base text-ink-soft">এই ফিল্টারে কোনো রক্তদাতা পাওয়া যায়নি।</p> : (
        <div className="mt-6 overflow-x-auto border border-line bg-paper">
          <table className="w-full min-w-[760px] text-left font-body text-sm">
            <caption className="sr-only">রক্তদাতাদের তালিকা</caption>
            <thead className="bg-paper-dim text-ink"><tr><th scope="col" className="p-3">রক্তদাতা</th><th scope="col" className="p-3">রক্তের গ্রুপ</th><th scope="col" className="p-3">উপলব্ধতা</th><th scope="col" className="p-3">সম্মতি</th><th scope="col" className="p-3">শেষ রক্তদান</th><th scope="col" className="p-3">অবস্থা</th><th scope="col" className="p-3">কাজ</th></tr></thead>
            <tbody>{donors.map((donor) => {
              const member = donor.member_id ? memberMap.get(donor.member_id) : undefined
              const name = donor.member_id ? member?.name ?? 'সদস্যের তথ্য পাওয়া যায়নি' : donor.name ?? 'নাম নেই'
              return <tr key={donor.id} className="border-t border-line align-top">
                <td className="p-3"><p className="font-medium text-ink">{name}</p><p className="mt-1 text-ink-soft">{donor.member_id ? 'সদস্য' : 'স্বতন্ত্র রক্তদাতা'}</p><p className="text-ink-soft">{donor.member_id ? member?.phone : donor.phone}</p></td>
                <td className="p-3"><StatusBadge>{donor.blood_group}</StatusBadge></td>
                <td className="p-3">{donor.is_available ? 'উপলব্ধ' : 'উপলব্ধ নন'}</td>
                <td className="p-3">{donor.consent ? `সম্মত · ${bengaliDate(donor.consented_at)}` : 'সম্মতি নেই'}</td>
                <td className="p-3">{bengaliDate(donor.last_donated_at)}</td>
                <td className="p-3"><StatusBadge tone={donor.is_active ? 'success' : 'neutral'}>{donor.is_active ? 'সক্রিয়' : 'নিষ্ক্রিয়'}</StatusBadge></td>
                <td className="p-3"><div className="flex flex-wrap gap-2"><Button variant="secondary" type="button" onClick={() => { setMessage(''); setFormDonor(donor) }}>সম্পাদনা</Button><Button variant={donor.is_active ? 'danger' : 'secondary'} type="button" disabled={toggleActive.isPending} onClick={() => toggleActive.mutate(donor)}>{donor.is_active ? 'নিষ্ক্রিয় করুন' : 'আবার সক্রিয় করুন'}</Button></div></td>
              </tr>
            })}</tbody>
          </table>
        </div>
      )}
    </section>
  )
}

function DonorForm({ donor, member, onClose, onSaved }: { donor: Donor | null; member?: MemberSummary; onClose: () => void; onSaved: (message: string) => void }) {
  const [name, setName] = useState(donor?.member_id ? member?.name ?? '' : donor?.name ?? '')
  const [phone, setPhone] = useState(donor?.member_id ? member?.phone ?? '' : donor?.phone ?? '')
  const [area, setArea] = useState(donor?.area ?? (donor?.member_id ? member?.address ?? '' : ''))
  const [bloodGroup, setBloodGroup] = useState(donor?.blood_group ?? '')
  const [lastDonation, setLastDonation] = useState(toDateInput(donor?.last_donated_at ?? null))
  const [available, setAvailable] = useState(donor?.is_available ?? false)
  const [consent, setConsent] = useState(donor?.consent ?? false)
  const [consentedDate, setConsentedDate] = useState(toDateInput(donor?.consented_at ?? null) || localToday())
  const [errorMessage, setErrorMessage] = useState('')
  const save = useMutation({
    mutationFn: async () => {
      const cleanName = name.trim()
      const cleanPhone = normalizePhone(phone)
      if (!donor?.member_id && !cleanName) throw new Error('নাম লিখুন।')
      if (!donor?.member_id && !cleanPhone) throw new Error('বাংলাদেশের সঠিক মোবাইল নম্বর লিখুন।')
      if (!bloodGroup) throw new Error('রক্তের গ্রুপ নির্বাচন করুন।')
      if (consent && !consentedDate) throw new Error('সম্মতির তারিখ লিখুন।')

      const values = {
        name: donor?.member_id ? donor.name : cleanName,
        phone: donor?.member_id ? donor.phone : cleanPhone,
        area: area.trim() || null,
        blood_group: bloodGroup,
        last_donated_at: lastDonation || null,
        is_available: available,
        consent,
        consented_at: consent ? isoDate(consentedDate) : donor?.consented_at ?? null,
      }
      const result = donor
        ? await supabase.from('blood_donors').update(values).eq('id', donor.id)
        : await supabase.from('blood_donors').insert({ ...values, member_id: null, is_active: true })
      if (result.error) throw result.error
    },
    onSuccess: () => onSaved(donor ? 'রক্তদাতার তথ্য হালনাগাদ হয়েছে।' : 'নতুন রক্তদাতা যোগ করা হয়েছে।'),
    onError: (error: Error) => setErrorMessage(error.message.startsWith('নাম') || error.message.startsWith('বাংলাদেশ') || error.message.startsWith('রক্তের') || error.message.startsWith('সম্মতির') ? error.message : 'তথ্য সংরক্ষণ করা যায়নি। নম্বর ও ফর্মের তথ্য যাচাই করে আবার চেষ্টা করুন।'),
  })

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-ink/50 p-4 sm:items-center">
      <section role="dialog" aria-modal="true" aria-labelledby="donor-form-title" className="my-4 w-full max-w-2xl border border-line bg-paper p-5 shadow-xl sm:p-6">
        <div className="flex items-start justify-between gap-4"><div><h2 id="donor-form-title" className="font-display text-2xl text-ink">{donor ? 'রক্তদাতার তথ্য সম্পাদনা' : 'নতুন স্বতন্ত্র রক্তদাতা'}</h2><p className="mt-1 font-body text-sm text-ink-soft">সম্মতি ছাড়া কোনো তথ্য প্রকাশ্য তালিকায় দেখানো হবে না।</p></div><button type="button" aria-label="ফর্ম বন্ধ করুন" onClick={onClose} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-sm border border-line text-ink-soft hover:border-teal hover:text-teal"><X className="size-5" aria-hidden="true" /></button></div>
        {donor?.member_id && <p className="mt-4 border border-line bg-paper-dim/40 p-3 font-body text-sm text-ink-soft">এটি সদস্যের সঙ্গে যুক্ত রক্তদাতা। নাম ও ফোন সদস্যের প্রোফাইল থেকে নেওয়া হয়।</p>}
        {errorMessage && <p role="alert" className="mt-4 border border-maroon/30 bg-maroon/5 p-3 font-body text-sm text-maroon">{errorMessage}</p>}
        <form className="mt-5 grid gap-4 sm:grid-cols-2" onSubmit={(event) => { event.preventDefault(); setErrorMessage(''); save.mutate() }}>
          <label className="grid gap-1.5 font-body text-sm text-ink">নাম<Input value={name} onChange={(event) => setName(event.target.value)} disabled={Boolean(donor?.member_id)} required /></label>
          <label className="grid gap-1.5 font-body text-sm text-ink">মোবাইল নম্বর<Input type="tel" inputMode="tel" value={phone} onChange={(event) => setPhone(event.target.value)} disabled={Boolean(donor?.member_id)} required /></label>
          <label className="grid gap-1.5 font-body text-sm text-ink">রক্তের গ্রুপ<Select value={bloodGroup} onChange={(event) => setBloodGroup(event.target.value)} required><option value="">নির্বাচন করুন</option>{groups.map((value) => <option key={value} value={value}>{value}</option>)}</Select></label>
          <label className="grid gap-1.5 font-body text-sm text-ink">এলাকা<Input value={area} onChange={(event) => setArea(event.target.value)} /></label>
          <label className="grid gap-1.5 font-body text-sm text-ink">শেষ রক্তদানের তারিখ<Input type="date" value={lastDonation} onChange={(event) => setLastDonation(event.target.value)} /></label>
          <label className="grid gap-1.5 font-body text-sm text-ink">সম্মতির তারিখ<Input type="date" value={consentedDate} onChange={(event) => setConsentedDate(event.target.value)} disabled={!consent} /></label>
          <div className="grid gap-3 border border-line bg-paper-dim/30 p-3 sm:col-span-2 sm:grid-cols-2">
            <label className="flex min-h-11 items-center gap-3 font-body text-base text-ink"><input type="checkbox" checked={available} onChange={(event) => setAvailable(event.target.checked)} className="size-5 accent-teal" />রক্তদাতা বর্তমানে উপলব্ধ</label>
            <label className="flex min-h-11 items-center gap-3 font-body text-base text-ink"><input type="checkbox" checked={consent} onChange={(event) => { const nextConsent = event.target.checked; setConsent(nextConsent); if (nextConsent && !consent) setConsentedDate(localToday()) }} className="size-5 accent-teal" />প্রকাশ্য তালিকায় দেখাতে সম্মতি আছে</label>
            <p className="font-body text-sm leading-6 text-ink-soft sm:col-span-2">সম্মতি দিলে কেবল নাম, রক্তের গ্রুপ ও উপলব্ধতার অবস্থা প্রকাশ্য তালিকায় দেখানো হবে। ফোন নম্বর প্রকাশ করা হবে না।</p>
          </div>
          <div className="flex flex-wrap justify-end gap-2 sm:col-span-2"><Button variant="secondary" type="button" onClick={onClose}>বাতিল</Button><Button type="submit" disabled={save.isPending}>{save.isPending ? 'সংরক্ষণ হচ্ছে…' : 'সংরক্ষণ করুন'}</Button></div>
        </form>
      </section>
    </div>
  )
}
