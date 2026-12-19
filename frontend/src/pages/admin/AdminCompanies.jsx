import React, { useEffect, useState } from 'react'
import { LayoutDashboard, Users, Briefcase, Tag, Building2, Search, ExternalLink } from 'lucide-react'
import DashboardLayout from '../../components/DashboardLayout'
import LoadingSpinner from '../../components/LoadingSpinner'
import api from '../../lib/axios'

const adminNav = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/jobs', label: 'Job Posts', icon: Briefcase },
  { to: '/admin/categories', label: 'Categories', icon: Tag },
  { to: '/admin/companies', label: 'Companies', icon: Building2 },
]

export default function AdminCompanies() {
  const [companies, setCompanies] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState({})
  const [error, setError] = useState('')
  const [updatingId, setUpdatingId] = useState(null)

  useEffect(() => { fetchCompanies() }, [page])

  const fetchCompanies = async (s = search) => {
    setLoading(true)
    try {
      const params = { page, limit: 15, ...(s && { search: s }) }
      const res = await api.get('/companies/admin', { params })
      setCompanies(res.data.data.companies)
      setPagination(res.data.data.pagination)
      setError('')
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load institutions.')
    } finally { setLoading(false) }
  }

  const toggleVerification = async (company) => {
    setUpdatingId(company.id)
    setError('')
    try {
      await api.patch(`/companies/admin/${company.id}/verification`, { isVerified: !company.isVerified })
      setCompanies((current) => current.map((item) => item.id === company.id
        ? { ...item, isVerified: !company.isVerified }
        : item))
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update institution verification.')
    } finally {
      setUpdatingId(null)
    }
  }

  return (
    <DashboardLayout navItems={adminNav} title="Institutions">
      <div className="card">
        {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
        <div className="flex gap-3 mb-5">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input type="text" placeholder="Search companies..." value={search} onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && fetchCompanies()} className="input-field pl-9 text-sm" />
          </div>
          <button onClick={() => fetchCompanies(search)} className="btn-primary text-sm py-2 px-4">Search</button>
        </div>

        {loading ? <div className="flex justify-center py-16"><LoadingSpinner /></div> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-gray-500 border-b border-gray-100">
                <th className="pb-3 font-medium">Company</th>
                <th className="pb-3 font-medium">Industry</th>
                <th className="pb-3 font-medium">Location</th>
                <th className="pb-3 font-medium">Jobs</th>
                <th className="pb-3 font-medium">Verification</th>
                <th className="pb-3 font-medium">Website</th>
              </tr></thead>
              <tbody className="divide-y divide-gray-50">
                {companies.map((company) => (
                  <tr key={company.id} className="hover:bg-gray-50">
                    <td className="py-3">
                      <span className="font-medium text-gray-800">{company.name}</span>
                    </td>
                    <td className="py-3 text-gray-500">{company.industry || '—'}</td>
                    <td className="py-3 text-gray-500">{company.location || '—'}</td>
                    <td className="py-3 text-gray-500">{company._count?.jobs || 0}</td>
                    <td className="py-3">
                      <button
                        type="button"
                        onClick={() => toggleVerification(company)}
                        disabled={updatingId === company.id}
                        className={`rounded-lg px-3 py-1.5 text-xs font-medium disabled:opacity-50 ${
                          company.isVerified ? 'bg-green-50 text-green-700 hover:bg-green-100' : 'bg-amber-50 text-amber-700 hover:bg-amber-100'
                        }`}
                      >
                        {updatingId === company.id ? 'Updating...' : company.isVerified ? 'Verified — revoke' : 'Verify'}
                      </button>
                    </td>
                    <td className="py-3">
                      {company.website ? (
                        <a href={company.website} target="_blank" rel="noreferrer" className="text-primary-600 hover:underline inline-flex items-center gap-1">
                          Visit <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      ) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {pagination.pages > 1 && (
              <div className="flex justify-center gap-2 mt-5">
                <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className="px-3 py-1.5 rounded-lg border text-sm disabled:opacity-40">Prev</button>
                <span className="px-3 py-1.5 text-sm text-gray-500">Page {page} of {pagination.pages}</span>
                <button disabled={page === pagination.pages} onClick={() => setPage(p => p + 1)} className="px-3 py-1.5 rounded-lg border text-sm disabled:opacity-40">Next</button>
              </div>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
