import React, { useEffect, useState } from 'react'
import { Search, ExternalLink, CheckCircle, XCircle, ShieldAlert } from 'lucide-react'
import DashboardLayout from '../../components/DashboardLayout'
import LoadingSpinner from '../../components/LoadingSpinner'
import StatusBadge from '../../components/StatusBadge'
import api from '../../lib/axios'
import { adminNav } from './adminNav'

const INSTITUTION_STATUSES = [
  ['PENDING_VERIFICATION', 'Pending verification'],
  ['VERIFIED', 'Verified'],
  ['REJECTED', 'Rejected'],
  ['SUSPENDED', 'Suspended'],
]

export default function AdminCompanies({ verificationOnly = false }) {
  const [companies, setCompanies] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState(verificationOnly ? 'PENDING_VERIFICATION' : '')
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState({})
  const [error, setError] = useState('')
  const [updatingId, setUpdatingId] = useState(null)

  useEffect(() => { fetchCompanies() }, [page, statusFilter])

  const fetchCompanies = async (term = search) => {
    setLoading(true)
    try {
      const params = {
        page,
        limit: 15,
        ...(term && { search: term }),
        ...(statusFilter && { status: statusFilter }),
      }
      const res = await api.get('/companies/admin', { params })
      setCompanies(res.data.data.companies)
      setPagination(res.data.data.pagination)
      setError('')
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load institutions.')
    } finally {
      setLoading(false)
    }
  }

  const updateStatus = async (company, status) => {
    let reason
    if (['REJECTED', 'SUSPENDED', 'PENDING_VERIFICATION'].includes(status)) {
      reason = window.prompt('Enter the reason or instructions to share with the institution:')
      if (!reason?.trim()) return
    } else if (!window.confirm(`Verify ${company.name} and allow it to publish eligible vacancies?`)) {
      return
    }

    setUpdatingId(company.id)
    setError('')
    try {
      await api.patch(`/companies/admin/${company.id}/verification`, { status, reason })
      await fetchCompanies()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update institution status.')
    } finally {
      setUpdatingId(null)
    }
  }

  const title = verificationOnly ? 'Institution Verification' : 'Institutions'

  return (
    <DashboardLayout navItems={adminNav} title={title}>
      <div className="card">
        {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
        <div className="mb-5 flex flex-col gap-3 lg:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="search"
              placeholder="Search institution, representative, or location..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && fetchCompanies(search)}
              className="input-field pl-9 text-sm"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }}
            className="input-field text-sm lg:w-56"
            aria-label="Filter by verification status"
          >
            <option value="">All verification statuses</option>
            {INSTITUTION_STATUSES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          <button onClick={() => fetchCompanies(search)} className="btn-primary text-sm py-2 px-4">Search</button>
        </div>

        <p className="mb-3 text-sm text-gray-500">{pagination.total ?? 0} institutions</p>
        {loading ? <div className="flex justify-center py-16"><LoadingSpinner /></div> : companies.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-200 py-12 text-center text-sm text-gray-500">
            No institutions match these filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[58rem] text-sm">
              <thead>
                <tr className="border-b border-gray-100 text-left text-gray-500">
                  <th className="pb-3 font-medium">Institution</th>
                  <th className="pb-3 font-medium">Representative</th>
                  <th className="pb-3 font-medium">Location</th>
                  <th className="pb-3 font-medium">Vacancies</th>
                  <th className="pb-3 font-medium">Status</th>
                  <th className="pb-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {companies.map((company) => (
                  <tr key={company.id} className="align-top hover:bg-gray-50">
                    <td className="py-3">
                      <p className="font-medium text-gray-900">{company.name}</p>
                      <p className="mt-1 text-xs text-gray-500">{company.industry || 'Organization'} · {new Date(company.createdAt).toLocaleDateString()}</p>
                      {company.verificationReason && <p className="mt-1 max-w-xs text-xs text-amber-700">{company.verificationReason}</p>}
                      {company.verificationNotes && <p className="mt-1 max-w-xs text-xs text-gray-500">Internal: {company.verificationNotes}</p>}
                    </td>
                    <td className="py-3 text-gray-600">
                      {company.user ? <>{company.user.firstName} {company.user.lastName}<br /><span className="text-xs text-gray-500">{company.user.email}</span></> : '—'}
                    </td>
                    <td className="py-3 text-gray-500">{company.location || '—'}</td>
                    <td className="py-3 text-gray-500">{company._count?.jobs || 0}</td>
                    <td className="py-3"><StatusBadge status={company.status} /></td>
                    <td className="py-3">
                      <div className="flex min-w-32 flex-wrap gap-2">
                        {company.status !== 'VERIFIED' && (
                          <button
                            type="button"
                            onClick={() => updateStatus(company, 'VERIFIED')}
                            disabled={updatingId === company.id}
                            title="Verify institution"
                            className="inline-flex items-center gap-1 rounded-md bg-green-50 px-2 py-1 text-xs font-medium text-green-700 hover:bg-green-100 disabled:opacity-50"
                          >
                            <CheckCircle className="h-3.5 w-3.5" /> Verify
                          </button>
                        )}
                        {company.status !== 'REJECTED' && (
                          <button
                            type="button"
                            onClick={() => updateStatus(company, 'REJECTED')}
                            disabled={updatingId === company.id}
                            title="Reject institution"
                            className="inline-flex items-center gap-1 rounded-md bg-red-50 px-2 py-1 text-xs font-medium text-red-700 hover:bg-red-100 disabled:opacity-50"
                          >
                            <XCircle className="h-3.5 w-3.5" /> Reject
                          </button>
                        )}
                        {company.status !== 'SUSPENDED' && company.status === 'VERIFIED' && (
                          <button
                            type="button"
                            onClick={() => updateStatus(company, 'SUSPENDED')}
                            disabled={updatingId === company.id}
                            title="Suspend institution"
                            className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-1 text-xs font-medium text-amber-700 hover:bg-amber-100 disabled:opacity-50"
                          >
                            <ShieldAlert className="h-3.5 w-3.5" /> Suspend
                          </button>
                        )}
                        {company.website && (
                          <a href={company.website} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 px-2 py-1 text-xs text-primary-700 hover:underline">
                            Website <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {pagination.pages > 1 && (
              <div className="mt-5 flex justify-center gap-2">
                <button disabled={page === 1} onClick={() => setPage((p) => p - 1)} className="rounded-lg border px-3 py-1.5 text-sm disabled:opacity-40">Prev</button>
                <span className="px-3 py-1.5 text-sm text-gray-500">Page {page} of {pagination.pages}</span>
                <button disabled={page === pagination.pages} onClick={() => setPage((p) => p + 1)} className="rounded-lg border px-3 py-1.5 text-sm disabled:opacity-40">Next</button>
              </div>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
