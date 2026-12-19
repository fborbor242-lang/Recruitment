import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Briefcase, PlusCircle, Users, Copy, Edit, Eye, Archive, XCircle, BarChart3, CalendarClock } from 'lucide-react'
import DashboardLayout from '../../components/DashboardLayout'
import StatusBadge from '../../components/StatusBadge'
import LoadingSpinner from '../../components/LoadingSpinner'
import api from '../../lib/axios'
import { employerNav } from './employerNav'

export default function EmployerJobs() {
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState(null)
  const [filter, setFilter] = useState('ALL')
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/jobs/employer/my-jobs')
      .then((res) => setJobs(res.data.data.jobs))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load your vacancies.'))
      .finally(() => setLoading(false))
  }, [])

  const updateStatus = async (id, status) => {
    const action = status === 'ARCHIVED' ? 'archive' : (status === 'CLOSED' ? 'close' : 'reopen and resubmit')
    if (!window.confirm(`Are you sure you want to ${action} this vacancy?`)) return
    setUpdating(id)
    setError('')
    try {
      const { data } = await api.patch(`/jobs/employer/${id}/status`, { status })
      setJobs((current) => current.map((job) => job.id === id ? { ...job, ...data.data.job } : job))
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update vacancy.')
    } finally {
      setUpdating(null)
    }
  }

  const duplicate = async (job) => {
    setUpdating(job.id); setError('')
    try {
      const { data } = await api.post(`/jobs/employer/${job.id}/duplicate`)
      setJobs((current) => [data.data.job, ...current])
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to duplicate vacancy.')
    } finally { setUpdating(null) }
  }

  const extendDeadline = async (job) => {
    const date = window.prompt('New application deadline (YYYY-MM-DD):', new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10))
    if (!date) return
    setUpdating(job.id); setError('')
    try {
      const { data } = await api.patch(`/jobs/employer/${job.id}/deadline`, { deadline: date })
      setJobs((current) => current.map((item) => item.id === job.id ? { ...item, ...data.data.job } : item))
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to extend vacancy deadline.')
    } finally { setUpdating(null) }
  }

  const visibleJobs = filter === 'ALL' ? jobs : jobs.filter((job) => {
    if (filter === 'EXPIRED') return job.status === 'APPROVED' && job.deadline && new Date(job.deadline) < new Date()
    return job.status === filter
  })

  if (loading) return <DashboardLayout navItems={employerNav} title="My Vacancies"><div className="flex justify-center py-20"><LoadingSpinner /></div></DashboardLayout>

  return (
    <DashboardLayout navItems={employerNav} title="My Vacancies">
      <div className="card">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold text-lg">All Job Posts <span className="text-gray-400 font-normal text-sm">({jobs.length})</span></h2>
          <div className="flex gap-2">
            <select className="input-field py-2 text-sm" aria-label="Filter vacancies" value={filter} onChange={(event) => setFilter(event.target.value)}>
              {['ALL', 'DRAFT', 'PENDING', 'APPROVED', 'EXPIRED', 'REJECTED', 'CLOSED', 'ARCHIVED'].map((status) => <option key={status} value={status}>{status === 'ALL' ? 'All statuses' : status.replace('_', ' ')}</option>)}
            </select>
            <Link to="/employer/post-job" className="btn-primary text-sm py-1.5 px-4 inline-flex items-center gap-1">
            <PlusCircle className="w-4 h-4" /> Post Job
            </Link>
          </div>
        </div>
        {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

        {visibleJobs.length === 0 ? (
          <div className="text-center py-16">
            <Briefcase className="w-12 h-12 text-gray-200 mx-auto mb-3" />
            <p className="text-gray-500 mb-3">You haven't posted any jobs yet.</p>
            <Link to="/employer/post-job" className="btn-primary">Post Your First Job</Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-gray-500 border-b border-gray-100">
                <th className="pb-3 font-medium">Title</th>
                <th className="pb-3 font-medium">Category</th>
                <th className="pb-3 font-medium">Type</th>
                <th className="pb-3 font-medium">Applicants</th>
                <th className="pb-3 font-medium">Status</th>
                <th className="pb-3 font-medium">Posted</th>
                <th className="pb-3 font-medium">Deadline</th>
                <th className="pb-3 font-medium">Actions</th>
              </tr></thead>
              <tbody className="divide-y divide-gray-50">
                {visibleJobs.map((job) => {
                  const expired = job.status === 'APPROVED' && job.deadline && new Date(job.deadline) < new Date()
                  const status = expired ? 'EXPIRED' : job.status
                  return (
                  <tr key={job.id} className="hover:bg-gray-50">
                    <td className="py-3 font-medium text-gray-900">{job.title}</td>
                    <td className="py-3 text-gray-500">{job.category?.name}</td>
                    <td className="py-3 text-gray-500">{job.jobType?.replace('_', ' ')}</td>
                    <td className="py-3">
                      <Link to={`/employer/jobs/${job.id}/applicants`} className="flex items-center gap-1 text-primary-600 hover:underline">
                        <Users className="w-3.5 h-3.5" /> {job._count?.applications || 0}
                      </Link>
                    </td>
                    <td className="py-3"><StatusBadge status={status} /></td>
                    <td className="py-3 text-gray-500">{new Date(job.createdAt).toLocaleDateString()}</td>
                    <td className="py-3 text-gray-500">{job.deadline ? new Date(job.deadline).toLocaleDateString() : '—'}</td>
                    <td className="py-3">
                      <div className="flex min-w-[12rem] items-center gap-2">
                        {job.status === 'APPROVED' && <Link to={`/jobs/${job.id}`} className="text-gray-400 hover:text-blue-600 transition-colors" title="View"><Eye className="w-4 h-4" /></Link>}
                        <Link to={`/employer/jobs/${job.id}/edit`} className="text-primary-700 hover:text-primary-900" title="Edit"><Edit className="w-4 h-4" /></Link>
                        <button onClick={() => duplicate(job)} disabled={updating === job.id} className="text-primary-700 hover:text-primary-900" title="Duplicate as draft"><Copy className="w-4 h-4" /></button>
                        <Link to={`/employer/jobs/${job.id}/performance`} className="text-primary-700 hover:text-primary-900" title="Performance"><BarChart3 className="w-4 h-4" /></Link>
                        {job.status === 'APPROVED' && (
                          <>
                            {!expired && <button onClick={() => updateStatus(job.id, 'CLOSED')} disabled={updating === job.id} className="text-amber-700 hover:text-amber-900" title="Close vacancy"><XCircle className="w-4 h-4" /></button>}
                            <button onClick={() => extendDeadline(job)} disabled={updating === job.id} className="text-primary-700 hover:text-primary-900" title="Extend deadline"><CalendarClock className="w-4 h-4" /></button>
                          </>
                        )}
                        {['CLOSED', 'DRAFT', 'REJECTED'].includes(job.status) && <button onClick={() => updateStatus(job.id, 'PENDING')} disabled={updating === job.id} className="text-primary-700 hover:text-primary-900" title="Submit/reopen"><PlusCircle className="w-4 h-4" /></button>}
                        {job.status !== 'ARCHIVED' && <button onClick={() => updateStatus(job.id, 'ARCHIVED')} disabled={updating === job.id} className="text-red-600 hover:text-red-700" title="Archive vacancy"><Archive className="w-4 h-4" /></button>}
                        {updating === job.id && <span className="sr-only">Updating vacancy</span>}
                      </div>
                    </td>
                  </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
