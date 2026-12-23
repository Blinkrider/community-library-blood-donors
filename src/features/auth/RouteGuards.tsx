import { Link, Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from './useAuth'

function AuthLoadingScreen() {
  return (
    <div className="mx-auto max-w-prose px-4 py-20 text-center sm:px-6" role="status" aria-live="polite">
      <p className="font-body text-sm text-ink-soft">সেশন যাচাই করা হচ্ছে...</p>
    </div>
  )
}

export function RequireMember() {
  const { session, member, isLoading } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return <AuthLoadingScreen />
  }

  if (!session || !member) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  }

  return <Outlet />
}

export function RequireAdmin() {
  const { session, member, isAdmin, isLoading } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return <AuthLoadingScreen />
  }

  if (!session || !member) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  }

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-prose px-4 py-20 text-center sm:px-6">
        <p className="font-body text-sm text-maroon">অনুমতি নেই (৪০৩)</p>
        <h1 className="mt-2 font-display text-3xl text-ink">শুধুমাত্র অ্যাডমিনদের জন্য</h1>
        <p className="mt-3 font-body text-ink-soft">
          এই পৃষ্ঠাটি দেখার জন্য আপনার অ্যাডমিন অনুমতি প্রয়োজন।
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-4">
          <Link
            to="/member/dashboard"
            className="rounded-sm bg-teal px-4 py-2 font-body text-sm text-paper transition-colors hover:bg-teal-deep"
          >
            সদস্য ড্যাশবোর্ড
          </Link>
          <Link
            to="/"
            className="rounded-sm border border-line px-4 py-2 font-body text-sm text-ink transition-colors hover:border-teal hover:text-teal"
          >
            হোমপেজ
          </Link>
        </div>
      </div>
    )
  }

  return <Outlet />
}
