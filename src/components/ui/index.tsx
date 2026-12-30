import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react'

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'danger'
}

const buttonVariants = {
  primary: 'border border-teal bg-teal text-paper hover:bg-teal-deep',
  secondary: 'border border-line bg-paper text-ink hover:border-teal hover:text-teal',
  danger: 'border border-maroon bg-maroon text-paper hover:bg-maroon-light',
}

export function Button({ variant = 'primary', className = '', ...props }: ButtonProps) {
  return (
    <button
      className={`inline-flex min-h-11 items-center justify-center rounded-sm px-4 py-2 font-body text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal disabled:cursor-not-allowed disabled:opacity-60 ${buttonVariants[variant]} ${className}`}
      {...props}
    />
  )
}

export function Input({ className = '', ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={`min-h-11 rounded-sm border border-line bg-paper px-3 py-2 font-body text-base text-ink placeholder:text-ink-soft/70 focus:border-teal focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal ${className}`}
      {...props}
    />
  )
}

export function Select({ className = '', ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={`min-h-11 rounded-sm border border-line bg-paper px-3 py-2 font-body text-base text-ink focus:border-teal focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal ${className}`}
      {...props}
    />
  )
}

export type StatusTone = 'success' | 'warning' | 'danger' | 'neutral'

const statusVariants: Record<StatusTone, string> = {
  success: 'bg-teal/10 text-teal',
  warning: 'bg-gold/15 text-gold',
  danger: 'bg-maroon/10 text-maroon',
  neutral: 'bg-paper-dim text-ink-soft',
}

export function StatusBadge({ children, tone = 'neutral' }: { children: ReactNode; tone?: StatusTone }) {
  return <span className={`inline-flex min-h-7 items-center rounded-sm px-2.5 py-1 font-body text-xs font-medium ${statusVariants[tone]}`}>{children}</span>
}
