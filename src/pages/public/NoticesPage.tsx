import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'

export function NoticesPage() {
  const notices = useQuery({ queryKey: ['public-notices'], queryFn: async () => {
    const { data, error } = await supabase.from('notices').select('id,title,body,posted_at').eq('published', true).order('posted_at', { ascending: false })
    if (error) throw error
    return data
  } })
  return <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
    <h1 className="font-display text-3xl text-ink">নোটিশ বোর্ড</h1><p className="mt-2 text-sm text-ink-soft">কেন্দ্র ও লাইব্রেরির প্রকাশিত ঘোষণা।</p>
    {notices.isLoading ? <p className="mt-6" role="status">নোটিশ লোড হচ্ছে…</p> : notices.isError ? <p role="alert" className="mt-6 text-maroon">নোটিশ আনা যায়নি। পরে আবার চেষ্টা করুন।</p> : !notices.data?.length ? <p className="mt-6 border border-line p-5 text-ink-soft">এখন কোনো প্রকাশিত নোটিশ নেই।</p> : <div className="mt-6 space-y-4">{notices.data.map((notice) => <article key={notice.id} className="border border-line bg-paper p-5"><p className="text-xs text-ink-soft">{new Date(notice.posted_at).toLocaleDateString('bn-BD', { dateStyle: 'long' })}</p><h2 className="mt-2 font-display text-xl text-ink">{notice.title}</h2><p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-ink-soft">{notice.body}</p></article>)}</div>}
  </main>
}
