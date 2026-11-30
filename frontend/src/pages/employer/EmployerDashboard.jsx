import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { LayoutDashboard, Briefcase, PlusCircle, Users, Building2 } from 'lucide-react'
import DashboardLayout from '../../components/DashboardLayout'
import StatusBadge from '../../components/StatusBadge'
import LoadingSpinner from '../../components/LoadingSpinner'
import api from '../../lib/axios'

export const employerNav = [
  { to: '/employer', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/employer/jobs', label: 'My Jobs', icon: Briefcase },
  { to: '/employer/post-job', label: 'Post a Job', icon: PlusCircle },
  { to: '/employer/profile', label: 'Company Profile', icon: Building2 },
]

export default function EmployerDashboard() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/dashboard/employer').then((res) => setData(res.data.data)).finally(() => setLoading(false))
  }, [])

  if (loading) return <DashboardLayout navItems={employerNav} title="Employer Dashboard"><div className="flex justify-center py-20"><LoadingSpinner /></div></DashboardLayout>

  const stats = data?.stats || {}

  return (
    <DashboardLayout navItems={employerNav} title="Employer Dashboard">
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
        {[
          { label: 'Total Jobs', value: stats.totalJobs || 0, color: 'bg-blue-50 text-blue-600' },
          { label: 'Active Jobs', value: stats.activeJobs || 0, color: 'bg-green-50 text-green-600' },
          { label: 'Pending', value: stats.pendingJobs || 0, color: 'bg-yellow-50 text-yellow-600' },
          { label: 'Total Applicants', value: stats.totalApplications || 0, color: 'bg-purple-50 text-purple-600' },
          { label: 'To Review', value: stats.pendingReview || 0, color: 'bg-orange-50 text-orange-600' },
          { label: 'Hired', value: stats.hiredCount || 0, color: 'bg-teal-50 text-teal-600' },
        ].map(({ label, value, color }) => (
          <div key={label} className="card text-center">
            <div className={`text-2xl font-bold ${color.split(' ')[1]}`}>{value}</div>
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
