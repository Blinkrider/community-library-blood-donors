import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Search } from 'lucide-react'
import { supabase } from '@/lib/supabase'

type Donor = { member_id: string; name: string; blood_group: string; is_available: boolean }
const groups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']

export function BloodDonorsPage() {
  const [search, setSearch] = useState('')
  const [group, setGroup] = useState('')
  const donorsQuery = useQuery({ queryKey: ['public-blood-donors'], queryFn: async (): Promise<Donor[]> => {
    const { data, error } = await supabase.from('blood_donor_directory_public').select('member_id,name,blood_group,is_available').order('blood_group').order('name')
    if (error) throw error
    return data ?? []
  } })
  const donors = useMemo(() => (donorsQuery.data ?? []).filter((donor) => (!group || donor.blood_group === group) && donor.name.toLowerCase().includes(search.trim().toLowerCase())), [donorsQuery.data, group, search])
  return <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
    <h1 className="font-display text-3xl text-ink">রক্তদাতা তালিকা</h1>
    <p className="mt-2 text-sm text-ink-soft">শুধু সম্মতি দেওয়া সক্রিয় রক্তদাতাদের তথ্য দেখানো হয়। জরুরি প্রয়োজনে কেন্দ্রের সঙ্গে যোগাযোগ করুন।</p>
    <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_180px]"><label className="relative"><span className="sr-only">নাম দিয়ে খুঁজুন</span><Search className="absolute left-3 top-3 size-4 text-ink-soft" aria-hidden="true"/><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="নাম দিয়ে খুঁজুন" className="w-full border border-line bg-paper py-2 pl-9 pr-3"/></label><label className="sr-only" htmlFor="donor-group">রক্তের গ্রুপ</label><select id="donor-group" value={group} onChange={(e) => setGroup(e.target.value)} className="border border-line bg-paper px-3 py-2"><option value="">সব গ্রুপ</option>{groups.map((g) => <option key={g}>{g}</option>)}</select></div>
    {donorsQuery.isLoading ? <p className="mt-6" role="status">তালিকা লোড হচ্ছে…</p> : donorsQuery.isError ? <p className="mt-6 text-maroon" role="alert">রক্তদাতার তালিকা আনা যায়নি। পরে আবার চেষ্টা করুন।</p> : donors.length === 0 ? <p className="mt-6 border border-line p-5 text-ink-soft">এই খোঁজে কোনো সম্মতিদানকারী রক্তদাতা পাওয়া যায়নি।</p> : <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{donors.map((donor) => <article key={donor.member_id} className="border border-line bg-paper p-4"><p className="font-display text-lg text-ink">{donor.name}</p><p className="mt-2 inline-block bg-teal/10 px-3 py-1 font-semibold text-teal">{donor.blood_group}</p><p className="mt-2 text-sm text-ink-soft">{donor.is_available ? 'যোগাযোগের জন্য উপলব্ধ' : 'এই মুহূর্তে উপলব্ধ নন'}</p></article>)}</div>}
  </main>
}
