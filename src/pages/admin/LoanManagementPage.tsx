import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Button, Input, Select, StatusBadge } from '@/components/ui'
import { supabase } from '@/lib/supabase'

type Member = { id: string; name: string; phone: string; is_active: boolean }
type Copy = { id: string; copy_code: string; book_id: string; title: string }
type Loan = {
  id: string
  member_id: string
  book_copy_id: string
  issued_at: string
  due_at: string | null
  member_name: string
  member_is_active: boolean
  copy_code: string
  book_title: string
}

function mapLoanError(error: unknown): string {
  const raw = error && typeof error === 'object' && 'message' in error ? String(error.message) : ''
  const text = raw.toLowerCase()
  if (text.includes('admin privileges')) return 'এই কাজটি করার জন্য অ্যাডমিন অনুমতি প্রয়োজন।'
  if (text.includes('inactive')) return 'নিষ্ক্রিয় সদস্যকে নতুন বই ইস্যু করা যাবে না।'
  if (text.includes('already been returned')) return 'এই বইটি আগেই ফেরত নেওয়া হয়েছে।'
  if (text.includes('cannot be renewed')) return 'ফেরত দেওয়া বইয়ের মেয়াদ বাড়ানো যাবে না।'
  if (text.includes('not available') || text.includes('status:')) return 'এই কপিটি এখন ইস্যুর জন্য উপলব্ধ নয়।'
  if (text.includes('archived')) return 'আর্কাইভ করা বই ইস্যু করা যাবে না।'
  if (text.includes('future') || text.includes('due')) return 'ফেরতের তারিখটি ভবিষ্যতের তারিখ হতে হবে।'
  if (text.includes('not found') || text.includes('does not exist')) return 'সদস্য, বই বা ঋণের তথ্য পাওয়া যায়নি।'
  if (text.includes('permission') || text.includes('row-level security')) return 'এই কাজটি করার অনুমতি নেই।'
  if (text.includes('failed to fetch') || text.includes('network')) return 'সার্ভারের সঙ্গে সংযোগ করা যায়নি। ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।'
  return 'অনুরোধটি সম্পন্ন করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।'
}

export function LoanManagementPage() {
  const cache = useQueryClient()
  const [searchParams] = useSearchParams()
  const listFilter = searchParams.get('filter')
  const [memberId, setMemberId] = useState('')
  const [copyId, setCopyId] = useState('')
  const [copySearch, setCopySearch] = useState('')
  const [dueAt, setDueAt] = useState('')
  const [renewDates, setRenewDates] = useState<Record<string, string>>({})
  const [notice, setNotice] = useState('')
  const [noticeError, setNoticeError] = useState(false)

  const members = useQuery({
    queryKey: ['loan-members'],
    queryFn: async (): Promise<Member[]> => {
      const { data, error } = await supabase.from('members').select('id,name,phone,is_active').eq('is_active', true).order('name')
      if (error) throw error
      return data ?? []
    },
  })
  const copies = useInfiniteQuery({
    queryKey: ['loan-copies', copySearch],
    initialPageParam: 0,
    queryFn: async ({ pageParam }): Promise<Copy[]> => {
      const { data, error } = await supabase.rpc('search_available_copies', {
        p_search: copySearch,
        p_offset: pageParam,
        p_limit: 30,
      })
      if (error) throw error
      return data ?? []
    },
    getNextPageParam: (lastPage, _allPages, lastPageParam) => lastPage.length === 30 ? lastPageParam + 30 : undefined,
  })
  const loans = useQuery({
    queryKey: ['active-loans'],
    queryFn: async (): Promise<Loan[]> => {
      const { data, error } = await supabase
        .from('loans')
        .select('id,member_id,book_copy_id,issued_at,due_at,members(name,is_active),book_inventory(copy_code,books(title))')
        .is('returned_at', null)
        .order('due_at')
      if (error) throw error
      return (data ?? []).map((row) => {
        const member = Array.isArray(row.members) ? row.members[0] : row.members
        const inventory = Array.isArray(row.book_inventory) ? row.book_inventory[0] : row.book_inventory
        const book = inventory && (Array.isArray(inventory.books) ? inventory.books[0] : inventory.books)
        return {
          id: row.id,
          member_id: row.member_id,
          book_copy_id: row.book_copy_id,
          issued_at: row.issued_at,
          due_at: row.due_at,
          member_name: member?.name ?? 'সদস্যের নাম পাওয়া যায়নি',
          member_is_active: member?.is_active ?? false,
          copy_code: inventory?.copy_code ?? '—',
          book_title: book?.title ?? 'বইয়ের নাম পাওয়া যায়নি',
        }
      })
    },
  })

  function reportError(error: unknown) {
    setNotice(mapLoanError(error))
    setNoticeError(true)
  }

  const issue = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc('issue_book', {
        p_member_id: memberId,
        p_book_copy_id: copyId,
        p_due_at: dueAt ? new Date(dueAt).toISOString() : undefined,
      })
      if (error) throw error
    },
    onSuccess: () => {
      setNotice('বই ইস্যু হয়েছে।')
      setNoticeError(false)
      setMemberId('')
      setCopyId('')
      setCopySearch('')
      setDueAt('')
      void cache.invalidateQueries({ queryKey: ['active-loans'] })
      void cache.invalidateQueries({ queryKey: ['loan-copies'] })
      void cache.invalidateQueries({ queryKey: ['catalog-books'] })
      void cache.invalidateQueries({ queryKey: ['public-library-stats'] })
      void cache.invalidateQueries({ queryKey: ['admin-dashboard-overview'] })
    },
    onError: reportError,
  })
  const renew = useMutation({
    mutationFn: async ({ id, date }: { id: string; date: string }) => {
      const { error } = await supabase.rpc('renew_loan', { p_loan_id: id, p_new_due_at: new Date(date).toISOString() })
      if (error) throw error
    },
    onSuccess: () => {
      setNotice('মেয়াদ বাড়ানো হয়েছে।')
      setNoticeError(false)
      void cache.invalidateQueries({ queryKey: ['active-loans'] })
      void cache.invalidateQueries({ queryKey: ['admin-dashboard-overview'] })
    },
    onError: reportError,
  })
  const returnLoan = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.rpc('return_book', { p_loan_id: id })
      if (error) throw error
    },
    onSuccess: () => {
      setNotice('বই ফেরত নেওয়া হয়েছে।')
      setNoticeError(false)
      void cache.invalidateQueries({ queryKey: ['active-loans'] })
      void cache.invalidateQueries({ queryKey: ['loan-copies'] })
      void cache.invalidateQueries({ queryKey: ['catalog-books'] })
      void cache.invalidateQueries({ queryKey: ['public-library-stats'] })
      void cache.invalidateQueries({ queryKey: ['admin-dashboard-overview'] })
    },
    onError: reportError,
  })

  const copyRows = copies.data?.pages.flat() ?? []
  const visibleLoans = loans.data?.filter((loan) => listFilter !== 'overdue' || Boolean(loan.due_at && new Date(loan.due_at) < new Date())) ?? []

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <Link to="/admin" className="inline-flex min-h-11 items-center font-body text-sm text-teal underline">অ্যাডমিন ড্যাশবোর্ড</Link>
      <h1 className="mt-2 font-display text-3xl text-ink">বই ইস্যু ও ফেরত</h1>
      <p className="mt-2 font-body text-base text-ink-soft">সক্রিয় সদস্যকে উপলব্ধ কপি ইস্যু, মেয়াদ বৃদ্ধি বা ফেরত নিন।</p>
      {notice && <p role={noticeError ? 'alert' : 'status'} className={`my-4 border p-3 font-body text-base ${noticeError ? 'border-maroon/40 bg-maroon/10 text-maroon' : 'border-teal/40 bg-teal/5 text-teal'}`}>{notice}</p>}

      <section className="my-6 border border-line bg-paper p-4 sm:p-5" aria-labelledby="issue-title">
        <h2 id="issue-title" className="font-display text-xl">নতুন বই ইস্যু</h2>
        {members.isError ? <p role="alert" className="mt-3 text-maroon">সক্রিয় সদস্যদের তালিকা আনা যায়নি।</p> : copies.isError ? <p role="alert" className="mt-3 text-maroon">কপির তালিকা আনা যায়নি। পরে আবার চেষ্টা করুন।</p> : (
          <form className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3" onSubmit={(event) => { event.preventDefault(); issue.mutate() }}>
            <label className="grid gap-1 font-body text-sm text-ink-soft">সদস্য
              <Select required value={memberId} onChange={(event) => setMemberId(event.target.value)} disabled={members.isLoading}>
                <option value="">সক্রিয় সদস্য বাছুন</option>
                {members.data?.map((member) => <option key={member.id} value={member.id}>{member.name} · {member.phone}</option>)}
              </Select>
            </label>
            <div className="grid gap-1 font-body text-sm text-ink-soft">
              <label htmlFor="copy-search">বইয়ের নাম বা কপি কোড খুঁজুন</label>
              <Input id="copy-search" value={copySearch} onChange={(event) => { setCopySearch(event.target.value); setCopyId('') }} placeholder="যেমন: সহীহ বুখারী বা BK-001" />
              <label className="sr-only" htmlFor="copy-select">উপলব্ধ কপি নির্বাচন</label>
              <Select id="copy-select" required value={copyId} onChange={(event) => setCopyId(event.target.value)} disabled={copies.isLoading}>
                <option value="">উপলব্ধ কপি বাছুন</option>
                {copyRows.map((copy) => <option key={copy.id} value={copy.id}>{copy.title} · {copy.copy_code}</option>)}
              </Select>
              {copies.hasNextPage && <Button type="button" variant="secondary" onClick={() => void copies.fetchNextPage()} disabled={copies.isFetchingNextPage}>{copies.isFetchingNextPage ? 'লোড হচ্ছে…' : 'আরও কপি দেখুন'}</Button>}
              {!copies.isLoading && !copyRows.length && <p className="text-sm text-ink-soft">মিলে যাওয়া উপলব্ধ কপি নেই।</p>}
            </div>
            <label className="grid gap-1 font-body text-sm text-ink-soft">ফেরতের সময় (ঐচ্ছিক)
              <Input type="datetime-local" value={dueAt} onChange={(event) => setDueAt(event.target.value)} />
            </label>
            <Button type="submit" disabled={issue.isPending || members.isLoading || copies.isLoading} className="sm:col-span-2 lg:col-span-3">{issue.isPending ? 'ইস্যু হচ্ছে…' : 'বই ইস্যু করুন'}</Button>
          </form>
        )}
      </section>

      <section aria-labelledby="active-loans-title">
        <h2 id="active-loans-title" className="mb-3 font-display text-xl">{listFilter === 'overdue' ? 'মেয়াদোত্তীর্ণ ঋণ' : 'সক্রিয় ঋণ'}</h2>
        {loans.isLoading ? <p role="status" className="font-body text-base text-ink-soft">তালিকা লোড হচ্ছে…</p> : loans.isError ? <p role="alert" className="font-body text-base text-maroon">সক্রিয় ঋণের তালিকা আনা যায়নি।</p> : !visibleLoans.length ? <p className="border border-line p-5 font-body text-base text-ink-soft">{listFilter === 'overdue' ? 'এখন কোনো ঋণ মেয়াদোত্তীর্ণ নয়।' : 'এখন কোনো সক্রিয় ঋণ নেই।'}</p> : (
          <div className="grid gap-3">
            {visibleLoans.map((loan) => (
              <article key={loan.id} className="border border-line bg-paper p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-body text-base font-medium text-ink">{loan.member_name} · {loan.book_title} · {loan.copy_code}</p>
                  {!loan.member_is_active && <StatusBadge tone="warning">নিষ্ক্রিয় সদস্য · নতুন ইস্যু করা যাবে না</StatusBadge>}
                </div>
                <p className="mt-1 font-body text-sm text-ink-soft">ইস্যু: {new Date(loan.issued_at).toLocaleDateString('bn-BD')} · ফেরতের শেষ তারিখ: {loan.due_at ? new Date(loan.due_at).toLocaleDateString('bn-BD') : 'নির্ধারিত নয়'}</p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <Input aria-label={`${loan.member_name}-এর বই ফেরতের নতুন তারিখ`} type="datetime-local" value={renewDates[loan.id] ?? ''} onChange={(event) => setRenewDates({ ...renewDates, [loan.id]: event.target.value })} />
                  <Button type="button" variant="secondary" disabled={!renewDates[loan.id] || renew.isPending} onClick={() => renew.mutate({ id: loan.id, date: renewDates[loan.id] })}>মেয়াদ বাড়ান</Button>
                  <Button type="button" variant="secondary" disabled={returnLoan.isPending} onClick={() => {
                    const confirmed = window.confirm(`“${loan.member_name}”-এর “${loan.book_title}” (কপি ${loan.copy_code}) ফেরত হিসেবে নথিভুক্ত করবেন?`)
                    if (confirmed) returnLoan.mutate(loan.id)
                  }}>ফেরত নিন</Button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
