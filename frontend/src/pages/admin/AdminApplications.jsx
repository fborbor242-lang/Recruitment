import React, { useEffect, useState } from 'react'
import { Search } from 'lucide-react'
import DashboardLayout from '../../components/DashboardLayout'
import LoadingSpinner from '../../components/LoadingSpinner'
import StatusBadge from '../../components/StatusBadge'
import api from '../../lib/axios'
import { adminNav } from './adminNav'

export default function AdminApplications() {
  const [applications, setApplications] = useState([])
  const [pagination, setPagination] = useState({})
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => { fetchApplications() }, [page, status])

  const fetchApplications = async (term = search) => {
    setLoading(true)
    try {
      const params = { page, limit: 20 }
      if (term) params.search = term
      if (status) params.status = status
      if (from) params.from = from
      if (to) params.to = to
      const res = await api.get('/applications/admin', { params })
      setApplications(res.data.data.applications)
      setPagination(res.data.data.pagination)
      setError('')
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load application activity.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <DashboardLayout navItems={adminNav} title="Applications Monitoring">
      <div className="card">
        <p className="mb-5 text-sm text-gray-600">
          Read-only platform monitoring. Institutions retain all candidate review and hiring decisions.
        </p>
        {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
        <form onSubmit={(event) => { event.preventDefault(); setPage(1); fetchApplications(search) }} className="mb-5 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-5">
          <div className="relative xl:col-span-2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search candidate, vacancy, or institution" className="input-field pl-9 text-sm" />
          </div>
          <select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1) }} className="input-field text-sm" aria-label="Filter by application status">
            <option value="">All statuses</option>
            {['PENDING', 'REVIEWED', 'SHORTLISTED', 'INTERVIEW_SCHEDULED', 'INTERVIEWED', 'ASSESSMENT', 'OFFERED', 'REJECTED', 'HIRED', 'WITHDRAWN'].map((value) => <option key={value} value={value}>{value.replaceAll('_', ' ')}</option>)}
          </select>
          <input type="date" value={from} onChange={(event) => setFrom(event.target.value)} className="input-field text-sm" aria-label="From date" />
          <div className="flex gap-2">
            <input type="date" value={to} onChange={(event) => setTo(event.target.value)} className="input-field min-w-0 text-sm" aria-label="To date" />
            <button type="submit" className="btn-primary px-4 text-sm">Filter</button>
          </div>
        </form>

        <p className="mb-3 text-sm text-gray-500">{pagination.total ?? 0} applications</p>
        {loading ? <div className="flex justify-center py-16"><LoadingSpinner /></div> : applications.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-200 py-12 text-center text-sm text-gray-500">No applications match these filters.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[54rem] text-sm">
              <thead className="sticky top-0 z-10 bg-gradient-to-r from-primary-800 to-primary-900">
                <tr className="border-b border-primary-700 text-left text-xs uppercase tracking-wide text-white">
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">Candidate</th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">Email</th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">Vacancy</th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">Institution</th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">Status</th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">Submitted</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {applications.map((application) => (
                  <tr key={application.id} className="hover:bg-gray-50">
                    <td className="whitespace-nowrap px-4 py-3 font-medium text-gray-800">{application.user.firstName} {application.user.lastName}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-500">{application.user.email}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-700">{application.job.title}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-500">{application.job.company.name}</td>
                    <td className="whitespace-nowrap px-4 py-3"><StatusBadge status={application.status} /></td>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-500">{new Date(application.createdAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {pagination.pages > 1 && (
              <div className="mt-5 flex items-center justify-center gap-3">
                <button disabled={page === 1} onClick={() => setPage((current) => current - 1)} className="rounded-lg border px-3 py-1.5 text-sm disabled:opacity-40">Previous</button>
                <span className="text-sm text-gray-500">Page {page} of {pagination.pages}</span>
                <button disabled={page === pagination.pages} onClick={() => setPage((current) => current + 1)} className="rounded-lg border px-3 py-1.5 text-sm disabled:opacity-40">Next</button>
              </div>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
