import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import { BookCover } from '@/components/books/BookCover'
import { StatusBadge } from '@/components/ui'
import { fetchPublicBookById } from '@/features/catalog/queries'

export function BookDetailsPage() {
  const { bookId = '' } = useParams<{ bookId: string }>()
  const bookQuery = useQuery({
    queryKey: ['catalog-book', bookId],
    queryFn: () => fetchPublicBookById(bookId),
    enabled: Boolean(bookId),
  })

  if (bookQuery.isLoading) return <div className="mx-auto max-w-5xl px-4 py-12 font-body text-base text-ink-soft" role="status">বইয়ের তথ্য লোড হচ্ছে…</div>
  if (bookQuery.isError) return <div className="mx-auto max-w-5xl px-4 py-12 font-body text-base text-maroon" role="alert">বইয়ের তথ্য আনা যায়নি। পরে আবার চেষ্টা করুন।</div>

  const book = bookQuery.data
  if (!book) {
    return <div className="mx-auto max-w-5xl px-4 py-12"><h1 className="font-display text-2xl text-ink">বইটি পাওয়া যায়নি</h1><Link className="mt-4 inline-flex min-h-11 items-center gap-2 font-body text-base text-teal underline" to="/catalog"><ArrowLeft size={16} aria-hidden="true" /> ক্যাটালগে ফিরুন</Link></div>
  }

  const totalText =
    book.total_copies > 0
      ? `মোট ${book.total_copies}টি কপি`
      : 'এখনো কোনো কপি যোগ করা হয়নি'
  const cannotBorrow = book.total_copies > 0 && book.available_copies <= 0
  const fields = [
    ['লেখক', book.author_names],
    ['বিষয়', book.category_name],
    ['প্রকাশক', book.publisher_name],
    ['ভাষা', book.language_name],
    ['সংস্করণ / খণ্ড', [book.edition, book.volume].filter(Boolean).join(' / ')],
    ['প্রকাশের বছর', book.publication_year],
    ['ISBN', book.isbn],
  ].filter((field) => field[1] !== null && field[1] !== undefined && field[1] !== '')

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <Link className="inline-flex min-h-11 items-center gap-2 font-body text-base text-teal underline" to="/catalog"><ArrowLeft size={16} aria-hidden="true" /> ক্যাটালগে ফিরুন</Link>
      <article className="mt-4 grid gap-5 border border-line bg-paper p-4 sm:grid-cols-[minmax(220px,320px)_1fr] sm:gap-8 sm:p-8">
        <div className="order-1 sm:col-start-2 sm:row-start-1">
          <h1 className="font-display text-3xl text-ink">{book.title}</h1>
          {book.original_title && <p className="mt-2 font-body text-base text-ink-soft">{book.original_title}</p>}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <StatusBadge tone={book.total_copies > 0 ? 'neutral' : 'warning'}>{totalText}</StatusBadge>
            {cannotBorrow && (
              <StatusBadge tone="warning">এখন ধার দেওয়া যাচ্ছে না</StatusBadge>
            )}
          </div>
        </div>
        <BookCover title={book.title} coverUrl={book.cover_url} className="order-2 mx-auto aspect-[3/4] w-full max-w-sm sm:col-start-1 sm:row-span-2 sm:row-start-1" />
        <div className="order-3 sm:col-start-2 sm:row-start-2">
          {fields.length > 0 && <dl className="grid gap-4 sm:grid-cols-2">{fields.map(([label, value]) => <div key={String(label)}><dt className="font-body text-sm text-ink-soft">{label}</dt><dd className="mt-1 font-body text-base text-ink">{value}</dd></div>)}</dl>}
          {book.description && <p className="mt-6 whitespace-pre-wrap font-body text-base leading-7 text-ink-soft">{book.description}</p>}
        </div>
      </article>
    </div>
  )
}
