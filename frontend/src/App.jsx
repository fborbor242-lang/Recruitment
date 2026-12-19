import React from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './contexts/AuthContext'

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

// Seeker dashboard
import SeekerDashboard from './pages/seeker/SeekerDashboard'
import SeekerProfile from './pages/seeker/SeekerProfile'
import SeekerApplications from './pages/seeker/SeekerApplications'
import SeekerJobs from './pages/seeker/SeekerJobs'

// Employer dashboard
import EmployerDashboard from './pages/employer/EmployerDashboard'
import EmployerJobs from './pages/employer/EmployerJobs'
import EmployerPostJob from './pages/employer/EmployerPostJob'
import EmployerApplicants from './pages/employer/EmployerApplicants'
import EmployerProfile from './pages/employer/EmployerProfile'

// Admin dashboard
import AdminDashboard from './pages/admin/AdminDashboard'
import AdminUsers from './pages/admin/AdminUsers'
import AdminJobs from './pages/admin/AdminJobs'
import AdminCategories from './pages/admin/AdminCategories'
import AdminCompanies from './pages/admin/AdminCompanies'

// Protected route wrapper
const ProtectedRoute = ({ children, roles }) => {
  const { user, loading } = useAuth()
  if (loading) return <div className="flex items-center justify-center min-h-screen"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div></div>
  if (!user) return <Navigate to="/login" replace />
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />
  return children
}

function App() {
  return (
    <BrowserRouter>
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

          {/* Job Seeker */}
          <Route path="/seeker" element={<ProtectedRoute roles={['JOB_SEEKER']}><SeekerDashboard /></ProtectedRoute>} />
          <Route path="/seeker/profile" element={<ProtectedRoute roles={['JOB_SEEKER']}><SeekerProfile /></ProtectedRoute>} />
          <Route path="/seeker/applications" element={<ProtectedRoute roles={['JOB_SEEKER']}><SeekerApplications /></ProtectedRoute>} />
          <Route path="/seeker/jobs" element={<ProtectedRoute roles={['JOB_SEEKER']}><SeekerJobs /></ProtectedRoute>} />

          {/* Employer */}
          <Route path="/employer" element={<ProtectedRoute roles={['EMPLOYER']}><EmployerDashboard /></ProtectedRoute>} />
          <Route path="/employer/jobs" element={<ProtectedRoute roles={['EMPLOYER']}><EmployerJobs /></ProtectedRoute>} />
          <Route path="/employer/post-job" element={<ProtectedRoute roles={['EMPLOYER']}><EmployerPostJob /></ProtectedRoute>} />
          <Route path="/employer/jobs/:jobId/applicants" element={<ProtectedRoute roles={['EMPLOYER']}><EmployerApplicants /></ProtectedRoute>} />
          <Route path="/employer/profile" element={<ProtectedRoute roles={['EMPLOYER']}><EmployerProfile /></ProtectedRoute>} />

          {/* Admin */}
          <Route path="/admin" element={<ProtectedRoute roles={['ADMIN']}><AdminDashboard /></ProtectedRoute>} />
          <Route path="/admin/users" element={<ProtectedRoute roles={['ADMIN']}><AdminUsers /></ProtectedRoute>} />
          <Route path="/admin/jobs" element={<ProtectedRoute roles={['ADMIN']}><AdminJobs /></ProtectedRoute>} />
          <Route path="/admin/categories" element={<ProtectedRoute roles={['ADMIN']}><AdminCategories /></ProtectedRoute>} />
          <Route path="/admin/companies" element={<ProtectedRoute roles={['ADMIN']}><AdminCompanies /></ProtectedRoute>} />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
