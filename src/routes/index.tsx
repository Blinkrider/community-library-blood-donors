import { createBrowserRouter } from 'react-router-dom'
import { Layout } from '@/components/layout/Layout'
import { HomePage } from '@/pages/public/HomePage'
import { CatalogPage } from '@/pages/public/CatalogPage'
import { BookDetailsPage } from '@/pages/public/BookDetailsPage'
import { NoticesPage } from '@/pages/public/NoticesPage'
import { AboutPage } from '@/pages/public/AboutPage'
import { BloodDonorsPage } from '@/pages/public/BloodDonorsPage'
import { LoginPage } from '@/pages/public/LoginPage'
import { NotFoundPage } from '@/pages/public/NotFoundPage'
import { MemberDashboardPage } from '@/pages/member/MemberDashboardPage'
import { AdminDashboardPage } from '@/pages/admin/AdminDashboardPage'
import { BookLoanManagementPage } from '@/pages/admin/BookLoanManagementPage'
import { MemberManagementPage } from '@/pages/admin/MemberManagementPage'

// Route guards (member-only / admin-only) arrive in Phase 3 once Supabase
// Auth is wired up. For now every route is reachable so navigation and the
// shared layout can be reviewed end to end.
export const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'catalog', element: <CatalogPage /> },
      { path: 'library/books/:bookId', element: <BookDetailsPage /> },
      { path: 'notices', element: <NoticesPage /> },
      { path: 'about', element: <AboutPage /> },
      { path: 'blood-donors', element: <BloodDonorsPage /> },
      { path: 'login', element: <LoginPage /> },
      { path: 'member/dashboard', element: <MemberDashboardPage /> },
      { path: 'admin', element: <AdminDashboardPage /> },
      { path: 'admin/books', element: <BookLoanManagementPage /> },
      { path: 'admin/members', element: <MemberManagementPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
