import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Phone, Search } from 'lucide-react'
import { Input, Select, StatusBadge } from '@/components/ui'
import { supabase } from '@/lib/supabase'

type Donor = { donor_id: string; name: string | null; blood_group: string; is_available: boolean }
const groups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']

export function BloodDonorsPage() {
  const [search, setSearch] = useState('')
  const [group, setGroup] = useState('')
  const donorsQuery = useQuery({
    queryKey: ['public-blood-donors'],
    queryFn: async (): Promise<Donor[]> => {
      const { data, error } = await supabase
        .from('blood_donor_directory_public')
        .select('donor_id,name,blood_group,is_available')
        .order('is_available', { ascending: false })
        .order('blood_group')
        .order('name')
      if (error) throw error
      return data ?? []
    },
  })
  const donors = useMemo(() => (donorsQuery.data ?? [])
    .filter((donor) => (!group || donor.blood_group === group) && (donor.name ?? '').toLowerCase().includes(search.trim().toLowerCase()))
    .sort((left, right) => Number(right.is_available) - Number(left.is_available)), [donorsQuery.data, group, search])

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl text-ink">রক্তদাতা তালিকা</h1>
          <p className="mt-2 max-w-3xl font-body text-base leading-7 text-ink-soft">শুধু সম্মতি দেওয়া সক্রিয় রক্তদাতাদের নাম ও রক্তের গ্রুপ দেখানো হয়। জরুরি প্রয়োজনে কেন্দ্রের সঙ্গে যোগাযোগ করুন।</p>
        </div>
        <a href="tel:+8801878434444" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-sm border border-teal bg-teal px-4 py-2 font-body text-base font-medium text-paper hover:bg-teal-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal">
          <Phone size={18} aria-hidden="true" /> কেন্দ্রে ফোন করুন · 01878-434444
        </a>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-[1fr_200px]">
        <label className="relative">
          <span className="sr-only">নাম দিয়ে খুঁজুন</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-soft" aria-hidden="true" />
          <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="নাম দিয়ে খুঁজুন" className="w-full pl-9" />
        </label>
        <label className="sr-only" htmlFor="donor-group">রক্তের গ্রুপ</label>
        <Select id="donor-group" value={group} onChange={(event) => setGroup(event.target.value)}>
          <option value="">সব গ্রুপ</option>{groups.map((bloodGroup) => <option key={bloodGroup} value={bloodGroup}>{bloodGroup}</option>)}
        </Select>
      </div>

      {donorsQuery.isLoading ? <p className="mt-6 font-body text-base text-ink-soft" role="status">রক্তদাতার তালিকা লোড হচ্ছে…</p> : donorsQuery.isError ? <p className="mt-6 font-body text-base text-maroon" role="alert">রক্তদাতার তালিকা আনা যায়নি। পরে আবার চেষ্টা করুন।</p> : donors.length === 0 ? <p className="mt-6 border border-line p-5 font-body text-base text-ink-soft">এই খোঁজে কোনো সম্মতিদানকারী রক্তদাতা পাওয়া যায়নি।</p> : <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{donors.map((donor) => <article key={donor.donor_id} className="border border-line bg-paper p-4"><div className="flex items-start justify-between gap-3"><h2 className="font-display text-lg text-ink">{donor.name ?? 'নাম পাওয়া যায়নি'}</h2><StatusBadge tone={donor.is_available ? 'success' : 'neutral'}>{donor.blood_group}</StatusBadge></div><p className="mt-3 font-body text-base text-ink-soft">{donor.is_available ? 'যোগাযোগের জন্য উপলব্ধ' : 'এই মুহূর্তে উপলব্ধ নন'}</p></article>)}</div>}
    </div>
  )
}
