import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { BookCover } from '@/components/books/BookCover'
import type { Database } from '@/types/database'

type Book = Database['public']['Tables']['books']['Row']
type Author = Database['public']['Tables']['authors']['Row']
type FormValues = {
  title: string; original_title: string; category_id: string; publisher_id: string
  language_id: string; edition: string; volume: string; isbn: string
  publication_year: string; description: string; cover_url: string; author_ids: string[]
}
const emptyForm: FormValues = { title: '', original_title: '', category_id: '', publisher_id: '', language_id: '', edition: '', volume: '', isbn: '', publication_year: '', description: '', cover_url: '', author_ids: [] }

export function BookLoanManagementPage() {
  const client = useQueryClient()
  const [editing, setEditing] = useState<Book | null>(null)
  const [form, setForm] = useState<FormValues>(emptyForm)
  const [message, setMessage] = useState('')
  const books = useQuery({ queryKey: ['admin-books'], queryFn: async () => {
    const { data, error } = await supabase.from('books').select('*').order('added_at', { ascending: false })
    if (error) throw error
    return data
  } })
  const authors = useQuery({ queryKey: ['admin-authors'], queryFn: async () => {
    const { data, error } = await supabase.from('authors').select('*').order('name')
    if (error) throw error
    return data
  } })
  const save = useMutation({ mutationFn: async () => {
    const { error } = await supabase.rpc('save_book_with_authors', {
      p_book_id: editing?.id ?? undefined, p_title: form.title, p_original_title: form.original_title || undefined,
      p_category_id: form.category_id || undefined, p_publisher_id: form.publisher_id || undefined,
      p_language_id: form.language_id || undefined, p_edition: form.edition || undefined, p_volume: form.volume || undefined,
      p_isbn: form.isbn || undefined, p_publication_year: form.publication_year ? Number(form.publication_year) : undefined,
      p_description: form.description || undefined, p_cover_url: form.cover_url || undefined, p_author_ids: form.author_ids,
    })
    if (error) throw error
  }, onSuccess: () => { setMessage('বই সংরক্ষণ হয়েছে।'); setEditing(null); setForm(emptyForm); void client.invalidateQueries({ queryKey: ['admin-books'] }); void client.invalidateQueries({ queryKey: ['catalog-books'] }) }, onError: (error) => setMessage(error.message) })

  function editBook(book: Book) {
    setEditing(book)
    setForm({ title: book.title, original_title: book.original_title ?? '', category_id: book.category_id ?? '', publisher_id: book.publisher_id ?? '', language_id: book.language_id ?? '', edition: book.edition ?? '', volume: book.volume ?? '', isbn: book.isbn ?? '', publication_year: book.publication_year?.toString() ?? '', description: book.description ?? '', cover_url: book.cover_url ?? '', author_ids: [] })
    setMessage('')
  }
  async function toggleArchive(book: Book) {
    const { error } = await supabase.from('books').update({ archived_at: book.archived_at ? null : new Date().toISOString() }).eq('id', book.id)
    if (error) setMessage(error.message)
    else { setMessage(book.archived_at ? 'বই পুনরায় চালু হয়েছে।' : 'বই আর্কাইভ হয়েছে।'); void client.invalidateQueries({ queryKey: ['admin-books'] }); void client.invalidateQueries({ queryKey: ['catalog-books'] }) }
  }
  function field(name: keyof FormValues, label: string, type = 'text') {
    return <label className="grid gap-1 text-sm text-ink-soft">{label}<input required={name === 'title'} type={type} value={form[name] as string} onChange={(e) => setForm({ ...form, [name]: e.target.value })} className="border border-line bg-paper px-3 py-2 text-ink" /></label>
  }

  return <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
    <h1 className="font-display text-3xl text-ink">বই ব্যবস্থাপনা</h1>
    <p className="mt-2 text-sm text-ink-soft">বই যোগ করুন, সম্পাদনা করুন অথবা আর্কাইভ ও পুনরায় চালু করুন।</p>
    {message && <p role="status" className="my-4 border border-line p-3 text-sm">{message}</p>}
    <section className="my-6 border border-line bg-paper p-5">
      <h2 className="font-display text-xl">{editing ? 'বই সম্পাদনা' : 'নতুন বই'}</h2>
      <form className="mt-4 grid gap-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); save.mutate() }}>
        {field('title', 'শিরোনাম *')}{field('original_title', 'মূল শিরোনাম')}{field('edition', 'সংস্করণ')}{field('volume', 'খণ্ড')}{field('isbn', 'ISBN')}{field('publication_year', 'প্রকাশের বছর', 'number')}{field('cover_url', 'কভার URL', 'url')}
        <label className="grid gap-1 text-sm text-ink-soft">লেখক<select multiple value={form.author_ids} onChange={(e) => setForm({ ...form, author_ids: Array.from(e.target.selectedOptions, (o) => o.value) })} className="min-h-24 border border-line bg-paper p-2 text-ink">{(authors.data ?? []).map((a: Author) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
        <label className="grid gap-1 text-sm text-ink-soft sm:col-span-2">বিবরণ<textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="min-h-24 border border-line bg-paper p-3 text-ink" /></label>
        <div className="flex gap-2 sm:col-span-2"><button disabled={save.isPending} className="bg-teal-deep px-4 py-2 text-paper">{save.isPending ? 'সংরক্ষণ হচ্ছে…' : 'সংরক্ষণ'}</button><button type="button" onClick={() => { setEditing(null); setForm(emptyForm) }} className="border border-line px-4 py-2">ফর্ম পরিষ্কার</button></div>
      </form>
    </section>
    {books.isLoading ? <p>বই লোড হচ্ছে…</p> : books.isError ? <p role="alert">বই আনা যায়নি।</p> : <div className="grid gap-3">{books.data?.map((book) => <article key={book.id} className="flex gap-4 border border-line p-3"><div className="w-20 shrink-0"><BookCover title={book.title} coverUrl={book.cover_url} /></div><div className="min-w-0 flex-1"><p className="font-display text-lg">{book.title} {book.archived_at && <span className="text-xs text-ink-soft">(আর্কাইভ করা)</span>}</p><div className="mt-3 flex gap-2"><button onClick={() => editBook(book)} className="border border-line px-3 py-1 text-sm">সম্পাদনা</button><button onClick={() => void toggleArchive(book)} className="border border-line px-3 py-1 text-sm">{book.archived_at ? 'পুনরায় চালু' : 'আর্কাইভ'}</button></div></div></article>)}</div>}
  </main>
}

