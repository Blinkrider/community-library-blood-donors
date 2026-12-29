import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { LogIn, LogOut, Menu, User, X } from 'lucide-react'
import { useAuth } from '@/features/auth/useAuth'

const navItems = [
  { to: '/', label: 'হোম' },
  { to: '/catalog', label: 'ক্যাটালগ' },
  { to: '/notices', label: 'নোটিশ' },
  { to: '/blood-donors', label: 'রক্তদাতা' },
  { to: '/about', label: 'আমাদের সম্পর্কে' },
]

function navLinkClass({ isActive }: { isActive: boolean }) {
  return [
    'rounded-sm px-1 py-0.5 transition-colors',
    isActive ? 'text-teal font-medium' : 'text-ink-soft hover:text-teal',
  ].join(' ')
}

export function Header() {
  const [menuOpen, setMenuOpen] = useState(false)
  const { member, isAdmin, isLoading, signOut } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    setMenuOpen(false)
    await signOut()
    navigate('/login', { replace: true })
  }

  const dashboardPath = isAdmin ? '/admin' : '/member/dashboard'

  return (
    <header className="sticky top-0 z-40 bg-paper/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link
          to="/"
          className="flex flex-col leading-tight"
          onClick={() => setMenuOpen(false)}
        >
          <span className="font-display text-lg font-semibold text-teal sm:text-xl">
            ইবনে উসাইমীন দাওয়াহ্ ও গাইডেন্স সেন্টার
          </span>
          <span className="font-body text-xs text-ink-soft sm:text-sm">
            Ibn Uthaymeen Dawah And Guidance Centre · IUDGC
          </span>
        </Link>

        <nav className="hidden items-center gap-6 font-body text-sm md:flex">
          {navItems.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.to === '/'} className={navLinkClass}>
              {item.label}
            </NavLink>
          ))}
          {isAdmin && (
            <>
              <NavLink to="/admin/books" className={navLinkClass}>
                বই ব্যবস্থাপনা
              </NavLink>
              <NavLink to="/admin/members" className={navLinkClass}>
                সদস্য ব্যবস্থাপনা
              </NavLink>
            </>
          )}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {isAdmin && (
            <>
              <NavLink
                to="/admin/books"
                className={navLinkClass}
                onClick={() => setMenuOpen(false)}
              >
                বই ব্যবস্থাপনা
              </NavLink>
              <NavLink
                to="/admin/members"
                className={navLinkClass}
                onClick={() => setMenuOpen(false)}
              >
                সদস্য ব্যবস্থাপনা
              </NavLink>
            </>
          )}
          {member ? (
            <>
              <Link
                to={dashboardPath}
                className="inline-flex items-center gap-1.5 rounded-sm px-2.5 py-1.5 font-body text-sm font-medium text-teal transition-colors hover:bg-paper-dim"
              >
                <User className="size-4" aria-hidden="true" />
                <span>{member.name}</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-sm border border-line px-3.5 py-1.5 font-body text-sm text-ink-soft transition-colors hover:border-maroon hover:text-maroon"
              >
                <LogOut className="size-4" aria-hidden="true" />
                লগআউট
              </button>
            </>
          ) : (
            <Link
              to="/login"
              className="inline-flex items-center gap-2 rounded-sm border border-teal px-4 py-2 font-body text-sm text-teal transition-colors hover:bg-teal hover:text-paper"
              aria-disabled={isLoading ? 'true' : undefined}
            >
              <LogIn className="size-4" aria-hidden="true" />
              সদস্য লগইন
            </Link>
          )}
        </div>

        <button
          type="button"
          className="inline-flex items-center justify-center rounded-sm p-2 text-ink md:hidden"
          aria-expanded={menuOpen}
          aria-controls="mobile-nav"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span className="sr-only">মেনু {menuOpen ? 'বন্ধ করুন' : 'খুলুন'}</span>
          {menuOpen ? <X className="size-6" aria-hidden="true" /> : <Menu className="size-6" aria-hidden="true" />}
        </button>
      </div>

      {menuOpen && (
        <nav
          id="mobile-nav"
          className="flex flex-col gap-1 border-t border-line/70 bg-paper px-4 pb-4 pt-2 font-body text-sm md:hidden"
        >
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={navLinkClass}
              onClick={() => setMenuOpen(false)}
            >
              {item.label}
            </NavLink>
          ))}
          {isAdmin && (
            <>
              <NavLink
                to="/admin/books"
                className={navLinkClass}
                onClick={() => setMenuOpen(false)}
              >
                বই ব্যবস্থাপনা
              </NavLink>
              <NavLink
                to="/admin/members"
                className={navLinkClass}
                onClick={() => setMenuOpen(false)}
              >
                সদস্য ব্যবস্থাপনা
              </NavLink>
            </>
          )}
          {member ? (
            <div className="mt-2 flex flex-col gap-2 border-t border-line/60 pt-2">
              <Link
                to={dashboardPath}
                className="inline-flex items-center gap-2 rounded-sm px-2 py-1.5 font-medium text-teal"
                onClick={() => setMenuOpen(false)}
              >
                <User className="size-4" aria-hidden="true" />
                <span>{member.name}</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-2 rounded-sm border border-line px-4 py-2 text-left text-ink-soft hover:border-maroon hover:text-maroon"
              >
                <LogOut className="size-4" aria-hidden="true" />
                লগআউট
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              className="mt-2 inline-flex items-center gap-2 rounded-sm border border-teal px-4 py-2 text-teal"
              onClick={() => setMenuOpen(false)}
            >
              <LogIn className="size-4" aria-hidden="true" />
              সদস্য লগইন
            </Link>
          )}
          {isAdmin && (
            <>
              <NavLink to="/admin/books" className={navLinkClass}>
                বই ব্যবস্থাপনা
              </NavLink>
              <NavLink to="/admin/members" className={navLinkClass}>
                সদস্য ব্যবস্থাপনা
              </NavLink>
            </>
          )}
        </nav>
      )}

      <div className="motif-rule" aria-hidden="true" />
    </header>
  )
}
