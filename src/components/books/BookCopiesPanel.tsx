import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { Database } from '@/types/database'

type CopyRow = Database['public']['Tables']['book_inventory']['Row']

const STATUS_LABELS: Record<string, string> = {
  available: 'উপলব্ধ',
  issued: 'ইস্যুকৃত',
  damaged: 'ক্ষতিগ্রস্ত',
  lost: 'হারানো',
  under_maintenance: 'মেরামতাধীন',
}

const EDITABLE_STATUS_OPTIONS = [
  { value: 'available', label: 'উপলব্ধ' },
  { value: 'damaged', label: 'ক্ষতিগ্রস্ত' },
  { value: 'lost', label: 'হারানো' },
  { value: 'under_maintenance', label: 'মেরামতাধীন' },
] as const

export function BookCopiesPanel({ bookId }: { bookId: string }) {
  const client = useQueryClient()
  const [copyCode, setCopyCode] = useState('')
  const [status, setStatus] = useState<string>('available')
  const [successMsg, setSuccessMsg] = useState('')
  const [errorMsg, setErrorMsg] = useState('')

  const copiesQuery = useQuery({
    queryKey: ['book-inventory', bookId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('book_inventory')
        .select('*')
        .eq('book_id', bookId)
        .order('copy_code', { ascending: true })
      if (error) throw error
      return data
    },
  })

  function invalidateCopyCaches() {
    void client.invalidateQueries({ queryKey: ['book-inventory', bookId] })
    void client.invalidateQueries({ queryKey: ['admin-books-list'] })
    void client.invalidateQueries({ queryKey: ['catalog-books'] })
    void client.invalidateQueries({ queryKey: ['public-book', bookId] })
    void client.invalidateQueries({ queryKey: ['public-library-stats'] })
  }

  const addCopy = useMutation({
    mutationFn: async () => {
      const trimmedCode = copyCode.trim()
      if (!trimmedCode) {
        throw new Error('কপি কোড লেখা বাধ্যতামূলক।')
      }
      const { error } = await supabase.from('book_inventory').insert({
        book_id: bookId,
        copy_code: trimmedCode,
        status,
      })
      if (error) throw error
      return trimmedCode
    },
    onSuccess: (addedCode) => {
      setErrorMsg('')
      setSuccessMsg(`কপি "${addedCode}" যুক্ত হয়েছে।`)
      setCopyCode('')
      setStatus('available')
      invalidateCopyCaches()
    },
    onError: (err: unknown) => {
      setSuccessMsg('')
      const pgCode =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : ''
      if (pgCode === '23505') {
        setErrorMsg('এই কপি কোডটি ইতিমধ্যে ব্যবহৃত হয়েছে। অনুগ্রহ করে একটি ভিন্ন কোড দিন।')
        return
      }
      setErrorMsg('কপি যোগ করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।')
    },
  })

  const updateCopyStatus = useMutation({
    mutationFn: async ({ copyId, nextStatus }: { copyId: string; nextStatus: string }) => {
      const { error } = await supabase
        .from('book_inventory')
        .update({ status: nextStatus })
        .eq('id', copyId)
        .neq('status', 'issued')
      if (error) throw error
      return nextStatus
    },
    onSuccess: (nextStatus) => {
      setErrorMsg('')
      setSuccessMsg(`কপির অবস্থা "${STATUS_LABELS[nextStatus] ?? nextStatus}" করা হয়েছে।`)
      invalidateCopyCaches()
    },
    onError: () => {
      setSuccessMsg('')
      setErrorMsg('কপির অবস্থা পরিবর্তন করা যায়নি।')
    },
  })

  const copies: CopyRow[] = copiesQuery.data ?? []

  return (
    <div className="border-t border-line bg-paper-dim/25 p-4">
      <h3 className="font-body text-sm font-medium text-ink">
        কপি তালিকা ({copies.length})
      </h3>

      {copiesQuery.isLoading ? (
        <p role="status" className="mt-2 font-body text-sm text-ink-soft">
          কপি তালিকা লোড হচ্ছে…
        </p>
      ) : copiesQuery.isError ? (
        <p role="alert" className="mt-2 font-body text-sm text-maroon">
          কপি তালিকা আনা যায়নি।
        </p>
      ) : copies.length === 0 ? (
        <p className="mt-2 font-body text-sm text-ink-soft">
          এই বইয়ের এখনো কোনো কপি যুক্ত হয়নি।
        </p>
      ) : (
        <ul className="mt-3 space-y-2">
          {copies.map((copy) => (
            <li
              key={copy.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-line bg-paper px-3 py-2"
            >
              <span className="font-body text-sm font-medium text-ink">
                {copy.copy_code}
              </span>

              {copy.status === 'issued' ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-sm bg-gold/15 px-2.5 py-1 font-body text-xs font-medium text-ink">
                    ইস্যুকৃত
                  </span>
                  <span className="font-body text-xs text-ink-soft">
                    শুধু ফেরত নেওয়ার মাধ্যমে পরিবর্তন হবে
                  </span>
                </div>
              ) : (
                <select
                  aria-label={`${copy.copy_code} কপির অবস্থা`}
                  disabled={updateCopyStatus.isPending}
                  value={copy.status}
                  onChange={(e) =>
                    updateCopyStatus.mutate({ copyId: copy.id, nextStatus: e.target.value })
                  }
                  className="min-h-11 rounded-sm border border-line bg-paper px-3 py-1.5 font-body text-sm text-ink focus:border-teal focus:outline-none disabled:opacity-60"
                >
                  {EDITABLE_STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              )}
            </li>
          ))}
        </ul>
      )}

      {successMsg && (
        <p role="status" className="mt-3 font-body text-sm text-teal">
          {successMsg}
        </p>
      )}
      {errorMsg && (
        <p role="alert" className="mt-3 font-body text-sm text-maroon">
          {errorMsg}
        </p>
      )}

      <form
        className="mt-4 flex flex-wrap items-end gap-2 border-t border-line/60 pt-3"
        onSubmit={(e) => {
          e.preventDefault()
          addCopy.mutate()
        }}
      >
        <label className="grid gap-1 font-body text-xs text-ink-soft">
          কপি কোড *
          <input
            type="text"
            required
            value={copyCode}
            onChange={(e) => setCopyCode(e.target.value)}
            placeholder="যেমন: BK-007"
            className="min-h-11 rounded-sm border border-line bg-paper px-3 py-2 text-base text-ink focus:border-teal focus:outline-none"
          />
        </label>

        <label className="grid gap-1 font-body text-xs text-ink-soft">
          প্রাথমিক অবস্থা
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="min-h-11 rounded-sm border border-line bg-paper px-3 py-2 text-base text-ink focus:border-teal focus:outline-none"
          >
            {EDITABLE_STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>

        <button
          type="submit"
          disabled={addCopy.isPending}
          className="min-h-11 rounded-sm border border-teal bg-teal/10 px-4 py-2 font-body text-sm font-medium text-teal hover:bg-teal hover:text-paper disabled:opacity-60"
        >
          {addCopy.isPending ? 'যোগ হচ্ছে…' : '+ কপি যোগ করুন'}
        </button>
      </form>
    </div>
  )
}
