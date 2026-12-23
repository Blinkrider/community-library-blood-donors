import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import { BookCover } from '@/components/books/BookCover'
import { fetchPublicBookById } from '@/features/catalog/queries'

export function BookDetailsPage() {
  const { bookId = '' } = useParams<{ bookId: string }>()
  const bookQuery = useQuery({
    queryKey: ['catalog-book', bookId],
    queryFn: () => fetchPublicBookById(bookId),
    enabled: Boolean(bookId),
  })

  if (bookQuery.isLoading) {
    return <main className="mx-auto max-w-5xl px-4 py-12" aria-live="polite">বইয়ের তথ্য লোড হচ্ছে…</main>
  }

  if (bookQuery.isError) {
    return <main className="mx-auto max-w-5xl px-4 py-12" role="alert">বইয়ের তথ্য আনা যায়নি। পরে আবার চেষ্টা করুন।</main>
  }

  const book = bookQuery.data
  if (!book) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-12">
        <p className="text-ink">বইটি পাওয়া যায়নি।</p>
        <Link className="mt-4 inline-flex items-center gap-2 text-teal underline" to="/catalog">
          <ArrowLeft size={16} aria-hidden="true" /> ক্যাটালগে ফিরুন
        </Link>
      </main>
    )
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <Link className="mb-6 inline-flex items-center gap-2 text-sm text-teal underline" to="/catalog">
        <ArrowLeft size={16} aria-hidden="true" /> ক্যাটালগে ফিরুন
      </Link>
      <article className="grid gap-8 border border-line bg-paper p-5 sm:grid-cols-[minmax(220px,320px)_1fr] sm:p-8">
        <BookCover title={book.title} coverUrl={book.cover_url} className="mx-auto aspect-[3/4] w-full max-w-sm" />
        <div>
          <p className="font-body text-xs uppercase tracking-wider text-gold">বইয়ের বিস্তারিত</p>
          <h1 className="mt-2 font-display text-3xl text-ink">{book.title}</h1>
          {book.original_title && <p className="mt-2 text-ink-soft">{book.original_title}</p>}
          <dl className="mt-6 grid gap-4 sm:grid-cols-2">
            <div><dt className="text-sm text-ink-soft">লেখক</dt><dd className="mt-1 text-ink">{book.author_names || 'তথ্য নেই'}</dd></div>
            <div><dt className="text-sm text-ink-soft">বিষয়</dt><dd className="mt-1 text-ink">{book.category_name ?? 'তথ্য নেই'}</dd></div>
            <div><dt className="text-sm text-ink-soft">প্রকাশক</dt><dd className="mt-1 text-ink">{book.publisher_name ?? 'তথ্য নেই'}</dd></div>
            <div><dt className="text-sm text-ink-soft">ভাষা</dt><dd className="mt-1 text-ink">{book.language_name ?? 'তথ্য নেই'}</dd></div>
            <div><dt className="text-sm text-ink-soft">সংস্করণ / খণ্ড</dt><dd className="mt-1 text-ink">{[book.edition, book.volume].filter(Boolean).join(' / ') || 'তথ্য নেই'}</dd></div>
            <div><dt className="text-sm text-ink-soft">প্রকাশের বছর</dt><dd className="mt-1 text-ink">{book.publication_year ?? 'তথ্য নেই'}</dd></div>
            <div><dt className="text-sm text-ink-soft">ISBN</dt><dd className="mt-1 text-ink">{book.isbn ?? 'তথ্য নেই'}</dd></div>
            <div><dt className="text-sm text-ink-soft">কপি</dt><dd className="mt-1 text-ink">{book.available_copies} / {book.total_copies}টি পাওয়া যাচ্ছে</dd></div>
          </dl>
          {book.description && <p className="mt-6 whitespace-pre-wrap leading-7 text-ink-soft">{book.description}</p>}
        </div>
      </article>
    </main>
  )
}
