import { useState } from 'react'
import { KeyRound } from 'lucide-react'
import { supabase } from '@/lib/supabase'

export function ChangePasswordSection() {
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [saving, setSaving] = useState(false)
  const [successMsg, setSuccessMsg] = useState('')
  const [errorMsg, setErrorMsg] = useState('')

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    setSuccessMsg('')
    setErrorMsg('')

    if (newPassword.length < 6) {
      setErrorMsg('নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।')
      return
    }

    if (newPassword !== confirmPassword) {
      setErrorMsg('নতুন পাসওয়ার্ড দুটি মিলছে না।')
      return
    }

    setSaving(true)
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword })
      if (error) {
        setErrorMsg('পাসওয়ার্ড পরিবর্তন করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।')
        return
      }
      setNewPassword('')
      setConfirmPassword('')
      setSuccessMsg('আপনার পাসওয়ার্ড সফলভাবে পরিবর্তন হয়েছে।')
    } catch {
      setErrorMsg('পাসওয়ার্ড পরিবর্তন করার সময় সমস্যা হয়েছে।')
    } finally {
      setSaving(false)
    }
  }

  return (
    <section aria-labelledby="change-password-heading" className="mt-10 border border-line bg-paper p-5">
      <h2 id="change-password-heading" className="flex items-center gap-2 font-display text-xl text-ink">
        <KeyRound className="size-5 text-teal" aria-hidden="true" />
        পাসওয়ার্ড পরিবর্তন
      </h2>
      <p className="mt-1 font-body text-sm text-ink-soft">
        নিরাপত্তার জন্য আপনার লগইন পাসওয়ার্ড পরিবর্তন করতে পারেন।
      </p>

      {successMsg && (
        <p role="status" className="mt-3 border border-teal/40 bg-teal/5 p-3 font-body text-sm text-teal">
          {successMsg}
        </p>
      )}
      {errorMsg && (
        <p role="alert" className="mt-3 border border-maroon/40 bg-maroon/10 p-3 font-body text-sm text-maroon">
          {errorMsg}
        </p>
      )}

      <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1 font-body text-sm text-ink-soft">
          নতুন পাসওয়ার্ড *
          <input
            type="password"
            required
            minLength={6}
            autoComplete="new-password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="কমপক্ষে ৬ অক্ষর"
            className="min-h-11 rounded-sm border border-line bg-paper px-3 py-2 text-base text-ink focus:border-teal focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal"
          />
        </label>

        <label className="grid gap-1 font-body text-sm text-ink-soft">
          নতুন পাসওয়ার্ড নিশ্চিত করুন *
          <input
            type="password"
            required
            minLength={6}
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="একই পাসওয়ার্ড আবার লিখুন"
            className="min-h-11 rounded-sm border border-line bg-paper px-3 py-2 text-base text-ink focus:border-teal focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal"
          />
        </label>

        <div className="sm:col-span-2">
          <button
            type="submit"
            disabled={saving}
            className="min-h-11 rounded-sm bg-teal px-5 py-2 font-body text-sm font-medium text-paper hover:bg-teal-deep disabled:opacity-60"
          >
            {saving ? 'পরিবর্তন হচ্ছে…' : 'পাসওয়ার্ড পরিবর্তন করুন'}
          </button>
        </div>
      </form>
    </section>
  )
}
