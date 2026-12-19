import React, { useEffect, useState } from 'react'
import { Search, ExternalLink, CheckCircle, XCircle, ShieldAlert } from 'lucide-react'
import DashboardLayout from '../../components/DashboardLayout'
import LoadingSpinner from '../../components/LoadingSpinner'
import StatusBadge from '../../components/StatusBadge'
import api from '../../lib/axios'
import { adminNav } from './adminNav'

const INSTITUTION_STATUSES = [
  ['PENDING_VERIFICATION', 'Pending verification'],
  ['UNDER_REVIEW', 'Under review'],
  ['VERIFIED', 'Verified'],
  ['REJECTED', 'Rejected'],
  ['SUSPENDED', 'Suspended'],
]

export default function AdminCompanies({ verificationOnly = false }) {
  const [companies, setCompanies] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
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

    const downloadDocument = async (document) => {
      try {
        const response = await api.get(`/companies/admin/verification-documents/${document.id}/download`, { responseType: 'blob' })
        const url = URL.createObjectURL(response.data)
        const link = window.document.createElement('a')
        link.href = url; link.download = document.originalName; link.click()
        window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to download verification document.')
      }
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

        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-semibold text-gray-900">Institution directory</h2>
            <p className="mt-1 text-sm text-gray-500">Review institution details and verification status.</p>
          </div>
          <span className="rounded-full bg-gray-100 px-3 py-1 text-sm text-gray-600">
            {pagination.total ?? 0} institutions
          </span>
        </div>
        {loading ? <div className="flex justify-center py-16"><LoadingSpinner /></div> : companies.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-200 py-12 text-center text-sm text-gray-500">
            No institutions match these filters.
          </div>
        ) : (
          <div className="-mx-1 overflow-x-auto rounded-lg border border-gray-200">
            <table className="w-full min-w-[80rem] text-sm">
              <thead className="sticky top-0 z-10 bg-gradient-to-r from-primary-800 to-primary-900">
                <tr className="border-b border-primary-700 text-left text-xs uppercase tracking-wide text-white">
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">Institution</th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">Registration date</th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">Representative</th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">Email</th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">Location</th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">Vacancies</th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">Status</th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {companies.map((company) => (
                  <tr key={company.id} className="align-middle hover:bg-gray-50">
                    <td className="whitespace-nowrap px-4 py-4">
                      <span className="font-medium text-gray-900">{company.name}</span>
                      <span className="ml-2 text-xs text-gray-500">{company.industry || 'Organization'}</span>
                      {company.verificationReason && <span className="ml-2 inline-block max-w-[12rem] truncate align-bottom text-xs text-amber-700" title={company.verificationReason}>Reason: {company.verificationReason}</span>}
                      {company.verificationNotes && <span className="ml-2 inline-block max-w-[12rem] truncate align-bottom text-xs text-gray-500" title={company.verificationNotes}>Internal: {company.verificationNotes}</span>}
                      {company.verificationDocuments?.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-2">
                          {company.verificationDocuments.map((document) => <button key={document.id} type="button" onClick={() => downloadDocument(document)} className="text-xs font-medium text-primary-700 hover:underline">Download {document.originalName}</button>)}
                        </div>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-gray-600">{new Date(company.createdAt).toLocaleDateString()}</td>
                    <td className="whitespace-nowrap px-4 py-4 text-gray-600">{company.user ? `${company.user.firstName} ${company.user.lastName}` : '—'}</td>
                    <td className="whitespace-nowrap px-4 py-4 text-gray-600">{company.user?.email || '—'}</td>
                    <td className="whitespace-nowrap px-4 py-4 text-gray-600">{company.location || '—'}</td>
                    <td className="whitespace-nowrap px-4 py-4 text-gray-600">{company._count?.jobs || 0}</td>
                    <td className="whitespace-nowrap px-4 py-4"><StatusBadge status={company.status} /></td>
                    <td className="whitespace-nowrap px-4 py-4">
                      <div className="flex min-w-max flex-nowrap gap-2">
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
