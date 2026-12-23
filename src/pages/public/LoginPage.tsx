import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Eye, EyeOff, LogIn } from 'lucide-react'
import { useAuth } from '@/features/auth/useAuth'
import { normalizePhone } from '@/utils/phone'

const loginSchema = z.object({
  phone: z
    .string()
    .trim()
    .min(1, 'মোবাইল নম্বর দিন।')
    .refine((val) => normalizePhone(val) !== null, {
      message: 'সঠিক ১১ সংখ্যার মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)।',
    }),
  password: z.string().min(1, 'পাসওয়ার্ড দিন।'),
})

type LoginFormValues = z.infer<typeof loginSchema>

function getSafeRedirectTarget(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  if (!raw.startsWith('/') || raw.startsWith('//') || raw === '/login') return null
  return raw
}

export function LoginPage() {
  const { session, member, isAdmin, isLoading, authError, signInWithPhone } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [showPassword, setShowPassword] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const redirectFrom = getSafeRedirectTarget(
    (location.state as { from?: unknown } | null)?.from,
  )

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    mode: 'onTouched',
    defaultValues: {
      phone: '',
      password: '',
    },
  })

  if (!isLoading && session && member) {
    const target = redirectFrom ?? (isAdmin ? '/admin' : '/member/dashboard')
    return <Navigate to={target} replace />
  }

  const onSubmit = async (values: LoginFormValues) => {
    setSubmitError(null)
    const { error } = await signInWithPhone(values.phone, values.password)
    if (error) {
      setSubmitError(error)
      return
    }
    if (redirectFrom) {
      navigate(redirectFrom, { replace: true })
    }
  }

  const visibleError = submitError ?? authError
  const phoneDescribedBy = errors.phone ? 'phone-hint phone-error' : 'phone-hint'

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <div className="border border-line bg-paper-dim/40 p-6 sm:p-8">
        <p className="font-body text-xs uppercase tracking-wider text-gold">
          সদস্য ও অ্যাডমিন প্রবেশ
        </p>
        <h1 className="mt-1 font-display text-3xl text-ink">সদস্য লগইন</h1>
        <p className="mt-2 font-body text-sm text-ink-soft">
          আপনার নিবন্ধিত মোবাইল নম্বর এবং পাসওয়ার্ড দিয়ে লগইন করুন।
        </p>

        {visibleError && (
          <div
            role="alert"
            aria-live="polite"
            className="mt-5 border border-maroon/40 bg-maroon/10 px-4 py-3 font-body text-sm text-maroon"
          >
            {visibleError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 space-y-5">
          <div>
            <label htmlFor="login-phone" className="block font-body text-sm font-medium text-ink">
              মোবাইল নম্বর <span className="text-maroon" aria-hidden="true">*</span>
            </label>
            <p id="phone-hint" className="mt-0.5 font-body text-xs text-ink-soft">
              উদাহরণ: 017XXXXXXXX বা 88017XXXXXXXX
            </p>
            <input
              id="login-phone"
              type="tel"
              inputMode="tel"
              autoComplete="username"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="next"
              required
              aria-invalid={errors.phone ? 'true' : 'false'}
              aria-describedby={phoneDescribedBy}
              className="mt-1.5 w-full rounded-sm border border-line bg-paper px-3.5 py-2.5 font-body text-base text-ink placeholder:text-ink-soft/60 focus:border-teal focus:outline-none"
              placeholder="017XXXXXXXX"
              {...register('phone')}
            />
            {errors.phone && (
              <p id="phone-error" className="mt-1.5 font-body text-xs text-maroon">
                {errors.phone.message}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="login-password" className="block font-body text-sm font-medium text-ink">
              পাসওয়ার্ড <span className="text-maroon" aria-hidden="true">*</span>
            </label>
            <div className="relative mt-1.5">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                enterKeyHint="done"
                required
                aria-invalid={errors.password ? 'true' : 'false'}
                aria-describedby={errors.password ? 'password-error' : undefined}
                className="w-full rounded-sm border border-line bg-paper py-2.5 pl-3.5 pr-11 font-body text-base text-ink placeholder:text-ink-soft/60 focus:border-teal focus:outline-none"
                placeholder="আপনার পাসওয়ার্ড"
                {...register('password')}
              />
              <button
                type="button"
                aria-pressed={showPassword}
                aria-label={showPassword ? 'পাসওয়ার্ড লুকান' : 'পাসওয়ার্ড দেখুন'}
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute inset-y-0 right-0 flex items-center px-3 text-ink-soft hover:text-teal"
              >
                {showPassword ? (
                  <EyeOff className="size-4" aria-hidden="true" />
                ) : (
                  <Eye className="size-4" aria-hidden="true" />
                )}
              </button>
            </div>
            {errors.password && (
              <p id="password-error" className="mt-1.5 font-body text-xs text-maroon">
                {errors.password.message}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-sm bg-teal px-5 py-3 font-body text-sm font-medium text-paper transition-colors hover:bg-teal-deep disabled:cursor-not-allowed disabled:opacity-60"
          >
            <LogIn className="size-4" aria-hidden="true" />
            {isSubmitting ? 'লগইন হচ্ছে...' : 'লগইন করুন'}
          </button>
        </form>

        <p className="mt-6 border-t border-line/70 pt-4 font-body text-xs text-ink-soft">
          পাসওয়ার্ড ভুলে গেলে বা নতুন সদস্য অ্যাকাউন্টের জন্য অনুগ্রহ করে লাইব্রেরি অ্যাডমিনের সাথে
          যোগাযোগ করুন।
        </p>
      </div>
    </div>
  )
}
