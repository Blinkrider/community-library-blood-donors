import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeftRight, BookOpen, Droplets, Megaphone, UserPlus, Users, Wallet } from 'lucide-react'
import type { ReactNode } from 'react'
import { supabase } from '@/lib/supabase'
import { StatusBadge } from '@/components/ui'

type AdminOverview = {
  library: {
    titles: number
    totalCopies: number
    availableCopies: number
    issuedCopies: number
  }
  loans: {
    active: number
    overdue: number
    issuedThisMonth: number
  }
  members: {
    active: number
    inactive: number
    newThisMonth: number
  }
  donations: {
    thisMonth: number
    thisYear: number
  }
  community: {
    publishedNotices: number
    consentingDonors: number
  }
}

const dashboardDate = new Date()

function QuickAction({ to, icon, label }: { to: string; icon: ReactNode; label: string }) {
  return <Link to={to} className="inline-flex min-h-12 items-center gap-3 border border-line bg-paper px-4 py-3 font-body text-base font-medium text-ink transition-colors hover:border-teal hover:text-teal focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal">{icon}{label}</Link>
}

function StatLink({ to, icon, title, value, detail }: { to: string; icon: ReactNode; title: string; value: string; detail: string }) {
  return <Link to={to} className="block border border-line bg-paper p-5 transition-colors hover:border-teal focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal"><div className="flex items-center gap-2 text-teal">{icon}<h3 className="font-display text-lg text-ink">{title}</h3></div><p className="mt-4 font-display text-3xl text-ink">{value}</p><p className="mt-1 font-body text-sm text-ink-soft">{detail}</p></Link>
}

async function fetchAdminOverview(): Promise<AdminOverview> {
  const { data, error } = await supabase.rpc('get_admin_dashboard_stats')
  if (error) throw error
  const row = data?.[0]
  if (!row) throw new Error('পরিসংখ্যান পাওয়া যায়নি।')

  return {
    library: { titles: row.titles, totalCopies: row.total_copies, availableCopies: row.available_copies, issuedCopies: row.issued_copies },
    loans: { active: row.active_loans, overdue: row.overdue_loans, issuedThisMonth: row.issued_this_month },
    members: { active: row.active_members, inactive: row.inactive_members, newThisMonth: row.new_members_this_month },
    donations: { thisMonth: Number(row.donations_this_month), thisYear: Number(row.donations_this_year) },
    community: { publishedNotices: row.published_notices, consentingDonors: row.consenting_donors },
  }
}
export function AdminDashboardPage() {
  const overviewQuery = useQuery({
    queryKey: ['admin-dashboard-overview'],
    queryFn: fetchAdminOverview,
  })

  const stats = overviewQuery.data
  const overdueQuery = useQuery({
    queryKey: ['admin-overdue-loans-preview'],
    queryFn: async () => {
      const now = new Date().toISOString()
      const { data, error } = await supabase.from('loans')
        .select('id,due_at,members(name),book_inventory(copy_code,books(title))')
        .is('returned_at', null)
        .lt('due_at', now)
        .order('due_at', { ascending: true })
        .limit(5)
      if (error) throw error
      return (data ?? []).map((row) => {
        const member = Array.isArray(row.members) ? row.members[0] : row.members
        const copy = Array.isArray(row.book_inventory) ? row.book_inventory[0] : row.book_inventory
        const book = copy && (Array.isArray(copy.books) ? copy.books[0] : copy.books)
        return { id: row.id, dueAt: row.due_at, member: member?.name ?? 'সদস্যের নাম পাওয়া যায়নি', title: book?.title ?? 'বইয়ের নাম পাওয়া যায়নি', code: copy?.copy_code ?? '—' }
      })
    },
  })

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <p className="font-body text-xs uppercase tracking-wider text-gold">
        অ্যাডমিন প্যানেল
      </p>
      <h1 className="mt-1 font-display text-3xl text-ink sm:text-4xl">
        অ্যাডমিন ড্যাশবোর্ড
      </h1>
      <p className="mt-2 font-body text-sm text-ink-soft">
        লাইব্রেরির সামগ্রিক পরিসংখ্যান ও পরিচালনা বিভাগসমূহ।
      </p>

      <section className="mt-6 border border-maroon/30 bg-maroon/5 p-4 sm:p-5" aria-labelledby="overdue-loans-title">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="font-body text-sm font-medium text-maroon">এখন নজর দিন</p><h2 id="overdue-loans-title" className="font-display text-xl text-ink">মেয়াদোত্তীর্ণ বই</h2></div><Link to="/admin/loans?filter=overdue" className="inline-flex min-h-11 items-center font-body text-sm font-medium text-maroon underline">সব মেয়াদোত্তীর্ণ ঋণ দেখুন</Link></div>
        {overdueQuery.isLoading ? <p role="status" className="mt-3 text-sm text-ink-soft">তালিকা লোড হচ্ছে…</p> : overdueQuery.isError ? <p role="alert" className="mt-3 text-sm text-maroon">মেয়াদোত্তীর্ণ তালিকা আনা যায়নি।</p> : !overdueQuery.data?.length ? <p className="mt-3 text-sm text-ink-soft">এখন কোনো বই মেয়াদোত্তীর্ণ নয়।</p> : <ul className="mt-3 grid gap-2">{overdueQuery.data.map((loan) => <li key={loan.id} className="flex flex-wrap items-center justify-between gap-2 border border-maroon/15 bg-paper p-3"><div><p className="font-body text-sm font-medium text-ink">{loan.title} · {loan.code}</p><p className="mt-1 font-body text-sm text-ink-soft">{loan.member} · ফেরতের তারিখ: {loan.dueAt ? new Date(loan.dueAt).toLocaleDateString('bn-BD') : 'নির্ধারিত নয়'}</p></div><StatusBadge tone="danger">মেয়াদোত্তীর্ণ</StatusBadge></li>)}</ul>}
      </section>

      <section aria-label="দ্রুত কাজ" className="mt-6"><h2 className="font-display text-2xl text-ink">দ্রুত কাজ</h2><div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"><QuickAction to="/admin/loans" icon={<ArrowLeftRight className="size-5" aria-hidden="true" />} label="বই ইস্যু" /><QuickAction to="/admin/books?new=1" icon={<BookOpen className="size-5" aria-hidden="true" />} label="নতুন বই" /><QuickAction to="/admin/members?new=1" icon={<UserPlus className="size-5" aria-hidden="true" />} label="নতুন সদস্য" /><QuickAction to="/admin/blood-donors?new=1" icon={<Droplets className="size-5" aria-hidden="true" />} label="রক্তদাতা যোগ" /></div></section>

      <section aria-label="সারসংক্ষেপ পরিসংখ্যান" className="mt-8">
        <h2 className="font-display text-2xl text-ink">এক নজরে পরিসংখ্যান</h2>
        {overviewQuery.isLoading ? <p className="mt-4 font-body text-base text-ink-soft" role="status">পরিসংখ্যান লোড হচ্ছে…</p> : overviewQuery.isError ? <div role="alert" className="mt-4 border border-maroon/40 bg-maroon/10 p-4 font-body text-base text-maroon">পরিসংখ্যান লোড করতে সমস্যা হয়েছে। পরে আবার চেষ্টা করুন।</div> : stats ? <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <StatLink to="/admin/books?availability=available" icon={<BookOpen className="size-5" aria-hidden="true" />} title="লাইব্রেরি" value={`${stats.library.availableCopies} / ${stats.library.totalCopies}`} detail={`${stats.library.titles}টি শিরোনাম · উপলব্ধ / মোট কপি`} />
          <StatLink to="/admin/loans?filter=active" icon={<ArrowLeftRight className="size-5" aria-hidden="true" />} title="চলমান ঋণ" value={String(stats.loans.active)} detail={`${stats.loans.issuedThisMonth}টি চলতি মাসে ইস্যু`} />
          <StatLink to="/admin/members?status=active" icon={<Users className="size-5" aria-hidden="true" />} title="সক্রিয় সদস্য" value={String(stats.members.active)} detail={`${stats.members.inactive} জন নিষ্ক্রিয় · ${stats.members.newThisMonth} জন নতুন`} />
          <StatLink to={`/admin/donations?year=${dashboardDate.getFullYear()}&month=${dashboardDate.getMonth() + 1}&status=received`} icon={<Wallet className="size-5" aria-hidden="true" />} title="প্রকৃত অনুদান আদায়" value={`৳ ${stats.donations.thisMonth}`} detail={`এই বছর ৳ ${stats.donations.thisYear}`} />
          <StatLink to="/admin/notices?published=1" icon={<Megaphone className="size-5" aria-hidden="true" />} title="প্রকাশিত নোটিশ" value={String(stats.community.publishedNotices)} detail="প্রকাশিত নোটিশের তালিকা" />
          <StatLink to="/admin/blood-donors?filter=consented" icon={<Droplets className="size-5" aria-hidden="true" />} title="সম্মতিদানকারী সক্রিয় রক্তদাতা" value={String(stats.community.consentingDonors)} detail="রক্তদাতা তালিকা খুলুন" />
        </div> : null}
      </section>

      <section aria-label="পরিচালনা বিভাগ" className="mt-10">
        <h2 className="font-display text-2xl text-ink">ব্যবস্থাপনা</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Link to="/admin/notices" className="group flex items-start gap-4 border border-line bg-paper p-5 transition-colors hover:border-teal">
            <Megaphone className="mt-0.5 size-6 shrink-0 text-teal" aria-hidden="true" />
            <div>
              <h3 className="font-display text-xl text-ink group-hover:text-teal">নোটিশ ব্যবস্থাপনা</h3>
              <p className="mt-1 font-body text-sm text-ink-soft">কেন্দ্রের ঘোষণা প্রকাশ ও সম্পাদনা করুন।</p>
            </div>
          </Link>
          <Link to="/admin/loans" className="group flex items-start gap-4 border border-line bg-paper p-5 transition-colors hover:border-teal">
            <ArrowLeftRight className="mt-0.5 size-6 shrink-0 text-teal" aria-hidden="true" />
            <div>
              <h3 className="font-display text-xl text-ink group-hover:text-teal">বই ইস্যু ও ফেরত</h3>
              <p className="mt-1 font-body text-sm text-ink-soft">বই ইস্যু, মেয়াদ বৃদ্ধি ও ফেরত নিন।</p>
            </div>
          </Link>
          <Link
            to="/admin/books"
            className="group flex items-start gap-4 border border-line bg-paper p-5 transition-colors hover:border-teal"
          >
            <BookOpen className="mt-0.5 size-6 shrink-0 text-teal" aria-hidden="true" />
            <div>
              <h3 className="font-display text-xl text-ink group-hover:text-teal">
                বই ব্যবস্থাপনা
              </h3>
              <p className="mt-1 font-body text-sm text-ink-soft">
                বই যোগ, সম্পাদনা, আর্কাইভ এবং কপি পরিচালনা করুন।
              </p>
            </div>
          </Link>

          <Link
            to="/admin/members"
            className="group flex items-start gap-4 border border-line bg-paper p-5 transition-colors hover:border-teal"
          >
            <Users className="mt-0.5 size-6 shrink-0 text-teal" aria-hidden="true" />
            <div>
              <h3 className="font-display text-xl text-ink group-hover:text-teal">
                সদস্য ব্যবস্থাপনা
              </h3>
              <p className="mt-1 font-body text-sm text-ink-soft">
                সদস্য তালিকা, নতুন সদস্য তৈরি, প্রোফাইল সম্পাদনা ও পাসওয়ার্ড রিসেট করুন।
              </p>
            </div>
          </Link>

          <Link
            to="/admin/donations"
            className="group flex items-start gap-4 border border-line bg-paper p-5 transition-colors hover:border-teal"
          >
            <Wallet className="mt-0.5 size-6 shrink-0 text-teal" aria-hidden="true" />
            <div>
              <h3 className="font-display text-xl text-ink group-hover:text-teal">
                অনুদান ব্যবস্থাপনা
              </h3>
              <p className="mt-1 font-body text-sm text-ink-soft">
                সদস্যদের মাসিক অনুদান সংরক্ষণ, হালনাগাদ ও তালিকা দেখুন।
              </p>
            </div>
          </Link>
        </div>
      </section>
    </div>
  )
}
