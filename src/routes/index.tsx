import { createBrowserRouter } from 'react-router-dom'
import { Layout } from '@/components/layout/Layout'
import { RequireAdmin, RequireMember } from '@/features/auth/RouteGuards'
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
import { DonationManagementPage } from '@/pages/admin/DonationManagementPage'
import { MemberManagementPage } from '@/pages/admin/MemberManagementPage'
import { LoanManagementPage } from '@/pages/admin/LoanManagementPage'
import { NoticeManagementPage } from '@/pages/admin/NoticeManagementPage'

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
      {
        element: <RequireMember />,
        children: [{ path: 'member/dashboard', element: <MemberDashboardPage /> }],
      },
      {
        element: <RequireAdmin />,
        children: [
          { path: 'admin', element: <AdminDashboardPage /> },
          { path: 'admin/books', element: <BookLoanManagementPage /> },
          { path: 'admin/loans', element: <LoanManagementPage /> },
          { path: 'admin/donations', element: <DonationManagementPage /> },
          { path: 'admin/notices', element: <NoticeManagementPage /> },
          { path: 'admin/members', element: <MemberManagementPage /> },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
