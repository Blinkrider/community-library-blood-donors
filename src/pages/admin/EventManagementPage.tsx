import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/features/auth/useAuth'
import { supabase } from '@/lib/supabase'
import type { Database } from '@/types/database'

type EventRow = Database['public']['Tables']['dawah_events']['Row']

type EventFormState = {
  title: string
  speaker: string
  event_date: string
  event_time: string
  location: string
  description: string
  published: boolean
}

const emptyForm: EventFormState = {
  title: '',
  speaker: '',
  event_date: '',
  event_time: '',
  location: 'IUDGC সেন্টার, কুমিল্লা',
  description: '',
  published: true,
}

export function EventManagementPage() {
  const client = useQueryClient()
  const { member: currentAdmin } = useAuth()
  const [editing, setEditing] = useState<EventRow | null>(null)
  const [form, setForm] = useState<EventFormState>(emptyForm)
  const [message, setMessage] = useState('')
  const [errorMsg, setErrorMsg] = useState('')

  const eventsQuery = useQuery({
    queryKey: ['admin-dawah-events'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('dawah_events')
        .select('*')
        .order('event_date', { ascending: true })
      if (error) throw error
      return data ?? []
    },
  })

  const saveMutation = useMutation({
    mutationFn: async () => {
      const title = form.title.trim()
      const location = form.location.trim()
      if (!title) throw new Error('অনুষ্ঠানের শিরোনাম লেখা বাধ্যতামূলক।')
      if (!form.event_date) throw new Error('তারিখ নির্বাচন করা বাধ্যতামূলক।')
      if (!location) throw new Error('স্থান লেখা বাধ্যতামূলক।')

      if (editing) {
        const { error } = await supabase
          .from('dawah_events')
          .update({
            title,
            speaker: form.speaker.trim() || null,
            event_date: form.event_date,
            event_time: form.event_time.trim() || null,
            location,
            description: form.description.trim() || null,
            published: form.published,
          })
          .eq('id', editing.id)
        if (error) throw error
      } else {
        const { error } = await supabase.from('dawah_events').insert({
          title,
          speaker: form.speaker.trim() || null,
          event_date: form.event_date,
          event_time: form.event_time.trim() || null,
          location,
          description: form.description.trim() || null,
          published: form.published,
          created_by: currentAdmin?.id ?? null,
        })
        if (error) throw error
      }
    },
    onSuccess: () => {
      setErrorMsg('')
      setMessage(editing ? 'দারস/অনুষ্ঠান হালনাগাদ হয়েছে।' : 'নতুন দারস/অনুষ্ঠান যুক্ত হয়েছে।')
      setEditing(null)
      setForm(emptyForm)
      void client.invalidateQueries({ queryKey: ['admin-dawah-events'] })
      void client.invalidateQueries({ queryKey: ['home-dawah-events'] })
    },
    onError: (err) => {
      setMessage('')
      setErrorMsg(err instanceof Error ? err.message : 'সংরক্ষণ করা যায়নি।')
    },
  })

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('dawah_events').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => {
      setErrorMsg('')
      setMessage('দারস/অনুষ্ঠান মুছে ফেলা হয়েছে।')
      void client.invalidateQueries({ queryKey: ['admin-dawah-events'] })
      void client.invalidateQueries({ queryKey: ['home-dawah-events'] })
    },
    onError: () => {
      setMessage('')
      setErrorMsg('মুছে ফেলা যায়নি।')
    },
  })

  function startEdit(row: EventRow) {
    setEditing(row)
    setForm({
      title: row.title,
      speaker: row.speaker ?? '',
      event_date: row.event_date,
      event_time: row.event_time ?? '',
      location: row.location,
      description: row.description ?? '',
      published: row.published,
    })
    setMessage('')
    setErrorMsg('')
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <h1 className="font-display text-3xl text-ink">দারস ও অনুষ্ঠান ব্যবস্থাপনা</h1>
      <p className="mt-1 font-body text-base text-ink-soft">
        কেন্দ্রের আসন্ন দারস, সেমিনার ও অনুষ্ঠানের সময়সূচি যুক্ত ও পরিচালনা করুন।
      </p>

      {message && (
        <p role="status" className="mt-4 border border-teal/40 bg-teal/5 p-3 font-body text-sm text-teal">
          {message}
        </p>
      )}
      {errorMsg && (
        <p role="alert" className="mt-4 border border-maroon/40 bg-maroon/10 p-3 font-body text-sm text-maroon">
          {errorMsg}
        </p>
      )}

      <form
        className="mt-6 grid gap-4 border border-line bg-paper p-5 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault()
          saveMutation.mutate()
        }}
      >
        <h2 className="font-display text-xl text-ink sm:col-span-2">
          {editing ? 'দারস/অনুষ্ঠান সম্পাদনা' : 'নতুন দারস/অনুষ্ঠান'}
        </h2>

        <label className="grid gap-1 font-body text-sm text-ink-soft">
          শিরোনাম *
          <input
            type="text"
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="যেমন: সাপ্তাহিক তাফসির দারস"
            className="min-h-11 rounded-sm border border-line bg-paper px-3 py-2 text-base text-ink focus:border-teal focus:outline-none"
          />
        </label>

        <label className="grid gap-1 font-body text-sm text-ink-soft">
          আলোচক / উস্তায
          <input
            type="text"
            value={form.speaker}
            onChange={(e) => setForm({ ...form, speaker: e.target.value })}
            placeholder="আলোচকের নাম"
            className="min-h-11 rounded-sm border border-line bg-paper px-3 py-2 text-base text-ink focus:border-teal focus:outline-none"
          />
        </label>

        <label className="grid gap-1 font-body text-sm text-ink-soft">
          তারিখ *
          <input
            type="date"
            required
            value={form.event_date}
            onChange={(e) => setForm({ ...form, event_date: e.target.value })}
            className="min-h-11 rounded-sm border border-line bg-paper px-3 py-2 text-base text-ink focus:border-teal focus:outline-none"
          />
        </label>

        <label className="grid gap-1 font-body text-sm text-ink-soft">
          সময়
          <input
            type="text"
            value={form.event_time}
            onChange={(e) => setForm({ ...form, event_time: e.target.value })}
            placeholder="যেমন: বাদ মাগরিব / বিকাল ৪:৩০"
            className="min-h-11 rounded-sm border border-line bg-paper px-3 py-2 text-base text-ink focus:border-teal focus:outline-none"
          />
        </label>

        <label className="grid gap-1 font-body text-sm text-ink-soft sm:col-span-2">
          স্থান *
          <input
            type="text"
            required
            value={form.location}
            onChange={(e) => setForm({ ...form, location: e.target.value })}
            className="min-h-11 rounded-sm border border-line bg-paper px-3 py-2 text-base text-ink focus:border-teal focus:outline-none"
          />
        </label>

        <label className="grid gap-1 font-body text-sm text-ink-soft sm:col-span-2">
          বিস্তারিত (ঐচ্ছিক)
          <textarea
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="min-h-20 rounded-sm border border-line bg-paper p-3 text-base text-ink focus:border-teal focus:outline-none"
          />
        </label>

        <label className="flex min-h-11 items-center gap-3 font-body text-sm text-ink sm:col-span-2">
          <input
            type="checkbox"
            checked={form.published}
            onChange={(e) => setForm({ ...form, published: e.target.checked })}
            className="size-4 accent-teal"
          />
          হোমপেজে প্রকাশ করুন
        </label>

        <div className="flex flex-wrap gap-2 sm:col-span-2">
          <button
            type="submit"
            disabled={saveMutation.isPending}
            className="min-h-11 rounded-sm bg-teal px-5 py-2 font-body text-sm font-medium text-paper hover:bg-teal-deep disabled:opacity-60"
          >
            {saveMutation.isPending ? 'সংরক্ষণ হচ্ছে…' : editing ? 'হালনাগাদ করুন' : 'সংরক্ষণ করুন'}
          </button>
          {editing && (
            <button
              type="button"
              onClick={() => {
                setEditing(null)
                setForm(emptyForm)
              }}
              className="min-h-11 rounded-sm border border-line px-4 py-2 font-body text-sm text-ink-soft"
            >
              বাতিল
            </button>
          )}
        </div>
      </form>

      <section className="mt-8">
        <h2 className="font-display text-2xl text-ink">তালিকা</h2>
        {eventsQuery.isLoading ? (
          <p role="status" className="mt-4 font-body text-base text-ink-soft">লোড হচ্ছে…</p>
        ) : eventsQuery.isError ? (
          <p role="alert" className="mt-4 font-body text-base text-maroon">তথ্য আনা যায়নি।</p>
        ) : (eventsQuery.data?.length ?? 0) === 0 ? (
          <p className="mt-4 border border-line bg-paper-dim/30 p-6 text-center font-body text-base text-ink-soft">
            এখনো কোনো দারস বা অনুষ্ঠান যোগ করা হয়নি।
          </p>
        ) : (
          <div className="mt-4 divide-y divide-line border border-line bg-paper">
            {(eventsQuery.data ?? []).map((ev) => (
              <article key={ev.id} className="flex flex-wrap items-center justify-between gap-4 p-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-lg text-ink">{ev.title}</h3>
                    <span
                      className={`rounded-sm px-2 py-0.5 font-body text-xs ${
                        ev.published ? 'bg-teal/10 text-teal' : 'bg-paper-dim text-ink-soft'
                      }`}
                    >
                      {ev.published ? 'প্রকাশিত' : 'খসড়া'}
                    </span>
                  </div>
                  <p className="mt-1 font-body text-sm text-ink-soft">
                    {new Date(ev.event_date).toLocaleDateString('bn-BD')}
                    {ev.event_time ? ` · ${ev.event_time}` : ''} · {ev.location}
                    {ev.speaker ? ` · ${ev.speaker}` : ''}
                  </p>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => startEdit(ev)}
                    className="min-h-11 rounded-sm border border-line px-3 py-1.5 font-body text-sm text-ink hover:border-teal hover:text-teal"
                  >
                    সম্পাদনা
                  </button>
                  <button
                    type="button"
                    disabled={deleteMutation.isPending}
                    onClick={() => deleteMutation.mutate(ev.id)}
                    className="min-h-11 rounded-sm border border-line px-3 py-1.5 font-body text-sm text-maroon hover:border-maroon"
                  >
                    মুছুন
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
