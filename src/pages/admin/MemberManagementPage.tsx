import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Search, UserPlus, X } from 'lucide-react'
import { useAuth } from '@/features/auth/useAuth'
import { AddMemberForm } from '@/features/members/AddMemberForm'
import { EditMemberForm } from '@/features/members/EditMemberForm'
import { ResetPasswordForm } from '@/features/members/ResetPasswordForm'
import { ToggleActiveConfirm } from '@/features/members/ToggleActiveConfirm'
import { Button, Input, Select, StatusBadge } from '@/components/ui'
import { supabase } from '@/lib/supabase'
import type { Database } from '@/types/database'
import { useSearchParams } from 'react-router-dom'

type MemberRow = Database['public']['Tables']['members']['Row']
type StatusFilter = 'all' | 'active' | 'inactive'
type RoleFilter = 'all' | 'admin' | 'member'
type Action = 'edit' | 'password' | 'status' | null

function sanitizeOrSearch(raw: string): string {
  return raw.trim().replace(/[(),]/g, ' ')
}

export function MemberManagementPage() {
  const { member: currentAdmin } = useAuth()
  const [searchParams] = useSearchParams()
  const [searchInput, setSearchInput] = useState('')
  const [appliedSearch, setAppliedSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(() => {
    const initial = searchParams.get('status')
    return initial === 'active' || initial === 'inactive' ? initial : 'all'
  })
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all')
  const [bloodGroupFilter, setBloodGroupFilter] = useState('')
  const [newMemberOpen, setNewMemberOpen] = useState(() => searchParams.get('new') === '1')
  const [selectedMember, setSelectedMember] = useState<MemberRow | null>(null)
  const [detailAction, setDetailAction] = useState<Action>(null)
  const [actionMessage, setActionMessage] = useState('')

  const membersQuery = useQuery({
    queryKey: ['admin-members', appliedSearch, statusFilter],
    queryFn: async (): Promise<MemberRow[]> => {
      let query = supabase
        .from('members')
        .select('*')
        .order('created_at', { ascending: false })

      if (statusFilter === 'active') {
        query = query.eq('is_active', true)
      } else if (statusFilter === 'inactive') {
        query = query.eq('is_active', false)
      }

      const term = sanitizeOrSearch(appliedSearch)
      if (term) {
        const pattern = `%${term}%`
        query = query.or(`name.ilike.${pattern},phone.ilike.${pattern}`)
      }

      const { data, error } = await query
      if (error) throw error
      return data ?? []
    },
  })

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setAppliedSearch(searchInput.trim())
  }

  const handleReset = () => {
    setSearchInput('')
    setAppliedSearch('')
    setStatusFilter('all')
    setRoleFilter('all')
    setBloodGroupFilter('')
  }

  const members = useMemo(() => (membersQuery.data ?? []).filter((member) =>
    (roleFilter === 'all' || member.is_admin === (roleFilter === 'admin'))
      && (!bloodGroupFilter || member.blood_group === bloodGroupFilter),
  ), [bloodGroupFilter, membersQuery.data, roleFilter])

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
        <p className="font-body text-xs uppercase tracking-wider text-gold">
          অ্যাডমিন প্যানেল
        </p>
        <h1 className="mt-1 font-display text-3xl text-ink sm:text-4xl">
          সদস্য ব্যবস্থাপনা
        </h1>
        <p className="mt-2 font-body text-sm text-ink-soft">
          নিবন্ধিত সদস্যদের তালিকা দেখুন এবং নতুন সদস্য যোগ করুন।
        </p>
        </div>
        <Button type="button" onClick={() => setNewMemberOpen(true)}>
          <UserPlus className="mr-2 size-4" aria-hidden="true" />নতুন সদস্য
        </Button>
      </div>

      {newMemberOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-ink/50" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setNewMemberOpen(false) }}>
          <aside role="dialog" aria-modal="true" aria-labelledby="new-member-drawer-title" className="h-full w-full max-w-2xl overflow-y-auto bg-paper p-4 shadow-xl sm:p-6">
            <div className="flex items-center justify-between gap-3"><h2 id="new-member-drawer-title" className="font-display text-2xl text-ink">নতুন সদস্য যোগ</h2><button type="button" aria-label="ড্রয়ার বন্ধ করুন" onClick={() => setNewMemberOpen(false)} className="inline-flex min-h-11 min-w-11 items-center justify-center border border-line text-ink-soft hover:border-teal hover:text-teal"><X className="size-5" aria-hidden="true" /></button></div>
            <AddMemberForm onCreated={(name) => { setNewMemberOpen(false); setActionMessage(`নতুন সদস্য “${name}” যোগ করা হয়েছে।`) }} />
          </aside>
        </div>
      )}

      {actionMessage && (
        <p
          role="status"
          className="mt-6 border border-teal/40 bg-teal/5 p-3 font-body text-sm text-teal"
        >
          {actionMessage}
        </p>
      )}

      {selectedMember && (
        <MemberDetailDrawer
          member={selectedMember}
          currentAdminId={currentAdmin?.id ?? null}
          action={detailAction}
          onAction={setDetailAction}
          onClose={() => { setSelectedMember(null); setDetailAction(null) }}
          onActionCompleted={(msg) => { setActionMessage(msg); setSelectedMember(null); setDetailAction(null) }}
        />
      )}

      <search className="mt-6">
        <form
          onSubmit={handleSearchSubmit}
          className="grid gap-3 border border-line bg-paper-dim/40 p-4 sm:grid-cols-2 lg:grid-cols-[minmax(200px,1fr)_150px_150px_130px_auto]"
        >
          <div>
            <label htmlFor="member-search" className="sr-only">
              নাম বা মোবাইল নম্বর খুঁজুন
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-soft"
                aria-hidden="true"
              />
              <Input
                id="member-search"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="নাম বা মোবাইল নম্বর লিখুন..."
                className="w-full pl-9"
              />
            </div>
          </div>

          <div>
            <label htmlFor="member-status" className="sr-only">
              সদস্যতার অবস্থা
            </label>
            <Select
              id="member-status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
              className="w-full"
            >
              <option value="all">সকল সদস্য</option>
              <option value="active">সক্রিয়</option>
              <option value="inactive">নিষ্ক্রিয়</option>
            </Select>
          </div>

          <div>
            <label htmlFor="member-role" className="sr-only">সদস্যের ভূমিকা</label>
            <Select id="member-role" value={roleFilter} onChange={(event) => setRoleFilter(event.target.value as RoleFilter)} className="w-full">
              <option value="all">সব ভূমিকা</option><option value="member">সদস্য</option><option value="admin">অ্যাডমিন</option>
            </Select>
          </div>

          <div>
            <label htmlFor="member-blood-group" className="sr-only">রক্তের গ্রুপ</label>
            <Select id="member-blood-group" value={bloodGroupFilter} onChange={(event) => setBloodGroupFilter(event.target.value)} className="w-full">
              <option value="">সব রক্তের গ্রুপ</option>{['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bloodGroup) => <option key={bloodGroup} value={bloodGroup}>{bloodGroup}</option>)}
            </Select>
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              className="rounded-sm bg-teal px-5 py-2.5 font-body text-sm font-medium text-paper transition-colors hover:bg-teal-deep"
            >
              খুঁজুন
            </button>
            {(appliedSearch || statusFilter !== 'all') && (
              <button
                type="button"
                onClick={handleReset}
                className="rounded-sm border border-line px-3 py-2.5 font-body text-sm text-ink-soft hover:border-teal hover:text-teal"
              >
                রিসেট
              </button>
            )}
          </div>
        </form>
      </search>

      {membersQuery.isLoading ? (
        <p className="mt-8 font-body text-sm text-ink-soft" role="status">
          সদস্য তালিকা লোড হচ্ছে…
        </p>
      ) : membersQuery.isError ? (
        <div
          role="alert"
          className="mt-8 border border-maroon/40 bg-maroon/10 p-4 font-body text-sm text-maroon"
        >
          সদস্য তালিকা লোড করতে সমস্যা হয়েছে। অনুগ্রহ করে পরে আবার চেষ্টা করুন।
        </div>
      ) : members.length === 0 ? (
        <div className="mt-8 border border-line bg-paper-dim/30 p-8 text-center">
          <p className="font-body text-ink-soft">কোনো সদস্য পাওয়া যায়নি।</p>
        </div>
      ) : (
        <>
          <p className="mt-5 font-body text-xs text-ink-soft">
            মোট {members.length} জন সদস্য পাওয়া গেছে
          </p>

          <div className="mt-3 grid gap-3 md:hidden">
            {members.map((member) => (
              <article key={member.id} className="border border-line bg-paper p-4">
                <div className="flex items-start justify-between gap-3">
                  <div><h2 className="font-display text-lg text-ink">{member.name}</h2><p className="mt-1 font-body text-sm text-ink-soft">{member.phone}</p></div>
                  <StatusBadge tone={member.is_active ? 'success' : 'danger'}>{member.is_active ? 'সক্রিয়' : 'নিষ্ক্রিয়'}</StatusBadge>
                </div>
                <div className="mt-3 flex flex-wrap gap-2"><StatusBadge>{member.blood_group ?? 'রক্তের গ্রুপ নেই'}</StatusBadge><StatusBadge tone={member.is_admin ? 'warning' : 'neutral'}>{member.is_admin ? 'অ্যাডমিন' : 'সদস্য'}</StatusBadge></div>
                <p className="mt-3 font-body text-sm text-ink-soft">মাসিক অঙ্গীকার: {member.monthly_pledge !== null ? `৳ ${member.monthly_pledge}` : 'নেই'}</p>
                <Button variant="secondary" type="button" className="mt-3 w-full" onClick={() => { setActionMessage(''); setSelectedMember(member); setDetailAction(null) }}>বিস্তারিত ও কার্যক্রম</Button>
              </article>
            ))}
          </div>

          <div className="mt-3 hidden overflow-x-auto border border-line bg-paper md:block">
            <table className="w-full min-w-[640px] border-collapse text-left font-body text-sm">
              <caption className="sr-only">সদস্য তালিকা</caption>
              <thead className="border-b border-line bg-paper-dim/50 text-xs text-ink-soft">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">নাম</th>
                  <th scope="col" className="px-4 py-3 font-medium">মোবাইল নম্বর</th>
                  <th scope="col" className="px-4 py-3 font-medium">রক্তের গ্রুপ</th>
                  <th scope="col" className="px-4 py-3 font-medium">মাসিক অঙ্গীকার</th>
                  <th scope="col" className="px-4 py-3 font-medium">ভূমিকা</th>
                  <th scope="col" className="px-4 py-3 font-medium">অবস্থা</th>
                  <th scope="col" className="px-4 py-3 font-medium">কার্যক্রম</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/70">
                {members.map((member) => (
                  <tr key={member.id} className="hover:bg-paper-dim/20">
                    <td className="px-4 py-3 font-medium text-ink">
                      {member.name}
                    </td>
                    <td className="px-4 py-3 text-ink-soft">{member.phone}</td>
                    <td className="px-4 py-3 text-ink-soft">
                      {member.blood_group ?? '—'}
                    </td>
                    <td className="px-4 py-3 text-ink-soft">
                      {member.monthly_pledge !== null
                        ? `৳ ${member.monthly_pledge}`
                        : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={[
                          'inline-block rounded-sm px-2 py-0.5 text-xs font-medium',
                          member.is_admin
                            ? 'bg-gold/15 text-gold'
                            : 'bg-paper-dim text-ink-soft',
                        ].join(' ')}
                      >
                        {member.is_admin ? 'অ্যাডমিন' : 'সদস্য'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={[
                          'inline-block rounded-sm px-2 py-0.5 text-xs font-medium',
                          member.is_active
                            ? 'bg-teal/10 text-teal'
                            : 'bg-maroon/10 text-maroon',
                        ].join(' ')}
                      >
                        {member.is_active ? 'সক্রিয়' : 'নিষ্ক্রিয়'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <Button variant="secondary" type="button" onClick={() => { setActionMessage(''); setSelectedMember(member); setDetailAction(null) }}>বিস্তারিত</Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}

type MemberDetailDrawerProps = {
  member: MemberRow
  currentAdminId: string | null
  action: Action
  onAction: (action: Action) => void
  onClose: () => void
  onActionCompleted: (message: string) => void
}

type LoanSummary = { id: string; title: string; copyCode: string; issuedAt: string; dueAt: string | null; returnedAt: string | null }

function MemberDetailDrawer({ member, currentAdminId, action, onAction, onClose, onActionCompleted }: MemberDetailDrawerProps) {
  const loansQuery = useQuery({
    queryKey: ['admin-member-loans', member.id],
    queryFn: async (): Promise<LoanSummary[]> => {
      const { data: loans, error } = await supabase.from('loans').select('id,book_copy_id,issued_at,due_at,returned_at').eq('member_id', member.id).order('issued_at', { ascending: false })
      if (error) throw error
      const copyIds = [...new Set((loans ?? []).map((loan) => loan.book_copy_id))]
      if (!copyIds.length) return []
      const { data: copies, error: copiesError } = await supabase.from('book_inventory').select('id,copy_code,book_id').in('id', copyIds)
      if (copiesError) throw copiesError
      const bookIds = [...new Set((copies ?? []).map((copy) => copy.book_id))]
      const { data: books, error: booksError } = bookIds.length ? await supabase.from('books').select('id,title').in('id', bookIds) : { data: [], error: null }
      if (booksError) throw booksError
      const copyMap = new Map((copies ?? []).map((copy) => [copy.id, copy]))
      const bookMap = new Map((books ?? []).map((book) => [book.id, book.title]))
      return (loans ?? []).map((loan) => {
        const copy = copyMap.get(loan.book_copy_id)
        return { id: loan.id, title: copy ? bookMap.get(copy.book_id) ?? 'বইয়ের নাম পাওয়া যায়নি' : 'বইয়ের নাম পাওয়া যায়নি', copyCode: copy?.copy_code ?? '—', issuedAt: loan.issued_at, dueAt: loan.due_at, returnedAt: loan.returned_at }
      })
    },
  })
  const donationsQuery = useQuery({
    queryKey: ['admin-member-donations', member.id],
    queryFn: async () => {
      const { data, error } = await supabase.from('donations').select('id,year,month,amount,status,payment_method,paid_at').eq('member_id', member.id).order('year', { ascending: false }).order('month', { ascending: false })
      if (error) throw error
      return data ?? []
    },
  })
  const donorQuery = useQuery({
    queryKey: ['admin-member-donor-status', member.id],
    queryFn: async () => {
      const { data, error } = await supabase.from('blood_donors').select('blood_group,consent,is_available,is_active,consented_at').eq('member_id', member.id).maybeSingle()
      if (error) throw error
      return data
    },
  })

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-ink/50" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <aside role="dialog" aria-modal="true" aria-labelledby="member-detail-title" className="h-full w-full max-w-3xl overflow-y-auto bg-paper p-4 shadow-xl sm:p-6">
        <div className="flex items-start justify-between gap-4"><div><p className="font-body text-sm text-ink-soft">সদস্যের বিস্তারিত</p><h2 id="member-detail-title" className="font-display text-2xl text-ink sm:text-3xl">{member.name}</h2><p className="mt-1 font-body text-base text-ink-soft">{member.phone}</p></div><button type="button" aria-label="বিস্তারিত বন্ধ করুন" onClick={onClose} className="inline-flex min-h-11 min-w-11 items-center justify-center border border-line text-ink-soft hover:border-teal hover:text-teal"><X className="size-5" aria-hidden="true" /></button></div>
        <dl className="mt-4 grid gap-3 border border-line bg-paper-dim/30 p-4 text-sm sm:grid-cols-3"><div><dt className="text-ink-soft">সদস্যতা</dt><dd className="mt-1"><StatusBadge tone={member.is_active ? 'success' : 'danger'}>{member.is_active ? 'সক্রিয়' : 'নিষ্ক্রিয়'}</StatusBadge></dd></div><div><dt className="text-ink-soft">রক্তের গ্রুপ</dt><dd className="mt-1 font-medium text-ink">{member.blood_group ?? 'দেওয়া হয়নি'}</dd></div><div><dt className="text-ink-soft">মাসিক অঙ্গীকার</dt><dd className="mt-1 font-medium text-ink">{member.monthly_pledge !== null ? `৳ ${member.monthly_pledge}` : 'দেওয়া হয়নি'}</dd></div><div className="sm:col-span-3"><dt className="text-ink-soft">ঠিকানা</dt><dd className="mt-1 text-ink">{member.address ?? 'দেওয়া হয়নি'}</dd></div></dl>

        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant="secondary" type="button" onClick={() => onAction(action === 'edit' ? null : 'edit')}>প্রোফাইল সম্পাদনা</Button>
          <Button variant="secondary" type="button" onClick={() => onAction(action === 'password' ? null : 'password')}>পাসওয়ার্ড রিসেট</Button>
          {currentAdminId !== member.id && <Button variant={member.is_active ? 'danger' : 'secondary'} type="button" onClick={() => onAction(action === 'status' ? null : 'status')}>{member.is_active ? 'সদস্য নিষ্ক্রিয় করুন' : 'সদস্য সক্রিয় করুন'}</Button>}
        </div>
        {action === 'edit' && <EditMemberForm key={`edit-${member.id}`} member={member} onClose={() => onAction(null)} onSaved={onActionCompleted} />}
        {action === 'password' && <ResetPasswordForm key={`password-${member.id}`} member={member} onClose={() => onAction(null)} onReset={onActionCompleted} />}
        {action === 'status' && <ToggleActiveConfirm key={`status-${member.id}`} member={member} onClose={() => onAction(null)} onCompleted={onActionCompleted} />}

        <section className="mt-6" aria-labelledby="member-loans-heading"><h3 id="member-loans-heading" className="font-display text-xl text-ink">বইয়ের ঋণ</h3>{loansQuery.isLoading ? <p role="status" className="mt-2 text-sm text-ink-soft">ঋণের তথ্য লোড হচ্ছে…</p> : loansQuery.isError ? <p role="alert" className="mt-2 text-sm text-maroon">ঋণের তথ্য আনা যায়নি।</p> : loansQuery.data?.length ? <ul className="mt-3 grid gap-2">{loansQuery.data.map((loan) => <li key={loan.id} className="border border-line p-3"><p className="font-medium text-ink">{loan.title} · {loan.copyCode}</p><p className="mt-1 text-sm text-ink-soft">ইস্যু: {new Date(loan.issuedAt).toLocaleDateString('bn-BD')} · ফেরতের শেষ তারিখ: {loan.dueAt ? new Date(loan.dueAt).toLocaleDateString('bn-BD') : 'নির্ধারিত নয়'} · {loan.returnedAt ? 'ফেরত দেওয়া হয়েছে' : loan.dueAt && new Date(loan.dueAt) < new Date() ? 'মেয়াদোত্তীর্ণ' : 'চলমান'}</p></li>)}</ul> : <p className="mt-2 text-sm text-ink-soft">এই সদস্যের কোনো বইয়ের ঋণ নেই।</p>}</section>

        <section className="mt-6" aria-labelledby="member-donations-heading"><h3 id="member-donations-heading" className="font-display text-xl text-ink">অনুদানের ইতিহাস</h3>{donationsQuery.isLoading ? <p role="status" className="mt-2 text-sm text-ink-soft">অনুদানের তথ্য লোড হচ্ছে…</p> : donationsQuery.isError ? <p role="alert" className="mt-2 text-sm text-maroon">অনুদানের তথ্য আনা যায়নি।</p> : donationsQuery.data?.length ? <ul className="mt-3 grid gap-2">{donationsQuery.data.map((donation) => <li key={donation.id} className="flex flex-wrap items-center justify-between gap-2 border border-line p-3 text-sm"><span className="text-ink">{donation.month}/{donation.year}</span><span className="font-medium text-ink">৳ {donation.amount}</span><span className="text-ink-soft">{donation.status}</span></li>)}</ul> : <p className="mt-2 text-sm text-ink-soft">অনুদানের কোনো রেকর্ড নেই।</p>}</section>

        <section className="mt-6" aria-labelledby="member-donor-heading"><h3 id="member-donor-heading" className="font-display text-xl text-ink">রক্তদাতা অবস্থা</h3>{donorQuery.isLoading ? <p role="status" className="mt-2 text-sm text-ink-soft">রক্তদাতার তথ্য লোড হচ্ছে…</p> : donorQuery.isError ? <p role="alert" className="mt-2 text-sm text-maroon">রক্তদাতার তথ্য আনা যায়নি।</p> : donorQuery.data ? <div className="mt-3 flex flex-wrap gap-2"><StatusBadge>{donorQuery.data.blood_group}</StatusBadge><StatusBadge tone={donorQuery.data.consent ? 'success' : 'neutral'}>{donorQuery.data.consent ? 'প্রকাশের সম্মতি আছে' : 'প্রকাশের সম্মতি নেই'}</StatusBadge><StatusBadge tone={donorQuery.data.is_available ? 'success' : 'neutral'}>{donorQuery.data.is_available ? 'উপলব্ধ' : 'উপলব্ধ নন'}</StatusBadge><StatusBadge tone={donorQuery.data.is_active ? 'success' : 'neutral'}>{donorQuery.data.is_active ? 'সক্রিয়' : 'নিষ্ক্রিয়'}</StatusBadge></div> : <p className="mt-2 text-sm text-ink-soft">এই সদস্যের রক্তদাতা তথ্য নেই।</p>}</section>
      </aside>
    </div>
  )
}
