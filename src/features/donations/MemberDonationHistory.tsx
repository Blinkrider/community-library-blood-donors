import { useQuery } from '@tanstack/react-query'
import { useAuth } from '@/features/auth/useAuth'
import {
  calculateActualPaidTotal,
  formatDonationDate,
  getMonthLabel,
  getPaymentMethodLabel,
  getStatusLabel,
} from '@/features/donations/constants'
import { supabase } from '@/lib/supabase'
import type { Database } from '@/types/database'

type DonationRow = Database['public']['Tables']['donations']['Row']

export function MemberDonationHistory() {
  const { member } = useAuth()

  const donationsQuery = useQuery({
    queryKey: ['my-donations', member?.id],
    enabled: Boolean(member?.id),
    queryFn: async (): Promise<DonationRow[]> => {
      if (!member?.id) return []
      const { data, error } = await supabase
        .from('donations')
        .select('*')
        .eq('member_id', member.id)
        .order('year', { ascending: false })
        .order('month', { ascending: false })
      if (error) throw error
      return data ?? []
    },
  })

  const rows = donationsQuery.data ?? []
  const totalPaid = calculateActualPaidTotal(rows)

  return (
    <section aria-labelledby="member-donations-heading" className="mt-10">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="member-donations-heading" className="font-display text-2xl text-ink">
          আমার অনুদানের ইতিহাস ({rows.length})
        </h2>
        {donationsQuery.isSuccess && (
          <p className="font-body text-sm text-ink-soft">
            মোট পরিশোধিত:{' '}
            <span className="font-medium text-teal">৳ {totalPaid}</span>
          </p>
        )}
      </div>

      {donationsQuery.isLoading ? (
        <p className="mt-3 font-body text-sm text-ink-soft" role="status">
          অনুদানের তথ্য লোড হচ্ছে…
        </p>
      ) : donationsQuery.isError ? (
        <div
          role="alert"
          className="mt-3 border border-maroon/40 bg-maroon/10 p-4 font-body text-sm text-maroon"
        >
          অনুদানের ইতিহাস লোড করতে সমস্যা হয়েছে।
        </div>
      ) : rows.length === 0 ? (
        <p className="mt-3 border border-line bg-paper-dim/30 p-6 font-body text-sm text-ink-soft">
          এখনো কোনো অনুদান রেকর্ড করা হয়নি।
        </p>
      ) : (
        <div className="mt-3 overflow-x-auto border border-line bg-paper">
          <table className="w-full min-w-[560px] border-collapse text-left font-body text-sm">
            <thead className="border-b border-line bg-paper-dim/50 text-xs text-ink-soft">
              <tr>
                <th className="px-4 py-3 font-medium">মাস/বছর</th>
                <th className="px-4 py-3 font-medium">পরিমাণ</th>
                <th className="px-4 py-3 font-medium">অবস্থা</th>
                <th className="px-4 py-3 font-medium">মাধ্যম</th>
                <th className="px-4 py-3 font-medium">পরিশোধের তারিখ</th>
                <th className="px-4 py-3 font-medium">মন্তব্য</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/70">
              {rows.map((row) => (
                <tr key={row.id}>
                  <td className="px-4 py-3 font-medium text-ink">
                    {getMonthLabel(row.month)} {row.year}
                  </td>
                  <td className="px-4 py-3 text-ink">৳ {row.amount}</td>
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
                  <td className="px-4 py-3 text-ink-soft">
                    {getPaymentMethodLabel(row.payment_method)}
                  </td>
                  <td className="px-4 py-3 text-ink-soft">
                    {formatDonationDate(row.paid_at)}
                  </td>
                  <td className="px-4 py-3 text-xs text-ink-soft">
                    {row.note ?? '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
