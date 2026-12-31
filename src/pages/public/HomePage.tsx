import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ArrowRight, BookOpen, CalendarDays, MapPin, Phone, Search, Users } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { BookCover } from '@/components/books/BookCover'
import { fetchPublicCategories } from '@/features/catalog/queries'
import { supabase } from '@/lib/supabase'

const MAP_URL = 'https://maps.google.com/?q=Planet+SR+Zilla+School+Road+Kandirpar+Cumilla'

export function HomePage() {
  const navigate = useNavigate()
  const [searchTerm, setSearchTerm] = useState('')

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

  const eventsQuery = useQuery({
    queryKey: ['home-dawah-events'],
    queryFn: async () => {
      const today = new Date().toISOString().slice(0, 10)
      const { data, error } = await supabase
        .from('dawah_events')
        .select('id,title,speaker,event_date,event_time,location')
        .eq('published', true)
        .gte('event_date', today)
        .order('event_date', { ascending: true })
        .limit(4)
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

  function handleSearch(event: React.FormEvent) {
    event.preventDefault()
    const trimmed = searchTerm.trim()
    navigate(trimmed ? `/catalog?q=${encodeURIComponent(trimmed)}` : '/catalog')
  }

  return (
    <>
      <section className="bg-teal-deep text-paper">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          <p className="font-body text-sm text-gold-light">IUDGC · কুমিল্লা</p>
          <h1 className="mt-3 max-w-3xl font-display text-3xl text-paper sm:text-5xl">
            ইবনে উসাইমীন দাওয়াহ্ ও গাইডেন্স সেন্টার
          </h1>
          <p className="mt-4 max-w-2xl font-body text-base leading-7 text-paper/85">
            তাওহীদ ও সহীহ সুন্নাহর আলোকে একটি জ্ঞানভিত্তিক সমাজ গঠন করা, যেখানে প্রতিটি মুসলিম ব্যক্তি কুরআন ও সুন্নাহ অনুসারে জীবন পরিচালনা করতে পারে।
          </p>

          <search className="mt-6 max-w-xl">
            <form onSubmit={handleSearch} className="flex flex-col gap-2 sm:flex-row">
              <label htmlFor="home-book-search" className="sr-only">
                বই বা লেখকের নাম খুঁজুন
              </label>
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-soft"
                  aria-hidden="true"
                />
                <input
                  id="home-book-search"
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="বই বা লেখকের নাম খুঁজুন…"
                  className="min-h-11 w-full rounded-sm border border-line bg-paper pl-9 pr-3 font-body text-base text-ink placeholder:text-ink-soft/70 focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-light"
                />
              </div>
              <button
                type="submit"
                className="inline-flex min-h-11 items-center justify-center rounded-sm bg-gold-light px-5 py-2.5 font-body text-base font-medium text-ink hover:bg-paper"
              >
                খুঁজুন
              </button>
            </form>
          </search>

          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              to="/catalog"
              className="inline-flex min-h-11 items-center bg-gold-light px-5 py-2.5 font-body text-base font-medium text-ink hover:bg-paper focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper"
            >
              বইয়ের ক্যাটালগ দেখুন
            </Link>
            <Link
              to="/about"
              className="inline-flex min-h-11 items-center border border-paper/50 px-5 py-2.5 font-body text-base text-paper hover:bg-paper/10"
            >
              বিস্তারিত জানুন
            </Link>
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

      <section className="mx-auto max-w-6xl px-4 pb-10 sm:px-6" aria-labelledby="home-events-title">
        <div className="flex items-center gap-2">
          <CalendarDays className="size-5 text-teal" aria-hidden="true" />
          <h2 id="home-events-title" className="font-display text-2xl text-ink">দারস ও অনুষ্ঠান</h2>
        </div>
        {eventsQuery.isLoading ? (
          <p className="mt-4 font-body text-base text-ink-soft" role="status">দারস ও অনুষ্ঠানের তথ্য লোড হচ্ছে…</p>
        ) : eventsQuery.isError ? (
          <p className="mt-4 font-body text-base text-maroon" role="alert">দারস ও অনুষ্ঠানের তথ্য আনা যায়নি।</p>
        ) : eventsQuery.data?.length ? (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {eventsQuery.data.map((ev) => (
              <article key={ev.id} className="border border-line bg-paper p-4">
                <h3 className="font-display text-lg text-ink">{ev.title}</h3>
                {ev.speaker && (
                  <p className="mt-1 font-body text-sm text-teal">{ev.speaker}</p>
                )}
                <p className="mt-2 font-body text-sm text-ink-soft">
                  তারিখ: {new Date(ev.event_date).toLocaleDateString('bn-BD')}
                  {ev.event_time ? ` · সময়: ${ev.event_time}` : ''}
                </p>
                <p className="mt-1 font-body text-sm text-ink-soft">স্থান: {ev.location}</p>
              </article>
            ))}
          </div>
        ) : (
          <p className="mt-4 border border-line bg-paper-dim/30 p-4 font-body text-base text-ink-soft">
            শীঘ্রই আসন্ন দারস ও অনুষ্ঠানের সময়সূচি যুক্ত করা হবে।
          </p>
        )}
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

      <section className="mx-auto max-w-6xl px-4 pb-10 sm:px-6" aria-labelledby="home-contact-title">
        <div className="border border-line bg-paper p-5">
          <h2 id="home-contact-title" className="font-display text-xl text-ink">কেন্দ্রের ঠিকানা ও যোগাযোগ</h2>
          <p className="mt-3 flex items-start gap-2 font-body text-base text-ink-soft">
            <MapPin className="mt-1 size-4 shrink-0 text-teal" aria-hidden="true" />
            <span>প্ল্যানেট এস আর (Planet SR) লিফট ৬ (৭ম তলা), জিল স্কুল রোড, কান্দিরপাড়, কুমিল্লা</span>
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-4">
            <a
              href="tel:+8801878434444"
              className="inline-flex min-h-11 items-center gap-2 font-body text-base text-teal hover:underline"
            >
              <Phone className="size-4" aria-hidden="true" />
              01878-434444
            </a>
            <a
              href={MAP_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 items-center gap-2 rounded-sm border border-teal px-4 py-2 font-body text-sm font-medium text-teal hover:bg-teal hover:text-paper"
            >
              <MapPin className="size-4" aria-hidden="true" />
              মানচিত্রে দেখুন
            </a>
          </div>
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
