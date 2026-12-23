import { Link } from 'react-router-dom'

/**
 * Minimal placeholder home -- real hero, stats, and new-arrivals content is
 * built in Phase 10 (Public Website Completion) against live catalog data.
 */
export function HomePage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <div className="max-w-prose">
        <p className="font-body text-sm text-gold">ফেজ ১ — ভিত্তি প্রস্তুত</p>
        <h1 className="mt-2 font-display text-4xl text-ink sm:text-5xl">
          কমিউনিটি ইসলামিক লাইব্রেরি ও দাওয়াহ সেন্টারে স্বাগতম
        </h1>
        <p className="mt-4 font-body text-ink-soft">
          লাইব্রেরি ও সদস্য ব্যবস্থাপনার মূল কাঠামো এখন প্রস্তুত। পরবর্তী ধাপগুলোতে
          বইয়ের ক্যাটালগ, সদস্য ড্যাশবোর্ড এবং অ্যাডমিন প্যানেল যুক্ত হবে।
        </p>
        <Link
          to="/catalog"
          className="mt-6 inline-block rounded-sm bg-teal px-5 py-2.5 font-body text-sm text-paper transition-colors hover:bg-teal-deep"
        >
          ক্যাটালগ দেখুন
        </Link>
      </div>
    </div>
  )
}
