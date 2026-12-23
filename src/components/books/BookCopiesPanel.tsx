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

const INITIAL_STATUS_OPTIONS = [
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
      void client.invalidateQueries({ queryKey: ['book-inventory', bookId] })
      void client.invalidateQueries({ queryKey: ['catalog-books'] })
      void client.invalidateQueries({ queryKey: ['public-book', bookId] })
    },
    onError: (err: unknown) => {
      setSuccessMsg('')
      const pgCode =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : ''
      if (pgCode === '23505') {
        setErrorMsg('এই কপি কোডটি ইতিমধ্যে ব্যবহৃত হয়েছে। অনুগ্রহ করে একটি অনন্য কোড দিন।')
        return
      }
      const msg = err instanceof Error ? err.message : 'কপি যোগ করা যায়নি।'
      setErrorMsg(msg)
    },
  })

  const copies: CopyRow[] = copiesQuery.data ?? []

  return (
    <div className="mt-4 border-t border-line pt-4">
      <h3 className="font-body text-sm font-medium text-ink">
        কপি তালিকা ({copies.length})
      </h3>

      {copiesQuery.isLoading ? (
        <p role="status" className="mt-2 text-xs text-ink-soft">
          কপি তালিকা লোড হচ্ছে…
        </p>
      ) : copiesQuery.isError ? (
        <p role="alert" className="mt-2 text-xs text-maroon">
          কপি তালিকা আনা যায়নি।
        </p>
      ) : copies.length === 0 ? (
        <p className="mt-2 text-xs text-ink-soft">
          এই বইয়ের এখনো কোনো কপি যুক্ত হয়নি।
        </p>
      ) : (
        <ul className="mt-2 flex flex-wrap gap-2">
          {copies.map((copy) => (
            <li
              key={copy.id}
              className="inline-flex items-center gap-2 border border-line bg-paper-dim/40 px-2.5 py-1 text-xs"
            >
              <span className="font-medium text-ink">{copy.copy_code}</span>
              <span
                className={
                  copy.status === 'available'
                    ? 'text-teal'
                    : copy.status === 'issued'
                      ? 'text-gold'
                      : 'text-maroon'
                }
              >
                {STATUS_LABELS[copy.status] ?? copy.status}
              </span>
            </li>
          ))}
        </ul>
      )}

      {successMsg && (
        <p role="status" className="mt-2 text-xs text-teal">
          {successMsg}
        </p>
      )}
      {errorMsg && (
        <p role="alert" className="mt-2 text-xs text-maroon">
          {errorMsg}
        </p>
      )}

      <form
        className="mt-3 flex flex-wrap items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          addCopy.mutate()
        }}
      >
        <label className="grid gap-1 text-xs text-ink-soft">
          কপি কোড *
          <input
            type="text"
            required
            value={copyCode}
            onChange={(e) => setCopyCode(e.target.value)}
            placeholder="যেমন: BK-007"
            className="border border-line bg-paper px-2.5 py-1.5 text-sm text-ink"
          />
        </label>

        <label className="grid gap-1 text-xs text-ink-soft">
          প্রাথমিক অবস্থা
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="border border-line bg-paper px-2.5 py-1.5 text-sm text-ink"
          >
            {INITIAL_STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>

        <button
          type="submit"
          disabled={addCopy.isPending}
          className="border border-teal bg-teal/10 px-3 py-1.5 text-xs font-medium text-teal hover:bg-teal hover:text-paper disabled:opacity-60"
        >
          {addCopy.isPending ? 'যোগ হচ্ছে…' : '+ কপি যোগ করুন'}
        </button>
      </form>
    </div>
  )
}
