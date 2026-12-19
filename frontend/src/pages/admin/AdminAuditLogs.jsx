import React, { useEffect, useState } from 'react'
import { Search } from 'lucide-react'
import DashboardLayout from '../../components/DashboardLayout'
import LoadingSpinner from '../../components/LoadingSpinner'
import api from '../../lib/axios'
import { adminNav } from './adminNav'

export default function AdminAuditLogs() {
  const [logs, setLogs] = useState([])
  const [pagination, setPagination] = useState({})
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [entityType, setEntityType] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => { fetchLogs() }, [page, entityType])

  const fetchLogs = async (term = search) => {
    setLoading(true)
    try {
      const params = { page, limit: 25 }
      if (term) params.search = term
      if (entityType) params.entityType = entityType
      const res = await api.get('/admin/audit-logs', { params })
      setLogs(res.data.data.logs)
      setPagination(res.data.data.pagination)
      setError('')
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load audit history.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <DashboardLayout navItems={adminNav} title="Audit Logs">
      <div className="card">
        <p className="mb-5 text-sm text-gray-600">Administrative actions are recorded with their actor, timestamp, affected record, and change summary. Audit records are read-only.</p>
        {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
        <form onSubmit={(event) => { event.preventDefault(); setPage(1); fetchLogs(search) }} className="mb-5 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search action, administrator, or record" className="input-field pl-9 text-sm" />
          </div>
          <select value={entityType} onChange={(event) => { setEntityType(event.target.value); setPage(1) }} className="input-field sm:w-48 text-sm" aria-label="Filter by record type">
            <option value="">All record types</option>
            <option value="COMPANY">Institution</option>
            <option value="JOB">Vacancy</option>
            <option value="USER">User</option>
            <option value="JOB_CATEGORY">Category</option>
          </select>
          <button type="submit" className="btn-primary px-4 text-sm">Search</button>
        </form>
        {loading ? <div className="flex justify-center py-16"><LoadingSpinner /></div> : logs.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-200 py-12 text-center text-sm text-gray-500">No administrative actions have been recorded.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[56rem] text-sm">
              <thead><tr className="border-b border-gray-100 text-left text-gray-500">
                <th className="pb-3 font-medium">When</th>
                <th className="pb-3 font-medium">Administrator</th>
                <th className="pb-3 font-medium">Action</th>
                <th className="pb-3 font-medium">Record</th>
                <th className="pb-3 font-medium">Reason / change</th>
              </tr></thead>
              <tbody className="divide-y divide-gray-50">
                {logs.map((log) => (
                  <tr key={log.id} className="align-top hover:bg-gray-50">
                    <td className="whitespace-nowrap py-3 text-gray-500">{new Date(log.createdAt).toLocaleString()}</td>
                    <td className="py-3">
                      <p className="font-medium text-gray-800">{log.admin ? `${log.admin.firstName} ${log.admin.lastName}` : 'Former administrator'}</p>
                      <p className="text-xs text-gray-500">{log.admin?.email || log.adminRole}</p>
                    </td>
                    <td className="py-3 font-medium text-gray-800">{log.action.replaceAll('_', ' ')}</td>
                    <td className="py-3 text-gray-500">{log.entityType}{log.entityId ? ` · ${log.entityId.slice(0, 8)}` : ''}</td>
                    <td className="max-w-sm py-3 text-gray-600">
                      {log.reason || (log.previousData || log.newData
                        ? `${JSON.stringify(log.previousData || {})} → ${JSON.stringify(log.newData || {})}`
                        : '—')}
                    </td>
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
