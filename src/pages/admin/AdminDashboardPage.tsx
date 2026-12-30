import { Link } from 'react-router-dom'
import { BookOpen, Users, ArrowLeftRight, Wallet, Megaphone } from 'lucide-react'

export function AdminDashboardPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <p className="font-body text-xs uppercase tracking-wider text-gold">
        অ্যাডমিন প্যানেল
      </p>
      <h1 className="mt-1 font-display text-3xl text-ink sm:text-4xl">
        অ্যাডমিন ড্যাশবোর্ড
      </h1>
      <p className="mt-2 font-body text-sm text-ink-soft">
        লাইব্রেরির বই, কপি এবং সদস্য ব্যবস্থাপনা এখান থেকে পরিচালনা করুন।
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <Link to="/admin/notices" className="group flex items-start gap-4 border border-line bg-paper p-5 transition-colors hover:border-teal">
          <Megaphone className="mt-0.5 size-6 shrink-0 text-teal" aria-hidden="true" />
          <div><h2 className="font-display text-xl text-ink group-hover:text-teal">নোটিশ ব্যবস্থাপনা</h2><p className="mt-1 font-body text-sm text-ink-soft">কেন্দ্রের ঘোষণা প্রকাশ ও সম্পাদনা করুন।</p></div>
        </Link>
        <Link to="/admin/loans" className="group flex items-start gap-4 border border-line bg-paper p-5 transition-colors hover:border-teal">
          <ArrowLeftRight className="mt-0.5 size-6 shrink-0 text-teal" aria-hidden="true" />
          <div><h2 className="font-display text-xl text-ink group-hover:text-teal">বই ইস্যু ও ফেরত</h2><p className="mt-1 font-body text-sm text-ink-soft">বই ইস্যু, মেয়াদ বৃদ্ধি ও ফেরত নিন।</p></div>
        </Link>
        <Link
          to="/admin/books"
          className="group flex items-start gap-4 border border-line bg-paper p-5 transition-colors hover:border-teal"
        >
          <BookOpen className="mt-0.5 size-6 shrink-0 text-teal" aria-hidden="true" />
          <div>
            <h2 className="font-display text-xl text-ink group-hover:text-teal">
              বই ব্যবস্থাপনা
            </h2>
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
            <h2 className="font-display text-xl text-ink group-hover:text-teal">
              সদস্য ব্যবস্থাপনা
            </h2>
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
            <h2 className="font-display text-xl text-ink group-hover:text-teal">
              অনুদান ব্যবস্থাপনা
            </h2>
            <p className="mt-1 font-body text-sm text-ink-soft">
              সদস্যদের মাসিক অনুদান সংরক্ষণ, হালনাগাদ ও তালিকা দেখুন।
            </p>
          </div>
        </Link>
      </div>
    </main>
  )
}
