import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { LayoutDashboard, Users, Briefcase, Tag, Building2 } from 'lucide-react'
import DashboardLayout from '../../components/DashboardLayout'
import StatusBadge from '../../components/StatusBadge'
import LoadingSpinner from '../../components/LoadingSpinner'
import api from '../../lib/axios'

export const adminNav = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/jobs', label: 'Job Posts', icon: Briefcase },
  { to: '/admin/categories', label: 'Categories', icon: Tag },
  { to: '/admin/companies', label: 'Companies', icon: Building2 },
]

export default function AdminDashboard() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/dashboard/admin').then((res) => setData(res.data.data)).finally(() => setLoading(false))
  }, [])

  if (loading) return <DashboardLayout navItems={adminNav} title="Admin Dashboard"><div className="flex justify-center py-20"><LoadingSpinner /></div></DashboardLayout>

  const stats = data?.stats || {}

  return (
    <DashboardLayout navItems={adminNav} title="Admin Dashboard">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total Users', value: stats.totalUsers || 0, sub: `${stats.totalEmployers || 0} employers`, color: 'text-blue-600' },
          { label: 'Job Seekers', value: stats.totalSeekers || 0, color: 'text-purple-600' },
          { label: 'Total Jobs', value: stats.totalJobs || 0, sub: `${stats.pendingJobs || 0} pending`, color: 'text-orange-600' },
          { label: 'Applications', value: stats.totalApplications || 0, color: 'text-green-600' },
          { label: 'Companies', value: stats.totalCompanies || 0, color: 'text-teal-600' },
          { label: 'Active Jobs', value: stats.approvedJobs || 0, color: 'text-emerald-600' },
          { label: 'Pending Review', value: stats.pendingJobs || 0, color: 'text-red-600' },
          { label: 'Categories', value: '-', color: 'text-gray-600' },
        ].map(({ label, value, sub, color }) => (
          <div key={label} className="card">
            <div className={`text-2xl font-bold ${color}`}>{value}</div>
            <div className="text-sm text-gray-500 mt-1">{label}</div>
            {sub && <div className="text-xs text-gray-400">{sub}</div>}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Recent jobs */}
        <div className="card">
          <div className="flex justify-between items-center mb-4">
            <h2 className="font-semibold">Recent Job Posts</h2>
            <Link to="/admin/jobs" className="text-sm text-primary-600 hover:underline">View all</Link>
          </div>
          <div className="space-y-2">
            {data?.recentJobs?.map((job) => (
              <div key={job.id} className="flex items-center justify-between p-2 hover:bg-gray-50 rounded-lg">
                <div>
                  <p className="text-sm font-medium">{job.title}</p>
                  <p className="text-xs text-gray-500">{job.company?.name}</p>
                </div>
                <StatusBadge status={job.status} />
              </div>
            ))}
          </div>
        </div>

        {/* Recent users */}
        <div className="card">
          <div className="flex justify-between items-center mb-4">
            <h2 className="font-semibold">Recent Users</h2>
            <Link to="/admin/users" className="text-sm text-primary-600 hover:underline">View all</Link>
          </div>
          <div className="space-y-2">
            {data?.recentUsers?.map((u) => (
              <div key={u.id} className="flex items-center justify-between p-2 hover:bg-gray-50 rounded-lg">
                <div>
                  <p className="text-sm font-medium">{u.firstName} {u.lastName}</p>
                  <p className="text-xs text-gray-500">{u.email}</p>
                </div>
                <span className={`badge ${u.role === 'EMPLOYER' ? 'bg-blue-100 text-blue-700' : u.role === 'ADMIN' ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-700'}`}>
                  {u.role.replace('_', ' ')}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}
