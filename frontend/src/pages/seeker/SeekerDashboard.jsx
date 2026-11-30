import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { LayoutDashboard, User, FileText, Search, Briefcase, Clock, CheckCircle, XCircle, Star } from 'lucide-react'
import DashboardLayout from '../../components/DashboardLayout'
import StatusBadge from '../../components/StatusBadge'
import LoadingSpinner from '../../components/LoadingSpinner'
import api from '../../lib/axios'

const navItems = [
  { to: '/seeker', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/seeker/profile', label: 'My Profile', icon: User },
  { to: '/seeker/applications', label: 'My Applications', icon: FileText },
  { to: '/seeker/jobs', label: 'Browse Jobs', icon: Search },
]

export default function SeekerDashboard() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/dashboard/seeker').then((res) => setData(res.data.data)).finally(() => setLoading(false))
  }, [])

  if (loading) return <DashboardLayout navItems={navItems} title="Dashboard"><div className="flex justify-center py-20"><LoadingSpinner /></div></DashboardLayout>

  const stats = data?.stats || {}

  return (
    <DashboardLayout navItems={navItems} title="Job Seeker Dashboard">
      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total Applied', value: stats.totalApplications || 0, icon: Briefcase, color: 'bg-blue-50 text-blue-600' },
          { label: 'Pending', value: stats.pendingApplications || 0, icon: Clock, color: 'bg-yellow-50 text-yellow-600' },
          { label: 'Shortlisted', value: stats.shortlistedApplications || 0, icon: Star, color: 'bg-purple-50 text-purple-600' },
          { label: 'Hired', value: stats.hiredApplications || 0, icon: CheckCircle, color: 'bg-green-50 text-green-600' },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="card">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${color}`}><Icon className="w-5 h-5" /></div>
              <div>
                <div className="text-2xl font-bold text-gray-900">{value}</div>
                <div className="text-sm text-gray-500">{label}</div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Profile completion warning */}
      {!stats.profileComplete && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6 flex items-center justify-between">
          <div>
            <p className="font-medium text-amber-800">Complete your profile</p>
            <p className="text-sm text-amber-600">Add your headline, skills, and upload a CV to get more visibility.</p>
          </div>
          <Link to="/seeker/profile" className="text-sm bg-amber-600 text-white px-4 py-2 rounded-lg hover:bg-amber-700">Complete Profile</Link>
        </div>
      )}

      {/* Recent Applications */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">Recent Applications</h2>
          <Link to="/seeker/applications" className="text-sm text-primary-600 hover:underline">View all</Link>
        </div>
        {data?.recentApplications?.length === 0 ? (
          <div className="text-center py-8 text-gray-400">
            <p>No applications yet.</p>
            <Link to="/jobs" className="text-primary-600 hover:underline text-sm mt-1 block">Browse jobs</Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-gray-500 border-b border-gray-100">
                <th className="pb-2 font-medium">Job</th>
                <th className="pb-2 font-medium">Company</th>
                <th className="pb-2 font-medium">Date</th>
                <th className="pb-2 font-medium">Status</th>
              </tr></thead>
              <tbody className="divide-y divide-gray-50">
                {data.recentApplications.map((app) => (
                  <tr key={app.id} className="hover:bg-gray-50">
                    <td className="py-3 font-medium text-gray-900">{app.job?.title}</td>
                    <td className="py-3 text-gray-500">{app.job?.company?.name}</td>
                    <td className="py-3 text-gray-500">{new Date(app.createdAt).toLocaleDateString()}</td>
                    <td className="py-3"><StatusBadge status={app.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
