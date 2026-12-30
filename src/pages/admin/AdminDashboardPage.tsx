import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { BookOpen, Users, ArrowLeftRight, Wallet, Megaphone } from 'lucide-react'
import { calculateActualPaidTotal } from '@/features/donations/constants'
import { supabase } from '@/lib/supabase'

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

async function fetchAdminOverview(): Promise<AdminOverview> {
  const now = new Date()
  const currentYear = now.getFullYear()
  const currentMonth = now.getMonth() + 1
  const monthStartIso = new Date(currentYear, now.getMonth(), 1).toISOString()

  const [catalogRes, loansRes, membersRes, donationsRes, noticesRes, donorsRes] =
    await Promise.all([
      supabase
        .from('book_catalog_public')
        .select('total_copies, available_copies, issued_copies'),
      supabase.from('loans').select('issued_at, due_at, returned_at'),
      supabase.from('members').select('is_active, created_at'),
      supabase
        .from('donations')
        .select('year, month, amount, status')
        .eq('year', currentYear),
      supabase
        .from('notices')
        .select('id', { count: 'exact', head: true })
        .eq('published', true),
      supabase
        .from('blood_donor_directory_public')
        .select('member_id', { count: 'exact', head: true }),
    ])

  if (catalogRes.error) throw catalogRes.error
  if (loansRes.error) throw loansRes.error
  if (membersRes.error) throw membersRes.error
  if (donationsRes.error) throw donationsRes.error
  if (noticesRes.error) throw noticesRes.error
  if (donorsRes.error) throw donorsRes.error

  const books = catalogRes.data ?? []
  const loans = loansRes.data ?? []
  const members = membersRes.data ?? []
  const donations = donationsRes.data ?? []

  const activeLoans = loans.filter((l) => l.returned_at === null)
  const overdueLoans = activeLoans.filter(
    (l) => l.due_at !== null && new Date(l.due_at).getTime() < now.getTime(),
  )
  const issuedThisMonth = loans.filter((l) => l.issued_at >= monthStartIso).length

  const activeMembers = members.filter((m) => m.is_active).length
  const inactiveMembers = members.length - activeMembers
  const newMembersThisMonth = members.filter((m) => m.created_at >= monthStartIso).length

  const thisMonthDonations = donations.filter((d) => d.month === currentMonth)

  return {
    library: {
      titles: books.length,
      totalCopies: books.reduce((sum, b) => sum + b.total_copies, 0),
      availableCopies: books.reduce((sum, b) => sum + b.available_copies, 0),
      issuedCopies: books.reduce((sum, b) => sum + b.issued_copies, 0),
    },
    loans: {
      active: activeLoans.length,
      overdue: overdueLoans.length,
      issuedThisMonth,
    },
    members: {
      active: activeMembers,
      inactive: inactiveMembers,
      newThisMonth: newMembersThisMonth,
    },
    donations: {
      thisMonth: calculateActualPaidTotal(thisMonthDonations),
      thisYear: calculateActualPaidTotal(donations),
    },
    community: {
      publishedNotices: noticesRes.count ?? 0,
      consentingDonors: donorsRes.count ?? 0,
    },
  }
}

export function AdminDashboardPage() {
  const overviewQuery = useQuery({
    queryKey: ['admin-dashboard-overview'],
    queryFn: fetchAdminOverview,
  })

  const stats = overviewQuery.data

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <p className="font-body text-xs uppercase tracking-wider text-gold">
        অ্যাডমিন প্যানেল
      </p>
      <h1 className="mt-1 font-display text-3xl text-ink sm:text-4xl">
        অ্যাডমিন ড্যাশবোর্ড
      </h1>
      <p className="mt-2 font-body text-sm text-ink-soft">
        লাইব্রেরির সামগ্রিক পরিসংখ্যান ও পরিচালনা বিভাগসমূহ।
      </p>

      <section aria-label="সারসংক্ষেপ পরিসংখ্যান" className="mt-8">
        <h2 className="font-display text-2xl text-ink">এক নজরে পরিসংখ্যান</h2>

        {overviewQuery.isLoading ? (
          <p className="mt-4 font-body text-sm text-ink-soft" role="status">
            পরিসংখ্যান লোড হচ্ছে…
          </p>
        ) : overviewQuery.isError ? (
          <div
            role="alert"
            className="mt-4 border border-maroon/40 bg-maroon/10 p-4 font-body text-sm text-maroon"
          >
            পরিসংখ্যান লোড করতে সমস্যা হয়েছে। অনুগ্রহ করে পরে আবার চেষ্টা করুন।
          </div>
        ) : stats ? (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <article className="border border-line bg-paper p-5">
              <div className="flex items-center gap-2 text-teal">
                <BookOpen className="size-5" aria-hidden="true" />
                <h3 className="font-display text-lg text-ink">লাইব্রেরি</h3>
              </div>
              <dl className="mt-4 grid grid-cols-2 gap-3 font-body text-sm">
                <div>
                  <dt className="text-xs text-ink-soft">মোট শিরোনাম</dt>
                  <dd className="font-display text-2xl text-ink">{stats.library.titles}</dd>
                </div>
                <div>
                  <dt className="text-xs text-ink-soft">মোট কপি</dt>
                  <dd className="font-display text-2xl text-ink">{stats.library.totalCopies}</dd>
                </div>
                <div>
                  <dt className="text-xs text-ink-soft">উপলব্ধ</dt>
                  <dd className="font-display text-2xl text-teal">{stats.library.availableCopies}</dd>
                </div>
                <div>
                  <dt className="text-xs text-ink-soft">ইস্যুকৃত</dt>
                  <dd className="font-display text-2xl text-gold">{stats.library.issuedCopies}</dd>
                </div>
              </dl>
            </article>

            <article className="border border-line bg-paper p-5">
              <div className="flex items-center gap-2 text-teal">
                <ArrowLeftRight className="size-5" aria-hidden="true" />
                <h3 className="font-display text-lg text-ink">ইস্যু ও ফেরত</h3>
              </div>
              <dl className="mt-4 grid grid-cols-2 gap-3 font-body text-sm">
                <div>
                  <dt className="text-xs text-ink-soft">চলমান ইস্যু</dt>
                  <dd className="font-display text-2xl text-teal">{stats.loans.active}</dd>
                </div>
                <div>
                  <dt className="text-xs text-ink-soft">মেয়াদোত্তীর্ণ</dt>
                  <dd
                    className={[
                      'font-display text-2xl',
                      stats.loans.overdue > 0 ? 'text-maroon' : 'text-ink',
                    ].join(' ')}
                  >
                    {stats.loans.overdue}
                  </dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-xs text-ink-soft">চলতি মাসে ইস্যু</dt>
                  <dd className="font-display text-2xl text-ink">{stats.loans.issuedThisMonth}</dd>
                </div>
              </dl>
            </article>

            <article className="border border-line bg-paper p-5">
              <div className="flex items-center gap-2 text-teal">
                <Users className="size-5" aria-hidden="true" />
                <h3 className="font-display text-lg text-ink">সদস্য</h3>
              </div>
              <dl className="mt-4 grid grid-cols-2 gap-3 font-body text-sm">
                <div>
                  <dt className="text-xs text-ink-soft">সক্রিয় সদস্য</dt>
                  <dd className="font-display text-2xl text-teal">{stats.members.active}</dd>
                </div>
                <div>
                  <dt className="text-xs text-ink-soft">নিষ্ক্রিয়</dt>
                  <dd className="font-display text-2xl text-ink-soft">{stats.members.inactive}</dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-xs text-ink-soft">চলতি মাসে নতুন সদস্য</dt>
                  <dd className="font-display text-2xl text-ink">{stats.members.newThisMonth}</dd>
                </div>
              </dl>
            </article>

            <article className="border border-line bg-paper p-5">
              <div className="flex items-center gap-2 text-teal">
                <Wallet className="size-5" aria-hidden="true" />
                <h3 className="font-display text-lg text-ink">অনুদান (প্রকৃত আদায়)</h3>
              </div>
              <dl className="mt-4 grid grid-cols-2 gap-3 font-body text-sm">
                <div>
                  <dt className="text-xs text-ink-soft">চলতি মাস</dt>
                  <dd className="font-display text-2xl text-teal">৳ {stats.donations.thisMonth}</dd>
                </div>
                <div>
                  <dt className="text-xs text-ink-soft">চলতি বছর</dt>
                  <dd className="font-display text-2xl text-ink">৳ {stats.donations.thisYear}</dd>
                </div>
              </dl>
            </article>

            <article className="border border-line bg-paper p-5 sm:col-span-2">
              <div className="flex items-center gap-2 text-teal">
                <Megaphone className="size-5" aria-hidden="true" />
                <h3 className="font-display text-lg text-ink">নোটিশ ও রক্তদাতা</h3>
              </div>
              <dl className="mt-4 grid grid-cols-2 gap-3 font-body text-sm">
                <div>
                  <dt className="text-xs text-ink-soft">প্রকাশিত নোটিশ</dt>
                  <dd className="font-display text-2xl text-ink">{stats.community.publishedNotices}</dd>
                </div>
                <div>
                  <dt className="text-xs text-ink-soft">সম্মতিদানকারী সক্রিয় রক্তদাতা</dt>
                  <dd className="font-display text-2xl text-teal">{stats.community.consentingDonors}</dd>
                </div>
              </dl>
            </article>
          </div>
        ) : null}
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
    </main>
  )
}
