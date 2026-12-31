import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Search } from 'lucide-react'
import { supabase } from '@/lib/supabase'

type LookupKind = 'category' | 'author' | 'publisher' | 'language'

type LookupRow = {
  id: string
  name: string
  extra: string | null
  is_active?: boolean
  bookCount: number
}

const TABS: {
  key: LookupKind
  label: string
  extraLabel: string
  extraPlaceholder: string
  canDeactivate: boolean
}[] = [
  { key: 'category', label: 'বিষয়', extraLabel: 'বিবরণ (ঐচ্ছিক)', extraPlaceholder: 'সংক্ষিপ্ত বিবরণ', canDeactivate: true },
  { key: 'author', label: 'লেখক', extraLabel: 'মূল নাম (ঐচ্ছিক)', extraPlaceholder: 'আরবি/ইংরেজি নাম', canDeactivate: false },
  { key: 'publisher', label: 'প্রকাশনী', extraLabel: 'ওয়েবসাইট (ঐচ্ছিক)', extraPlaceholder: 'https://example.com', canDeactivate: false },
  { key: 'language', label: 'ভাষা', extraLabel: 'কোড (ঐচ্ছিক)', extraPlaceholder: 'bn, en, ar', canDeactivate: true },
]

function friendlyError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : ''
  if (code === '23505') return 'এই নামটি ইতিমধ্যে তালিকায় রয়েছে।'
  if (code === '23503') return 'এই তথ্যটি বইয়ে ব্যবহৃত হচ্ছে, তাই সরাসরি মুছে ফেলা যাবে না।'
  return 'কাজটি সম্পন্ন করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।'
}

export function LookupSettingsPage() {
  const client = useQueryClient()
  const [kind, setKind] = useState<LookupKind>('category')
  const [search, setSearch] = useState('')
  const [newName, setNewName] = useState('')
  const [newExtra, setNewExtra] = useState('')

  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [editExtra, setEditExtra] = useState('')

  const [mergeSource, setMergeSource] = useState<LookupRow | null>(null)
  const [mergeTargetId, setMergeTargetId] = useState('')

  const [message, setMessage] = useState('')
  const [errorMsg, setErrorMsg] = useState('')

  const activeTab = TABS.find((t) => t.key === kind) ?? TABS[0]

  const rowsQuery = useQuery({
    queryKey: ['admin-lookup-settings', kind],
    queryFn: async (): Promise<LookupRow[]> => {
      if (kind === 'category') {
        const [itemsRes, booksRes] = await Promise.all([
          supabase.from('categories').select('*').order('display_order').order('name'),
          supabase.from('books').select('category_id'),
        ])
        if (itemsRes.error) throw itemsRes.error
        if (booksRes.error) throw booksRes.error
        const counts = new Map<string, number>()
        for (const b of booksRes.data ?? []) {
          if (b.category_id) counts.set(b.category_id, (counts.get(b.category_id) ?? 0) + 1)
        }
        return (itemsRes.data ?? []).map((item) => ({
          id: item.id,
          name: item.name,
          extra: item.description,
          is_active: item.is_active,
          bookCount: counts.get(item.id) ?? 0,
        }))
      }

      if (kind === 'author') {
        const [itemsRes, linksRes] = await Promise.all([
          supabase.from('authors').select('*').order('name'),
          supabase.from('book_authors').select('author_id'),
        ])
        if (itemsRes.error) throw itemsRes.error
        if (linksRes.error) throw linksRes.error
        const counts = new Map<string, number>()
        for (const l of linksRes.data ?? []) {
          counts.set(l.author_id, (counts.get(l.author_id) ?? 0) + 1)
        }
        return (itemsRes.data ?? []).map((item) => ({
          id: item.id,
          name: item.name,
          extra: item.original_name,
          bookCount: counts.get(item.id) ?? 0,
        }))
      }

      if (kind === 'publisher') {
        const [itemsRes, booksRes] = await Promise.all([
          supabase.from('publishers').select('*').order('name'),
          supabase.from('books').select('publisher_id'),
        ])
        if (itemsRes.error) throw itemsRes.error
        if (booksRes.error) throw booksRes.error
        const counts = new Map<string, number>()
        for (const b of booksRes.data ?? []) {
          if (b.publisher_id) counts.set(b.publisher_id, (counts.get(b.publisher_id) ?? 0) + 1)
        }
        return (itemsRes.data ?? []).map((item) => ({
          id: item.id,
          name: item.name,
          extra: item.website,
          bookCount: counts.get(item.id) ?? 0,
        }))
      }

      const [itemsRes, booksRes] = await Promise.all([
        supabase.from('languages').select('*').order('name'),
        supabase.from('books').select('language_id'),
      ])
      if (itemsRes.error) throw itemsRes.error
      if (booksRes.error) throw booksRes.error
      const counts = new Map<string, number>()
      for (const b of booksRes.data ?? []) {
        if (b.language_id) counts.set(b.language_id, (counts.get(b.language_id) ?? 0) + 1)
      }
      return (itemsRes.data ?? []).map((item) => ({
        id: item.id,
        name: item.name,
        extra: item.code,
        is_active: item.is_active,
        bookCount: counts.get(item.id) ?? 0,
      }))
    },
  })

  function invalidateAll() {
    void client.invalidateQueries({ queryKey: ['admin-lookup-settings'] })
    void client.invalidateQueries({ queryKey: ['admin-categories'] })
    void client.invalidateQueries({ queryKey: ['public-categories'] })
    void client.invalidateQueries({ queryKey: ['admin-authors'] })
    void client.invalidateQueries({ queryKey: ['admin-publishers'] })
    void client.invalidateQueries({ queryKey: ['admin-languages'] })
    void client.invalidateQueries({ queryKey: ['admin-books-list'] })
    void client.invalidateQueries({ queryKey: ['catalog-books'] })
    void client.invalidateQueries({ queryKey: ['public-book'] })
    void client.invalidateQueries({ queryKey: ['home-new-arrivals'] })
  }

  const addMutation = useMutation({
    mutationFn: async () => {
      const name = newName.trim()
      const extra = newExtra.trim() || null
      if (!name) throw new Error('নাম লেখা বাধ্যতামূলক।')

      if (kind === 'category') {
        const { error } = await supabase.from('categories').insert({ name, description: extra })
        if (error) throw error
      } else if (kind === 'author') {
        const { error } = await supabase.from('authors').insert({ name, original_name: extra })
        if (error) throw error
      } else if (kind === 'publisher') {
        const { error } = await supabase.from('publishers').insert({ name, website: extra })
        if (error) throw error
      } else {
        const { error } = await supabase.from('languages').insert({ name, code: extra })
        if (error) throw error
      }
    },
    onSuccess: () => {
      setErrorMsg('')
      setMessage(`নতুন ${activeTab.label} যুক্ত হয়েছে।`)
      setNewName('')
      setNewExtra('')
      invalidateAll()
    },
    onError: (err) => {
      setMessage('')
      setErrorMsg(friendlyError(err))
    },
  })

  const renameMutation = useMutation({
    mutationFn: async () => {
      if (!editingId) return
      const name = editName.trim()
      const extra = editExtra.trim() || null
      if (!name) throw new Error('নাম লেখা বাধ্যতামূলক।')

      if (kind === 'category') {
        const { error } = await supabase.from('categories').update({ name, description: extra }).eq('id', editingId)
        if (error) throw error
      } else if (kind === 'author') {
        const { error } = await supabase.from('authors').update({ name, original_name: extra }).eq('id', editingId)
        if (error) throw error
      } else if (kind === 'publisher') {
        const { error } = await supabase.from('publishers').update({ name, website: extra }).eq('id', editingId)
        if (error) throw error
      } else {
        const { error } = await supabase.from('languages').update({ name, code: extra }).eq('id', editingId)
        if (error) throw error
      }
    },
    onSuccess: () => {
      setErrorMsg('')
      setMessage(`${activeTab.label} হালনাগাদ হয়েছে।`)
      setEditingId(null)
      invalidateAll()
    },
    onError: (err) => {
      setMessage('')
      setErrorMsg(friendlyError(err))
    },
  })

  const toggleActiveMutation = useMutation({
    mutationFn: async (row: LookupRow) => {
      const next = !row.is_active
      if (kind === 'category') {
        const { error } = await supabase.from('categories').update({ is_active: next }).eq('id', row.id)
        if (error) throw error
      } else if (kind === 'language') {
        const { error } = await supabase.from('languages').update({ is_active: next }).eq('id', row.id)
        if (error) throw error
      }
    },
    onSuccess: () => {
      setErrorMsg('')
      setMessage('অবস্থা পরিবর্তন হয়েছে।')
      invalidateAll()
    },
    onError: (err) => {
      setMessage('')
      setErrorMsg(friendlyError(err))
    },
  })

  const deleteMutation = useMutation({
    mutationFn: async (row: LookupRow) => {
      if (row.bookCount > 0) {
        throw new Error('ব্যবহৃত তথ্য সরাসরি মুছে ফেলা যাবে না।')
      }
      if (kind === 'category') {
        const { error } = await supabase.from('categories').delete().eq('id', row.id)
        if (error) throw error
      } else if (kind === 'author') {
        const { error } = await supabase.from('authors').delete().eq('id', row.id)
        if (error) throw error
      } else if (kind === 'publisher') {
        const { error } = await supabase.from('publishers').delete().eq('id', row.id)
        if (error) throw error
      } else {
        const { error } = await supabase.from('languages').delete().eq('id', row.id)
        if (error) throw error
      }
    },
    onSuccess: () => {
      setErrorMsg('')
      setMessage(`${activeTab.label} মুছে ফেলা হয়েছে।`)
      invalidateAll()
    },
    onError: (err) => {
      setMessage('')
      setErrorMsg(friendlyError(err))
    },
  })

  const mergeMutation = useMutation({
    mutationFn: async () => {
      if (!mergeSource || !mergeTargetId) {
        throw new Error('গন্তব্য নির্বাচন করুন।')
      }
      const { error } = await supabase.rpc('merge_lookup_items', {
        p_kind: kind,
        p_source_id: mergeSource.id,
        p_target_id: mergeTargetId,
      })
      if (error) throw error
    },
    onSuccess: () => {
      setErrorMsg('')
      setMessage('বইগুলো স্থানান্তর করে পুরোনো তথ্যটি মুছে ফেলা হয়েছে।')
      setMergeSource(null)
      setMergeTargetId('')
      invalidateAll()
    },
    onError: (err) => {
      setMessage('')
      setErrorMsg(friendlyError(err))
    },
  })

  const filteredRows = useMemo(() => {
    const term = search.trim().toLowerCase()
    const list = rowsQuery.data ?? []
    if (!term) return list
    return list.filter(
      (r) =>
        r.name.toLowerCase().includes(term) ||
        (r.extra?.toLowerCase().includes(term) ?? false),
    )
  }, [rowsQuery.data, search])

  const mergeTargets = useMemo(
    () => (rowsQuery.data ?? []).filter((r) => r.id !== mergeSource?.id),
    [rowsQuery.data, mergeSource],
  )

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <h1 className="font-display text-3xl text-ink">তালিকা সেটিংস</h1>
      <p className="mt-1 font-body text-base text-ink-soft">
        বিষয়, লেখক, প্রকাশনী ও ভাষা পরিচালনা করুন। বইয়ে ব্যবহৃত কোনো তথ্য সরাসরি মুছে ফেলা যাবে না।
      </p>

      <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label="তালিকার ধরন">
        {TABS.map((tab) => {
          const selected = tab.key === kind
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => {
                setKind(tab.key)
                setSearch('')
                setEditingId(null)
                setMergeSource(null)
                setMessage('')
                setErrorMsg('')
              }}
              className={[
                'min-h-11 rounded-sm border px-4 py-2 font-body text-sm font-medium transition-colors',
                selected
                  ? 'border-teal bg-teal text-paper'
                  : 'border-line bg-paper text-ink-soft hover:border-teal hover:text-teal',
              ].join(' ')}
            >
              {tab.label}
            </button>
          )
        })}
      </div>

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

      {/* Add form */}
      <form
        className="mt-6 grid gap-3 border border-line bg-paper p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
        onSubmit={(e) => {
          e.preventDefault()
          addMutation.mutate()
        }}
      >
        <label className="grid gap-1 font-body text-sm text-ink-soft">
          নতুন {activeTab.label}-এর নাম *
          <input
            type="text"
            required
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className="min-h-11 rounded-sm border border-line bg-paper px-3 py-2 text-base text-ink focus:border-teal focus:outline-none"
          />
        </label>
        <label className="grid gap-1 font-body text-sm text-ink-soft">
          {activeTab.extraLabel}
          <input
            type={kind === 'publisher' ? 'url' : 'text'}
            value={newExtra}
            onChange={(e) => setNewExtra(e.target.value)}
            placeholder={activeTab.extraPlaceholder}
            className="min-h-11 rounded-sm border border-line bg-paper px-3 py-2 text-base text-ink focus:border-teal focus:outline-none"
          />
        </label>
        <button
          type="submit"
          disabled={addMutation.isPending}
          className="min-h-11 rounded-sm bg-teal px-5 py-2 font-body text-sm font-medium text-paper hover:bg-teal-deep disabled:opacity-60"
        >
          {addMutation.isPending ? 'যোগ হচ্ছে…' : '+ যোগ করুন'}
        </button>
      </form>

      {/* Merge panel */}
      {mergeSource && (
        <section
          role="alertdialog"
          aria-labelledby="merge-title"
          className="mt-5 border border-gold/60 bg-gold/10 p-4"
        >
          <h2 id="merge-title" className="font-display text-lg text-ink">
            বই স্থানান্তর ও একত্রিত করুন
          </h2>
          <p className="mt-1 font-body text-sm text-ink-soft">
            “{mergeSource.name}” বর্তমানে {mergeSource.bookCount}টি বইয়ে ব্যবহৃত হচ্ছে। মুছতে চাইলে সব বই নিচের নির্বাচিত {activeTab.label}-এ স্থানান্তর করুন:
          </p>
          <div className="mt-3 flex flex-wrap items-end gap-2">
            <select
              aria-label="গন্তব্য নির্বাচন করুন"
              value={mergeTargetId}
              onChange={(e) => setMergeTargetId(e.target.value)}
              className="min-h-11 min-w-[220px] rounded-sm border border-line bg-paper px-3 py-2 font-body text-sm text-ink"
            >
              <option value="">গন্তব্য নির্বাচন করুন</option>
              {mergeTargets.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.bookCount}টি বই)
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={!mergeTargetId || mergeMutation.isPending}
              onClick={() => mergeMutation.mutate()}
              className="min-h-11 rounded-sm bg-maroon px-4 py-2 font-body text-sm font-medium text-paper disabled:opacity-60"
            >
              {mergeMutation.isPending ? 'স্থানান্তর হচ্ছে…' : 'স্থানান্তর ও মুছুন'}
            </button>
            <button
              type="button"
              onClick={() => {
                setMergeSource(null)
                setMergeTargetId('')
              }}
              className="min-h-11 rounded-sm border border-line bg-paper px-4 py-2 font-body text-sm text-ink-soft"
            >
              বাতিল
            </button>
          </div>
        </section>
      )}

      {/* Search */}
      <div className="relative mt-6">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-soft"
          aria-hidden="true"
        />
        <input
          type="search"
          aria-label={`${activeTab.label} খুঁজুন`}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={`${activeTab.label} খুঁজুন…`}
          className="min-h-11 w-full rounded-sm border border-line bg-paper py-2 pl-9 pr-3 font-body text-base text-ink focus:border-teal focus:outline-none"
        />
      </div>

      {/* List */}
      {rowsQuery.isLoading ? (
        <p role="status" className="mt-5 font-body text-base text-ink-soft">
          তালিকা লোড হচ্ছে…
        </p>
      ) : rowsQuery.isError ? (
        <p role="alert" className="mt-5 font-body text-base text-maroon">
          তালিকা আনা যায়নি। অনুগ্রহ করে পরে আবার চেষ্টা করুন।
        </p>
      ) : filteredRows.length === 0 ? (
        <p className="mt-5 border border-line bg-paper-dim/30 p-6 text-center font-body text-base text-ink-soft">
          কোনো {activeTab.label} পাওয়া যায়নি।
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-line border border-line bg-paper">
          {filteredRows.map((row) => {
            const isEditing = editingId === row.id
            return (
              <li key={row.id} className="p-4">
                {isEditing ? (
                  <form
                    className="flex flex-wrap items-end gap-2"
                    onSubmit={(e) => {
                      e.preventDefault()
                      renameMutation.mutate()
                    }}
                  >
                    <input
                      type="text"
                      required
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="min-h-11 min-w-[200px] flex-1 rounded-sm border border-line bg-paper px-3 py-2 text-base text-ink"
                    />
                    <input
                      type={kind === 'publisher' ? 'url' : 'text'}
                      value={editExtra}
                      onChange={(e) => setEditExtra(e.target.value)}
                      placeholder={activeTab.extraPlaceholder}
                      className="min-h-11 min-w-[180px] flex-1 rounded-sm border border-line bg-paper px-3 py-2 text-base text-ink"
                    />
                    <button
                      type="submit"
                      disabled={renameMutation.isPending}
                      className="min-h-11 rounded-sm bg-teal px-4 py-2 font-body text-sm font-medium text-paper"
                    >
                      সংরক্ষণ
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="min-h-11 rounded-sm border border-line px-3 py-2 font-body text-sm text-ink-soft"
                    >
                      বাতিল
                    </button>
                  </form>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-body text-base font-medium text-ink">
                          {row.name}
                        </span>
                        <span className="rounded-sm bg-paper-dim px-2 py-0.5 font-body text-xs text-ink-soft">
                          {row.bookCount}টি বই
                        </span>
                        {activeTab.canDeactivate && !row.is_active && (
                          <span className="rounded-sm bg-maroon/10 px-2 py-0.5 font-body text-xs text-maroon">
                            নিষ্ক্রিয়
                          </span>
                        )}
                      </div>
                      {row.extra && (
                        <p className="mt-0.5 font-body text-xs text-ink-soft">{row.extra}</p>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(row.id)
                          setEditName(row.name)
                          setEditExtra(row.extra ?? '')
                          setMergeSource(null)
                        }}
                        className="min-h-11 rounded-sm border border-line px-3 py-1.5 font-body text-sm text-ink hover:border-teal hover:text-teal"
                      >
                        সম্পাদনা
                      </button>

                      {activeTab.canDeactivate && (
                        <button
                          type="button"
                          disabled={toggleActiveMutation.isPending}
                          onClick={() => toggleActiveMutation.mutate(row)}
                          className="min-h-11 rounded-sm border border-line px-3 py-1.5 font-body text-sm text-ink-soft hover:border-gold hover:text-ink"
                        >
                          {row.is_active ? 'নিষ্ক্রিয় করুন' : 'সক্রিয় করুন'}
                        </button>
                      )}

                      {row.bookCount > 0 ? (
                        <button
                          type="button"
                          onClick={() => {
                            setMergeSource(row)
                            setMergeTargetId('')
                            setEditingId(null)
                          }}
                          className="min-h-11 rounded-sm border border-gold/60 px-3 py-1.5 font-body text-sm text-ink hover:bg-gold/10"
                        >
                          স্থানান্তর / একত্রিত
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={deleteMutation.isPending}
                          onClick={() => deleteMutation.mutate(row)}
                          className="min-h-11 rounded-sm border border-line px-3 py-1.5 font-body text-sm text-maroon hover:border-maroon"
                        >
                          মুছুন
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
