import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Search } from 'lucide-react'
import { useAuth } from '@/features/auth/useAuth'
import { AddMemberForm } from '@/features/members/AddMemberForm'
import { EditMemberForm } from '@/features/members/EditMemberForm'
import { ResetPasswordForm } from '@/features/members/ResetPasswordForm'
import { ToggleActiveConfirm } from '@/features/members/ToggleActiveConfirm'
import { supabase } from '@/lib/supabase'
import type { Database } from '@/types/database'

type MemberRow = Database['public']['Tables']['members']['Row']
type StatusFilter = 'all' | 'active' | 'inactive'

function sanitizeOrSearch(raw: string): string {
  return raw.trim().replace(/[(),]/g, ' ')
}

export function MemberManagementPage() {
  const { member: currentAdmin } = useAuth()
  const [searchInput, setSearchInput] = useState('')
  const [appliedSearch, setAppliedSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [editingMember, setEditingMember] = useState<MemberRow | null>(null)
  const [resettingMember, setResettingMember] = useState<MemberRow | null>(null)
  const [togglingMember, setTogglingMember] = useState<MemberRow | null>(null)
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
  }

  const members = membersQuery.data ?? []

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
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

      <AddMemberForm />

      {actionMessage && (
        <p
          role="status"
          className="mt-6 border border-teal/40 bg-teal/5 p-3 font-body text-sm text-teal"
        >
          {actionMessage}
        </p>
      )}

      {editingMember && (
        <EditMemberForm
          key={editingMember.id}
          member={editingMember}
          onClose={() => setEditingMember(null)}
          onSaved={(msg) => {
            setEditingMember(null)
            setActionMessage(msg)
          }}
        />
      )}

      {resettingMember && (
        <ResetPasswordForm
          key={resettingMember.id}
          member={resettingMember}
          onClose={() => setResettingMember(null)}
          onReset={(msg) => {
            setResettingMember(null)
            setActionMessage(msg)
          }}
        />
      )}

      {togglingMember && (
        <ToggleActiveConfirm
          key={togglingMember.id}
          member={togglingMember}
          onClose={() => setTogglingMember(null)}
          onCompleted={(msg) => {
            setTogglingMember(null)
            setActionMessage(msg)
          }}
        />
      )}

      <search className="mt-6">
        <form
          onSubmit={handleSearchSubmit}
          className="grid gap-3 border border-line bg-paper-dim/40 p-4 sm:grid-cols-[1fr_180px_auto]"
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
              <input
                id="member-search"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="নাম বা মোবাইল নম্বর লিখুন..."
                className="w-full rounded-sm border border-line bg-paper py-2.5 pl-9 pr-3 font-body text-sm text-ink placeholder:text-ink-soft/70 focus:border-teal focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="member-status" className="sr-only">
              সদস্যতার অবস্থা
            </label>
            <select
              id="member-status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
              className="w-full rounded-sm border border-line bg-paper px-3 py-2.5 font-body text-sm text-ink focus:border-teal focus:outline-none"
            >
              <option value="all">সকল সদস্য</option>
              <option value="active">সক্রিয়</option>
              <option value="inactive">নিষ্ক্রিয়</option>
            </select>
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

          <div className="mt-3 overflow-x-auto border border-line bg-paper">
            <table className="w-full min-w-[640px] border-collapse text-left font-body text-sm">
              <thead className="border-b border-line bg-paper-dim/50 text-xs text-ink-soft">
                <tr>
                  <th className="px-4 py-3 font-medium">নাম</th>
                  <th className="px-4 py-3 font-medium">মোবাইল নম্বর</th>
                  <th className="px-4 py-3 font-medium">রক্তের গ্রুপ</th>
                  <th className="px-4 py-3 font-medium">মাসিক অঙ্গীকার</th>
                  <th className="px-4 py-3 font-medium">ভূমিকা</th>
                  <th className="px-4 py-3 font-medium">অবস্থা</th>
                  <th className="px-4 py-3 font-medium">কার্যক্রম</th>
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
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setActionMessage('')
                            setTogglingMember(null)
                            setResettingMember(null)
                            setEditingMember(member)
                          }}
                          className="rounded-sm border border-line px-2.5 py-1 text-xs text-ink-soft hover:border-teal hover:text-teal"
                        >
                          সম্পাদনা
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setActionMessage('')
                            setTogglingMember(null)
                            setEditingMember(null)
                            setResettingMember(member)
                          }}
                          className="rounded-sm border border-line px-2.5 py-1 text-xs text-ink-soft hover:border-gold hover:text-gold"
                        >
                          পাসওয়ার্ড রিসেট
                        </button>
                        {currentAdmin?.id === member.id ? (
                          <span
                            title="নিজের অ্যাকাউন্ট নিষ্ক্রিয় করা যাবে না"
                            className="inline-flex items-center px-2 py-1 text-xs text-ink-soft/60"
                          >
                            নিজের অ্যাকাউন্ট
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setActionMessage('')
                              setEditingMember(null)
                              setResettingMember(null)
                              setTogglingMember(member)
                            }}
                            className={[
                              'rounded-sm border px-2.5 py-1 text-xs',
                              member.is_active
                                ? 'border-line text-maroon hover:border-maroon'
                                : 'border-line text-teal hover:border-teal',
                            ].join(' ')}
                          >
                            {member.is_active ? 'নিষ্ক্রিয় করুন' : 'সক্রিয় করুন'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </main>
  )
}
