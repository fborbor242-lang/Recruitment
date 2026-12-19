import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { LayoutDashboard, Users, Briefcase, Tag, Building2, CheckCircle, XCircle, Eye, Trash2 } from 'lucide-react'
import DashboardLayout from '../../components/DashboardLayout'
import StatusBadge from '../../components/StatusBadge'
import LoadingSpinner from '../../components/LoadingSpinner'
import api from '../../lib/axios'

const adminNav = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/jobs', label: 'Job Posts', icon: Briefcase },
  { to: '/admin/categories', label: 'Categories', icon: Tag },
  { to: '/admin/companies', label: 'Companies', icon: Building2 },
]

export default function AdminJobs() {
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('')
  const [acting, setActing] = useState(null)
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState({})

  useEffect(() => { fetchJobs() }, [page, statusFilter])

  const fetchJobs = async () => {
    setLoading(true)
    try {
      const params = { page, limit: 15, ...(statusFilter && { status: statusFilter }) }
      const res = await api.get('/jobs/admin', { params })
      setJobs(res.data.data.jobs)
      setPagination(res.data.data.pagination)
    } finally { setLoading(false) }
  }

  const updateStatus = async (id, status) => {
    setActing(id)
    try {
      await api.patch(`/jobs/${id}/status`, { status })
      setJobs(jobs.map((j) => j.id === id ? { ...j, status } : j))
    } catch (err) { alert(err.response?.data?.message || 'Failed.') }
    finally { setActing(null) }
  }

  const deleteJob = async (id) => {
    if (!window.confirm('Delete this job post?')) return
    setActing(id)
    try {
      await api.delete(`/jobs/${id}`)
      setJobs(jobs.filter((j) => j.id !== id))
    } catch (err) { alert(err.response?.data?.message || 'Failed.') }
    finally { setActing(null) }
  }

  return (
    <DashboardLayout navItems={adminNav} title="Manage Jobs">
      <div className="card">
        <div className="flex flex-col sm:flex-row gap-3 mb-5 items-center">
          <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }} className="input-field sm:w-48 text-sm">
            <option value="">All Statuses</option>
            <option value="PENDING">Pending</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
            <option value="CLOSED">Closed</option>
          </select>
          <span className="text-sm text-gray-500 ml-auto">{pagination.total || 0} jobs total</span>
        </div>

        {loading ? <div className="flex justify-center py-16"><LoadingSpinner /></div> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-gray-500 border-b border-gray-100">
                <th className="pb-3 font-medium">Title</th>
                <th className="pb-3 font-medium">Company</th>
                <th className="pb-3 font-medium">Category</th>
                <th className="pb-3 font-medium">Posted</th>
                <th className="pb-3 font-medium">Status</th>
                <th className="pb-3 font-medium">Actions</th>
              </tr></thead>
              <tbody className="divide-y divide-gray-50">
                {jobs.map((job) => (
                  <tr key={job.id} className="hover:bg-gray-50">
                    <td className="py-3 font-medium text-gray-900">{job.title}</td>
                    <td className="py-3 text-gray-500">{job.company?.name}</td>
                    <td className="py-3 text-gray-500">{job.category?.name}</td>
                    <td className="py-3 text-gray-500">{new Date(job.createdAt).toLocaleDateString()}</td>
                    <td className="py-3"><StatusBadge status={job.status} /></td>
                    <td className="py-3">
                      <div className="flex items-center gap-1.5">
                        <Link to={`/jobs/${job.id}`} className="text-gray-400 hover:text-blue-600" title="View"><Eye className="w-4 h-4" /></Link>
                        {job.status === 'PENDING' && (
                          <>
                            <button onClick={() => updateStatus(job.id, 'APPROVED')} disabled={acting === job.id} title="Approve" className="text-gray-400 hover:text-green-600"><CheckCircle className="w-4 h-4" /></button>
                            <button onClick={() => updateStatus(job.id, 'REJECTED')} disabled={acting === job.id} title="Reject" className="text-gray-400 hover:text-red-600"><XCircle className="w-4 h-4" /></button>
                          </>
                        )}
                        {job.status === 'APPROVED' && (
                          <button onClick={() => updateStatus(job.id, 'CLOSED')} disabled={acting === job.id} title="Close" className="text-gray-400 hover:text-orange-600 text-xs font-medium">Close</button>
                        )}
                        {job.status === 'REJECTED' && (
                          <button onClick={() => updateStatus(job.id, 'APPROVED')} disabled={acting === job.id} title="Re-approve" className="text-gray-400 hover:text-green-600 text-xs font-medium">Approve</button>
                        )}
                        <button onClick={() => deleteJob(job.id)} disabled={acting === job.id} title="Delete" className="text-gray-400 hover:text-red-600"><Trash2 className="w-4 h-4" /></button>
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
