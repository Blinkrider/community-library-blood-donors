import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { Button, Input } from '@/components/ui'
import { useAuth } from '@/features/auth/useAuth'
import { supabase } from '@/lib/supabase'
import type { Database } from '@/types/database'

type Notice = Database['public']['Tables']['notices']['Row']

export function NoticeManagementPage() {
  const cache = useQueryClient()
  const { member } = useAuth()
  const [searchParams] = useSearchParams()
  const publishedOnly = searchParams.get('published') === '1'
  const [editingId, setEditingId] = useState<string | null>(null)
  const [wasPublished, setWasPublished] = useState(false)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [published, setPublished] = useState(false)
  const [message, setMessage] = useState('')
  const [messageError, setMessageError] = useState(false)

  const notices = useQuery({
    queryKey: ['admin-notices'],
    queryFn: async () => {
      const { data, error } = await supabase.from('notices').select('*').order('posted_at', { ascending: false })
      if (error) throw error
      return data ?? []
    },
  })
  const visibleNotices = publishedOnly ? notices.data?.filter((notice) => notice.published) : notices.data
  const save = useMutation({
    mutationFn: async () => {
      const values = { title: title.trim(), body: body.trim(), published }
      if (editingId) {
        const updateValues = {
          ...values,
          ...(!wasPublished && published ? { posted_at: new Date().toISOString() } : {}),
        }
        const { error } = await supabase.from('notices').update(updateValues).eq('id', editingId)
        if (error) throw error
      } else {
        const { error } = await supabase.from('notices').insert({
          ...values,
          created_by: member?.id ?? null,
          ...(published ? { posted_at: new Date().toISOString() } : {}),
        })
        if (error) throw error
      }
    },
    onSuccess: () => {
      setMessage('নোটিশ সংরক্ষণ হয়েছে।')
      setMessageError(false)
      resetForm()
      void cache.invalidateQueries({ queryKey: ['admin-notices'] })
      void cache.invalidateQueries({ queryKey: ['public-notices'] })
      void cache.invalidateQueries({ queryKey: ['home-recent-notices'] })
      void cache.invalidateQueries({ queryKey: ['admin-dashboard-overview'] })
    },
    onError: () => {
      setMessage('নোটিশ সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।')
      setMessageError(true)
    },
  })

  function resetForm() {
    setEditingId(null)
    setWasPublished(false)
    setTitle('')
    setBody('')
    setPublished(false)
  }

  function edit(row: Notice) {
    setEditingId(row.id)
    setWasPublished(row.published)
    setTitle(row.title)
    setBody(row.body)
    setPublished(row.published)
    setMessage('')
    setMessageError(false)
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="font-display text-3xl text-ink">নোটিশ ব্যবস্থাপনা</h1>
      {message && <p role={messageError ? 'alert' : 'status'} className={`mt-4 border p-3 font-body text-base ${messageError ? 'border-maroon/40 bg-maroon/10 text-maroon' : 'border-teal/40 bg-teal/5 text-teal'}`}>{message}</p>}
      <form onSubmit={(event) => { event.preventDefault(); save.mutate() }} className="mt-5 grid gap-4 border border-line bg-paper p-4 sm:p-5">
        <label className="grid gap-1 font-body text-base text-ink-soft">শিরোনাম
          <Input required value={title} onChange={(event) => setTitle(event.target.value)} />
        </label>
        <label className="grid gap-1 font-body text-base text-ink-soft">বিস্তারিত
          <textarea required value={body} onChange={(event) => setBody(event.target.value)} className="min-h-32 rounded-sm border border-line bg-paper p-3 font-body text-base text-ink focus:border-teal focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal" />
        </label>
        <label className="flex min-h-11 items-center gap-3 font-body text-base text-ink-soft">
          <input type="checkbox" checked={published} onChange={(event) => setPublished(event.target.checked)} className="size-5 accent-teal" /> এখনই প্রকাশ করুন
        </label>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={save.isPending}>{save.isPending ? 'সংরক্ষণ হচ্ছে…' : editingId ? 'পরিবর্তন সংরক্ষণ' : 'নোটিশ যোগ করুন'}</Button>
          {editingId && <Button type="button" variant="secondary" onClick={resetForm}>বাতিল</Button>}
        </div>
      </form>

      <section className="mt-8" aria-labelledby="notices-admin-list-title">
        <h2 id="notices-admin-list-title" className="font-display text-2xl text-ink">নোটিশের তালিকা</h2>
        {notices.isLoading ? <p className="mt-4 font-body text-base text-ink-soft" role="status">নোটিশ লোড হচ্ছে…</p> : notices.isError ? <p className="mt-4 font-body text-base text-maroon" role="alert">নোটিশ আনা যায়নি। পরে আবার চেষ্টা করুন।</p> : !visibleNotices?.length ? <p className="mt-4 border border-line p-5 font-body text-base text-ink-soft">{publishedOnly ? 'এখন কোনো প্রকাশিত নোটিশ নেই।' : 'এখন কোনো নোটিশ নেই।'}</p> : <div className="mt-4 grid gap-3">{visibleNotices.map((row) => <article key={row.id} className="border border-line bg-paper p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-display text-lg text-ink">{row.title}</h3><p className="mt-1 font-body text-sm text-ink-soft">{row.published ? 'প্রকাশিত' : 'খসড়া'} · {new Date(row.posted_at).toLocaleDateString('bn-BD')}</p></div><Button type="button" variant="secondary" onClick={() => edit(row)}>সম্পাদনা</Button></div><p className="mt-3 line-clamp-3 whitespace-pre-wrap font-body text-base text-ink-soft">{row.body}</p></article>)}</div>}
      </section>
    </div>
  )
}
