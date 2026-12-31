import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { useAuth } from '@/features/auth/useAuth'
import { ChangePasswordSection } from '@/features/auth/ChangePasswordSection'
import { MemberDonationHistory } from '@/features/donations/MemberDonationHistory'
import { LoanCountdown } from '@/features/loans/LoanCountdown'
import { supabase } from '@/lib/supabase'
import type { Database } from '@/types/database'

type MyLoan = Database['public']['Functions']['get_my_loans']['Returns'][number]

function formatDate(iso: string | null): string {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('bn-BD', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

function isOverdue(loan: MyLoan): boolean {
  return loan.returned_at === null && loan.due_at !== null && new Date(loan.due_at).getTime() < Date.now()
}

export function MemberDashboardPage() {
  const { member } = useAuth()

  const loansQuery = useQuery({
    queryKey: ['my-loans', member?.id],
    enabled: Boolean(member?.id),
    queryFn: async (): Promise<MyLoan[]> => {
      const { data, error } = await supabase.rpc('get_my_loans')
      if (error) throw error
      return data ?? []
    },
  })

  const loans = loansQuery.data ?? []
  const currentLoans = loans.filter((l) => l.returned_at === null)
  const pastLoans = loans.filter((l) => l.returned_at !== null)
  const uniqueBooksRead = new Set(pastLoans.map((l) => l.book_id)).size

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <p className="font-body text-xs uppercase tracking-wider text-gold">
        সদস্য প্যানেল
      </p>
      <h1 className="mt-1 font-display text-3xl text-ink sm:text-4xl">
        সদস্য ড্যাশবোর্ড
      </h1>
      <p className="mt-2 font-body text-sm text-ink-soft">
        {member ? `স্বাগতম, ${member.name}।` : ''} আপনার বর্তমান ধার করা বই, সময়সীমা ও পঠিত বইয়ের তালিকা এখানে দেখুন।
      </p>

      {loansQuery.isLoading ? (
        <p className="mt-8 font-body text-sm text-ink-soft" role="status">
          আপনার বইয়ের তথ্য লোড হচ্ছে…
        </p>
      ) : loansQuery.isError ? (
        <div
          role="alert"
          className="mt-8 border border-maroon/40 bg-maroon/10 p-4 font-body text-sm text-maroon"
        >
          তথ্য লোড করতে সমস্যা হয়েছে। অনুগ্রহ করে পরে আবার চেষ্টা করুন।
        </div>
      ) : (
        <div className="mt-8 space-y-10">
          <section aria-label="পাঠের সারসংক্ষেপ" className="grid gap-4 sm:grid-cols-3">
            <div className="border border-line bg-paper p-4">
              <p className="font-body text-xs text-ink-soft">বর্তমান ধার</p>
              <p className="mt-1 font-display text-3xl text-teal">{currentLoans.length}</p>
            </div>
            <div className="border border-line bg-paper p-4">
              <p className="font-body text-xs text-ink-soft">পঠিত বই (অনন্য)</p>
              <p className="mt-1 font-display text-3xl text-gold">{uniqueBooksRead}</p>
            </div>
            <div className="border border-line bg-paper p-4">
              <p className="font-body text-xs text-ink-soft">মোট ফেরত</p>
              <p className="mt-1 font-display text-3xl text-ink">{pastLoans.length}</p>
            </div>
          </section>

          <section aria-labelledby="current-loans-heading">
            <h2 id="current-loans-heading" className="font-display text-2xl text-ink">
              বর্তমান ধার করা বই ({currentLoans.length})
            </h2>

            {currentLoans.length === 0 ? (
              <p className="mt-3 border border-line bg-paper-dim/30 p-6 font-body text-sm text-ink-soft">
                আপনার কাছে বর্তমানে কোনো ধার করা বই নেই।
              </p>
            ) : (
              <div className="mt-3 grid gap-3">
                {currentLoans.map((loan) => {
                  const overdue = isOverdue(loan)
                  return (
                    <article
                      key={loan.loan_id}
                      className="flex flex-wrap items-start justify-between gap-4 border border-line bg-paper p-4"
                    >
                      <div>
                        <Link
                          to={`/library/books/${loan.book_id}`}
                          className="font-display text-lg text-ink hover:text-teal"
                        >
                          {loan.book_title}
                        </Link>
                        <p className="mt-1 font-body text-xs text-ink-soft">
                          কপি কোড: <span className="font-medium text-ink">{loan.copy_code}</span> · ইস্যু: {formatDate(loan.issued_at)} · ফেরতের শেষ তারিখ: {formatDate(loan.due_at)}
                        </p>
                        <LoanCountdown dueAt={loan.due_at} />
                      </div>
                      <span
                        className={[
                          'rounded-sm px-2.5 py-1 font-body text-xs font-medium',
                          overdue ? 'bg-maroon/10 text-maroon' : 'bg-teal/10 text-teal',
                        ].join(' ')}
                      >
                        {overdue ? 'সময়সীমা অতিক্রান্ত' : 'চলমান'}
                      </span>
                    </article>
                  )
                })}
              </div>
            )}
          </section>

          <section aria-labelledby="past-loans-heading">
            <h2 id="past-loans-heading" className="font-display text-2xl text-ink">
              পঠিত ও ফেরত দেওয়া বই ({pastLoans.length})
            </h2>

            {pastLoans.length === 0 ? (
              <p className="mt-3 border border-line bg-paper-dim/30 p-6 font-body text-sm text-ink-soft">
                এখনো কোনো বই ফেরত দেওয়ার ইতিহাস নেই।
              </p>
            ) : (
              <div className="mt-3 overflow-x-auto border border-line bg-paper">
                <table className="w-full min-w-[560px] border-collapse text-left font-body text-sm">
                  <thead className="border-b border-line bg-paper-dim/50 text-xs text-ink-soft">
                    <tr>
                      <th className="px-4 py-3 font-medium">বই</th>
                      <th className="px-4 py-3 font-medium">কপি কোড</th>
                      <th className="px-4 py-3 font-medium">ইস্যুর তারিখ</th>
                      <th className="px-4 py-3 font-medium">নির্ধারিত তারিখ</th>
                      <th className="px-4 py-3 font-medium">ফেরতের তারিখ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line/70">
                    {pastLoans.map((loan) => (
                      <tr key={loan.loan_id}>
                        <td className="px-4 py-3 font-medium text-ink">
                          <Link to={`/library/books/${loan.book_id}`} className="hover:text-teal">
                            {loan.book_title}
                          </Link>
                        </td>
                        <td className="px-4 py-3 text-ink-soft">{loan.copy_code}</td>
                        <td className="px-4 py-3 text-ink-soft">{formatDate(loan.issued_at)}</td>
                        <td className="px-4 py-3 text-ink-soft">{formatDate(loan.due_at)}</td>
                        <td className="px-4 py-3 text-ink-soft">{formatDate(loan.returned_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      <MemberDonationHistory />
      <ChangePasswordSection />
    </div>
  )
}
