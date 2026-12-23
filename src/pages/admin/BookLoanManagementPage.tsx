import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { BookCover } from '@/components/books/BookCover'
import { BookCopiesPanel } from '@/components/books/BookCopiesPanel'
import type { Database } from '@/types/database'

type Book = Database['public']['Tables']['books']['Row']
type Author = Database['public']['Tables']['authors']['Row']
type Category = Database['public']['Tables']['categories']['Row']
type Publisher = Database['public']['Tables']['publishers']['Row']
type Language = Database['public']['Tables']['languages']['Row']

type LookupKind = 'category' | 'author' | 'publisher' | 'language'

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

const lookupTabs: { key: LookupKind; label: string; nameLabel: string; extraLabel: string; extraPlaceholder: string }[] = [
  { key: 'category', label: 'বিষয়', nameLabel: 'বিষয়ের নাম *', extraLabel: 'বিবরণ (ঐচ্ছিক)', extraPlaceholder: 'সংক্ষিপ্ত বিবরণ' },
  { key: 'author', label: 'লেখক', nameLabel: 'লেখকের নাম *', extraLabel: 'মূল নাম (ঐচ্ছিক)', extraPlaceholder: 'আরবি/ইংরেজি নাম' },
  { key: 'publisher', label: 'প্রকাশনী', nameLabel: 'প্রকাশনীর নাম *', extraLabel: 'ওয়েবসাইট (ঐচ্ছিক)', extraPlaceholder: 'https://example.com' },
  { key: 'language', label: 'ভাষা', nameLabel: 'ভাষার নাম *', extraLabel: 'ভাষা কোড (ঐচ্ছিক)', extraPlaceholder: 'যেমন: bn, en, ar' },
]

export function BookLoanManagementPage() {
  const client = useQueryClient()
  const [editing, setEditing] = useState<Book | null>(null)
  const [form, setForm] = useState<FormValues>(emptyForm)
  const [message, setMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  const [lookupKind, setLookupKind] = useState<LookupKind>('category')
  const [lookupName, setLookupName] = useState('')
  const [lookupExtra, setLookupExtra] = useState('')
  const [lookupMessage, setLookupMessage] = useState('')
  const [lookupError, setLookupError] = useState('')

  const books = useQuery({
    queryKey: ['admin-books'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('books')
        .select('*')
        .order('added_at', { ascending: false })
      if (error) throw error
      return data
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

  const save = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.rpc('save_book_with_authors', {
        p_book_id: editing?.id ?? undefined,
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
      setErrorMessage('')
      setMessage('বই সংরক্ষণ হয়েছে।')
      setEditing(null)
      setForm(emptyForm)
      void client.invalidateQueries({ queryKey: ['admin-books'] })
      void client.invalidateQueries({ queryKey: ['catalog-books'] })
    },
    onError: (error) => {
      setMessage('')
      setErrorMessage(error.message)
    },
  })

  const addLookup = useMutation({
    mutationFn: async () => {
      const name = lookupName.trim()
      const extra = lookupExtra.trim() || null
      if (!name) {
        throw new Error('নাম লেখা বাধ্যতামূলক।')
      }

      if (lookupKind === 'category') {
        const { data, error } = await supabase
          .from('categories')
          .insert({ name, description: extra })
          .select('id, name')
          .single()
        if (error) throw error
        return { kind: 'category' as const, id: data.id, name: data.name }
      }

      if (lookupKind === 'author') {
        const { data, error } = await supabase
          .from('authors')
          .insert({ name, original_name: extra })
          .select('id, name')
          .single()
        if (error) throw error
        return { kind: 'author' as const, id: data.id, name: data.name }
      }

      if (lookupKind === 'publisher') {
        const { data, error } = await supabase
          .from('publishers')
          .insert({ name, website: extra })
          .select('id, name')
          .single()
        if (error) throw error
        return { kind: 'publisher' as const, id: data.id, name: data.name }
      }

      const { data, error } = await supabase
        .from('languages')
        .insert({ name, code: extra })
        .select('id, name')
        .single()
      if (error) throw error
      return { kind: 'language' as const, id: data.id, name: data.name }
    },
    onSuccess: (created) => {
      setLookupError('')
      setLookupName('')
      setLookupExtra('')

      if (created.kind === 'category') {
        setLookupMessage(`নতুন বিষয় "${created.name}" যুক্ত হয়েছে।`)
        setForm((prev) => ({ ...prev, category_id: created.id }))
        void client.invalidateQueries({ queryKey: ['admin-categories'] })
        void client.invalidateQueries({ queryKey: ['public-categories'] })
      } else if (created.kind === 'author') {
        setLookupMessage(`নতুন লেখক "${created.name}" যুক্ত হয়েছে।`)
        setForm((prev) => ({
          ...prev,
          author_ids: prev.author_ids.includes(created.id)
            ? prev.author_ids
            : [...prev.author_ids, created.id],
        }))
        void client.invalidateQueries({ queryKey: ['admin-authors'] })
      } else if (created.kind === 'publisher') {
        setLookupMessage(`নতুন প্রকাশনী "${created.name}" যুক্ত হয়েছে।`)
        setForm((prev) => ({ ...prev, publisher_id: created.id }))
        void client.invalidateQueries({ queryKey: ['admin-publishers'] })
      } else {
        setLookupMessage(`নতুন ভাষা "${created.name}" যুক্ত হয়েছে।`)
        setForm((prev) => ({ ...prev, language_id: created.id }))
        void client.invalidateQueries({ queryKey: ['admin-languages'] })
      }
    },
    onError: (error) => {
      setLookupMessage('')
      setLookupError(error.message)
    },
  })

  function editBook(book: Book) {
    setEditing(book)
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
    setMessage('')
    setErrorMessage('')
  }

  async function toggleArchive(book: Book) {
    const { error } = await supabase
      .from('books')
      .update({ archived_at: book.archived_at ? null : new Date().toISOString() })
      .eq('id', book.id)
    if (error) {
      setMessage('')
      setErrorMessage(error.message)
    } else {
      setErrorMessage('')
      setMessage(book.archived_at ? 'বই পুনরায় চালু হয়েছে।' : 'বই আর্কাইভ হয়েছে।')
      void client.invalidateQueries({ queryKey: ['admin-books'] })
      void client.invalidateQueries({ queryKey: ['catalog-books'] })
    }
  }

  function field(name: keyof FormValues, label: string, type = 'text') {
    return (
      <label className="grid gap-1 text-sm text-ink-soft">
        {label}
        <input
          required={name === 'title'}
          type={type}
          value={form[name] as string}
          onChange={(e) => setForm({ ...form, [name]: e.target.value })}
          className="border border-line bg-paper px-3 py-2 text-ink"
        />
      </label>
    )
  }

  const activeLookup = lookupTabs.find((tab) => tab.key === lookupKind) ?? lookupTabs[0]
  const lookupsLoading =
    categories.isLoading || publishers.isLoading || languages.isLoading || authors.isLoading
  const lookupsError =
    categories.isError || publishers.isError || languages.isError || authors.isError

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl text-ink">বই ব্যবস্থাপনা</h1>
      <p className="mt-2 text-sm text-ink-soft">
        বই যোগ করুন, সম্পাদনা করুন অথবা আর্কাইভ ও পুনরায় চালু করুন।
      </p>

      {message && (
        <p role="status" className="my-4 border border-teal/40 bg-teal/5 p-3 text-sm text-teal">
          {message}
        </p>
      )}
      {errorMessage && (
        <p role="alert" className="my-4 border border-maroon/40 bg-maroon/10 p-3 text-sm text-maroon">
          {errorMessage}
        </p>
      )}

      <section className="my-6 border border-line bg-paper p-5">
        <h2 className="font-display text-xl">{editing ? 'বই সম্পাদনা' : 'নতুন বই'}</h2>

        {lookupsLoading && (
          <p role="status" className="mt-2 text-xs text-ink-soft">
            বিষয়, লেখক, প্রকাশনী ও ভাষার তালিকা লোড হচ্ছে…
          </p>
        )}
        {lookupsError && (
          <p role="alert" className="mt-2 text-xs text-maroon">
            কিছু সহায়ক তালিকা লোড করা যায়নি। অনুগ্রহ করে পৃষ্ঠাটি পুনরায় লোড করুন।
          </p>
        )}

        <form
          className="mt-4 grid gap-4 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault()
            save.mutate()
          }}
        >
          {field('title', 'শিরোনাম *')}
          {field('original_title', 'মূল শিরোনাম')}

          <label className="grid gap-1 text-sm text-ink-soft">
            বিষয়
            <select
              value={form.category_id}
              onChange={(e) => setForm({ ...form, category_id: e.target.value })}
              className="border border-line bg-paper px-3 py-2 text-ink"
            >
              <option value="">নির্বাচন করুন</option>
              {(categories.data ?? []).map((cat: Category) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                  {!cat.is_active ? ' (নিষ্ক্রিয়)' : ''}
                </option>
              ))}
            </select>
          </label>

          <label className="grid gap-1 text-sm text-ink-soft">
            প্রকাশনী
            <select
              value={form.publisher_id}
              onChange={(e) => setForm({ ...form, publisher_id: e.target.value })}
              className="border border-line bg-paper px-3 py-2 text-ink"
            >
              <option value="">নির্বাচন করুন</option>
              {(publishers.data ?? []).map((pub: Publisher) => (
                <option key={pub.id} value={pub.id}>
                  {pub.name}
                </option>
              ))}
            </select>
          </label>

          <label className="grid gap-1 text-sm text-ink-soft">
            ভাষা
            <select
              value={form.language_id}
              onChange={(e) => setForm({ ...form, language_id: e.target.value })}
              className="border border-line bg-paper px-3 py-2 text-ink"
            >
              <option value="">নির্বাচন করুন</option>
              {(languages.data ?? []).map((lang: Language) => (
                <option key={lang.id} value={lang.id}>
                  {lang.name}
                  {!lang.is_active ? ' (নিষ্ক্রিয়)' : ''}
                </option>
              ))}
            </select>
          </label>

          {field('edition', 'সংস্করণ')}
          {field('volume', 'খণ্ড')}
          {field('isbn', 'ISBN')}
          {field('publication_year', 'প্রকাশের বছর', 'number')}
          {field('cover_url', 'কভার URL', 'url')}

          <label className="grid gap-1 text-sm text-ink-soft sm:col-span-2">
            লেখক (একাধিক নির্বাচন করতে Ctrl ধরে ক্লিক করুন)
            <select
              multiple
              value={form.author_ids}
              onChange={(e) =>
                setForm({
                  ...form,
                  author_ids: Array.from(e.target.selectedOptions, (o) => o.value),
                })
              }
              className="min-h-24 border border-line bg-paper p-2 text-ink"
            >
              {(authors.data ?? []).map((a: Author) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
            {authors.isSuccess && (authors.data?.length ?? 0) === 0 && (
              <span className="text-xs text-ink-soft">এখনো কোনো লেখক যুক্ত হয়নি।</span>
            )}
          </label>

          <label className="grid gap-1 text-sm text-ink-soft sm:col-span-2">
            বিবরণ
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="min-h-24 border border-line bg-paper p-3 text-ink"
            />
          </label>

          <div className="flex gap-2 sm:col-span-2">
            <button disabled={save.isPending} className="bg-teal-deep px-4 py-2 text-paper disabled:opacity-60">
              {save.isPending ? 'সংরক্ষণ হচ্ছে…' : 'সংরক্ষণ'}
            </button>
            <button
              type="button"
              onClick={() => {
                setEditing(null)
                setForm(emptyForm)
                setMessage('')
                setErrorMessage('')
              }}
              className="border border-line px-4 py-2"
            >
              ফর্ম পরিষ্কার
            </button>
          </div>
        </form>

        <div className="mt-8 border-t border-line pt-6">
          <h3 className="font-display text-lg text-ink">দ্রুত নতুন তথ্য যোগ করুন</h3>
          <p className="mt-1 text-xs text-ink-soft">
            তালিকায় না থাকলে এখান থেকেই নতুন বিষয়, লেখক, প্রকাশনী বা ভাষা যুক্ত করুন; সাথে সাথে উপরের ফর্মে নির্বাচন করা যাবে।
          </p>

          <div className="mt-4 flex flex-wrap gap-2" role="tablist" aria-label="নতুন সহায়ক তথ্যের ধরন">
            {lookupTabs.map((tab) => {
              const selected = tab.key === lookupKind
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => {
                    setLookupKind(tab.key)
                    setLookupName('')
                    setLookupExtra('')
                    setLookupMessage('')
                    setLookupError('')
                  }}
                  className={[
                    'border px-3 py-1.5 text-sm transition-colors',
                    selected
                      ? 'border-teal bg-teal text-paper'
                      : 'border-line bg-paper text-ink-soft hover:border-teal hover:text-teal',
                  ].join(' ')}
                >
                  + {tab.label}
                </button>
              )
            })}
          </div>

          {lookupMessage && (
            <p role="status" className="mt-3 border border-teal/40 bg-teal/5 p-2.5 text-xs text-teal">
              {lookupMessage}
            </p>
          )}
          {lookupError && (
            <p role="alert" className="mt-3 border border-maroon/40 bg-maroon/10 p-2.5 text-xs text-maroon">
              {lookupError}
            </p>
          )}

          <form
            className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
            onSubmit={(e) => {
              e.preventDefault()
              addLookup.mutate()
            }}
          >
            <label className="grid gap-1 text-sm text-ink-soft">
              {activeLookup.nameLabel}
              <input
                required
                type="text"
                value={lookupName}
                onChange={(e) => setLookupName(e.target.value)}
                placeholder={`${activeLookup.label} এর নাম লিখুন`}
                className="border border-line bg-paper px-3 py-2 text-ink"
              />
            </label>

            <label className="grid gap-1 text-sm text-ink-soft">
              {activeLookup.extraLabel}
              <input
                type={lookupKind === 'publisher' ? 'url' : 'text'}
                value={lookupExtra}
                onChange={(e) => setLookupExtra(e.target.value)}
                placeholder={activeLookup.extraPlaceholder}
                className="border border-line bg-paper px-3 py-2 text-ink"
              />
            </label>

            <button
              type="submit"
              disabled={addLookup.isPending}
              className="border border-teal bg-teal/10 px-4 py-2 text-sm font-medium text-teal hover:bg-teal hover:text-paper disabled:opacity-60"
            >
              {addLookup.isPending ? 'যোগ হচ্ছে…' : `${activeLookup.label} যোগ করুন`}
            </button>
          </form>
        </div>
      </section>

      {books.isLoading ? (
        <p role="status">বই লোড হচ্ছে…</p>
      ) : books.isError ? (
        <p role="alert">বই আনা যায়নি।</p>
      ) : (books.data?.length ?? 0) === 0 ? (
        <p className="border border-line bg-paper-dim/30 p-6 text-center text-sm text-ink-soft">
          এখনো কোনো বই যুক্ত হয়নি।
        </p>
      ) : (
        <div className="grid gap-3">
          {books.data?.map((book) => (
            <article key={book.id} className="flex gap-4 border border-line p-3">
              <div className="w-20 shrink-0">
                <BookCover title={book.title} coverUrl={book.cover_url} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-display text-lg">
                  {book.title}{' '}
                  {book.archived_at && (
                    <span className="text-xs text-ink-soft">(আর্কাইভ করা)</span>
                  )}
                </p>
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => editBook(book)}
                    className="border border-line px-3 py-1 text-sm"
                  >
                    সম্পাদনা
                  </button>
                  <button
                    type="button"
                    onClick={() => void toggleArchive(book)}
                    className="border border-line px-3 py-1 text-sm"
                  >
                    {book.archived_at ? 'পুনরায় চালু' : 'আর্কাইভ'}
                  </button>
                </div>
                <BookCopiesPanel bookId={book.id} />
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  )
}
