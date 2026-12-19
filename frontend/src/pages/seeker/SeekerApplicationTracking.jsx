import React, { useEffect, useState } from 'react'
import { Clock3, FileText } from 'lucide-react'
import DashboardLayout from '../../components/DashboardLayout'
import LoadingSpinner from '../../components/LoadingSpinner'
import StatusBadge from '../../components/StatusBadge'
import api from '../../lib/axios'
import { seekerNav } from './seekerNav'

const statusLabel = (status) => status.toLowerCase().replaceAll('_', ' ')

export default function SeekerApplicationTracking() {
  const [applications, setApplications] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/applications/my')
      .then((response) => setApplications(response.data.data.applications))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load application history.'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <DashboardLayout navItems={seekerNav} title="Application Tracking"><div className="flex justify-center py-20"><LoadingSpinner /></div></DashboardLayout>

  return (
    <DashboardLayout navItems={seekerNav} title="Application Tracking">
      {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {applications.length === 0 ? (
        <div className="card py-14 text-center">
          <FileText className="mx-auto mb-3 h-10 w-10 text-gray-300" />
          <p className="text-gray-600">Your application progress will appear here after you apply for a vacancy.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {applications.map((application) => (
            <section key={application.id} className="card">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-semibold text-gray-900">{application.job.title}</h2>
                  <p className="mt-1 text-sm text-gray-500">{application.job.company.name} · Submitted {new Date(application.createdAt).toLocaleDateString()}</p>
                </div>
                <StatusBadge status={application.status} />
              </div>
              <ol className="mt-5 space-y-4 border-l-2 border-gray-100 pl-5">
                {application.statusHistory?.length ? application.statusHistory.map((event) => (
                  <li key={event.id} className="relative">
                    <span className="absolute -left-[1.65rem] top-1 h-3 w-3 rounded-full bg-primary-600 ring-4 ring-white" />
                    <p className="text-sm font-medium capitalize text-gray-800">{statusLabel(event.status)}</p>
                    <p className="mt-0.5 text-xs text-gray-500">{new Date(event.createdAt).toLocaleString()}</p>
                  </li>
                )) : (
                  <li className="relative text-sm text-gray-500">
                    <Clock3 className="absolute -left-[1.65rem] top-0.5 h-3.5 w-3.5 text-gray-400" />
                    Status history is not available for applications submitted before history tracking was introduced. Current status: <span className="capitalize">{statusLabel(application.status)}</span>.
                  </li>
                )}
              </ol>
            </section>
          ))}
        </div>
      )}
    </DashboardLayout>
  )
}
