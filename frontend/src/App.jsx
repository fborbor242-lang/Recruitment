import React, { useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { ThemeProvider } from './contexts/ThemeContext'
import PublicIntro from './components/PublicIntro'

// Public pages
import HomePage from './pages/public/HomePage'
import JobsPage from './pages/public/JobsPage'
import JobDetailPage from './pages/public/JobDetailPage'
import CompaniesPage from './pages/public/CompaniesPage'
import CompanyDetailPage from './pages/public/CompanyDetailPage'
import AboutPage from './pages/public/AboutPage'
import ContactPage from './pages/public/ContactPage'
import CareerResourcesPage from './pages/public/CareerResourcesPage'
import LoginPage from './pages/auth/LoginPage'
import RegisterPage from './pages/auth/RegisterPage'
import EmailActionPage from './pages/auth/EmailActionPage'

// Seeker dashboard
import SeekerDashboard from './pages/seeker/SeekerDashboard'
import SeekerProfile from './pages/seeker/SeekerProfile'
import SeekerApplications from './pages/seeker/SeekerApplications'
import SeekerJobs from './pages/seeker/SeekerJobs'
import SeekerSavedJobs from './pages/seeker/SeekerSavedJobs'
import SeekerSettings from './pages/seeker/SeekerSettings'
import SeekerRecords from './pages/seeker/SeekerRecords'
import SeekerApplicationTracking from './pages/seeker/SeekerApplicationTracking'
import SeekerInterviews from './pages/seeker/SeekerInterviews'
import SeekerMessages from './pages/seeker/SeekerMessages'
import SeekerNotifications from './pages/seeker/SeekerNotifications'
import SeekerJobAlerts from './pages/seeker/SeekerJobAlerts'

// Employer dashboard
import EmployerDashboard from './pages/employer/EmployerDashboard'
import EmployerJobs from './pages/employer/EmployerJobs'
import EmployerPostJob from './pages/employer/EmployerPostJob'
import EmployerApplicants from './pages/employer/EmployerApplicants'
import EmployerProfile from './pages/employer/EmployerProfile'
import EmployerVerification from './pages/employer/EmployerVerification'
import EmployerInterviews from './pages/employer/EmployerInterviews'
import EmployerMessages from './pages/employer/EmployerMessages'
import EmployerReports from './pages/employer/EmployerReports'
import EmployerSubscription from './pages/employer/EmployerSubscription'
import EmployerSettings from './pages/employer/EmployerSettings'
import EmployerJobPerformance from './pages/employer/EmployerJobPerformance'
import { employerNav } from './pages/employer/employerNav'

// Admin dashboard
import AdminDashboard from './pages/admin/AdminDashboard'
import AdminUsers from './pages/admin/AdminUsers'
import AdminJobs from './pages/admin/AdminJobs'
import AdminCategories from './pages/admin/AdminCategories'
import AdminCompanies from './pages/admin/AdminCompanies'
import AdminApplications from './pages/admin/AdminApplications'
import AdminAuditLogs from './pages/admin/AdminAuditLogs'
import AdminProfile from './pages/admin/AdminProfile'
import AdminSettings from './pages/admin/AdminSettings'
import AdminAnalytics from './pages/admin/AdminAnalytics'
import AdminReports from './pages/admin/AdminReports'
import {
  AdminLocations,
  AdminSubscriptions,
  AdminPayments,
  AdminAnnouncements,
  AdminContent,
} from './pages/admin/AdminOperations'
import { adminNav } from './pages/admin/adminNav'

// Protected route wrapper
const ProtectedRoute = ({ children, roles }) => {
  const { user, loading } = useAuth()
  if (loading) return <div className="flex items-center justify-center min-h-screen"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div></div>
  if (!user) return <Navigate to="/login" replace />
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />
  return children
}

function RouteScrollManager() {
  const { pathname, hash } = useLocation()

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      if (hash) {
        document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      } else {
        window.scrollTo({ top: 0, left: 0 })
      }
    })

    return () => window.cancelAnimationFrame(frame)
  }, [pathname, hash])

  return null
}

function App() {
  return (
    <BrowserRouter>
      <RouteScrollManager />
      <ThemeProvider>
        <AuthProvider>
          <Routes>
          {/* Public */}
          <Route path="/" element={<HomePage />} />
          <Route path="/jobs" element={<JobsPage />} />
          <Route path="/jobs/:id" element={<JobDetailPage />} />
          <Route path="/companies" element={<CompaniesPage />} />
          <Route path="/companies/:id" element={<CompanyDetailPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/career-resources" element={<CareerResourcesPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/verify-email" element={<EmailActionPage />} />
          <Route path="/forgot-password" element={<EmailActionPage />} />
          <Route path="/reset-password" element={<EmailActionPage />} />

          {/* Job Seeker */}
          <Route path="/seeker" element={<ProtectedRoute roles={['JOB_SEEKER']}><SeekerDashboard /></ProtectedRoute>} />
          <Route path="/seeker/profile" element={<ProtectedRoute roles={['JOB_SEEKER']}><SeekerProfile /></ProtectedRoute>} />
          <Route path="/seeker/cv" element={<ProtectedRoute roles={['JOB_SEEKER']}><SeekerProfile /></ProtectedRoute>} />
          <Route path="/seeker/applications" element={<ProtectedRoute roles={['JOB_SEEKER']}><SeekerApplications /></ProtectedRoute>} />
          <Route path="/seeker/jobs" element={<ProtectedRoute roles={['JOB_SEEKER']}><SeekerJobs /></ProtectedRoute>} />
          <Route path="/seeker/saved-jobs" element={<ProtectedRoute roles={['JOB_SEEKER']}><SeekerSavedJobs /></ProtectedRoute>} />
          <Route path="/seeker/settings" element={<ProtectedRoute roles={['JOB_SEEKER']}><SeekerSettings /></ProtectedRoute>} />
          <Route path="/seeker/education" element={<ProtectedRoute roles={['JOB_SEEKER']}><SeekerRecords /></ProtectedRoute>} />
          <Route path="/seeker/experience" element={<ProtectedRoute roles={['JOB_SEEKER']}><SeekerRecords /></ProtectedRoute>} />
          <Route path="/seeker/skills-certifications" element={<ProtectedRoute roles={['JOB_SEEKER']}><SeekerRecords /></ProtectedRoute>} />
          <Route path="/seeker/application-tracking" element={<ProtectedRoute roles={['JOB_SEEKER']}><SeekerApplicationTracking /></ProtectedRoute>} />
          <Route path="/seeker/interviews" element={<ProtectedRoute roles={['JOB_SEEKER']}><SeekerInterviews /></ProtectedRoute>} />
          <Route path="/seeker/messages" element={<ProtectedRoute roles={['JOB_SEEKER']}><SeekerMessages /></ProtectedRoute>} />
          <Route path="/seeker/notifications" element={<ProtectedRoute roles={['JOB_SEEKER']}><SeekerNotifications /></ProtectedRoute>} />
          <Route path="/seeker/job-alerts" element={<ProtectedRoute roles={['JOB_SEEKER']}><SeekerJobAlerts /></ProtectedRoute>} />

          {/* Employer */}
          <Route path="/employer" element={<ProtectedRoute roles={['EMPLOYER']}><EmployerDashboard /></ProtectedRoute>} />
          <Route path="/employer/jobs" element={<ProtectedRoute roles={['EMPLOYER']}><EmployerJobs /></ProtectedRoute>} />
          <Route path="/employer/post-job" element={<ProtectedRoute roles={['EMPLOYER']}><EmployerPostJob /></ProtectedRoute>} />
          <Route path="/employer/jobs/:jobId/edit" element={<ProtectedRoute roles={['EMPLOYER']}><EmployerPostJob /></ProtectedRoute>} />
          <Route path="/employer/jobs/:jobId/performance" element={<ProtectedRoute roles={['EMPLOYER']}><EmployerJobPerformance /></ProtectedRoute>} />
          <Route path="/employer/jobs/:jobId/applicants" element={<ProtectedRoute roles={['EMPLOYER']}><EmployerApplicants /></ProtectedRoute>} />
          <Route path="/employer/applicants" element={<ProtectedRoute roles={['EMPLOYER']}><EmployerApplicants /></ProtectedRoute>} />
          <Route path="/employer/profile" element={<ProtectedRoute roles={['EMPLOYER']}><EmployerProfile /></ProtectedRoute>} />
          <Route path="/employer/verification" element={<ProtectedRoute roles={['EMPLOYER']}><EmployerVerification /></ProtectedRoute>} />
          <Route path="/employer/interviews" element={<ProtectedRoute roles={['EMPLOYER']}><EmployerInterviews /></ProtectedRoute>} />
          <Route path="/employer/messages" element={<ProtectedRoute roles={['EMPLOYER']}><EmployerMessages /></ProtectedRoute>} />
          <Route path="/employer/notifications" element={<ProtectedRoute roles={['EMPLOYER']}><SeekerNotifications navItems={employerNav} /></ProtectedRoute>} />
          <Route path="/employer/reports" element={<ProtectedRoute roles={['EMPLOYER']}><EmployerReports /></ProtectedRoute>} />
          <Route path="/employer/subscription" element={<ProtectedRoute roles={['EMPLOYER']}><EmployerSubscription /></ProtectedRoute>} />
          <Route path="/employer/settings" element={<ProtectedRoute roles={['EMPLOYER']}><EmployerSettings /></ProtectedRoute>} />

          {/* Admin */}
          <Route path="/admin" element={<ProtectedRoute roles={['ADMIN']}><AdminDashboard /></ProtectedRoute>} />
          <Route path="/admin/notifications" element={<ProtectedRoute roles={['ADMIN']}><SeekerNotifications navItems={adminNav} /></ProtectedRoute>} />
          <Route path="/admin/users" element={<ProtectedRoute roles={['ADMIN']}><AdminUsers /></ProtectedRoute>} />
          <Route path="/admin/seekers" element={<ProtectedRoute roles={['ADMIN']}><AdminUsers initialRole="JOB_SEEKER" /></ProtectedRoute>} />
          <Route path="/admin/jobs" element={<ProtectedRoute roles={['ADMIN']}><AdminJobs /></ProtectedRoute>} />
          <Route path="/admin/featured" element={<ProtectedRoute roles={['ADMIN']}><AdminJobs featuredOnly /></ProtectedRoute>} />
          <Route path="/admin/categories" element={<ProtectedRoute roles={['ADMIN']}><AdminCategories /></ProtectedRoute>} />
          <Route path="/admin/locations" element={<ProtectedRoute roles={['ADMIN']}><AdminLocations /></ProtectedRoute>} />
          <Route path="/admin/subscriptions" element={<ProtectedRoute roles={['ADMIN']}><AdminSubscriptions /></ProtectedRoute>} />
          <Route path="/admin/payments" element={<ProtectedRoute roles={['ADMIN']}><AdminPayments /></ProtectedRoute>} />
          <Route path="/admin/content" element={<ProtectedRoute roles={['ADMIN']}><AdminContent /></ProtectedRoute>} />
          <Route path="/admin/announcements" element={<ProtectedRoute roles={['ADMIN']}><AdminAnnouncements /></ProtectedRoute>} />
          <Route path="/admin/companies" element={<ProtectedRoute roles={['ADMIN']}><AdminCompanies /></ProtectedRoute>} />
          <Route path="/admin/verification" element={<ProtectedRoute roles={['ADMIN']}><AdminCompanies verificationOnly /></ProtectedRoute>} />
          <Route path="/admin/applications" element={<ProtectedRoute roles={['ADMIN']}><AdminApplications /></ProtectedRoute>} />
          <Route path="/admin/audit-logs" element={<ProtectedRoute roles={['ADMIN']}><AdminAuditLogs /></ProtectedRoute>} />
          <Route path="/admin/profile" element={<ProtectedRoute roles={['ADMIN']}><AdminProfile /></ProtectedRoute>} />
          <Route path="/admin/settings" element={<ProtectedRoute roles={['ADMIN']}><AdminSettings /></ProtectedRoute>} />
          <Route path="/admin/analytics" element={<ProtectedRoute roles={['ADMIN']}><AdminAnalytics /></ProtectedRoute>} />
          <Route path="/admin/reports" element={<ProtectedRoute roles={['ADMIN']}><AdminReports /></ProtectedRoute>} />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          <PublicIntro />
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  )
}

export default App
