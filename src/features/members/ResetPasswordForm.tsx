import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { Database } from '@/types/database'

type MemberRow = Database['public']['Tables']['members']['Row']

type ResetPasswordFormProps = {
  member: MemberRow
  onClose: () => void
  onReset: (message: string) => void
}

export function ResetPasswordForm({ member, onClose, onReset }: ResetPasswordFormProps) {
  const [newPassword, setNewPassword] = useState('')
  const [errorMsg, setErrorMsg] = useState('')

  const resetMutation = useMutation({
    mutationFn: async () => {
      if (newPassword.length < 6) {
        throw new Error('নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।')
      }

      const { data, error } = await supabase.functions.invoke('reset-member-password', {
        body: {
          memberId: member.id,
          newPassword,
        },
      })

      if (error) {
        const context = (error as { context?: Response }).context
        if (context) {
          try {
            const payload = (await context.json()) as { error?: string }
            if (payload?.error) {
              throw new Error(payload.error)
            }
          } catch (inner) {
            if (inner instanceof Error && inner.message !== 'Unexpected end of JSON input') {
              throw inner
            }
          }
        }
        throw new Error(error.message)
      }

      if (data && typeof data === 'object' && 'error' in data && typeof data.error === 'string') {
        throw new Error(data.error)
      }
    },
    onSuccess: () => {
      setErrorMsg('')
      setNewPassword('')
      onReset(`"${member.name}"-এর পাসওয়ার্ড সফলভাবে রিসেট হয়েছে।`)
    },
    onError: (err) => {
      setErrorMsg(err instanceof Error ? err.message : 'পাসওয়ার্ড রিসেট করা যায়নি।')
    },
  })

  return (
    <section className="mt-6 border border-gold/60 bg-paper p-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl text-ink">পাসওয়ার্ড রিসেট: {member.name}</h2>
          <p className="mt-0.5 font-body text-xs text-ink-soft">
            সদস্যের জন্য একটি নতুন অস্থায়ী পাসওয়ার্ড নির্ধারণ করুন।
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-sm border border-line px-3 py-1.5 font-body text-xs text-ink-soft hover:border-teal hover:text-teal"
        >
          বন্ধ করুন
        </button>
      </div>

      {errorMsg && (
        <p
          role="alert"
          className="mt-4 border border-maroon/40 bg-maroon/10 p-3 font-body text-sm text-maroon"
        >
          {errorMsg}
        </p>
      )}

      <form
        className="mt-4 flex flex-wrap items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault()
          resetMutation.mutate()
        }}
      >
        <label className="grid min-w-[240px] flex-1 gap-1 font-body text-sm text-ink-soft">
          নতুন পাসওয়ার্ড *
          <input
            type="password"
            required
            minLength={6}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="কমপক্ষে ৬ অক্ষর"
            className="rounded-sm border border-line bg-paper px-3 py-2 text-ink focus:border-teal focus:outline-none"
          />
        </label>

        <button
          type="submit"
          disabled={resetMutation.isPending}
          className="rounded-sm bg-teal px-5 py-2.5 font-body text-sm font-medium text-paper transition-colors hover:bg-teal-deep disabled:opacity-60"
        >
          {resetMutation.isPending ? 'রিসেট হচ্ছে…' : 'পাসওয়ার্ড রিসেট করুন'}
        </button>
      </form>
    </section>
  )
}
