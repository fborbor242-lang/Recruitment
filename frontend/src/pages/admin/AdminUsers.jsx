import React, { useEffect, useState } from 'react'
import { LayoutDashboard, Users, Briefcase, Tag, Building2, Search, UserCheck, UserX, Trash2 } from 'lucide-react'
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

export default function AdminUsers() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState({})
  const [acting, setActing] = useState(null)

  useEffect(() => { fetchUsers() }, [page, roleFilter])

  const fetchUsers = async (s = search) => {
    setLoading(true)
    try {
      const params = { page, limit: 15 }
      if (s) params.search = s
      if (roleFilter) params.role = roleFilter
      const res = await api.get('/users', { params })
      setUsers(res.data.data.users)
      setPagination(res.data.data.pagination)
    } finally { setLoading(false) }
  }

  const toggleStatus = async (id) => {
    setActing(id)
    try {
      const res = await api.patch(`/users/${id}/status`)
      setUsers(users.map((u) => u.id === id ? { ...u, isActive: res.data.data.user.isActive } : u))
    } catch (err) { alert(err.response?.data?.message || 'Failed.') }
    finally { setActing(null) }
  }

  const deleteUser = async (id) => {
    if (!window.confirm('Permanently delete this user?')) return
    setActing(id)
    try {
      await api.delete(`/users/${id}`)
      setUsers(users.filter((u) => u.id !== id))
    } catch (err) { alert(err.response?.data?.message || 'Failed.') }
    finally { setActing(null) }
  }

  return (
    <DashboardLayout navItems={adminNav} title="Manage Users">
      <div className="card">
        <div className="flex flex-col sm:flex-row gap-3 mb-5">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input type="text" placeholder="Search users..." value={search} onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && fetchUsers()} className="input-field pl-9 text-sm" />
          </div>
          <select value={roleFilter} onChange={(e) => { setRoleFilter(e.target.value); setPage(1) }} className="input-field sm:w-40 text-sm">
            <option value="">All Roles</option>
            <option value="ADMIN">Admin</option>
            <option value="EMPLOYER">Employer</option>
            <option value="JOB_SEEKER">Job Seeker</option>
          </select>
          <button onClick={() => fetchUsers(search)} className="btn-primary text-sm py-2 px-4">Search</button>
        </div>

        {loading ? <div className="flex justify-center py-16"><LoadingSpinner /></div> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-gray-500 border-b border-gray-100">
                <th className="pb-3 font-medium">Name</th>
                <th className="pb-3 font-medium">Email</th>
                <th className="pb-3 font-medium">Role</th>
                <th className="pb-3 font-medium">Status</th>
                <th className="pb-3 font-medium">Joined</th>
                <th className="pb-3 font-medium">Actions</th>
              </tr></thead>
              <tbody className="divide-y divide-gray-50">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-gray-50">
                    <td className="py-3 font-medium">{u.firstName} {u.lastName}</td>
                    <td className="py-3 text-gray-500">{u.email}</td>
                    <td className="py-3">
                      <span className={`badge ${u.role === 'EMPLOYER' ? 'bg-blue-100 text-blue-700' : u.role === 'ADMIN' ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-700'}`}>
                        {u.role.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-3">
                      <span className={`badge ${u.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{u.isActive ? 'Active' : 'Inactive'}</span>
                    </td>
                    <td className="py-3 text-gray-500">{new Date(u.createdAt).toLocaleDateString()}</td>
                    <td className="py-3">
                      <div className="flex items-center gap-2">
                        <button onClick={() => toggleStatus(u.id)} disabled={acting === u.id} title={u.isActive ? 'Deactivate' : 'Activate'}
                          className={`${u.isActive ? 'text-orange-400 hover:text-orange-600' : 'text-green-400 hover:text-green-600'} transition-colors`}>
                          {u.isActive ? <UserX className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
                        </button>
                        <button onClick={() => deleteUser(u.id)} disabled={acting === u.id} title="Delete"
                          className="text-gray-400 hover:text-red-600 transition-colors">
                          <Trash2 className="w-4 h-4" />
                        </button>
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
