import { useQuery } from '@tanstack/react-query'
import { ArrowRight, BookOpen, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { BookCover } from '@/components/books/BookCover'
import { fetchPublicCategories } from '@/features/catalog/queries'
import { supabase } from '@/lib/supabase'

export function HomePage() {
  const statsQuery = useQuery({
    queryKey: ['public-library-stats'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_public_library_stats')
      if (error) throw error
      return data?.[0] ?? null
    },
  })
  const arrivalsQuery = useQuery({
    queryKey: ['home-new-arrivals'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('book_catalog_public')
        .select('id,title,author_names,cover_url')
        .order('added_at', { ascending: false })
        .limit(5)
      if (error) throw error
      return data ?? []
    },
  })
  const categoriesQuery = useQuery({
    queryKey: ['public-categories'],
    queryFn: fetchPublicCategories,
  })
  const noticesQuery = useQuery({
    queryKey: ['home-recent-notices'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('notices')
        .select('id,title,posted_at')
        .eq('published', true)
        .order('posted_at', { ascending: false })
        .limit(4)
      if (error) throw error
      return data ?? []
    },
  })

  return (
    <>
      <section className="bg-teal-deep text-paper">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
          <p className="font-body text-sm text-gold-light">IUDGC · কুমিল্লা</p>
          <h1 className="mt-3 max-w-3xl font-display text-3xl text-paper sm:text-5xl">
            ইবনে উসাইমীন দাওয়াহ্ ও গাইডেন্স সেন্টার
          </h1>
          <p className="mt-4 max-w-2xl font-body text-base leading-7 text-paper/85">
            তাওহীদ ও সহীহ সুন্নাহর আলোকে একটি জ্ঞানভিত্তিক সমাজ গঠন করা, যেখানে প্রতিটি মুসলিম ব্যক্তি কুরআন ও সুন্নাহ অনুসারে জীবন পরিচালনা করতে পারে।
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/catalog" className="inline-flex min-h-11 items-center bg-gold px-5 py-2.5 font-body text-base font-medium text-ink hover:bg-gold-light">বইয়ের ক্যাটালগ দেখুন</Link>
            <Link to="/about" className="inline-flex min-h-11 items-center border border-paper/50 px-5 py-2.5 font-body text-base text-paper hover:bg-paper/10">বিস্তারিত জানুন</Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6" aria-labelledby="home-stats-title">
        <h2 id="home-stats-title" className="font-display text-2xl text-ink">লাইব্রেরি এক নজরে</h2>
        {statsQuery.isLoading ? (
          <p className="mt-4 font-body text-base text-ink-soft" role="status">লাইব্রেরির পরিসংখ্যান লোড হচ্ছে…</p>
        ) : statsQuery.isError ? (
          <p className="mt-4 font-body text-base text-maroon" role="alert">লাইব্রেরির পরিসংখ্যান আনা যায়নি। পরে আবার চেষ্টা করুন।</p>
        ) : statsQuery.data ? (
          <dl className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
            {[
              ['শিরোনাম', statsQuery.data.titles],
              ['মোট কপি', statsQuery.data.total_copies],
              ['উপলব্ধ', statsQuery.data.available_copies],
              ['ইস্যুকৃত', statsQuery.data.issued_copies],
            ].map(([label, value]) => (
              <div key={label} className="border border-line bg-paper p-4">
                <dt className="font-body text-sm text-ink-soft">{label}</dt>
                <dd className="mt-1 font-display text-2xl text-teal">{value}</dd>
              </div>
            ))}
          </dl>
        ) : null}
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-10 sm:px-6" aria-labelledby="home-arrivals-title">
        <div className="flex items-end justify-between gap-3">
          <h2 id="home-arrivals-title" className="font-display text-2xl text-ink">নতুন বই</h2>
          <Link to="/catalog" className="inline-flex min-h-11 items-center gap-1 font-body text-base text-teal hover:underline">সব বই <ArrowRight size={16} aria-hidden="true" /></Link>
        </div>
        {arrivalsQuery.isLoading ? (
          <p className="mt-4 font-body text-base text-ink-soft" role="status">নতুন বই লোড হচ্ছে…</p>
        ) : arrivalsQuery.isError ? (
          <p className="mt-4 font-body text-base text-maroon" role="alert">নতুন বই আনা যায়নি। পরে আবার চেষ্টা করুন।</p>
        ) : arrivalsQuery.data?.length ? (
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5">
            {arrivalsQuery.data.map((book) => (
              <Link key={book.id} to={`/library/books/${book.id}`} className="min-w-0 rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal">
                <BookCover title={book.title} coverUrl={book.cover_url} />
                <h3 className="mt-2 line-clamp-2 font-display text-base text-ink">{book.title}</h3>
                <p className="mt-1 line-clamp-2 font-body text-sm text-ink-soft">{book.author_names || 'লেখক তথ্য নেই'}</p>
              </Link>
            ))}
          </div>
        ) : <p className="mt-4 border border-line p-4 font-body text-base text-ink-soft">এখন কোনো বইয়ের তথ্য নেই।</p>}
      </section>

      <section className="mx-auto grid max-w-6xl gap-8 px-4 pb-12 sm:px-6 md:grid-cols-2">
        <div aria-labelledby="home-categories-title">
          <h2 id="home-categories-title" className="font-display text-2xl text-ink">বিষয় অনুযায়ী বই</h2>
          {categoriesQuery.isLoading ? <p className="mt-3 font-body text-base text-ink-soft" role="status">বিষয় লোড হচ্ছে…</p> : categoriesQuery.isError ? <p className="mt-3 font-body text-base text-maroon" role="alert">বিষয়ের তালিকা আনা যায়নি।</p> : categoriesQuery.data?.length ? <div className="mt-3 flex flex-wrap gap-2">{categoriesQuery.data.slice(0, 8).map((category) => <Link key={category.id} to={`/catalog?category=${category.id}`} className="inline-flex min-h-11 items-center border border-line px-3 py-2 font-body text-sm text-ink hover:border-teal hover:text-teal">{category.name}</Link>)}</div> : <p className="mt-3 font-body text-base text-ink-soft">এখন কোনো বিষয় যোগ করা হয়নি।</p>}
          <Link to="/blood-donors" className="mt-6 inline-flex min-h-11 items-center gap-2 border border-line p-3 font-body text-sm text-ink hover:border-teal"><Users size={18} aria-hidden="true" />সম্মতিদানকারী রক্তদাতা তালিকা</Link>
        </div>
        <div aria-labelledby="home-notices-title">
          <div className="flex items-center justify-between gap-3"><h2 id="home-notices-title" className="font-display text-2xl text-ink">সাম্প্রতিক নোটিশ</h2><Link to="/notices" className="inline-flex min-h-11 items-center font-body text-sm text-teal hover:underline">সব নোটিশ</Link></div>
          {noticesQuery.isLoading ? <p className="mt-3 font-body text-base text-ink-soft" role="status">নোটিশ লোড হচ্ছে…</p> : noticesQuery.isError ? <p className="mt-3 font-body text-base text-maroon" role="alert">নোটিশ আনা যায়নি।</p> : noticesQuery.data?.length ? <ul className="mt-3 divide-y divide-line border-y border-line">{noticesQuery.data.map((notice) => <li key={notice.id} className="py-3"><Link to="/notices" className="inline-flex min-h-11 items-center font-body text-base font-medium text-ink hover:text-teal">{notice.title}</Link><p className="font-body text-sm text-ink-soft">{new Date(notice.posted_at).toLocaleDateString('bn-BD')}</p></li>)}</ul> : <p className="mt-3 border border-line p-4 font-body text-base text-ink-soft">এখন কোনো প্রকাশিত নোটিশ নেই।</p>}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-14 sm:px-6">
        <div className="border-l-4 border-gold bg-paper-dim/40 p-5">
          <div className="flex gap-3"><BookOpen className="mt-1 shrink-0 text-teal" aria-hidden="true" /><div><h2 className="font-display text-xl text-ink">জ্ঞান ও কল্যাণের জন্য</h2><p className="mt-2 max-w-3xl font-body text-base leading-7 text-ink-soft">পাঠাভ্যাস, উপকারী জ্ঞান এবং মানুষের পাশে দাঁড়ানোর উদ্যোগকে এগিয়ে নিতে IUDGC কাজ করছে।</p></div></div>
        </div>
      </section>
    </>
  )
}
