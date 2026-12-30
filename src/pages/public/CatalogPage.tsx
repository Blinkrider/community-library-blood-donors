import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ChevronLeft, ChevronRight, Search } from 'lucide-react'
import { BookCover } from '@/components/books/BookCover'
import {
  CATALOG_PAGE_SIZE,
  fetchCatalogBooks,
  fetchPublicCategories,
} from '@/features/catalog/queries'

export function CatalogPage() {
  const [searchParams] = useSearchParams()
  const [searchInput, setSearchInput] = useState('')
  const [appliedSearch, setAppliedSearch] = useState('')
  const [categoryId, setCategoryId] = useState(() => searchParams.get('category') ?? '')
  const [page, setPage] = useState(1)

  const categoriesQuery = useQuery({
    queryKey: ['public-categories'],
    queryFn: fetchPublicCategories,
  })

  const booksQuery = useQuery({
    queryKey: ['catalog-books', appliedSearch, categoryId, page],
    queryFn: () =>
      fetchCatalogBooks({
        search: appliedSearch,
        categoryId,
        page,
        pageSize: CATALOG_PAGE_SIZE,
      }),
  })

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setPage(1)
    setAppliedSearch(searchInput.trim())
  }

  const handleCategoryChange = (nextCategoryId: string) => {
    setPage(1)
    setCategoryId(nextCategoryId)
  }

  const handleReset = () => {
    setSearchInput('')
    setAppliedSearch('')
    setCategoryId('')
    setPage(1)
  }

  const books = booksQuery.data?.books ?? []
  const totalCount = booksQuery.data?.totalCount ?? 0
  const totalPages = Math.max(1, Math.ceil(totalCount / CATALOG_PAGE_SIZE))

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div>
        <p className="font-body text-xs uppercase tracking-wider text-gold">
          পাবলিক লাইব্রেরি ক্যাটালগ
        </p>
        <h1 className="mt-1 font-display text-3xl text-ink sm:text-4xl">বইয়ের ক্যাটালগ</h1>
        <p className="mt-2 font-body text-sm text-ink-soft">
          বইয়ের নাম, লেখক বা বিষয় অনুযায়ী লাইব্রেরির সংগ্রহ খুঁজুন।
        </p>
      </div>

      <search className="mt-6">
        <form
          onSubmit={handleSearchSubmit}
          className="grid gap-3 border border-line bg-paper-dim/40 p-4 sm:grid-cols-[1fr_220px_auto]"
        >
          <div>
            <label htmlFor="catalog-search" className="sr-only">
              বই বা লেখকের নাম খুঁজুন
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-soft"
                aria-hidden="true"
              />
              <input
                id="catalog-search"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="বই বা লেখকের নাম লিখুন..."
                className="w-full rounded-sm border border-line bg-paper py-2.5 pl-9 pr-3 font-body text-sm text-ink placeholder:text-ink-soft/70 focus:border-teal focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="catalog-category" className="sr-only">
              বিষয় নির্বাচন করুন
            </label>
            <select
              id="catalog-category"
              value={categoryId}
              onChange={(e) => handleCategoryChange(e.target.value)}
              className="w-full rounded-sm border border-line bg-paper px-3 py-2.5 font-body text-sm text-ink focus:border-teal focus:outline-none"
            >
              <option value="">সকল বিষয়</option>
              {(categoriesQuery.data ?? []).map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              className="rounded-sm bg-teal px-5 py-2.5 font-body text-sm font-medium text-paper transition-colors hover:bg-teal-deep"
            >
              খুঁজুন
            </button>
            {(appliedSearch || categoryId) && (
              <button
                type="button"
                onClick={handleReset}
                className="rounded-sm border border-line px-3 py-2.5 font-body text-sm text-ink-soft hover:border-teal hover:text-teal"
              >
                রিসেট
              </button>
            )}
          </div>
        </form>
      </search>

      {booksQuery.isLoading ? (
        <p className="mt-10 font-body text-sm text-ink-soft" role="status">
          বইয়ের তালিকা লোড হচ্ছে...
        </p>
      ) : booksQuery.isError ? (
        <div
          role="alert"
          className="mt-8 border border-maroon/40 bg-maroon/10 p-4 font-body text-sm text-maroon"
        >
          ক্যাটালগ লোড করতে সমস্যা হয়েছে। অনুগ্রহ করে পরে আবার চেষ্টা করুন।
        </div>
      ) : books.length === 0 ? (
        <div className="mt-10 border border-line bg-paper-dim/30 p-8 text-center">
          <p className="font-body text-ink-soft">কোনো বই পাওয়া যায়নি।</p>
        </div>
      ) : (
        <>
          <p className="mt-5 font-body text-xs text-ink-soft">
            মোট {totalCount}টি বই পাওয়া গেছে
          </p>

          <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {books.map((book) => {
              const available = book.available_copies ?? 0
              const total = book.total_copies ?? 0
              return (
                <Link
                  key={book.id}
                  to={`/library/books/${book.id}`}
                  className="group flex flex-col border border-line bg-paper p-4 transition-colors hover:border-teal"
                >
                  <BookCover title={book.title ?? ''} coverUrl={book.cover_url} />

                  <div className="mt-4 flex flex-1 flex-col">
                    {book.category_name && (
                      <span className="font-body text-xs text-gold">{book.category_name}</span>
                    )}
                    <h2 className="mt-1 font-display text-lg text-ink group-hover:text-teal">
                      {book.title}
                    </h2>
                    <p className="mt-1 font-body text-xs text-ink-soft">
                      {book.author_names || 'লেখক উল্লেখ নেই'}
                    </p>

                    <div className="mt-auto pt-4">
                      <span
                        className={[
                          'inline-block rounded-sm px-2.5 py-1 font-body text-xs font-medium',
                          available > 0
                            ? 'bg-teal/10 text-teal'
                            : 'bg-maroon/10 text-maroon',
                        ].join(' ')}
                      >
                        {available > 0
                          ? `উপলব্ধ: ${available}/${total} কপি`
                          : total > 0
                            ? `সব কপি ইস্যুকৃত (০/${total})`
                            : 'কপি যুক্ত হয়নি'}
                      </span>
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>

          {totalPages > 1 && (
            <nav
              aria-label="ক্যাটালগ পৃষ্ঠা"
              className="mt-8 flex items-center justify-between border-t border-line pt-4 font-body text-sm"
            >
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-sm border border-line px-3 py-1.5 text-ink disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="size-4" aria-hidden="true" />
                পূর্ববর্তী
              </button>
              <span className="text-xs text-ink-soft">
                পৃষ্ঠা {page} / {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 rounded-sm border border-line px-3 py-1.5 text-ink disabled:cursor-not-allowed disabled:opacity-40"
              >
                পরবর্তী
                <ChevronRight className="size-4" aria-hidden="true" />
              </button>
            </nav>
          )}
        </>
      )}
    </div>
  )
}
