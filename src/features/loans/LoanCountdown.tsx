import { useEffect, useState } from 'react'
import { Clock } from 'lucide-react'

const BENGALI_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯']

function toBengaliNumber(value: number, pad = 0): string {
  const str = pad > 0 ? String(value).padStart(pad, '0') : String(value)
  return str.replace(/[0-9]/g, (d) => BENGALI_DIGITS[Number(d)] ?? d)
}

function formatDuration(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000))
  const days = Math.floor(totalSeconds / 86_400)
  const hours = Math.floor((totalSeconds % 86_400) / 3_600)
  const minutes = Math.floor((totalSeconds % 3_600) / 60)
  const seconds = totalSeconds % 60

  const parts: string[] = []
  if (days > 0) parts.push(`${toBengaliNumber(days)} দিন`)
  parts.push(`${toBengaliNumber(hours, 2)} ঘন্টা`)
  parts.push(`${toBengaliNumber(minutes, 2)} মিনিট`)
  parts.push(`${toBengaliNumber(seconds, 2)} সেকেন্ড`)
  return parts.join(' ')
}

export function LoanCountdown({ dueAt }: { dueAt: string | null }) {
  const [nowMs, setNowMs] = useState(() => Date.now())

  useEffect(() => {
    if (!dueAt) return
    const timer = window.setInterval(() => {
      setNowMs(Date.now())
    }, 1000)
    return () => window.clearInterval(timer)
  }, [dueAt])

  if (!dueAt) {
    return (
      <p className="mt-2 font-body text-xs text-ink-soft">
        নির্ধারিত ফেরতের তারিখ নেই
      </p>
    )
  }

  const diffMs = new Date(dueAt).getTime() - nowMs
  const isOverdue = diffMs < 0
  const isUrgent = !isOverdue && diffMs < 86_400_000

  return (
    <p
      className={[
        'mt-2 inline-flex items-center gap-1.5 rounded-sm px-2 py-1 font-body text-xs font-medium tabular-nums',
        isOverdue
          ? 'bg-maroon/10 text-maroon'
          : isUrgent
            ? 'bg-gold/15 text-gold'
            : 'bg-teal/10 text-teal',
      ].join(' ')}
    >
      <Clock className="size-3.5 shrink-0" aria-hidden="true" />
      <span>
        {isOverdue ? 'মেয়াদোত্তীর্ণ: ' : 'বাকি: '}
        {formatDuration(Math.abs(diffMs))}
      </span>
    </p>
  )
}
