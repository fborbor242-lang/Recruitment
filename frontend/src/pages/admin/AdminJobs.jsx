import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle, XCircle, Eye, Star } from 'lucide-react'
import DashboardLayout from '../../components/DashboardLayout'
import StatusBadge from '../../components/StatusBadge'
import LoadingSpinner from '../../components/LoadingSpinner'
import api from '../../lib/axios'
import { adminNav } from './adminNav'

export default function AdminJobs({ featuredOnly = false }) {
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('')
  const [acting, setActing] = useState(null)
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState({})
  const [search, setSearch] = useState('')
  const [institution, setInstitution] = useState('')
  const [location, setLocation] = useState('')
  const [jobType, setJobType] = useState('')
  const [error, setError] = useState('')

  useEffect(() => { fetchJobs() }, [page, statusFilter])

  const fetchJobs = async (requestedPage = page) => {
    setLoading(true)
    try {
      const params = {
        page: requestedPage,
        limit: 15,
        ...(statusFilter && { status: statusFilter }),
        ...(featuredOnly && { featured: 'true' }),
        ...(search && { search }),
        ...(institution && { institution }),
        ...(location && { location }),
        ...(jobType && { jobType }),
      }
      const res = await api.get('/jobs/admin', { params })
      setJobs(res.data.data.jobs)
      setPagination(res.data.data.pagination)
      setError('')
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load vacancies.')
    } finally { setLoading(false) }
  }

  const updateStatus = async (job, status) => {
    let reason
    if (status === 'REJECTED') {
      reason = window.prompt('Enter the reason for rejecting this vacancy:')
      if (!reason?.trim()) return
    } else if (status === 'APPROVED' && !window.confirm(`Approve “${job.title}”?`)) {
      return
    } else if (['ARCHIVED', 'CLOSED'].includes(status) && !window.confirm(`${status === 'ARCHIVED' ? 'Archive' : 'Close'} “${job.title}”? Applications and history will be preserved.`)) {
      return
    }

    setActing(job.id)
    setError('')
    try {
      await api.patch(`/jobs/${job.id}/status`, { status, reason })
      await fetchJobs()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update vacancy status.')
    } finally {
      setActing(null)
    }
  }

  const toggleFeatured = async (job) => {
    const isFeatured = !job.isFeatured
    let featuredUntil
    if (isFeatured) {
      const date = window.prompt('Optional featured end date (YYYY-MM-DD), or leave blank for no scheduled end:')
      if (date === null) return
      if (date.trim()) {
        const parsedDate = new Date(`${date}T23:59:59`)
        if (!Number.isFinite(parsedDate.getTime())) {
          setError('Enter the featured end date in YYYY-MM-DD format.')
          return
        }
        featuredUntil = parsedDate.toISOString()
      }
    } else if (!window.confirm(`Remove featured placement from “${job.title}”?`)) {
      return
    }

    setActing(job.id)
    setError('')
    try {
      const res = await api.patch(`/jobs/admin/${job.id}/featured`, { isFeatured, featuredUntil })
      setJobs((current) => current.map((item) => item.id === job.id ? { ...item, ...res.data.data.job } : item))
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update featured vacancy.')
    } finally {
      setActing(null)
    }
  }

  return (
    <DashboardLayout navItems={adminNav} title={featuredOnly ? 'Featured Vacancies' : 'Manage Job Vacancies'}>
      <div className="card">
        {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
        <form onSubmit={(event) => { event.preventDefault(); setPage(1); fetchJobs(1) }} className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {!featuredOnly && (
            <div className="relative">
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search title, institution, or location" className="input-field text-sm" />
            </div>
          )}
          {!featuredOnly && <input value={institution} onChange={(event) => setInstitution(event.target.value)} placeholder="Institution" className="input-field text-sm" />}
          {!featuredOnly && <input value={location} onChange={(event) => setLocation(event.target.value)} placeholder="Location" className="input-field text-sm" />}
          {!featuredOnly && (
            <select value={jobType} onChange={(event) => setJobType(event.target.value)} className="input-field text-sm" aria-label="Filter by employment type">
              <option value="">All employment types</option>
              {['FULL_TIME', 'PART_TIME', 'CONTRACT', 'TEMPORARY', 'INTERNSHIP', 'APPRENTICESHIP', 'VOLUNTEER', 'REMOTE', 'FREELANCE'].map((type) => <option key={type} value={type}>{type.replace('_', ' ')}</option>)}
            </select>
          )}
          <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }} className="input-field text-sm">
            <option value="">All Statuses</option>
            <option value="PENDING">Pending approval</option>
            <option value="APPROVED">Published</option>
            <option value="REJECTED">Rejected</option>
            <option value="CLOSED">Closed</option>
            <option value="ARCHIVED">Archived</option>
          </select>
          <div className="flex items-center justify-between gap-2">
            <button type="submit" className="btn-primary px-4 text-sm">Filter</button>
            <span className="text-sm text-gray-500">{pagination.total || 0} vacancies</span>
          </div>
        </form>

        {loading ? <div className="flex justify-center py-16"><LoadingSpinner /></div> : jobs.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-200 py-12 text-center text-sm text-gray-500">No vacancies match these filters.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[58rem] text-sm">
              <thead className="sticky top-0 z-10 bg-gradient-to-r from-primary-800 to-primary-900">
                <tr className="border-b border-primary-700 text-left text-xs uppercase tracking-wide text-white">
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">Title</th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">Institution</th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">Category</th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">Deadline</th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">Status</th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {jobs.map((job) => (
                  <tr key={job.id} className="hover:bg-gray-50">
                    <td className="whitespace-nowrap px-4 py-3 font-medium text-gray-900">
                      {job.title}
                      {job.isFeatured && <span className="ml-2 rounded-full bg-cyan-50 px-2 py-0.5 text-[10px] font-semibold text-cyan-800">Featured</span>}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-500">{job.company?.name}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-500">{job.category?.name}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-500">{job.deadline ? new Date(job.deadline).toLocaleDateString() : 'No deadline'}</td>
                    <td className="whitespace-nowrap px-4 py-3"><StatusBadge status={job.status} /></td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <div className="flex items-center gap-2">
                        {job.status === 'APPROVED' && (
                          <Link to={`/jobs/${job.id}`} className="text-gray-400 hover:text-blue-600" title="View public vacancy"><Eye className="w-4 h-4" /></Link>
                        )}
                        {job.status === 'PENDING' && (
                          <>
                            <button onClick={() => updateStatus(job, 'APPROVED')} disabled={acting === job.id} title="Approve" className="text-gray-400 hover:text-green-600"><CheckCircle className="w-4 h-4" /></button>
                            <button onClick={() => updateStatus(job, 'REJECTED')} disabled={acting === job.id} title="Reject" className="text-gray-400 hover:text-red-600"><XCircle className="w-4 h-4" /></button>
                          </>
                        )}
                        {job.status === 'APPROVED' && (
                          <>
                            <button onClick={() => updateStatus(job, 'CLOSED')} disabled={acting === job.id} title="Close vacancy" className="text-xs font-medium text-orange-600 hover:text-orange-800">Close</button>
                            <button onClick={() => toggleFeatured(job)} disabled={acting === job.id} title={job.isFeatured ? 'Remove featured status' : 'Feature vacancy'} className={`${job.isFeatured ? 'text-amber-600' : 'text-gray-400 hover:text-amber-600'}`}><Star className="h-4 w-4" fill={job.isFeatured ? 'currentColor' : 'none'} /></button>
                          </>
                        )}
                        {job.status === 'REJECTED' && <button onClick={() => updateStatus(job, 'APPROVED')} disabled={acting === job.id} className="text-xs font-medium text-green-700 hover:underline">Approve</button>}
                        {(job.status === 'CLOSED' || job.status === 'ARCHIVED') && <button onClick={() => updateStatus(job, 'PENDING')} disabled={acting === job.id} className="text-xs font-medium text-primary-700 hover:underline">Reopen</button>}
                        {job.status !== 'ARCHIVED' && <button onClick={() => updateStatus(job, 'ARCHIVED')} disabled={acting === job.id} className="text-xs font-medium text-gray-500 hover:text-gray-800">Archive</button>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {pagination.pages > 1 && (
              <div className="flex justify-center gap-2 mt-5">
                <button disabled={page === 1} onClick={() => setPage((p) => p - 1)} className="px-3 py-1.5 rounded-lg border text-sm disabled:opacity-40">Prev</button>
                <span className="px-3 py-1.5 text-sm text-gray-500">Page {page} of {pagination.pages}</span>
                <button disabled={page === pagination.pages} onClick={() => setPage((p) => p + 1)} className="px-3 py-1.5 rounded-lg border text-sm disabled:opacity-40">Next</button>
              </div>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
