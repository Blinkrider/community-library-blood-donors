import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/features/auth/useAuth'

export function NoticeManagementPage() {
  const cache = useQueryClient()
  const { member } = useAuth()
  const [editingId, setEditingId] = useState<string | null>(null)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [published, setPublished] = useState(false)
  const [message, setMessage] = useState('')
  const notices = useQuery({ queryKey: ['admin-notices'], queryFn: async () => {
    const { data, error } = await supabase.from('notices').select('*').order('posted_at', { ascending: false })
    if (error) throw error
    return data
  } })
  const save = useMutation({ mutationFn: async () => {
    const payload = { title: title.trim(), body: body.trim(), published, created_by: member?.id ?? null }
    const result = editingId ? await supabase.from('notices').update(payload).eq('id', editingId) : await supabase.from('notices').insert(payload)
    if (result.error) throw result.error
  }, onSuccess: () => { setMessage('নোটিশ সংরক্ষণ হয়েছে।'); setEditingId(null); setTitle(''); setBody(''); setPublished(false); void cache.invalidateQueries({ queryKey: ['admin-notices'] }); void cache.invalidateQueries({ queryKey: ['public-notices'] }) }, onError: (error) => setMessage(error.message) })
  function edit(row: NonNullable<typeof notices.data>[number]) { setEditingId(row.id); setTitle(row.title); setBody(row.body); setPublished(row.published); setMessage('') }
  return <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6"><h1 className="font-display text-3xl text-ink">নোটিশ ব্যবস্থাপনা</h1>{message && <p role="status" className="mt-4 border border-line p-3 text-sm">{message}</p>}<form onSubmit={(e) => { e.preventDefault(); save.mutate() }} className="mt-5 grid gap-3 border border-line bg-paper p-5"><label className="grid gap-1 text-sm">শিরোনাম<input required value={title} onChange={(e) => setTitle(e.target.value)} className="border border-line bg-paper px-3 py-2"/></label><label className="grid gap-1 text-sm">বিস্তারিত<textarea required value={body} onChange={(e) => setBody(e.target.value)} className="min-h-28 border border-line bg-paper p-3"/></label><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)}/> এখনই প্রকাশ করুন</label><div className="flex gap-2"><button disabled={save.isPending} className="bg-teal-deep px-4 py-2 text-paper">{editingId ? 'পরিবর্তন সংরক্ষণ' : 'নোটিশ যোগ করুন'}</button>{editingId && <button type="button" onClick={() => { setEditingId(null); setTitle(''); setBody(''); setPublished(false) }} className="border border-line px-4 py-2">বাতিল</button>}</div></form>{notices.isLoading ? <p className="mt-5" role="status">নোটিশ লোড হচ্ছে…</p> : notices.isError ? <p className="mt-5" role="alert">নোটিশ আনা যায়নি।</p> : <div className="mt-5 grid gap-3">{notices.data?.map((row) => <article key={row.id} className="border border-line bg-paper p-4"><div className="flex items-start justify-between gap-3"><div><h2 className="font-display text-lg">{row.title}</h2><p className="mt-1 text-sm text-ink-soft">{row.published ? 'প্রকাশিত' : 'খসড়া'} · {new Date(row.posted_at).toLocaleDateString('bn-BD')}</p></div><button onClick={() => edit(row)} className="border border-line px-3 py-1 text-sm">সম্পাদনা</button></div><p className="mt-3 line-clamp-3 whitespace-pre-wrap text-sm text-ink-soft">{row.body}</p></article>)}</div>}</main>
}
