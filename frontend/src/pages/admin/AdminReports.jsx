import React, { useEffect, useState } from 'react'
import { ExternalLink, Search } from 'lucide-react'
import DashboardLayout from '../../components/DashboardLayout'
import LoadingSpinner from '../../components/LoadingSpinner'
import StatusBadge from '../../components/StatusBadge'
import api from '../../lib/axios'
import { adminNav } from './adminNav'

export default function AdminReports() {
  const [reports, setReports] = useState([])
  const [status, setStatus] = useState('PENDING')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState({})
  const [loading, setLoading] = useState(true)
  const [acting, setActing] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => { fetchReports() }, [page, status])

  const fetchReports = async (term = search) => {
    setLoading(true)
    try {
      const params = { page, limit: 15, ...(status && { status }), ...(term && { search: term }) }
      const res = await api.get('/reports/admin', { params })
      setReports(res.data.data.reports)
      setPagination(res.data.data.pagination)
      setError('')
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load reported vacancies.')
    } finally {
      setLoading(false)
    }
  }

  const updateStatus = async (report, nextStatus) => {
    const decision = ['RESOLVED', 'DISMISSED'].includes(nextStatus)
      ? window.prompt(nextStatus === 'RESOLVED' ? 'Describe the action taken to resolve this report:' : 'Explain why this report is dismissed:')
      : undefined
    if (['RESOLVED', 'DISMISSED'].includes(nextStatus) && !decision?.trim()) return
    setActing(report.id)
    setError('')
    try {
      await api.patch(`/reports/${report.id}/status`, { status: nextStatus, decision })
      await fetchReports()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update report.')
    } finally {
      setActing(null)
    }
  }

  return (
    <DashboardLayout navItems={adminNav} title="Reported Vacancies">
      <div className="card">
        <p className="mb-5 text-sm text-gray-600">Investigate reports without changing hiring decisions. Vacancy moderation is managed separately.</p>
        {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
        <form onSubmit={(event) => { event.preventDefault(); setPage(1); fetchReports(search) }} className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_13rem_auto]">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search vacancy, institution, or reporter" className="input-field pl-9 text-sm" />
          </div>
          <select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1) }} className="input-field text-sm" aria-label="Filter report status">
            <option value="">All report statuses</option>
            {['PENDING', 'UNDER_INVESTIGATION', 'RESOLVED', 'DISMISSED'].map((value) => <option key={value} value={value}>{value.replaceAll('_', ' ')}</option>)}
          </select>
          <button type="submit" className="btn-primary px-4 text-sm">Search</button>
        </form>

        {loading ? <div className="flex justify-center py-16"><LoadingSpinner /></div> : reports.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-200 py-12 text-center text-sm text-gray-500">No reported vacancies match these filters.</div>
        ) : (
          <div className="space-y-3">
            {reports.map((report) => (
              <article key={report.id} className="rounded-xl border border-gray-100 p-4">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-semibold text-gray-900">{report.job.title}</h2>
                      <StatusBadge status={report.status} />
                    </div>
                    <p className="mt-1 text-sm text-gray-600">{report.job.company.name} · Reported by {report.reporter.firstName} {report.reporter.lastName} ({report.reporter.email})</p>
                    <p className="mt-2 text-sm font-medium text-gray-800">Reason: {report.reason.replaceAll('_', ' ')}</p>
                    {report.details && <p className="mt-1 whitespace-pre-line text-sm text-gray-600">{report.details}</p>}
                    {report.adminDecision && <p className="mt-2 text-sm text-primary-800"><span className="font-medium">Decision:</span> {report.adminDecision}</p>}
                    <p className="mt-2 text-xs text-gray-400">Submitted {new Date(report.createdAt).toLocaleString()}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <a href={`/jobs/${report.job.id}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-xs font-medium text-gray-600 hover:bg-gray-50">
                      View vacancy <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                    {report.status === 'PENDING' && <button type="button" disabled={acting === report.id} onClick={() => updateStatus(report, 'UNDER_INVESTIGATION')} className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-medium text-blue-700 hover:bg-blue-100 disabled:opacity-50">Investigate</button>}
                    {['PENDING', 'UNDER_INVESTIGATION'].includes(report.status) && (
                      <>
                        <button type="button" disabled={acting === report.id} onClick={() => updateStatus(report, 'RESOLVED')} className="rounded-lg bg-green-50 px-3 py-2 text-xs font-medium text-green-700 hover:bg-green-100 disabled:opacity-50">Resolve</button>
                        <button type="button" disabled={acting === report.id} onClick={() => updateStatus(report, 'DISMISSED')} className="rounded-lg bg-gray-100 px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-200 disabled:opacity-50">Dismiss</button>
                      </>
                    )}
                  </div>
                </div>
              </article>
            ))}
            {pagination.pages > 1 && (
              <div className="flex items-center justify-center gap-3 pt-2">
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
