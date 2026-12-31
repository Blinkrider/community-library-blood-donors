import { useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Plus,
  Search,
  X,
} from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { supabase } from '@/lib/supabase'
import { AuthorMultiSelect } from '@/components/books/AuthorMultiSelect'
import { BookCover } from '@/components/books/BookCover'
import { BookCopiesPanel } from '@/components/books/BookCopiesPanel'
import { CoverImageField } from '@/components/books/CoverImageField'
import type { Database } from '@/types/database'

type Book = Database['public']['Tables']['books']['Row']
type Author = Database['public']['Tables']['authors']['Row']
type Category = Database['public']['Tables']['categories']['Row']
type Publisher = Database['public']['Tables']['publishers']['Row']
type Language = Database['public']['Tables']['languages']['Row']

type BookListItem = Book & {
  author_names: string
  category_name: string | null
  total_copies: number
  available_copies: number
  copy_codes: string[]
}

type FormValues = {
  title: string
  original_title: string
  category_id: string
  publisher_id: string
  language_id: string
  edition: string
  volume: string
  isbn: string
  publication_year: string
  description: string
  cover_url: string
  author_ids: string[]
}

type LookupKind = 'category' | 'publisher' | 'language'
type AvailabilityFilter = 'all' | 'available' | 'unavailable'
type ArchiveFilter = 'active' | 'archived' | 'all'
type SortOption = 'newest' | 'title_asc' | 'title_desc'

const PAGE_SIZE = 20

const emptyForm: FormValues = {
  title: '',
  original_title: '',
  category_id: '',
  publisher_id: '',
  language_id: '',
  edition: '',
  volume: '',
  isbn: '',
  publication_year: '',
  description: '',
  cover_url: '',
  author_ids: [],
}

function friendlySaveError(err: unknown): string {
  const msg = err instanceof Error ? err.message.toLowerCase() : ''
  if (msg.includes('admin')) {
    return 'এই কাজটি করার জন্য অ্যাডমিন অনুমতি প্রয়োজন।'
  }
  if (msg.includes('title')) {
    return 'বইয়ের শিরোনাম লেখা বাধ্যতামূলক।'
  }
  if (msg.includes('duplicate') || msg.includes('23505')) {
    return 'এই তথ্যটি ইতিমধ্যে সংরক্ষিত রয়েছে।'
  }
  return 'তথ্য সংরক্ষণ করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।'
}

export function BookLoanManagementPage() {
  const client = useQueryClient()
  const [searchParams, setSearchParams] = useSearchParams()

  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [availabilityFilter, setAvailabilityFilter] = useState<AvailabilityFilter>(() => searchParams.get('availability') === 'available' ? 'available' : 'all')
  const [archiveFilter, setArchiveFilter] = useState<ArchiveFilter>('active')
  const [sortBy, setSortBy] = useState<SortOption>('newest')
  const [page, setPage] = useState(1)

  const [expandedBookId, setExpandedBookId] = useState<string | null>(null)
  const [archiveConfirmBook, setArchiveConfirmBook] = useState<BookListItem | null>(null)

  const [drawerMode, setDrawerMode] = useState<'create' | 'edit' | null>(() => searchParams.get('new') === '1' ? 'create' : null)
  const [editingBook, setEditingBook] = useState<Book | null>(null)
  const [form, setForm] = useState<FormValues>(emptyForm)
  const [authorsReady, setAuthorsReady] = useState(true)
  const [authorsError, setAuthorsError] = useState('')
  const [drawerError, setDrawerError] = useState('')

  const [quickAddKind, setQuickAddKind] = useState<LookupKind | null>(null)
  const [quickAddName, setQuickAddName] = useState('')
  const [quickAddExtra, setQuickAddExtra] = useState('')
  const [quickAddError, setQuickAddError] = useState('')

  const [message, setMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  const showLookupPanel = searchParams.get('tab') === 'lookups'

  const booksQuery = useQuery({
    queryKey: ['admin-books-list'],
    queryFn: async (): Promise<BookListItem[]> => {
      const [booksRes, categoriesRes, authorsRes, bookAuthorsRes, inventoryRes] =
        await Promise.all([
          supabase.from('books').select('*').order('added_at', { ascending: false }),
          supabase.from('categories').select('id, name'),
          supabase.from('authors').select('id, name'),
          supabase.from('book_authors').select('book_id, author_id'),
          supabase.from('book_inventory').select('book_id, copy_code, status'),
        ])

      if (booksRes.error) throw booksRes.error
      if (categoriesRes.error) throw categoriesRes.error
      if (authorsRes.error) throw authorsRes.error
      if (bookAuthorsRes.error) throw bookAuthorsRes.error
      if (inventoryRes.error) throw inventoryRes.error

      const categoryMap = new Map((categoriesRes.data ?? []).map((c) => [c.id, c.name]))
      const authorMap = new Map((authorsRes.data ?? []).map((a) => [a.id, a.name]))

      const authorsByBook = new Map<string, string[]>()
      for (const link of bookAuthorsRes.data ?? []) {
        const name = authorMap.get(link.author_id)
        if (!name) continue
        const list = authorsByBook.get(link.book_id) ?? []
        list.push(name)
        authorsByBook.set(link.book_id, list)
      }

      const copiesByBook = new Map<string, { total: number; available: number; codes: string[] }>()
      for (const copy of inventoryRes.data ?? []) {
        const entry = copiesByBook.get(copy.book_id) ?? { total: 0, available: 0, codes: [] }
        entry.total += 1
        if (copy.status === 'available') entry.available += 1
        entry.codes.push(copy.copy_code)
        copiesByBook.set(copy.book_id, entry)
      }

      return (booksRes.data ?? []).map((book) => {
        const copyInfo = copiesByBook.get(book.id)
        return {
          ...book,
          author_names: (authorsByBook.get(book.id) ?? []).join(', '),
          category_name: book.category_id ? categoryMap.get(book.category_id) ?? null : null,
          total_copies: copyInfo?.total ?? 0,
          available_copies: copyInfo?.available ?? 0,
          copy_codes: copyInfo?.codes ?? [],
        }
      })
    },
  })

  const categories = useQuery({
    queryKey: ['admin-categories'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .order('display_order', { ascending: true })
        .order('name', { ascending: true })
      if (error) throw error
      return data
    },
  })

  const publishers = useQuery({
    queryKey: ['admin-publishers'],
    queryFn: async () => {
      const { data, error } = await supabase.from('publishers').select('*').order('name')
      if (error) throw error
      return data
    },
  })

  const languages = useQuery({
    queryKey: ['admin-languages'],
    queryFn: async () => {
      const { data, error } = await supabase.from('languages').select('*').order('name')
      if (error) throw error
      return data
    },
  })

  const authors = useQuery({
    queryKey: ['admin-authors'],
    queryFn: async () => {
      const { data, error } = await supabase.from('authors').select('*').order('name')
      if (error) throw error
      return data
    },
  })

  useEffect(() => {
    if (drawerMode !== 'edit' || !editingBook) return
    let active = true

    supabase
      .from('book_authors')
      .select('author_id')
      .eq('book_id', editingBook.id)
      .then(({ data, error }) => {
        if (!active) return
        if (error) {
          setAuthorsError('বইয়ের বর্তমান লেখকদের তথ্য লোড করা যায়নি।')
          setAuthorsReady(false)
          return
        }
        setForm((prev) => ({
          ...prev,
          author_ids: (data ?? []).map((row) => row.author_id),
        }))
        setAuthorsError('')
        setAuthorsReady(true)
      })

    return () => {
      active = false
    }
  }, [drawerMode, editingBook])

  const filteredBooks = useMemo(() => {
    const term = search.trim().toLowerCase()
    const list = (booksQuery.data ?? []).filter((book) => {
      if (archiveFilter === 'active' && book.archived_at !== null) return false
      if (archiveFilter === 'archived' && book.archived_at === null) return false
      if (categoryFilter && book.category_id !== categoryFilter) return false
      if (availabilityFilter === 'available' && book.available_copies <= 0) return false
      if (availabilityFilter === 'unavailable' && book.available_copies > 0) return false
      if (term) {
        const matchTitle = book.title.toLowerCase().includes(term)
        const matchOrig = book.original_title?.toLowerCase().includes(term) ?? false
        const matchAuthor = book.author_names.toLowerCase().includes(term)
        const matchCopy = book.copy_codes.some((code) => code.toLowerCase().includes(term))
        if (!matchTitle && !matchOrig && !matchAuthor && !matchCopy) return false
      }
      return true
    })

    if (sortBy === 'title_asc') {
      return [...list].sort((a, b) => a.title.localeCompare(b.title, 'bn'))
    }
    if (sortBy === 'title_desc') {
      return [...list].sort((a, b) => b.title.localeCompare(a.title, 'bn'))
    }
    return list
  }, [booksQuery.data, search, categoryFilter, availabilityFilter, archiveFilter, sortBy])

  const totalPages = Math.max(1, Math.ceil(filteredBooks.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const pagedBooks = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE
    return filteredBooks.slice(start, start + PAGE_SIZE)
  }, [filteredBooks, safePage])

  const saveBook = useMutation({
    mutationFn: async () => {
      if (drawerMode === 'edit' && !authorsReady) {
        throw new Error('লেখকদের তথ্য লোড হওয়া পর্যন্ত অপেক্ষা করুন।')
      }
      const { error } = await supabase.rpc('save_book_with_authors', {
        p_book_id: drawerMode === 'edit' ? editingBook?.id : undefined,
        p_title: form.title,
        p_original_title: form.original_title || undefined,
        p_category_id: form.category_id || undefined,
        p_publisher_id: form.publisher_id || undefined,
        p_language_id: form.language_id || undefined,
        p_edition: form.edition || undefined,
        p_volume: form.volume || undefined,
        p_isbn: form.isbn || undefined,
        p_publication_year: form.publication_year ? Number(form.publication_year) : undefined,
        p_description: form.description || undefined,
        p_cover_url: form.cover_url || undefined,
        p_author_ids: form.author_ids,
      })
      if (error) throw error
    },
    onSuccess: () => {
      setDrawerError('')
      setErrorMessage('')
      setMessage(drawerMode === 'edit' ? 'বইয়ের তথ্য হালনাগাদ হয়েছে।' : 'নতুন বই সংরক্ষণ হয়েছে।')
      closeDrawer()
      void client.invalidateQueries({ queryKey: ['admin-books-list'] })
      void client.invalidateQueries({ queryKey: ['catalog-books'] })
      void client.invalidateQueries({ queryKey: ['home-new-arrivals'] })
      void client.invalidateQueries({ queryKey: ['public-library-stats'] })
      void client.invalidateQueries({ queryKey: ['public-book'] })
    },
    onError: (err) => {
      setDrawerError(friendlySaveError(err))
    },
  })

  const quickAddLookup = useMutation({
    mutationFn: async () => {
      const kind = quickAddKind
      const name = quickAddName.trim()
      const extra = quickAddExtra.trim() || null
      if (!kind || !name) {
        throw new Error('নাম লেখা বাধ্যতামূলক।')
      }
      if (kind === 'category') {
        const { data, error } = await supabase
          .from('categories')
          .insert({ name, description: extra })
          .select('id, name')
          .single()
        if (error) throw error
        return { kind, id: data.id, name: data.name }
      }
      if (kind === 'publisher') {
        const { data, error } = await supabase
          .from('publishers')
          .insert({ name, website: extra })
          .select('id, name')
          .single()
        if (error) throw error
        return { kind, id: data.id, name: data.name }
      }
      const { data, error } = await supabase
        .from('languages')
        .insert({ name, code: extra })
        .select('id, name')
        .single()
      if (error) throw error
      return { kind, id: data.id, name: data.name }
    },
    onSuccess: (created) => {
      setQuickAddError('')
      setQuickAddName('')
      setQuickAddExtra('')
      setQuickAddKind(null)
      if (created.kind === 'category') {
        setForm((prev) => ({ ...prev, category_id: created.id }))
        void client.invalidateQueries({ queryKey: ['admin-categories'] })
        void client.invalidateQueries({ queryKey: ['public-categories'] })
      } else if (created.kind === 'publisher') {
        setForm((prev) => ({ ...prev, publisher_id: created.id }))
        void client.invalidateQueries({ queryKey: ['admin-publishers'] })
      } else {
        setForm((prev) => ({ ...prev, language_id: created.id }))
        void client.invalidateQueries({ queryKey: ['admin-languages'] })
      }
    },
    onError: (err) => {
      setQuickAddError(friendlySaveError(err))
    },
  })

  const toggleArchive = useMutation({
    mutationFn: async (book: BookListItem) => {
      const { error } = await supabase
        .from('books')
        .update({ archived_at: book.archived_at ? null : new Date().toISOString() })
        .eq('id', book.id)
      if (error) throw error
      return book
    },
    onSuccess: (book) => {
      setArchiveConfirmBook(null)
      setErrorMessage('')
      setMessage(book.archived_at ? `"${book.title}" পুনরায় চালু হয়েছে।` : `"${book.title}" আর্কাইভ হয়েছে।`)
      void client.invalidateQueries({ queryKey: ['admin-books-list'] })
      void client.invalidateQueries({ queryKey: ['catalog-books'] })
      void client.invalidateQueries({ queryKey: ['home-new-arrivals'] })
      void client.invalidateQueries({ queryKey: ['public-library-stats'] })
    },
    onError: (err) => {
      setArchiveConfirmBook(null)
      setMessage('')
      setErrorMessage(friendlySaveError(err))
    },
  })

  function openCreateDrawer() {
    setEditingBook(null)
    setForm(emptyForm)
    setAuthorsReady(true)
    setAuthorsError('')
    setDrawerError('')
    setQuickAddKind(null)
    setQuickAddError('')
    setDrawerMode('create')
    setMessage('')
    setErrorMessage('')
  }

  function openEditDrawer(book: BookListItem) {
    setEditingBook(book)
    setForm({
      title: book.title,
      original_title: book.original_title ?? '',
      category_id: book.category_id ?? '',
      publisher_id: book.publisher_id ?? '',
      language_id: book.language_id ?? '',
      edition: book.edition ?? '',
      volume: book.volume ?? '',
      isbn: book.isbn ?? '',
      publication_year: book.publication_year?.toString() ?? '',
      description: book.description ?? '',
      cover_url: book.cover_url ?? '',
      author_ids: [],
    })
    setAuthorsReady(false)
    setAuthorsError('')
    setDrawerError('')
    setQuickAddKind(null)
    setQuickAddError('')
    setDrawerMode('edit')
    setMessage('')
    setErrorMessage('')
  }

  function closeDrawer() {
    setDrawerMode(null)
    setEditingBook(null)
    setQuickAddKind(null)
    setDrawerError('')
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl text-ink">বই ব্যবস্থাপনা</h1>
          <p className="mt-1 font-body text-base text-ink-soft">
            বই খুঁজুন, নতুন বই যোগ করুন, সম্পাদনা করুন এবং কপি পরিচালনা করুন।
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateDrawer}
          className="inline-flex min-h-11 items-center gap-2 rounded-sm bg-teal px-5 py-2.5 font-body text-base font-medium text-paper hover:bg-teal-deep"
        >
          <Plus className="size-4" aria-hidden="true" />
          নতুন বই
        </button>
      </div>

      {showLookupPanel && (
        <section className="mt-6 border border-teal/40 bg-teal/5 p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-xl text-ink">তালিকা সেটিংস</h2>
            <button
              type="button"
              onClick={() => setSearchParams({})}
              className="min-h-11 rounded-sm border border-line bg-paper px-3 py-1.5 font-body text-sm text-ink-soft hover:border-teal hover:text-teal"
            >
              বন্ধ করুন
            </button>
          </div>
          <p className="mt-1 font-body text-sm text-ink-soft">
            নতুন বিষয়, প্রকাশনী, ভাষা বা লেখক যোগ করতে উপরের <strong>নতুন বই</strong> বাটনে ক্লিক করে ড্রয়ার খুলুন।
          </p>
          <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="border border-line bg-paper p-3">
              <dt className="text-xs text-ink-soft">বিষয়</dt>
              <dd className="font-display text-2xl text-teal">{categories.data?.length ?? 0}</dd>
            </div>
            <div className="border border-line bg-paper p-3">
              <dt className="text-xs text-ink-soft">লেখক</dt>
              <dd className="font-display text-2xl text-teal">{authors.data?.length ?? 0}</dd>
            </div>
            <div className="border border-line bg-paper p-3">
              <dt className="text-xs text-ink-soft">প্রকাশনী</dt>
              <dd className="font-display text-2xl text-teal">{publishers.data?.length ?? 0}</dd>
            </div>
            <div className="border border-line bg-paper p-3">
              <dt className="text-xs text-ink-soft">ভাষা</dt>
              <dd className="font-display text-2xl text-teal">{languages.data?.length ?? 0}</dd>
            </div>
          </dl>
        </section>
      )}

      {message && (
        <p role="status" className="mt-5 border border-teal/40 bg-teal/5 p-3 font-body text-sm text-teal">
          {message}
        </p>
      )}
      {errorMessage && (
        <p role="alert" className="mt-5 border border-maroon/40 bg-maroon/10 p-3 font-body text-sm text-maroon">
          {errorMessage}
        </p>
      )}

      {archiveConfirmBook && (
        <section
          role="alertdialog"
          aria-labelledby="archive-confirm-title"
          className="mt-5 border border-maroon/50 bg-maroon/5 p-4"
        >
          <h2 id="archive-confirm-title" className="font-display text-lg text-ink">
            {archiveConfirmBook.archived_at ? 'বই পুনরায় চালু করবেন?' : 'বই আর্কাইভ করবেন?'}
          </h2>
          <p className="mt-1 font-body text-sm text-ink-soft">
            “{archiveConfirmBook.title}” —{' '}
            {archiveConfirmBook.archived_at
              ? 'পুনরায় চালু করলে বইটি আবার ক্যাটালগে দেখা যাবে।'
              : 'আর্কাইভ করলে বইটি ক্যাটালগ থেকে লুকানো হবে এবং নতুন ইস্যু করা যাবে না।'}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={toggleArchive.isPending}
              onClick={() => toggleArchive.mutate(archiveConfirmBook)}
              className={[
                'min-h-11 rounded-sm px-4 py-2 font-body text-sm font-medium text-paper disabled:opacity-60',
                archiveConfirmBook.archived_at
                  ? 'bg-teal hover:bg-teal-deep'
                  : 'bg-maroon hover:bg-maroon/90',
              ].join(' ')}
            >
              {toggleArchive.isPending
                ? 'প্রক্রিয়াধীন…'
                : archiveConfirmBook.archived_at
                  ? 'হ্যাঁ, চালু করুন'
                  : 'হ্যাঁ, আর্কাইভ করুন'}
            </button>
            <button
              type="button"
              onClick={() => setArchiveConfirmBook(null)}
              className="min-h-11 rounded-sm border border-line bg-paper px-4 py-2 font-body text-sm text-ink-soft hover:border-teal hover:text-teal"
            >
              বাতিল
            </button>
          </div>
        </section>
      )}

      {/* Search, filters, and sort */}
      <section className="mt-6 grid gap-3 border border-line bg-paper-dim/40 p-4 sm:grid-cols-2 lg:grid-cols-[1fr_170px_150px_140px_150px]">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-soft"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="শিরোনাম, লেখক বা কপি কোড দিয়ে খুঁজুন"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder="শিরোনাম, লেখক বা কপি কোড…"
            className="min-h-11 w-full rounded-sm border border-line bg-paper py-2 pl-9 pr-3 font-body text-base text-ink focus:border-teal focus:outline-none"
          />
        </div>

        <select
          aria-label="বিষয় অনুযায়ী ফিল্টার"
          value={categoryFilter}
          onChange={(e) => {
            setCategoryFilter(e.target.value)
            setPage(1)
          }}
          className="min-h-11 rounded-sm border border-line bg-paper px-3 py-2 font-body text-sm text-ink focus:border-teal focus:outline-none"
        >
          <option value="">সকল বিষয়</option>
          {(categories.data ?? []).map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>

        <select
          aria-label="উপলব্ধতা অনুযায়ী ফিল্টার"
          value={availabilityFilter}
          onChange={(e) => {
            setAvailabilityFilter(e.target.value as AvailabilityFilter)
            setPage(1)
          }}
          className="min-h-11 rounded-sm border border-line bg-paper px-3 py-2 font-body text-sm text-ink focus:border-teal focus:outline-none"
        >
          <option value="all">সকল অবস্থা</option>
          <option value="available">উপলব্ধ আছে</option>
          <option value="unavailable">উপলব্ধ নেই</option>
        </select>

        <select
          aria-label="আর্কাইভ ফিল্টার"
          value={archiveFilter}
          onChange={(e) => {
            setArchiveFilter(e.target.value as ArchiveFilter)
            setPage(1)
          }}
          className="min-h-11 rounded-sm border border-line bg-paper px-3 py-2 font-body text-sm text-ink focus:border-teal focus:outline-none"
        >
          <option value="active">সক্রিয় বই</option>
          <option value="archived">আর্কাইভ করা</option>
          <option value="all">সব বই</option>
        </select>

        <select
          aria-label="সাজানোর ক্রম"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as SortOption)}
          className="min-h-11 rounded-sm border border-line bg-paper px-3 py-2 font-body text-sm text-ink focus:border-teal focus:outline-none"
        >
          <option value="newest">নতুন আগে</option>
          <option value="title_asc">নাম (ক → হ)</option>
          <option value="title_desc">নাম (হ → ক)</option>
        </select>
      </section>

      {/* Book list */}
      {booksQuery.isLoading ? (
        <p role="status" className="mt-6 font-body text-base text-ink-soft">
          বইয়ের তালিকা লোড হচ্ছে…
        </p>
      ) : booksQuery.isError ? (
        <p
          role="alert"
          className="mt-6 border border-maroon/40 bg-maroon/10 p-4 font-body text-base text-maroon"
        >
          বইয়ের তালিকা আনা যায়নি। অনুগ্রহ করে পরে আবার চেষ্টা করুন।
        </p>
      ) : filteredBooks.length === 0 ? (
        <p className="mt-6 border border-line bg-paper-dim/30 p-8 text-center font-body text-base text-ink-soft">
          কোনো বই পাওয়া যায়নি।
        </p>
      ) : (
        <>
          <p className="mt-4 font-body text-sm text-ink-soft">
            মোট {filteredBooks.length}টি বই
          </p>

          <div className="mt-3 divide-y divide-line border border-line bg-paper">
            {pagedBooks.map((book) => {
              const isExpanded = expandedBookId === book.id
              return (
                <article key={book.id}>
                  <div className="flex flex-wrap items-center gap-3 p-3 sm:flex-nowrap sm:gap-4">
                    <div className="w-12 shrink-0 sm:w-14">
                      <BookCover title={book.title} coverUrl={book.cover_url} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-display text-base font-medium text-ink sm:text-lg">
                          {book.title}
                        </h2>
                        {book.archived_at && (
                          <span className="rounded-sm bg-paper-dim px-2 py-0.5 font-body text-xs text-ink-soft">
                            আর্কাইভ করা
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 truncate font-body text-sm text-ink-soft">
                        {book.author_names || 'লেখক উল্লেখ নেই'}
                        {book.category_name ? ` · ${book.category_name}` : ''}
                      </p>
                      <p className="mt-1 font-body text-xs text-ink-soft">
                        কপি:{' '}
                        <span
                          className={
                            book.available_copies > 0 ? 'font-medium text-teal' : 'font-medium text-maroon'
                          }
                        >
                          {book.available_copies} উপলব্ধ
                        </span>{' '}
                        / {book.total_copies} মোট
                      </p>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditDrawer(book)}
                        className="min-h-11 rounded-sm border border-line px-3 py-1.5 font-body text-sm text-ink hover:border-teal hover:text-teal"
                      >
                        সম্পাদনা
                      </button>

                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        onClick={() => setExpandedBookId(isExpanded ? null : book.id)}
                        className="inline-flex min-h-11 items-center gap-1 rounded-sm border border-line px-3 py-1.5 font-body text-sm text-ink-soft hover:border-teal hover:text-teal"
                      >
                        <span>কপি</span>
                        {isExpanded ? (
                          <ChevronUp className="size-4" aria-hidden="true" />
                        ) : (
                          <ChevronDown className="size-4" aria-hidden="true" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => setArchiveConfirmBook(book)}
                        className={[
                          'min-h-11 rounded-sm border px-3 py-1.5 font-body text-sm',
                          book.archived_at
                            ? 'border-line text-teal hover:border-teal'
                            : 'border-line text-maroon hover:border-maroon',
                        ].join(' ')}
                      >
                        {book.archived_at ? 'চালু করুন' : 'আর্কাইভ'}
                      </button>
                    </div>
                  </div>

                  {isExpanded && <BookCopiesPanel bookId={book.id} />}
                </article>
              )
            })}
          </div>

          {totalPages > 1 && (
            <nav
              aria-label="বই তালিকার পৃষ্ঠা"
              className="mt-6 flex items-center justify-between border-t border-line pt-4 font-body text-sm"
            >
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex min-h-11 items-center gap-1 rounded-sm border border-line px-3 py-1.5 text-ink disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="size-4" aria-hidden="true" />
                পূর্ববর্তী
              </button>
              <span className="text-ink-soft">
                পৃষ্ঠা {safePage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex min-h-11 items-center gap-1 rounded-sm border border-line px-3 py-1.5 text-ink disabled:cursor-not-allowed disabled:opacity-40"
              >
                পরবর্তী
                <ChevronRight className="size-4" aria-hidden="true" />
              </button>
            </nav>
          )}
        </>
      )}

      {/* Create / Edit drawer */}
      {drawerMode && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-ink/50"
          role="dialog"
          aria-modal="true"
          aria-labelledby="book-drawer-title"
        >
          <div className="flex h-full w-full flex-col bg-paper shadow-xl sm:max-w-xl">
            <header className="flex items-center justify-between border-b border-line px-5 py-4">
              <h2 id="book-drawer-title" className="font-display text-xl text-ink">
                {drawerMode === 'edit' ? 'বই সম্পাদনা' : 'নতুন বই যোগ করুন'}
              </h2>
              <button
                type="button"
                aria-label="বন্ধ করুন"
                onClick={closeDrawer}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-sm border border-line text-ink-soft hover:border-teal hover:text-teal"
              >
                <X className="size-5" aria-hidden="true" />
              </button>
            </header>

            <div className="flex-1 overflow-y-auto p-5">
              {drawerMode === 'edit' && !authorsReady && !authorsError && (
                <p role="status" className="mb-4 border border-line bg-paper-dim/40 p-3 font-body text-sm text-ink-soft">
                  বইয়ের বর্তমান লেখকদের তথ্য লোড হচ্ছে…
                </p>
              )}
              {authorsError && (
                <p role="alert" className="mb-4 border border-maroon/40 bg-maroon/10 p-3 font-body text-sm text-maroon">
                  {authorsError}
                </p>
              )}
              {drawerError && (
                <p role="alert" className="mb-4 border border-maroon/40 bg-maroon/10 p-3 font-body text-sm text-maroon">
                  {drawerError}
                </p>
              )}

              <form
                id="book-drawer-form"
                className="grid gap-4 sm:grid-cols-2"
                onSubmit={(e) => {
                  e.preventDefault()
                  saveBook.mutate()
                }}
              >
                <label className="grid gap-1 font-body text-sm text-ink-soft">
                  শিরোনাম *
                  <input
                    required
                    type="text"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    className="min-h-11 rounded-sm border border-line bg-paper px-3 py-2 text-base text-ink focus:border-teal focus:outline-none"
                  />
                </label>

                <label className="grid gap-1 font-body text-sm text-ink-soft">
                  মূল শিরোনাম
                  <input
                    type="text"
                    value={form.original_title}
                    onChange={(e) => setForm({ ...form, original_title: e.target.value })}
                    className="min-h-11 rounded-sm border border-line bg-paper px-3 py-2 text-base text-ink focus:border-teal focus:outline-none"
                  />
                </label>

                {/* Category + quick add */}
                <div className="grid gap-1">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="drawer-category" className="font-body text-sm text-ink-soft">
                      বিষয়
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setQuickAddKind(quickAddKind === 'category' ? null : 'category')
                        setQuickAddName('')
                        setQuickAddExtra('')
                        setQuickAddError('')
                      }}
                      className="font-body text-xs font-medium text-teal hover:underline"
                    >
                      + নতুন বিষয়
                    </button>
                  </div>
                  <select
                    id="drawer-category"
                    value={form.category_id}
                    onChange={(e) => setForm({ ...form, category_id: e.target.value })}
                    className="min-h-11 rounded-sm border border-line bg-paper px-3 py-2 text-base text-ink focus:border-teal focus:outline-none"
                  >
                    <option value="">নির্বাচন করুন</option>
                    {(categories.data ?? []).map((cat: Category) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                        {!cat.is_active ? ' (নিষ্ক্রিয়)' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Publisher + quick add */}
                <div className="grid gap-1">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="drawer-publisher" className="font-body text-sm text-ink-soft">
                      প্রকাশনী
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setQuickAddKind(quickAddKind === 'publisher' ? null : 'publisher')
                        setQuickAddName('')
                        setQuickAddExtra('')
                        setQuickAddError('')
                      }}
                      className="font-body text-xs font-medium text-teal hover:underline"
                    >
                      + নতুন প্রকাশনী
                    </button>
                  </div>
                  <select
                    id="drawer-publisher"
                    value={form.publisher_id}
                    onChange={(e) => setForm({ ...form, publisher_id: e.target.value })}
                    className="min-h-11 rounded-sm border border-line bg-paper px-3 py-2 text-base text-ink focus:border-teal focus:outline-none"
                  >
                    <option value="">নির্বাচন করুন</option>
                    {(publishers.data ?? []).map((pub: Publisher) => (
                      <option key={pub.id} value={pub.id}>
                        {pub.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Language + quick add */}
                <div className="grid gap-1">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="drawer-language" className="font-body text-sm text-ink-soft">
                      ভাষা
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setQuickAddKind(quickAddKind === 'language' ? null : 'language')
                        setQuickAddName('')
                        setQuickAddExtra('')
                        setQuickAddError('')
                      }}
                      className="font-body text-xs font-medium text-teal hover:underline"
                    >
                      + নতুন ভাষা
                    </button>
                  </div>
                  <select
                    id="drawer-language"
                    value={form.language_id}
                    onChange={(e) => setForm({ ...form, language_id: e.target.value })}
                    className="min-h-11 rounded-sm border border-line bg-paper px-3 py-2 text-base text-ink focus:border-teal focus:outline-none"
                  >
                    <option value="">নির্বাচন করুন</option>
                    {(languages.data ?? []).map((lang: Language) => (
                      <option key={lang.id} value={lang.id}>
                        {lang.name}
                        {!lang.is_active ? ' (নিষ্ক্রিয়)' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Inline quick-add panel for category / publisher / language */}
                {quickAddKind && (
                  <div className="space-y-2 border border-teal/40 bg-teal/5 p-3 sm:col-span-2">
                    <p className="font-body text-sm font-medium text-ink">
                      {quickAddKind === 'category'
                        ? 'নতুন বিষয় যোগ করুন'
                        : quickAddKind === 'publisher'
                          ? 'নতুন প্রকাশনী যোগ করুন'
                          : 'নতুন ভাষা যোগ করুন'}
                    </p>
                    {quickAddError && (
                      <p role="alert" className="font-body text-xs text-maroon">
                        {quickAddError}
                      </p>
                    )}
                    <div className="grid gap-2 sm:grid-cols-2">
                      <input
                        type="text"
                        value={quickAddName}
                        onChange={(e) => setQuickAddName(e.target.value)}
                        placeholder="নাম *"
                        className="min-h-11 rounded-sm border border-line bg-paper px-3 py-2 font-body text-base text-ink focus:border-teal focus:outline-none"
                      />
                      <input
                        type={quickAddKind === 'publisher' ? 'url' : 'text'}
                        value={quickAddExtra}
                        onChange={(e) => setQuickAddExtra(e.target.value)}
                        placeholder={
                          quickAddKind === 'category'
                            ? 'বিবরণ (ঐচ্ছিক)'
                            : quickAddKind === 'publisher'
                              ? 'ওয়েবসাইট (ঐচ্ছিক)'
                              : 'কোড, যেমন bn (ঐচ্ছিক)'
                        }
                        className="min-h-11 rounded-sm border border-line bg-paper px-3 py-2 font-body text-base text-ink focus:border-teal focus:outline-none"
                      />
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={quickAddLookup.isPending}
                        onClick={() => quickAddLookup.mutate()}
                        className="min-h-11 rounded-sm bg-teal px-4 py-2 font-body text-sm font-medium text-paper hover:bg-teal-deep disabled:opacity-60"
                      >
                        {quickAddLookup.isPending ? 'যোগ হচ্ছে…' : 'সংরক্ষণ'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setQuickAddKind(null)
                          setQuickAddError('')
                        }}
                        className="min-h-11 rounded-sm border border-line bg-paper px-3 py-2 font-body text-sm text-ink-soft hover:border-teal hover:text-teal"
                      >
                        বাতিল
                      </button>
                    </div>
                  </div>
                )}

                <label className="grid gap-1 font-body text-sm text-ink-soft">
                  সংস্করণ
                  <input
                    type="text"
                    value={form.edition}
                    onChange={(e) => setForm({ ...form, edition: e.target.value })}
                    className="min-h-11 rounded-sm border border-line bg-paper px-3 py-2 text-base text-ink focus:border-teal focus:outline-none"
                  />
                </label>

                <label className="grid gap-1 font-body text-sm text-ink-soft">
                  খণ্ড
                  <input
                    type="text"
                    value={form.volume}
                    onChange={(e) => setForm({ ...form, volume: e.target.value })}
                    className="min-h-11 rounded-sm border border-line bg-paper px-3 py-2 text-base text-ink focus:border-teal focus:outline-none"
                  />
                </label>

                <label className="grid gap-1 font-body text-sm text-ink-soft">
                  ISBN
                  <input
                    type="text"
                    value={form.isbn}
                    onChange={(e) => setForm({ ...form, isbn: e.target.value })}
                    className="min-h-11 rounded-sm border border-line bg-paper px-3 py-2 text-base text-ink focus:border-teal focus:outline-none"
                  />
                </label>

                <label className="grid gap-1 font-body text-sm text-ink-soft">
                  প্রকাশের বছর
                  <input
                    type="number"
                    value={form.publication_year}
                    onChange={(e) => setForm({ ...form, publication_year: e.target.value })}
                    className="min-h-11 rounded-sm border border-line bg-paper px-3 py-2 text-base text-ink focus:border-teal focus:outline-none"
                  />
                </label>

                <AuthorMultiSelect
                  authors={(authors.data ?? []) as Author[]}
                  selectedIds={form.author_ids}
                  disabled={drawerMode === 'edit' && !authorsReady}
                  onChange={(nextIds) => setForm((prev) => ({ ...prev, author_ids: nextIds }))}
                />

                <CoverImageField
                  title={form.title}
                  value={form.cover_url}
                  onChange={(cover_url) => setForm((prev) => ({ ...prev, cover_url }))}
                />

                <label className="grid gap-1 font-body text-sm text-ink-soft sm:col-span-2">
                  বিবরণ
                  <textarea
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    className="min-h-24 rounded-sm border border-line bg-paper p-3 text-base text-ink focus:border-teal focus:outline-none"
                  />
                </label>
              </form>
            </div>

            <footer className="flex flex-wrap justify-end gap-2 border-t border-line px-5 py-4">
              <button
                type="button"
                onClick={closeDrawer}
                className="min-h-11 rounded-sm border border-line px-4 py-2 font-body text-sm text-ink-soft hover:border-teal hover:text-teal"
              >
                বাতিল
              </button>
              <button
                type="submit"
                form="book-drawer-form"
                disabled={saveBook.isPending || (drawerMode === 'edit' && !authorsReady)}
                className="min-h-11 rounded-sm bg-teal px-5 py-2 font-body text-sm font-medium text-paper hover:bg-teal-deep disabled:opacity-60"
              >
                {saveBook.isPending
                  ? 'সংরক্ষণ হচ্ছে…'
                  : drawerMode === 'edit'
                    ? 'হালনাগাদ করুন'
                    : 'সংরক্ষণ করুন'}
              </button>
            </footer>
          </div>
        </div>
      )}
    </div>
  )
}
