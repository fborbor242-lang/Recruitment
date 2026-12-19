import React, { useEffect, useState } from 'react'
import { Search, UserCheck, UserX } from 'lucide-react'
import DashboardLayout from '../../components/DashboardLayout'
import LoadingSpinner from '../../components/LoadingSpinner'
import api from '../../lib/axios'
import { adminNav } from './adminNav'

export default function AdminUsers({ initialRole = '' }) {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState(initialRole)
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState({})
  const [acting, setActing] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => { fetchUsers() }, [page, roleFilter, statusFilter])

  const fetchUsers = async (s = search) => {
    setLoading(true)
    try {
      const params = { page, limit: 15 }
      if (s) params.search = s
      if (roleFilter) params.role = roleFilter
      if (statusFilter) params.isActive = statusFilter
      const res = await api.get('/users', { params })
      setUsers(res.data.data.users)
      setPagination(res.data.data.pagination)
      setError('')
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load users.')
    } finally { setLoading(false) }
  }

  const toggleStatus = async (user) => {
    const isActive = !user.isActive
    const action = isActive ? 'reactivate' : 'suspend'
    if (!window.confirm(`Are you sure you want to ${action} ${user.firstName} ${user.lastName}?`)) return
    setActing(user.id)
    setError('')
    try {
      const res = await api.patch(`/users/${user.id}/status`, { isActive })
      setUsers((current) => current.map((item) => item.id === user.id
        ? { ...item, isActive: res.data.data.user.isActive }
        : item))
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update user status.')
    } finally {
      setActing(null)
    }
  }

  return (
    <DashboardLayout navItems={adminNav} title={initialRole === 'JOB_SEEKER' ? 'Job Seekers' : 'Manage Users'}>
      <div className="card">
        {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
        <div className="flex flex-col sm:flex-row gap-3 mb-5">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input type="text" placeholder="Search users..." value={search} onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && fetchUsers()} className="input-field pl-9 text-sm" />
          </div>
          {!initialRole && (
            <select value={roleFilter} onChange={(e) => { setRoleFilter(e.target.value); setPage(1) }} className="input-field sm:w-40 text-sm">
              <option value="">All Roles</option>
              <option value="ADMIN">Admin</option>
              <option value="EMPLOYER">Institution</option>
              <option value="JOB_SEEKER">Job Seeker</option>
            </select>
          )}
          <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }} className="input-field sm:w-40 text-sm">
            <option value="">All Account Statuses</option>
            <option value="true">Active</option>
            <option value="false">Suspended</option>
          </select>
          <button onClick={() => fetchUsers(search)} className="btn-primary text-sm py-2 px-4">Search</button>
        </div>

        {loading ? <div className="flex justify-center py-16"><LoadingSpinner /></div> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[56rem] text-sm">
              <thead className="sticky top-0 z-10 bg-gradient-to-r from-primary-800 to-primary-900">
                <tr className="border-b border-primary-700 text-left text-xs uppercase tracking-wide text-white">
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">Name</th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">Email</th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">Role</th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">Status</th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">Joined</th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-gray-50">
                    <td className="whitespace-nowrap px-4 py-3 font-medium">{u.firstName} {u.lastName}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-500">{u.email}</td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span className={`badge ${u.role === 'EMPLOYER' ? 'bg-blue-100 text-blue-700' : u.role === 'ADMIN' ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-700'}`}>
                        {u.role.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span className={`badge ${u.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{u.isActive ? 'Active' : 'Inactive'}</span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-500">{new Date(u.createdAt).toLocaleDateString()}</td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <div className="flex items-center gap-2">
                        {u.role !== 'ADMIN' ? (
                          <button
                            onClick={() => toggleStatus(u)}
                            disabled={acting === u.id}
                            title={u.isActive ? 'Suspend account' : 'Reactivate account'}
                            className={`${u.isActive ? 'text-orange-500 hover:text-orange-700' : 'text-green-600 hover:text-green-700'} transition-colors disabled:opacity-50`}
                          >
                            {u.isActive ? <UserX className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
                          </button>
                        ) : <span className="text-xs text-gray-400">Protected</span>}
                      </div>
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
