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
  const actionButtonClass = 'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border transition-colors disabled:cursor-not-allowed disabled:opacity-50'

  if (loading) return <DashboardLayout navItems={employerNav} title="My Vacancies"><div className="flex justify-center py-20"><LoadingSpinner /></div></DashboardLayout>

  return (
    <DashboardLayout navItems={employerNav} title="My Vacancies">
      <div className="card overflow-hidden p-0">
        <div className="flex flex-col gap-4 border-b border-primary-200 bg-gradient-to-r from-primary-50 to-white px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary-600 text-white shadow-sm">
              <Briefcase className="h-6 w-6" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-gray-900">Vacancy management</h2>
              <p className="mt-0.5 text-sm text-gray-600">Manage, track, and update your institution’s job posts.</p>
            </div>
            <span className="ml-1 hidden rounded-full border border-primary-200 bg-white px-3 py-1 text-xs font-semibold text-primary-700 sm:inline-flex">
              {jobs.length} total
            </span>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <select className="input-field min-w-40 py-2.5 text-sm" aria-label="Filter vacancies" value={filter} onChange={(event) => setFilter(event.target.value)}>
              {['ALL', 'DRAFT', 'PENDING', 'APPROVED', 'EXPIRED', 'REJECTED', 'CLOSED', 'ARCHIVED'].map((status) => <option key={status} value={status}>{status === 'ALL' ? 'All statuses' : status.replace('_', ' ')}</option>)}
            </select>
            <Link to="/employer/post-job" className="btn-primary inline-flex items-center justify-center gap-2 px-5 py-3 text-base shadow-sm">
            <PlusCircle className="h-5 w-5" /> Post a job
            </Link>
          </div>
        </div>
        {error && <p role="alert" className="mx-5 mt-5 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 sm:mx-6">{error}</p>}

        {visibleJobs.length === 0 ? (
          <div className="px-5 py-16 text-center sm:px-6">
            <Briefcase className="w-12 h-12 text-gray-200 mx-auto mb-3" />
            <p className="text-gray-500 mb-3">You haven't posted any jobs yet.</p>
            <Link to="/employer/post-job" className="btn-primary">Post Your First Job</Link>
          </div>
        ) : (
          <div className="px-5 pb-5 pt-4 sm:px-6 sm:pb-6">
            <p className="mb-2 text-xs text-gray-500 lg:hidden">Swipe or scroll horizontally to view all vacancy details.</p>
            <div className="overflow-x-auto rounded-xl border border-primary-100" tabIndex={0} aria-label="Scrollable vacancy table">
            <table className="w-full min-w-[72rem] text-sm">
              <thead><tr className="border-b border-primary-200 bg-primary-50 text-left text-primary-900">
                <th className="px-4 py-4 font-semibold">Title</th>
                <th className="px-4 py-4 font-semibold">Category</th>
                <th className="px-4 py-4 font-semibold">Type</th>
                <th className="px-4 py-4 font-semibold">Applicants</th>
                <th className="px-4 py-4 font-semibold">Status</th>
                <th className="px-4 py-4 font-semibold">Posted</th>
                <th className="px-4 py-4 font-semibold">Deadline</th>
                <th className="px-4 py-4 font-semibold">Actions</th>
              </tr></thead>
              <tbody className="divide-y divide-gray-100">
                {visibleJobs.map((job) => {
                  const expired = job.status === 'APPROVED' && job.deadline && new Date(job.deadline) < new Date()
                  const status = expired ? 'EXPIRED' : job.status
                  return (
                  <tr key={job.id} className="transition-colors hover:bg-primary-50/40">
                    <td className="whitespace-nowrap px-4 py-4 font-semibold text-gray-900">{job.title}</td>
                    <td className="whitespace-nowrap px-4 py-4 text-gray-600">{job.category?.name}</td>
                    <td className="whitespace-nowrap px-4 py-4 text-gray-600">{job.jobType?.replace('_', ' ')}</td>
                    <td className="px-4 py-4">
                      <Link to={`/employer/jobs/${job.id}/applicants`} className="flex items-center gap-1 text-primary-600 hover:underline">
                        <Users className="w-3.5 h-3.5" /> {job._count?.applications || 0}
                      </Link>
                    </td>
                    <td className="px-4 py-4"><StatusBadge status={status} /></td>
                    <td className="whitespace-nowrap px-4 py-4 text-gray-600">{new Date(job.createdAt).toLocaleDateString()}</td>
                    <td className="whitespace-nowrap px-4 py-4 text-gray-600">{job.deadline ? new Date(job.deadline).toLocaleDateString() : '—'}</td>
                    <td className="px-4 py-4">
                      <div className="flex min-w-[20rem] items-center gap-2">
                        {job.status === 'APPROVED' && <Link to={`/jobs/${job.id}`} aria-label="View vacancy" className={`${actionButtonClass} border-gray-200 text-gray-600 hover:bg-gray-50 hover:text-gray-900`} title="View"><Eye className="h-5 w-5" /></Link>}
                        <Link to={`/employer/jobs/${job.id}/edit`} aria-label="Edit vacancy" className={`${actionButtonClass} border-primary-200 bg-primary-50 text-primary-700 hover:bg-primary-100`} title="Edit"><Edit className="h-5 w-5" /></Link>
                        <button type="button" onClick={() => duplicate(job)} disabled={updating === job.id} aria-label="Duplicate vacancy as draft" className={`${actionButtonClass} border-primary-200 bg-primary-50 text-primary-700 hover:bg-primary-100`} title="Duplicate as draft"><Copy className="h-5 w-5" /></button>
                        <Link to={`/employer/jobs/${job.id}/performance`} aria-label="Vacancy performance" className={`${actionButtonClass} border-primary-200 bg-primary-50 text-primary-700 hover:bg-primary-100`} title="Performance"><BarChart3 className="h-5 w-5" /></Link>
                        {job.status === 'APPROVED' && (
                          <>
                            {!expired && <button type="button" onClick={() => updateStatus(job.id, 'CLOSED')} disabled={updating === job.id} aria-label="Close vacancy" className={`${actionButtonClass} border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100`} title="Close vacancy"><XCircle className="h-5 w-5" /></button>}
                            <button type="button" onClick={() => extendDeadline(job)} disabled={updating === job.id} aria-label="Extend vacancy deadline" className={`${actionButtonClass} border-primary-200 bg-primary-50 text-primary-700 hover:bg-primary-100`} title="Extend deadline"><CalendarClock className="h-5 w-5" /></button>
                          </>
                        )}
                        {['CLOSED', 'DRAFT', 'REJECTED'].includes(job.status) && <button type="button" onClick={() => updateStatus(job.id, 'PENDING')} disabled={updating === job.id} aria-label="Submit or reopen vacancy" className={`${actionButtonClass} border-primary-200 bg-primary-50 text-primary-700 hover:bg-primary-100`} title="Submit/reopen"><PlusCircle className="h-5 w-5" /></button>}
                        {job.status !== 'ARCHIVED' && <button type="button" onClick={() => updateStatus(job.id, 'ARCHIVED')} disabled={updating === job.id} aria-label="Archive vacancy" className={`${actionButtonClass} border-red-200 bg-red-50 text-red-700 hover:bg-red-100`} title="Archive vacancy"><Archive className="h-5 w-5" /></button>}
                        {updating === job.id && <span className="sr-only">Updating vacancy</span>}
                      </div>
                    </td>
                  </tr>
                  )
                })}
              </tbody>
            </table>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
