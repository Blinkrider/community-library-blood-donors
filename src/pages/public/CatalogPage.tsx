import { useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Search } from 'lucide-react'
import { BookCover } from '@/components/books/BookCover'
import { Button, Select } from '@/components/ui'
import {
  CATALOG_PAGE_SIZE,
  fetchCatalogBooks,
  fetchPublicCategories,
} from '@/features/catalog/queries'
import { useQuery } from '@tanstack/react-query'

function readPage(value: string | null): number {
  const page = Number(value)
  return Number.isInteger(page) && page > 0 ? page : 1
}

export function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const location = useLocation()
  const appliedSearch = searchParams.get('q') ?? ''
  const categoryId = searchParams.get('category') ?? ''
  const page = readPage(searchParams.get('page'))
  const [searchDraft, setSearchDraft] = useState<{ source: string; value: string } | null>(null)
  const searchInput = searchDraft?.source === location.key ? searchDraft.value : appliedSearch

  const categoriesQuery = useQuery({
    queryKey: ['public-categories'],
    queryFn: fetchPublicCategories,
  })
  const booksQuery = useQuery({
    queryKey: ['catalog-books', appliedSearch, categoryId, page],
    queryFn: () => fetchCatalogBooks({
      search: appliedSearch,
      categoryId,
      page,
      pageSize: CATALOG_PAGE_SIZE,
    }),
  })

  function updateParams(next: { q?: string; category?: string; page?: number }) {
    const params = new URLSearchParams(searchParams)
    if (next.q !== undefined) {
      if (next.q) params.set('q', next.q)
      else params.delete('q')
    }
    if (next.category !== undefined) {
      if (next.category) params.set('category', next.category)
      else params.delete('category')
    }
    if (next.page !== undefined) {
      if (next.page > 1) params.set('page', String(next.page))
      else params.delete('page')
    }
    setSearchParams(params)
  }

  function handleSearchSubmit(event: React.FormEvent) {
    event.preventDefault()
    updateParams({ q: searchInput.trim(), page: 1 })
  }

  function handleReset() {
    setSearchDraft(null)
    setSearchParams(new URLSearchParams())
  }

  const books = booksQuery.data?.books ?? []
  const totalCount = booksQuery.data?.totalCount ?? 0
  const totalPages = Math.max(1, Math.ceil(totalCount / CATALOG_PAGE_SIZE))

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <header>
        <p className="font-body text-sm text-gold">পাবলিক লাইব্রেরি ক্যাটালগ</p>
        <h1 className="mt-1 font-display text-3xl text-ink sm:text-4xl">বইয়ের ক্যাটালগ</h1>
        <p className="mt-2 font-body text-base text-ink-soft">
          বইয়ের নাম, লেখক বা বিষয় অনুযায়ী লাইব্রেরির সংগ্রহ খুঁজুন।
        </p>
      </header>

      <search className="mt-6">
        <form onSubmit={handleSearchSubmit} className="grid gap-3 border border-line bg-paper-dim/40 p-4 sm:grid-cols-[1fr_220px_auto]">
          <label className="relative">
            <span className="sr-only">বই বা লেখকের নাম খুঁজুন</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-soft" aria-hidden="true" />
            <input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchDraft({ source: location.key, value: event.target.value })}
              placeholder="বই বা লেখকের নাম লিখুন..."
              className="min-h-11 w-full rounded-sm border border-line bg-paper pl-9 pr-3 font-body text-base text-ink focus:border-teal focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal"
            />
          </label>
          <label className="sr-only" htmlFor="catalog-category">বিষয় নির্বাচন করুন</label>
          <Select id="catalog-category" value={categoryId} onChange={(event) => updateParams({ category: event.target.value, page: 1 })}>
            <option value="">সকল বিষয়</option>
            {(categoriesQuery.data ?? []).map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
          </Select>
          <div className="flex gap-2">
            <Button type="submit" className="flex-1 sm:flex-none"><Search className="mr-2 size-4" aria-hidden="true" />খুঁজুন</Button>
            {(appliedSearch || categoryId || page > 1) && <Button type="button" variant="secondary" onClick={handleReset}>রিসেট</Button>}
          </div>
        </form>
      </search>

      {booksQuery.isLoading ? (
        <p className="mt-8 font-body text-base text-ink-soft" role="status">বইয়ের তালিকা লোড হচ্ছে…</p>
      ) : booksQuery.isError ? (
        <div role="alert" className="mt-8 border border-maroon/40 bg-maroon/10 p-4 font-body text-base text-maroon">ক্যাটালগ লোড করতে সমস্যা হয়েছে। অনুগ্রহ করে পরে আবার চেষ্টা করুন।</div>
      ) : books.length === 0 ? (
        <div className="mt-8 border border-line bg-paper-dim/30 p-8 text-center"><p className="font-body text-base text-ink-soft">কোনো বই পাওয়া যায়নি।</p></div>
      ) : (
        <>
          <p className="mt-5 font-body text-sm text-ink-soft">মোট {totalCount}টি বই পাওয়া গেছে</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
            {books.map((book) => {
              const available = book.available_copies ?? 0
              const total = book.total_copies ?? 0
              return (
                <Link key={book.id} to={`/library/books/${book.id}`} className="group flex min-w-0 flex-row gap-3 border border-line bg-paper p-3 transition-colors hover:border-teal sm:flex-col sm:p-4">
                  <BookCover title={book.title ?? ''} coverUrl={book.cover_url} className="aspect-[3/4] h-24 w-16 shrink-0 sm:h-auto sm:w-full" />
                  <div className="flex min-w-0 flex-1 flex-col sm:mt-1">
                    {book.category_name && <span className="font-body text-sm text-gold">{book.category_name}</span>}
                    <h2 className="mt-1 line-clamp-2 font-display text-lg text-ink group-hover:text-teal">{book.title}</h2>
                    <p className="mt-1 line-clamp-2 font-body text-sm text-ink-soft">{book.author_names || 'লেখক উল্লেখ নেই'}</p>
                    <div className="mt-auto flex flex-wrap items-center gap-2 pt-2">
                      <span className="inline-flex w-fit rounded-sm bg-paper-dim px-2.5 py-1 font-body text-xs font-medium text-ink">
                        {total > 0 ? `মোট ${total}টি কপি` : 'কপি যুক্ত হয়নি'}
                      </span>
                      {total > 0 && available <= 0 && (
                        <span className="inline-flex w-fit rounded-sm bg-maroon/10 px-2.5 py-1 font-body text-xs font-medium text-maroon">
                          এখন ধার দেওয়া যাচ্ছে না
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>
          {totalPages > 1 && (
            <nav aria-label="ক্যাটালগ পৃষ্ঠা" className="mt-8 flex items-center justify-between border-t border-line pt-4 font-body text-base">
              <Button type="button" variant="secondary" disabled={page <= 1} onClick={() => updateParams({ page: page - 1 })}>
                <ChevronLeft className="mr-1 size-4" aria-hidden="true" />পূর্ববর্তী
              </Button>
              <span className="text-sm text-ink-soft">পৃষ্ঠা {page} / {totalPages}</span>
              <Button type="button" variant="secondary" disabled={page >= totalPages} onClick={() => updateParams({ page: page + 1 })}>
                পরবর্তী<ChevronRight className="ml-1 size-4" aria-hidden="true" />
              </Button>
            </nav>
          )}
        </>
      )}
    </div>
  )
}
