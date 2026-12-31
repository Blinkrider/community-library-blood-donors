import { useMemo, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Search, X } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import type { Database } from '@/types/database'

type Author = Database['public']['Tables']['authors']['Row']

type AuthorMultiSelectProps = {
  authors: Author[]
  selectedIds: string[]
  disabled?: boolean
  onChange: (nextIds: string[]) => void
}

export function AuthorMultiSelect({
  authors,
  selectedIds,
  disabled = false,
  onChange,
}: AuthorMultiSelectProps) {
  const client = useQueryClient()
  const [search, setSearch] = useState('')
  const [showAdd, setShowAdd] = useState(false)
  const [newName, setNewName] = useState('')
  const [newOriginalName, setNewOriginalName] = useState('')
  const [addError, setAddError] = useState('')

  const selectedAuthors = useMemo(() => {
    const byId = new Map(authors.map((a) => [a.id, a]))
    return selectedIds
      .map((id) => byId.get(id))
      .filter((a): a is Author => Boolean(a))
  }, [authors, selectedIds])

  const filteredAuthors = useMemo(() => {
    const term = search.trim().toLowerCase()
    if (!term) return authors
    return authors.filter(
      (a) =>
        a.name.toLowerCase().includes(term) ||
        (a.original_name?.toLowerCase().includes(term) ?? false),
    )
  }, [authors, search])

  const addAuthor = useMutation({
    mutationFn: async () => {
      const trimmed = newName.trim()
      if (!trimmed) {
        throw new Error('লেখকের নাম লেখা বাধ্যতামূলক।')
      }
      const { data, error } = await supabase
        .from('authors')
        .insert({
          name: trimmed,
          original_name: newOriginalName.trim() || null,
        })
        .select('*')
        .single()
      if (error) throw error
      return data
    },
    onSuccess: (created) => {
      setAddError('')
      setNewName('')
      setNewOriginalName('')
      setShowAdd(false)
      if (!selectedIds.includes(created.id)) {
        onChange([...selectedIds, created.id])
      }
      void client.invalidateQueries({ queryKey: ['admin-authors'] })
    },
    onError: () => {
      setAddError('নতুন লেখক যোগ করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।')
    },
  })

  function toggleAuthor(id: string) {
    if (disabled) return
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter((item) => item !== id))
    } else {
      onChange([...selectedIds, id])
    }
  }

  return (
    <div className="space-y-2 sm:col-span-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-body text-sm text-ink-soft">লেখক</span>
        <button
          type="button"
          disabled={disabled}
          onClick={() => {
            setShowAdd((open) => !open)
            setAddError('')
          }}
          className="inline-flex min-h-11 items-center gap-1 rounded-sm border border-teal/50 px-3 py-1.5 font-body text-xs font-medium text-teal hover:bg-teal hover:text-paper disabled:opacity-50"
        >
          <Plus className="size-3.5" aria-hidden="true" />
          নতুন লেখক যোগ
        </button>
      </div>

      {selectedAuthors.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label="নির্বাচিত লেখক">
          {selectedAuthors.map((author) => (
            <li
              key={author.id}
              className="inline-flex items-center gap-1.5 rounded-sm border border-teal/40 bg-teal/10 px-2.5 py-1 font-body text-sm text-teal"
            >
              <span>{author.name}</span>
              <button
                type="button"
                disabled={disabled}
                aria-label={`${author.name} সরান`}
                onClick={() => toggleAuthor(author.id)}
                className="inline-flex size-6 items-center justify-center rounded-sm hover:bg-teal/20 disabled:opacity-50"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {showAdd && (
        <div className="space-y-2 border border-teal/40 bg-teal/5 p-3">
          {addError && (
            <p role="alert" className="font-body text-xs text-maroon">
              {addError}
            </p>
          )}
          <div className="grid gap-2 sm:grid-cols-2">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="লেখকের নাম *"
              aria-label="নতুন লেখকের নাম"
              className="min-h-11 rounded-sm border border-line bg-paper px-3 py-2 font-body text-base text-ink focus:border-teal focus:outline-none"
            />
            <input
              type="text"
              value={newOriginalName}
              onChange={(e) => setNewOriginalName(e.target.value)}
              placeholder="মূল নাম (ঐচ্ছিক)"
              aria-label="নতুন লেখকের মূল নাম"
              className="min-h-11 rounded-sm border border-line bg-paper px-3 py-2 font-body text-base text-ink focus:border-teal focus:outline-none"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={addAuthor.isPending}
              onClick={() => addAuthor.mutate()}
              className="min-h-11 rounded-sm bg-teal px-4 py-2 font-body text-sm font-medium text-paper hover:bg-teal-deep disabled:opacity-60"
            >
              {addAuthor.isPending ? 'যোগ হচ্ছে…' : 'লেখক সংরক্ষণ'}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowAdd(false)
                setAddError('')
              }}
              className="min-h-11 rounded-sm border border-line bg-paper px-3 py-2 font-body text-sm text-ink-soft hover:border-teal hover:text-teal"
            >
              বাতিল
            </button>
          </div>
        </div>
      )}

      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-soft"
          aria-hidden="true"
        />
        <input
          type="search"
          disabled={disabled}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="লেখক খুঁজুন…"
          aria-label="লেখক খুঁজুন"
          className="min-h-11 w-full rounded-sm border border-line bg-paper py-2 pl-9 pr-3 font-body text-base text-ink disabled:opacity-60 focus:border-teal focus:outline-none"
        />
      </div>

      <div className="max-h-44 overflow-y-auto rounded-sm border border-line bg-paper p-1">
        {filteredAuthors.length === 0 ? (
          <p className="p-3 text-center font-body text-sm text-ink-soft">
            কোনো লেখক পাওয়া যায়নি।
          </p>
        ) : (
          <ul className="space-y-0.5">
            {filteredAuthors.map((author) => {
              const checked = selectedIds.includes(author.id)
              return (
                <li key={author.id}>
                  <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-sm px-2.5 py-1.5 font-body text-sm text-ink hover:bg-paper-dim/60">
                    <input
                      type="checkbox"
                      disabled={disabled}
                      checked={checked}
                      onChange={() => toggleAuthor(author.id)}
                      className="size-4 accent-teal"
                    />
                    <span>{author.name}</span>
                  </label>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}
