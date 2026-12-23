import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { LogIn, Menu, X } from 'lucide-react'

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

  return (
    <header className="sticky top-0 z-40 bg-paper/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link
          to="/"
          className="flex flex-col leading-tight"
          onClick={() => setMenuOpen(false)}
        >
          <span className="font-display text-lg font-semibold text-teal sm:text-xl">
            কমিউনিটি ইসলামিক লাইব্রেরি
          </span>
          <span className="font-body text-xs text-ink-soft sm:text-sm">
            ও দাওয়াহ সেন্টার
          </span>
        </Link>

        <nav className="hidden items-center gap-6 font-body text-sm md:flex">
          {navItems.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.to === '/'} className={navLinkClass}>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden md:block">
          <Link
            to="/login"
            className="inline-flex items-center gap-2 rounded-sm border border-teal px-4 py-2 font-body text-sm text-teal transition-colors hover:bg-teal hover:text-paper"
          >
            <LogIn className="size-4" aria-hidden="true" />
            সদস্য লগইন
          </Link>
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
          <Link
            to="/login"
            className="mt-2 inline-flex items-center gap-2 rounded-sm border border-teal px-4 py-2 text-teal"
            onClick={() => setMenuOpen(false)}
          >
            <LogIn className="size-4" aria-hidden="true" />
            সদস্য লগইন
          </Link>
        </nav>
      )}

      <div className="motif-rule" aria-hidden="true" />
    </header>
  )
}
