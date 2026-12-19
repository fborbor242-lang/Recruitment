import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { FileText, ExternalLink, XCircle } from 'lucide-react'
import DashboardLayout from '../../components/DashboardLayout'
import StatusBadge from '../../components/StatusBadge'
import LoadingSpinner from '../../components/LoadingSpinner'
import api from '../../lib/axios'
import { seekerNav } from './seekerNav'

export default function SeekerApplications() {
  const [applications, setApplications] = useState([])
  const [loading, setLoading] = useState(true)
  const [withdrawing, setWithdrawing] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/applications/my')
      .then((res) => setApplications(res.data.data.applications))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load applications.'))
      .finally(() => setLoading(false))
  }, [])

  const withdrawApplication = async (application) => {
    const confirmed = window.confirm('Withdrawing may be irreversible. Do you want to withdraw this application?')
    if (!confirmed) return

    setWithdrawing(application.id)
    setError('')
    try {
      const response = await api.patch(`/applications/${application.id}/withdraw`)
      setApplications((current) => current.map((item) => item.id === application.id
        ? { ...item, ...response.data.data.application }
        : item))
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to withdraw application.')
    } finally {
      setWithdrawing(null)
    }
  }

  if (loading) return <DashboardLayout navItems={seekerNav} title="My Applications"><div className="flex justify-center py-20"><LoadingSpinner /></div></DashboardLayout>

  return (
    <DashboardLayout navItems={seekerNav} title="My Applications">
      <div className="card">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-semibold">All Applications <span className="text-gray-400 font-normal text-sm">({applications.length})</span></h2>
          <Link to="/jobs" className="btn-primary text-sm py-1.5 px-3">Browse Jobs</Link>
        </div>
        {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

        {applications.length === 0 ? (
          <div className="text-center py-16">
            <FileText className="w-12 h-12 text-gray-200 mx-auto mb-3" />
            <p className="text-gray-500">You haven't applied to any jobs yet.</p>
            <Link to="/jobs" className="text-primary-600 hover:underline text-sm mt-2 block">Browse available jobs</Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[68rem] text-sm">
              <thead className="sticky top-0 z-10 bg-gradient-to-r from-primary-800 to-primary-900">
                <tr className="border-b border-primary-700 text-left text-xs uppercase tracking-wide text-white">
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">Reference</th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">Job Title</th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">Institution</th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">Applied On</th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">Last Updated</th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">Status</th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {applications.map((app) => (
                  <tr key={app.id} className="hover:bg-gray-50">
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-gray-500">{app.id.slice(0, 8).toUpperCase()}</td>
                    <td className="whitespace-nowrap px-4 py-3 font-medium text-gray-900">{app.job?.title}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-500">{app.job?.company?.name}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-500">{new Date(app.createdAt).toLocaleDateString()}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-500">{new Date(app.updatedAt).toLocaleDateString()}</td>
                    <td className="whitespace-nowrap px-4 py-3"><StatusBadge status={app.status} /></td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <div className="flex items-center gap-3">
                        {app.job?.id && (
                          <Link to={`/jobs/${app.job.id}`} className="inline-flex items-center gap-1 text-primary-700 hover:underline">
                            Vacancy <ExternalLink className="h-3.5 w-3.5" />
                          </Link>
                        )}
                        {['PENDING', 'REVIEWED'].includes(app.status) && (
                          <button
                            type="button"
                            onClick={() => withdrawApplication(app)}
                            disabled={withdrawing === app.id}
                            className="inline-flex items-center gap-1 text-red-600 hover:text-red-700 disabled:opacity-50"
                          >
                            <XCircle className="h-4 w-4" />
                            {withdrawing === app.id ? 'Withdrawing…' : 'Withdraw'}
                          </button>
                        )}
                      </div>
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
