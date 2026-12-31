import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import {
  ArrowLeftRight,
  BookOpen,
  CalendarDays,
  Droplets,
  LayoutDashboard,
  ListChecks,
  Megaphone,
  Menu,
  Users,
  Wallet,
  X,
} from 'lucide-react'

const adminNavItems = [
  { to: '/admin', label: 'ড্যাশবোর্ড', icon: LayoutDashboard, end: true },
  { to: '/admin/books', label: 'বই', icon: BookOpen, end: true },
  { to: '/admin/loans', label: 'ইস্যু ও ফেরত', icon: ArrowLeftRight, end: false },
  { to: '/admin/members', label: 'সদস্য', icon: Users, end: false },
  { to: '/admin/blood-donors', label: 'রক্তদাতা', icon: Droplets, end: false },
  { to: '/admin/donations', label: 'অনুদান', icon: Wallet, end: false },
  { to: '/admin/notices', label: 'নোটিশ', icon: Megaphone, end: false },
  { to: '/admin/events', label: 'দারস ও অনুষ্ঠান', icon: CalendarDays, end: false },
  { to: '/admin/settings', label: 'তালিকা সেটিংস', icon: ListChecks, end: false },
]

function sidebarLinkClass({ isActive }: { isActive: boolean }) {
  return [
    'flex min-h-11 items-center gap-3 rounded-sm px-3 py-2 font-body text-base transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal',
    isActive
      ? 'bg-teal text-paper font-medium'
      : 'text-ink-soft hover:bg-paper-dim hover:text-teal',
  ].join(' ')
}

export function AdminLayout() {
  const [drawerOpen, setDrawerOpen] = useState(false)

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col lg:flex-row">
      {/* Mobile admin menu bar */}
      <div className="flex items-center justify-between border-b border-line bg-paper-dim/50 px-4 py-2 lg:hidden">
        <span className="font-display text-base font-semibold text-teal">
          অ্যাডমিন মেনু
        </span>
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-expanded={drawerOpen}
          aria-controls="admin-mobile-drawer"
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-sm border border-line bg-paper text-ink hover:border-teal hover:text-teal"
        >
          <span className="sr-only">অ্যাডমিন মেনু খুলুন</span>
          <Menu className="size-5" aria-hidden="true" />
        </button>
      </div>

      {/* Desktop sidebar */}
      <aside className="hidden w-60 shrink-0 border-r border-line bg-paper-dim/30 p-4 lg:block">
        <p className="mb-3 px-3 font-display text-base font-semibold text-teal">
          অ্যাডমিন প্যানেল
        </p>
        <nav aria-label="অ্যাডমিন নেভিগেশন" className="space-y-1">
          {adminNavItems.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.label}
                to={item.to}
                end={item.end}
                className={sidebarLinkClass}
              >
                <Icon className="size-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            )
          })}
        </nav>
      </aside>

      {/* Mobile slide-over drawer */}
      {drawerOpen && (
        <div
          id="admin-mobile-drawer"
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="অ্যাডমিন মেনু"
        >
          <div
            className="fixed inset-0 bg-ink/50"
            aria-hidden="true"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col bg-paper p-4 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-line pb-3">
              <span className="font-display text-lg font-semibold text-teal">
                অ্যাডমিন প্যানেল
              </span>
              <button
                type="button"
                aria-label="মেনু বন্ধ করুন"
                onClick={() => setDrawerOpen(false)}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-sm border border-line text-ink-soft hover:border-teal hover:text-teal"
              >
                <X className="size-5" aria-hidden="true" />
              </button>
            </div>
            <nav aria-label="মোবাইল অ্যাডমিন নেভিগেশন" className="space-y-1">
              {adminNavItems.map((item) => {
                const Icon = item.icon
                return (
                  <NavLink
                    key={item.label}
                    to={item.to}
                    end={item.end}
                    onClick={() => setDrawerOpen(false)}
                    className={sidebarLinkClass}
                  >
                    <Icon className="size-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </NavLink>
                )
              })}
            </nav>
          </aside>
        </div>
      )}

      <div className="min-w-0 flex-1">
        <Outlet />
      </div>
    </div>
  )
}
