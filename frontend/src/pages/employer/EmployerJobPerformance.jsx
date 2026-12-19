import React, { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Eye, Users } from 'lucide-react'
import DashboardLayout from '../../components/DashboardLayout'
import LoadingSpinner from '../../components/LoadingSpinner'
import api from '../../lib/axios'
import { employerNav } from './employerNav'

export default function EmployerJobPerformance() {
  const { jobId } = useParams()
  const [performance, setPerformance] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get(`/jobs/employer/${jobId}/performance`)
      .then((response) => setPerformance(response.data.data.performance))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load vacancy performance.'))
      .finally(() => setLoading(false))
  }, [jobId])

  if (loading) return <DashboardLayout navItems={employerNav} title="Vacancy Performance"><div className="flex justify-center py-20"><LoadingSpinner /></div></DashboardLayout>
  if (error) return <DashboardLayout navItems={employerNav} title="Vacancy Performance"><p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-700">{error}</p></DashboardLayout>

  return (
    <DashboardLayout navItems={employerNav} title="Vacancy Performance">
      <Link to="/employer/jobs" className="mb-5 inline-flex items-center gap-1 text-sm text-gray-500 hover:text-primary-700"><ArrowLeft className="h-4 w-4" />Back to vacancies</Link>
      <section className="card">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><h2 className="text-xl font-semibold">{performance.job.title}</h2><p className="text-sm text-gray-500">Created {new Date(performance.job.createdAt).toLocaleDateString()}</p></div>
          <Link to={`/employer/jobs/${performance.job.id}/applicants`} className="btn-primary inline-flex items-center gap-2 text-sm"><Users className="h-4 w-4" />Review applicants</Link>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <div className="rounded-lg bg-blue-50 p-4"><p className="flex items-center gap-2 text-sm text-blue-800"><Eye className="h-4 w-4" />Views</p><p className="mt-1 text-2xl font-bold text-blue-900">{performance.views}</p></div>
          <div className="rounded-lg bg-purple-50 p-4"><p className="flex items-center gap-2 text-sm text-purple-800"><Users className="h-4 w-4" />Applications</p><p className="mt-1 text-2xl font-bold text-purple-900">{performance.totalApplications}</p></div>
          <div className="rounded-lg bg-green-50 p-4"><p className="text-sm text-green-800">Application rate</p><p className="mt-1 text-2xl font-bold text-green-900">{performance.applicationRate}%</p></div>
        </div>
        <h3 className="mt-6 font-semibold">Application status breakdown</h3>
        {!Object.keys(performance.applicationStatuses).length ? <p className="mt-2 text-sm text-gray-500">No applications received.</p> : (
          <ul className="mt-2 divide-y divide-gray-100">
            {Object.entries(performance.applicationStatuses).map(([status, count]) => <li key={status} className="flex justify-between py-2 text-sm"><span>{status.replaceAll('_', ' ')}</span><span className="font-semibold">{count}</span></li>)}
          </ul>
        )}
      </section>
    </DashboardLayout>
  )
}
