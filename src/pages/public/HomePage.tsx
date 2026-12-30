import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { BookOpen, ArrowRight, Users } from 'lucide-react'
import { BookCover } from '@/components/books/BookCover'
import { fetchPublicCategories } from '@/features/catalog/queries'
import { supabase } from '@/lib/supabase'

export function HomePage() {
  const data = useQuery({ queryKey: ['home-public-overview'], queryFn: async () => {
    const [catalog, categories, notices] = await Promise.all([
      supabase.from('book_catalog_public').select('id,title,author_names,cover_url,total_copies,available_copies,issued_copies,added_at').order('added_at', { ascending: false }),
      fetchPublicCategories(),
      supabase.from('notices').select('id,title,posted_at').eq('published', true).order('posted_at', { ascending: false }).limit(4),
    ])
    if (catalog.error) throw catalog.error
    if (notices.error) throw notices.error
    const books = catalog.data ?? []
    return { books, categories, notices: notices.data ?? [], stats: { titles: books.length, copies: books.reduce((sum, b) => sum + b.total_copies, 0), available: books.reduce((sum, b) => sum + b.available_copies, 0), borrowed: books.reduce((sum, b) => sum + b.issued_copies, 0) } }
  } })
  return <main>
    <section className="bg-teal-deep text-paper"><div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20"><p className="text-xs tracking-wide text-gold-light">IUDGC · কুমিল্লা</p><h1 className="mt-3 max-w-3xl font-display text-4xl text-paper sm:text-5xl">ইবনে উসাইমীন দাওয়াহ্ ও গাইডেন্স সেন্টার</h1><p className="mt-4 max-w-2xl text-sm leading-7 text-paper/85">তাওহীদ ও সহীহ সুন্নাহর আলোকে একটি জ্ঞানভিত্তিক সমাজ গঠন করা, যেখানে প্রতিটি মুসলিম ব্যক্তি কুরআন ও সুন্নাহ অনুসারে জীবন পরিচালনা করতে পারে।</p><div className="mt-6 flex flex-wrap gap-3"><Link to="/catalog" className="bg-gold px-5 py-2.5 text-ink">বইয়ের ক্যাটালগ দেখুন</Link><Link to="/about" className="border border-paper/40 px-5 py-2.5">বিস্তারিত জানুন</Link></div></div></section>
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6"><h2 className="font-display text-2xl text-ink">লাইব্রেরি এক নজরে</h2>{data.isLoading ? <p className="mt-4" role="status">তথ্য লোড হচ্ছে…</p> : data.isError ? <p className="mt-4 text-maroon" role="alert">তথ্য আনা যায়নি।</p> : <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">{[['শিরোনাম', data.data?.stats.titles ?? 0], ['মোট কপি', data.data?.stats.copies ?? 0], ['উপলব্ধ', data.data?.stats.available ?? 0], ['ইস্যুকৃত', data.data?.stats.borrowed ?? 0]].map(([label, value]) => <div key={label} className="border border-line bg-paper p-4"><p className="text-sm text-ink-soft">{label}</p><p className="mt-1 font-display text-2xl text-teal">{value}</p></div>)}</div>}</section>
    <section className="mx-auto max-w-6xl px-4 pb-10 sm:px-6"><div className="flex items-end justify-between gap-3"><h2 className="font-display text-2xl text-ink">নতুন বই</h2><Link to="/catalog" className="inline-flex items-center gap-1 text-sm text-teal">সব বই <ArrowRight size={16}/></Link></div>{data.data?.books.length ? <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5">{data.data.books.slice(0, 5).map((book) => <Link key={book.id} to={`/library/books/${book.id}`} className="min-w-0"><BookCover title={book.title} coverUrl={book.cover_url}/><h3 className="mt-2 line-clamp-2 font-medium text-ink">{book.title}</h3><p className="mt-1 line-clamp-1 text-xs text-ink-soft">{book.author_names || 'লেখক তথ্য নেই'}</p></Link>)}</div> : <p className="mt-3 text-sm text-ink-soft">নতুন বইয়ের তালিকা শিগগিরই আসছে।</p>}</section>
    <section className="mx-auto grid max-w-6xl gap-8 px-4 pb-12 sm:px-6 md:grid-cols-2"><div><h2 className="font-display text-2xl text-ink">বিষয় অনুযায়ী বই</h2><div className="mt-3 flex flex-wrap gap-2">{data.data?.categories.slice(0, 8).map((category) => <Link key={category.id} to={`/catalog?category=${category.id}`} className="border border-line px-3 py-1.5 text-sm hover:border-teal">{category.name}</Link>)}</div><Link to="/blood-donors" className="mt-6 inline-flex items-center gap-2 border border-line p-3 text-sm"><Users size={18}/>সম্মতিদানকারী রক্তদাতা তালিকা</Link></div><div><div className="flex items-center justify-between"><h2 className="font-display text-2xl text-ink">সাম্প্রতিক নোটিশ</h2><Link to="/notices" className="text-sm text-teal">সব নোটিশ</Link></div>{data.data?.notices.length ? <ul className="mt-3 divide-y divide-line border-y border-line">{data.data.notices.map((notice) => <li key={notice.id} className="py-3"><Link to="/notices" className="font-medium text-ink">{notice.title}</Link><p className="mt-1 text-xs text-ink-soft">{new Date(notice.posted_at).toLocaleDateString('bn-BD')}</p></li>)}</ul> : <p className="mt-3 text-sm text-ink-soft">এখন কোনো প্রকাশিত নোটিশ নেই।</p>}</div></section>
    <section className="mx-auto max-w-6xl px-4 pb-14 sm:px-6"><div className="border-l-4 border-gold bg-paper-dim/40 p-5"><div className="flex gap-3"><BookOpen className="mt-1 text-teal" aria-hidden="true"/><div><h2 className="font-display text-xl text-ink">জ্ঞান ও কল্যাণের জন্য</h2><p className="mt-2 max-w-3xl text-sm leading-7 text-ink-soft">পাঠাভ্যাস, উপকারী জ্ঞান এবং মানুষের পাশে দাঁড়ানোর উদ্যোগকে এগিয়ে নিতে IUDGC কাজ করছে।</p></div></div></div></section>
  </main>
}

