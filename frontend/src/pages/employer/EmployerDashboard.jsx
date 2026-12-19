import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import DashboardLayout from '../../components/DashboardLayout'
import StatusBadge from '../../components/StatusBadge'
import LoadingSpinner from '../../components/LoadingSpinner'
import api from '../../lib/axios'
import { employerNav } from './employerNav'

export default function EmployerDashboard() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/dashboard/employer')
      .then((res) => setData(res.data.data))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load employer dashboard.'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <DashboardLayout navItems={employerNav} title="Employer Dashboard"><div className="flex justify-center py-20"><LoadingSpinner /></div></DashboardLayout>
  if (error) return <DashboardLayout navItems={employerNav} title="Employer Dashboard"><p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p></DashboardLayout>

  const stats = data?.stats || {}

  return (
    <DashboardLayout navItems={employerNav} title="Employer Dashboard">
      <div className="grid grid-cols-2 gap-4 mb-6 md:grid-cols-3 xl:grid-cols-4">
        {[
          { label: 'Total vacancies', value: stats.totalJobs || 0, color: 'text-blue-600' },
          { label: 'Published', value: stats.activeJobs || 0, color: 'text-green-600' },
          { label: 'Drafts', value: stats.draftJobs || 0, color: 'text-gray-600' },
          { label: 'Pending approval', value: stats.pendingJobs || 0, color: 'text-yellow-700' },
          { label: 'Closed', value: stats.closedJobs || 0, color: 'text-gray-700' },
          { label: 'Expired', value: stats.expiredJobs || 0, color: 'text-red-600' },
          { label: 'Applicants', value: stats.totalApplications || 0, color: 'text-purple-600' },
          { label: 'To review', value: stats.pendingReview || 0, color: 'text-orange-600' },
          { label: 'Shortlisted', value: stats.shortlistedCount || 0, color: 'text-primary-700' },
          { label: 'Interviews', value: stats.scheduledInterviews || 0, color: 'text-indigo-600' },
          { label: 'Hired', value: stats.hiredCount || 0, color: 'text-teal-600' },
          { label: 'Vacancy views', value: stats.totalViews || 0, color: 'text-sky-700' },
        ].map(({ label, value, color }) => (
          <div key={label} className="card text-center">
            <div className={`text-2xl font-bold ${color}`}>{value}</div>
            <div className="text-xs text-gray-500 mt-1">{label}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Recent Jobs */}
        <div className="card">
          <div className="flex justify-between items-center mb-4">
            <h2 className="font-semibold">Recent Job Posts</h2>
            <Link to="/employer/jobs" className="text-sm text-primary-600 hover:underline">View all</Link>
          </div>
          {data?.recentJobs?.length === 0 ? (
            <div className="text-center py-8 text-gray-400">
              <p className="mb-2">No jobs yet.</p>
              <Link to="/employer/post-job" className="btn-primary text-sm py-1.5 px-4">Post a Job</Link>
            </div>
          ) : (
            <div className="space-y-3">
              {data.recentJobs.map((job) => (
                <div key={job.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-medium text-sm text-gray-900">{job.title}</p>
                    <p className="text-xs text-gray-500">{job._count?.applications || 0} applicants · {job.category?.name}</p>
                  </div>
                  <StatusBadge status={job.status} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Applications */}
        <div className="card">
          <div className="flex justify-between items-center mb-4">
            <h2 className="font-semibold">Recent Applications</h2>
            <Link to="/employer/applicants" className="text-sm text-primary-600 hover:underline">Review all</Link>
          </div>
          {data?.recentApplications?.length === 0 ? (
            <div className="text-center py-8 text-gray-400">No applications yet.</div>
          ) : (
            <div className="space-y-3">
              {data.recentApplications.map((app) => (
                <div key={app.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-medium text-sm">{app.user?.firstName} {app.user?.lastName}</p>
                    <p className="text-xs text-gray-500">{app.job?.title} · {app.user?.jobSeekerProfile?.headline || 'No headline'}</p>
                  </div>
                  <StatusBadge status={app.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  )
}
