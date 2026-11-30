import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { LayoutDashboard, User, FileText, Search, ExternalLink } from 'lucide-react'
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

export default function SeekerApplications() {
  const [applications, setApplications] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/applications/my').then((res) => setApplications(res.data.data.applications)).finally(() => setLoading(false))
  }, [])

  if (loading) return <DashboardLayout navItems={navItems} title="My Applications"><div className="flex justify-center py-20"><LoadingSpinner /></div></DashboardLayout>

  return (
    <DashboardLayout navItems={navItems} title="My Applications">
      <div className="card">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-semibold">All Applications <span className="text-gray-400 font-normal text-sm">({applications.length})</span></h2>
          <Link to="/jobs" className="btn-primary text-sm py-1.5 px-3">Browse Jobs</Link>
        </div>

        {applications.length === 0 ? (
          <div className="text-center py-16">
            <FileText className="w-12 h-12 text-gray-200 mx-auto mb-3" />
            <p className="text-gray-500">You haven't applied to any jobs yet.</p>
            <Link to="/jobs" className="text-primary-600 hover:underline text-sm mt-2 block">Browse available jobs</Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-gray-500 border-b border-gray-100">
                <th className="pb-3 font-medium">Job Title</th>
                <th className="pb-3 font-medium">Company</th>
                <th className="pb-3 font-medium">Category</th>
                <th className="pb-3 font-medium">Applied On</th>
                <th className="pb-3 font-medium">Status</th>
                <th className="pb-3 font-medium"></th>
              </tr></thead>
              <tbody className="divide-y divide-gray-50">
                {applications.map((app) => (
                  <tr key={app.id} className="hover:bg-gray-50">
                    <td className="py-3 font-medium text-gray-900">{app.job?.title}</td>
                    <td className="py-3 text-gray-500">{app.job?.company?.name}</td>
                    <td className="py-3 text-gray-500">{app.job?.category?.name}</td>
                    <td className="py-3 text-gray-500">{new Date(app.createdAt).toLocaleDateString()}</td>
                    <td className="py-3"><StatusBadge status={app.status} /></td>
                    <td className="py-3">
                      <Link to={`/jobs/${app.job?.id}`} className="text-primary-600 hover:underline inline-flex items-center gap-1">
                        View <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                    </td>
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
