import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Search } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { useAuth } from '@/features/auth/useAuth'
import {
  DONATION_MONTHS,
  DONATION_STATUSES,
  PAYMENT_METHODS,
  calculateActualPaidTotal,
  formatDonationDate,
  getMonthLabel,
  getPaymentMethodLabel,
  getStatusLabel,
} from '@/features/donations/constants'
import { supabase } from '@/lib/supabase'
import type { Database } from '@/types/database'

type DonationRow = Database['public']['Tables']['donations']['Row']
type MemberRow = Database['public']['Tables']['members']['Row']

type DonationFormState = {
  member_id: string
  year: string
  month: string
  amount: string
  status: string
  paid_at: string
  payment_method: string
  note: string
}

const now = new Date()

const initialForm: DonationFormState = {
  member_id: '',
  year: String(now.getFullYear()),
  month: String(now.getMonth() + 1),
  amount: '',
  status: 'paid',
  paid_at: now.toISOString().slice(0, 10),
  payment_method: 'cash',
  note: '',
}

export function DonationManagementPage() {
  const client = useQueryClient()
  const { member: currentAdmin } = useAuth()
  const [searchParams] = useSearchParams()

  const [form, setForm] = useState<DonationFormState>(initialForm)
  const [memberSearch, setMemberSearch] = useState('')
  const [filterYear, setFilterYear] = useState(() => searchParams.get('year') ?? '')
  const [filterMonth, setFilterMonth] = useState(() => searchParams.get('month') ?? '')
  const [filterStatus, setFilterStatus] = useState(() => searchParams.get('status') ?? '')
  const [listSearch, setListSearch] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const [errorMsg, setErrorMsg] = useState('')

  const membersQuery = useQuery({
    queryKey: ['admin-donation-members'],
    queryFn: async (): Promise<Pick<MemberRow, 'id' | 'name' | 'phone' | 'is_active'>[]> => {
      const { data, error } = await supabase
        .from('members')
        .select('id, name, phone, is_active')
        .order('name', { ascending: true })
      if (error) throw error
      return data ?? []
    },
  })

  const donationsQuery = useQuery({
    queryKey: ['admin-donations'],
    queryFn: async (): Promise<DonationRow[]> => {
      const { data, error } = await supabase
        .from('donations')
        .select('*')
        .order('year', { ascending: false })
        .order('month', { ascending: false })
        .order('created_at', { ascending: false })
      if (error) throw error
      return data ?? []
    },
  })

  const membersById = useMemo(() => {
    const map = new Map<string, Pick<MemberRow, 'id' | 'name' | 'phone' | 'is_active'>>()
    for (const m of membersQuery.data ?? []) {
      map.set(m.id, m)
    }
    return map
  }, [membersQuery.data])

  const filteredMemberOptions = useMemo(() => {
    const term = memberSearch.trim().toLowerCase()
    const list = membersQuery.data ?? []
    if (!term) return list
    return list.filter(
      (m) => m.name.toLowerCase().includes(term) || m.phone.includes(term),
    )
  }, [membersQuery.data, memberSearch])

  const existingRecord = useMemo(() => {
    if (!form.member_id || !form.year || !form.month) return null
    const yr = Number(form.year)
    const mo = Number(form.month)
    return (
      (donationsQuery.data ?? []).find(
        (d) => d.member_id === form.member_id && d.year === yr && d.month === mo,
      ) ?? null
    )
  }, [donationsQuery.data, form.member_id, form.year, form.month])

  const saveDonation = useMutation({
    mutationFn: async () => {
      if (!form.member_id) {
        throw new Error('একজন সদস্য নির্বাচন করুন।')
      }
      const yearNum = Number(form.year)
      if (!Number.isInteger(yearNum) || yearNum < 2000) {
        throw new Error('সঠিক বছর দিন (২০০০ বা তার পরবর্তী)।')
      }
      const monthNum = Number(form.month)
      if (!Number.isInteger(monthNum) || monthNum < 1 || monthNum > 12) {
        throw new Error('সঠিক মাস নির্বাচন করুন (১–১২)।')
      }
      const amountNum = Number(form.amount)
      if (form.amount.trim() === '' || !Number.isFinite(amountNum) || amountNum < 0) {
        throw new Error('টাকার পরিমাণ ০ বা তার বেশি হতে হবে।')
      }

      const wasUpdate = Boolean(existingRecord)
      const { error } = await supabase.from('donations').upsert(
        {
          member_id: form.member_id,
          year: yearNum,
          month: monthNum,
          amount: amountNum,
          status: form.status,
          paid_at: form.status === 'unpaid' ? null : form.paid_at || null,
          payment_method: form.status === 'unpaid' ? null : form.payment_method || null,
          received_by: currentAdmin?.id ?? null,
          note: form.note.trim() || null,
        },
        { onConflict: 'member_id,year,month' },
      )
      if (error) throw error
      return {
        wasUpdate,
        memberName: membersById.get(form.member_id)?.name ?? 'সদস্য',
        period: `${getMonthLabel(monthNum)} ${yearNum}`,
      }
    },
    onSuccess: ({ wasUpdate, memberName, period }) => {
      setErrorMsg('')
      setSuccessMsg(
        wasUpdate
          ? `${memberName}-এর ${period} মাসের অনুদান হালনাগাদ হয়েছে।`
          : `${memberName}-এর ${period} মাসের অনুদান সংরক্ষণ হয়েছে।`,
      )
      setForm({
        ...initialForm,
        year: form.year,
        month: form.month,
      })
      void client.invalidateQueries({ queryKey: ['admin-donations'] })
      void client.invalidateQueries({ queryKey: ['my-donations'] })
    },
    onError: (err) => {
      setSuccessMsg('')
      setErrorMsg(err instanceof Error ? err.message : 'অনুদান সংরক্ষণ করা যায়নি।')
    },
  })

  const filteredDonations = useMemo(() => {
    const term = listSearch.trim().toLowerCase()
    return (donationsQuery.data ?? []).filter((d) => {
      if (filterYear && String(d.year) !== filterYear) return false
      if (filterMonth && String(d.month) !== filterMonth) return false
      if (filterStatus === 'received' && d.status !== 'paid' && d.status !== 'partial') return false
      if (filterStatus && filterStatus !== 'received' && d.status !== filterStatus) return false
      if (term) {
        const mem = membersById.get(d.member_id)
        const nameMatch = mem?.name.toLowerCase().includes(term) ?? false
        const phoneMatch = mem?.phone.includes(term) ?? false
        const noteMatch = d.note?.toLowerCase().includes(term) ?? false
        if (!nameMatch && !phoneMatch && !noteMatch) return false
      }
      return true
    })
  }, [donationsQuery.data, filterYear, filterMonth, filterStatus, listSearch, membersById])

  const filteredPaidTotal = useMemo(
    () => calculateActualPaidTotal(filteredDonations),
    [filteredDonations],
  )

  const editRow = (row: DonationRow) => {
    setSuccessMsg('')
    setErrorMsg('')
    setMemberSearch('')
    setForm({
      member_id: row.member_id,
      year: String(row.year),
      month: String(row.month),
      amount: String(row.amount),
      status: row.status,
      paid_at: row.paid_at ?? '',
      payment_method: row.payment_method ?? '',
      note: row.note ?? '',
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div>
        <p className="font-body text-xs uppercase tracking-wider text-gold">
          অ্যাডমিন প্যানেল
        </p>
        <h1 className="mt-1 font-display text-3xl text-ink sm:text-4xl">
          অনুদান ব্যবস্থাপনা
        </h1>
        <p className="mt-2 font-body text-sm text-ink-soft">
          সদস্যদের মাসিক অনুদান সংরক্ষণ ও হালনাগাদ করুন। একই সদস্যের একই মাসের জন্য পুনরায় সংরক্ষণ করলে আগের রেকর্ডটি হালনাগাদ হবে।
        </p>
      </div>

      <section className="mt-6 border border-line bg-paper p-5">
        <h2 className="font-display text-xl text-ink">
          {existingRecord ? 'বিদ্যমান অনুদান হালনাগাদ করুন' : 'অনুদান সংরক্ষণ করুন'}
        </h2>

        {existingRecord && (
          <p
            role="status"
            className="mt-3 border border-gold/50 bg-gold/10 p-3 font-body text-xs text-ink"
          >
            এই সদস্যের {getMonthLabel(existingRecord.month)} {existingRecord.year} মাসের রেকর্ড ইতিমধ্যে রয়েছে (৳ {existingRecord.amount}, {getStatusLabel(existingRecord.status)})। সংরক্ষণ করলে তা হালনাগাদ হবে।
          </p>
        )}

        {successMsg && (
          <p
            role="status"
            className="mt-3 border border-teal/40 bg-teal/5 p-3 font-body text-sm text-teal"
          >
            {successMsg}
          </p>
        )}
        {errorMsg && (
          <p
            role="alert"
            className="mt-3 border border-maroon/40 bg-maroon/10 p-3 font-body text-sm text-maroon"
          >
            {errorMsg}
          </p>
        )}

        <form
          className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
          onSubmit={(e) => {
            e.preventDefault()
            saveDonation.mutate()
          }}
        >
          <label className="grid gap-1 font-body text-sm text-ink-soft sm:col-span-2">
            সদস্য খুঁজুন (নাম বা ফোন)
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-soft"
                aria-hidden="true"
              />
              <input
                type="search"
                value={memberSearch}
                onChange={(e) => setMemberSearch(e.target.value)}
                placeholder="তালিকা ফিল্টার করতে নাম বা ফোন লিখুন..."
                className="w-full rounded-sm border border-line bg-paper py-2 pl-9 pr-3 text-ink focus:border-teal focus:outline-none"
              />
            </div>
          </label>

          <label className="grid gap-1 font-body text-sm text-ink-soft sm:col-span-2">
            সদস্য নির্বাচন *
            <select
              required
              value={form.member_id}
              onChange={(e) => setForm({ ...form, member_id: e.target.value })}
              className="rounded-sm border border-line bg-paper px-3 py-2 text-ink focus:border-teal focus:outline-none"
            >
              <option value="">সদস্য নির্বাচন করুন</option>
              {filteredMemberOptions.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.phone}){!m.is_active ? ' — নিষ্ক্রিয়' : ''}
                </option>
              ))}
            </select>
            {membersQuery.isError && (
              <span className="text-xs text-maroon">সদস্য তালিকা লোড করা যায়নি।</span>
            )}
          </label>

          <label className="grid gap-1 font-body text-sm text-ink-soft">
            বছর *
            <input
              type="number"
              required
              min={2000}
              value={form.year}
              onChange={(e) => setForm({ ...form, year: e.target.value })}
              className="rounded-sm border border-line bg-paper px-3 py-2 text-ink focus:border-teal focus:outline-none"
            />
          </label>

          <label className="grid gap-1 font-body text-sm text-ink-soft">
            মাস *
            <select
              required
              value={form.month}
              onChange={(e) => setForm({ ...form, month: e.target.value })}
              className="rounded-sm border border-line bg-paper px-3 py-2 text-ink focus:border-teal focus:outline-none"
            >
              {DONATION_MONTHS.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </label>

          <label className="grid gap-1 font-body text-sm text-ink-soft">
            পরিমাণ (টাকা) *
            <input
              type="number"
              required
              min={0}
              step="any"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
              placeholder="যেমন: 200"
              className="rounded-sm border border-line bg-paper px-3 py-2 text-ink focus:border-teal focus:outline-none"
            />
          </label>

          <label className="grid gap-1 font-body text-sm text-ink-soft">
            অবস্থা *
            <select
              required
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="rounded-sm border border-line bg-paper px-3 py-2 text-ink focus:border-teal focus:outline-none"
            >
              {DONATION_STATUSES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>

          <label className="grid gap-1 font-body text-sm text-ink-soft">
            পরিশোধের তারিখ
            <input
              type="date"
              disabled={form.status === 'unpaid'}
              value={form.status === 'unpaid' ? '' : form.paid_at}
              onChange={(e) => setForm({ ...form, paid_at: e.target.value })}
              className="rounded-sm border border-line bg-paper px-3 py-2 text-ink disabled:opacity-50 focus:border-teal focus:outline-none"
            />
          </label>

          <label className="grid gap-1 font-body text-sm text-ink-soft">
            পরিশোধের মাধ্যম
            <select
              disabled={form.status === 'unpaid'}
              value={form.status === 'unpaid' ? '' : form.payment_method}
              onChange={(e) => setForm({ ...form, payment_method: e.target.value })}
              className="rounded-sm border border-line bg-paper px-3 py-2 text-ink disabled:opacity-50 focus:border-teal focus:outline-none"
            >
              <option value="">নির্বাচন করুন</option>
              {PAYMENT_METHODS.map((pm) => (
                <option key={pm.value} value={pm.value}>
                  {pm.label}
                </option>
              ))}
            </select>
          </label>

          <label className="grid gap-1 font-body text-sm text-ink-soft sm:col-span-2">
            মন্তব্য (ঐচ্ছিক)
            <input
              type="text"
              value={form.note}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
              placeholder="কোনো অতিরিক্ত তথ্য থাকলে লিখুন"
              className="rounded-sm border border-line bg-paper px-3 py-2 text-ink focus:border-teal focus:outline-none"
            />
          </label>

          <div className="flex flex-wrap gap-2 sm:col-span-2 lg:col-span-4">
            <button
              type="submit"
              disabled={saveDonation.isPending}
              className="rounded-sm bg-teal px-5 py-2.5 font-body text-sm font-medium text-paper transition-colors hover:bg-teal-deep disabled:opacity-60"
            >
              {saveDonation.isPending
                ? 'সংরক্ষণ হচ্ছে…'
                : existingRecord
                  ? 'হালনাগাদ করুন'
                  : 'সংরক্ষণ করুন'}
            </button>
            <button
              type="button"
              onClick={() => {
                setForm(initialForm)
                setSuccessMsg('')
                setErrorMsg('')
              }}
              className="rounded-sm border border-line px-4 py-2 font-body text-sm text-ink-soft hover:border-teal hover:text-teal"
            >
              ফর্ম পরিষ্কার
            </button>
          </div>
        </form>
      </section>

      <section className="mt-8">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-2xl text-ink">অনুদান তালিকা</h2>
          <p className="font-body text-sm text-ink-soft">
            মোট আদায় (পরিশোধিত ও আংশিক):{' '}
            <span className="font-medium text-teal">৳ {filteredPaidTotal}</span>
          </p>
        </div>

        <div className="mt-4 grid gap-3 border border-line bg-paper-dim/40 p-4 sm:grid-cols-[1fr_110px_140px_140px]">
          <input
            type="search"
            aria-label="অনুদান তালিকায় খুঁজুন"
            value={listSearch}
            onChange={(e) => setListSearch(e.target.value)}
            placeholder="সদস্যের নাম, ফোন বা মন্তব্য..."
            className="rounded-sm border border-line bg-paper px-3 py-2 font-body text-sm text-ink focus:border-teal focus:outline-none"
          />
          <input
            type="number"
            aria-label="বছর অনুযায়ী ফিল্টার"
            min={2000}
            value={filterYear}
            onChange={(e) => setFilterYear(e.target.value)}
            placeholder="বছর"
            className="rounded-sm border border-line bg-paper px-3 py-2 font-body text-sm text-ink focus:border-teal focus:outline-none"
          />
          <select
            aria-label="মাস অনুযায়ী ফিল্টার"
            value={filterMonth}
            onChange={(e) => setFilterMonth(e.target.value)}
            className="rounded-sm border border-line bg-paper px-3 py-2 font-body text-sm text-ink focus:border-teal focus:outline-none"
          >
            <option value="">সকল মাস</option>
            {DONATION_MONTHS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
          <select
            aria-label="অবস্থা অনুযায়ী ফিল্টার"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="rounded-sm border border-line bg-paper px-3 py-2 font-body text-sm text-ink focus:border-teal focus:outline-none"
          >
            <option value="">সকল অবস্থা</option>
            <option value="received">পরিশোধিত ও আংশিক</option>
            {DONATION_STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </div>

        {donationsQuery.isLoading ? (
          <p className="mt-6 font-body text-sm text-ink-soft" role="status">
            অনুদানের তথ্য লোড হচ্ছে…
          </p>
        ) : donationsQuery.isError ? (
          <p
            role="alert"
            className="mt-6 border border-maroon/40 bg-maroon/10 p-4 font-body text-sm text-maroon"
          >
            অনুদান তালিকা লোড করতে সমস্যা হয়েছে।
          </p>
        ) : filteredDonations.length === 0 ? (
          <p className="mt-6 border border-line bg-paper-dim/30 p-8 text-center font-body text-sm text-ink-soft">
            কোনো অনুদান রেকর্ড পাওয়া যায়নি।
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto border border-line bg-paper">
            <table className="w-full min-w-[760px] border-collapse text-left font-body text-sm">
              <thead className="border-b border-line bg-paper-dim/50 text-xs text-ink-soft">
                <tr>
                  <th className="px-4 py-3 font-medium">সদস্য</th>
                  <th className="px-4 py-3 font-medium">মাস/বছর</th>
                  <th className="px-4 py-3 font-medium">পরিমাণ</th>
                  <th className="px-4 py-3 font-medium">অবস্থা</th>
                  <th className="px-4 py-3 font-medium">মাধ্যম ও তারিখ</th>
                  <th className="px-4 py-3 font-medium">মন্তব্য</th>
                  <th className="px-4 py-3 font-medium">কার্যক্রম</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/70">
                {filteredDonations.map((row) => {
                  const mem = membersById.get(row.member_id)
                  return (
                    <tr key={row.id} className="hover:bg-paper-dim/20">
                      <td className="px-4 py-3">
                        <div className="font-medium text-ink">
                          {mem?.name ?? 'অজানা সদস্য'}
                        </div>
                        <div className="text-xs text-ink-soft">{mem?.phone ?? '—'}</div>
                      </td>
                      <td className="px-4 py-3 text-ink-soft">
                        {getMonthLabel(row.month)} {row.year}
                      </td>
                      <td className="px-4 py-3 font-medium text-ink">৳ {row.amount}</td>
                      <td className="px-4 py-3">
                        <span
                          className={[
                            'inline-block rounded-sm px-2 py-0.5 text-xs font-medium',
                            row.status === 'paid'
                              ? 'bg-teal/10 text-teal'
                              : row.status === 'partial'
                                ? 'bg-gold/15 text-gold'
                                : 'bg-maroon/10 text-maroon',
                          ].join(' ')}
                        >
                          {getStatusLabel(row.status)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-ink-soft">
                        <div>{getPaymentMethodLabel(row.payment_method)}</div>
                        <div>{formatDonationDate(row.paid_at)}</div>
                      </td>
                      <td className="px-4 py-3 text-xs text-ink-soft">
                        {row.note ?? '—'}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => editRow(row)}
                          className="rounded-sm border border-line px-2.5 py-1 text-xs text-ink-soft hover:border-teal hover:text-teal"
                        >
                          সম্পাদনা
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
