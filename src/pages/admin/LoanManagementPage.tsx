import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { supabase } from '@/lib/supabase'

type Member = { id: string; name: string; phone: string }
type Copy = { id: string; copy_code: string; book_id: string; title: string; status: string }
type Loan = { id: string; member_id: string; book_copy_id: string; issued_at: string; due_at: string | null }

function message(error: unknown) {
  return error instanceof Error ? error.message : 'অনুরোধটি সম্পন্ন করা যায়নি।'
}

export function LoanManagementPage() {
  const cache = useQueryClient()
  const [memberId, setMemberId] = useState('')
  const [copyId, setCopyId] = useState('')
  const [dueAt, setDueAt] = useState('')
  const [renewDates, setRenewDates] = useState<Record<string, string>>({})
  const [notice, setNotice] = useState('')
  const members = useQuery({ queryKey: ['loan-members'], queryFn: async (): Promise<Member[]> => {
    const { data, error } = await supabase.from('members').select('id,name,phone').eq('is_active', true).order('name')
    if (error) throw error
    return data
  } })
  const copies = useQuery({ queryKey: ['loan-copies'], queryFn: async (): Promise<Copy[]> => {
    const { data, error } = await supabase.from('book_inventory').select('id,copy_code,book_id,status,books(title)').order('copy_code')
    if (error) throw error
    return (data ?? []).map((row) => ({ id: row.id, copy_code: row.copy_code, book_id: row.book_id, status: row.status, title: Array.isArray(row.books) ? row.books[0]?.title ?? 'বই' : row.books?.title ?? 'বই' }))
  } })
  const loans = useQuery({ queryKey: ['active-loans'], queryFn: async (): Promise<Loan[]> => {
    const { data, error } = await supabase.from('loans').select('id,member_id,book_copy_id,issued_at,due_at').is('returned_at', null).order('due_at')
    if (error) throw error
    return data
  } })
  const issue = useMutation({ mutationFn: async () => {
    const { error } = await supabase.rpc('issue_book', { p_member_id: memberId, p_book_copy_id: copyId, p_due_at: dueAt ? new Date(dueAt).toISOString() : undefined })
    if (error) throw error
  }, onSuccess: () => { setNotice('বই ইস্যু হয়েছে।'); setMemberId(''); setCopyId(''); setDueAt(''); void cache.invalidateQueries({ queryKey: ['active-loans'] }); void cache.invalidateQueries({ queryKey: ['loan-copies'] }); void cache.invalidateQueries({ queryKey: ['catalog-books'] }) }, onError: (error) => setNotice(message(error)) })
  const renew = useMutation({ mutationFn: async ({ id, date }: { id: string; date: string }) => {
    const { error } = await supabase.rpc('renew_loan', { p_loan_id: id, p_new_due_at: new Date(date).toISOString() })
    if (error) throw error
  }, onSuccess: () => { setNotice('মেয়াদ বাড়ানো হয়েছে।'); void cache.invalidateQueries({ queryKey: ['active-loans'] }) }, onError: (error) => setNotice(message(error)) })
  const returnLoan = useMutation({ mutationFn: async (id: string) => {
    const { error } = await supabase.rpc('return_book', { p_loan_id: id })
    if (error) throw error
  }, onSuccess: () => { setNotice('বই ফেরত নেওয়া হয়েছে।'); void cache.invalidateQueries({ queryKey: ['active-loans'] }); void cache.invalidateQueries({ queryKey: ['loan-copies'] }); void cache.invalidateQueries({ queryKey: ['catalog-books'] }) }, onError: (error) => setNotice(message(error)) })

  return <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
    <Link to="/admin" className="text-sm text-teal underline">অ্যাডমিন ড্যাশবোর্ড</Link>
    <h1 className="mt-3 font-display text-3xl text-ink">বই ইস্যু ও ফেরত</h1>
    <p className="mt-2 text-sm text-ink-soft">সক্রিয় সদস্যকে উপলব্ধ কপি ইস্যু, মেয়াদ বৃদ্ধি বা ফেরত নিন।</p>
    {notice && <p role="status" className="my-4 border border-line p-3 text-sm">{notice}</p>}
    <section className="my-6 border border-line bg-paper p-5">
      <h2 className="font-display text-xl">নতুন বই ইস্যু</h2>
      {members.isError || copies.isError ? <p role="alert" className="mt-3">সদস্য বা কপির তালিকা আনা যায়নি।</p> : <form className="mt-4 grid gap-3 sm:grid-cols-3" onSubmit={(event) => { event.preventDefault(); issue.mutate() }}>
        <label className="grid gap-1 text-sm">সদস্য<select required value={memberId} onChange={(e) => setMemberId(e.target.value)} className="border border-line bg-paper p-2"><option value="">সদস্য বাছুন</option>{members.data?.map((member) => <option key={member.id} value={member.id}>{member.name} · {member.phone}</option>)}</select></label>
        <label className="grid gap-1 text-sm">বইয়ের কপি<select required value={copyId} onChange={(e) => setCopyId(e.target.value)} className="border border-line bg-paper p-2"><option value="">কপি বাছুন</option>{copies.data?.filter((copy) => copy.status === 'available').map((copy) => <option key={copy.id} value={copy.id}>{copy.title} · {copy.copy_code}</option>)}</select></label>
        <label className="grid gap-1 text-sm">ফেরতের সময় (ঐচ্ছিক)<input type="datetime-local" value={dueAt} onChange={(e) => setDueAt(e.target.value)} className="border border-line bg-paper p-2" /></label>
        <button disabled={issue.isPending || members.isLoading || copies.isLoading} className="bg-teal-deep px-4 py-2 text-paper sm:col-span-3">{issue.isPending ? 'ইস্যু হচ্ছে…' : 'বই ইস্যু করুন'}</button>
      </form>}
    </section>
    <section><h2 className="mb-3 font-display text-xl">সক্রিয় ঋণ</h2>{loans.isLoading ? <p>তালিকা লোড হচ্ছে…</p> : loans.isError ? <p role="alert">ঋণের তালিকা আনা যায়নি।</p> : !loans.data?.length ? <p className="border border-line p-5 text-ink-soft">এখন কোনো সক্রিয় ঋণ নেই।</p> : <div className="grid gap-3">{loans.data.map((loan) => { const member = members.data?.find((item) => item.id === loan.member_id); const copy = copies.data?.find((item) => item.id === loan.book_copy_id); return <article key={loan.id} className="border border-line bg-paper p-4"><p className="font-medium text-ink">{member?.name ?? 'সদস্য'} · {copy?.title ?? 'বই'} ({copy?.copy_code ?? 'কপি'})</p><p className="mt-1 text-sm text-ink-soft">ইস্যু: {new Date(loan.issued_at).toLocaleDateString('bn-BD')} · ফেরত: {loan.due_at ? new Date(loan.due_at).toLocaleDateString('bn-BD') : 'নির্ধারিত নয়'}</p><div className="mt-3 flex flex-wrap gap-2"><input aria-label="নতুন ফেরতের তারিখ" type="datetime-local" value={renewDates[loan.id] ?? ''} onChange={(e) => setRenewDates({ ...renewDates, [loan.id]: e.target.value })} className="border border-line bg-paper px-2 py-1" /><button disabled={!renewDates[loan.id] || renew.isPending} onClick={() => renew.mutate({ id: loan.id, date: renewDates[loan.id] })} className="border border-line px-3 py-1 text-sm">মেয়াদ বাড়ান</button><button disabled={returnLoan.isPending} onClick={() => returnLoan.mutate(loan.id)} className="border border-line px-3 py-1 text-sm">ফেরত নিন</button></div></article> })}</div>}</section>
  </main>
}

