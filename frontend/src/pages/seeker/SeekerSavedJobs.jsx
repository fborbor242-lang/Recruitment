import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bookmark, MapPin, Trash2 } from 'lucide-react'
import DashboardLayout from '../../components/DashboardLayout'
import LoadingSpinner from '../../components/LoadingSpinner'
import StatusBadge from '../../components/StatusBadge'
import api from '../../lib/axios'
import { seekerNav } from './seekerNav'

const isJobAvailable = (job) => (
  job.status === 'APPROVED'
  && (!job.deadline || new Date(job.deadline).getTime() >= Date.now())
  && job.company?.isVerified
)

export default function SeekerSavedJobs() {
  const [savedJobs, setSavedJobs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/users/saved-jobs')
      .then((response) => setSavedJobs(response.data.data.savedJobs))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load saved jobs.'))
      .finally(() => setLoading(false))
  }, [])

  const removeSavedJob = async (jobId) => {
    try {
      await api.delete(`/users/saved-jobs/${jobId}`)
      setSavedJobs((current) => current.filter((savedJob) => savedJob.jobId !== jobId))
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to remove saved job.')
    }
  }

  return (
    <DashboardLayout navItems={seekerNav} title="Saved Jobs">
      <div className="card">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Your saved vacancies</h2>
            <p className="mt-1 text-sm text-gray-500">Keep track of jobs you may want to apply for.</p>
          </div>
          <span className="rounded-full bg-primary-50 px-3 py-1 text-sm font-medium text-primary-800">{savedJobs.length} saved</span>
        </div>

        {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
        {loading ? <div className="flex justify-center py-16"><LoadingSpinner /></div> : savedJobs.length === 0 ? (
          <div className="py-12 text-center">
            <Bookmark className="mx-auto mb-3 h-10 w-10 text-primary-200" aria-hidden="true" />
            <p className="text-gray-600">You have not saved any jobs yet.</p>
            <Link to="/seeker/jobs" className="mt-3 inline-flex text-sm font-medium text-primary-700 hover:underline">Find jobs</Link>
          </div>
        ) : (
          <div className="space-y-3">
            {savedJobs.map(({ job, createdAt }) => {
              const available = isJobAvailable(job)
              return (
                <article key={job.id} className="flex flex-col gap-4 rounded-xl border border-gray-100 p-4 transition-colors hover:border-primary-200 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-gray-900">{job.title}</h3>
                      {available ? <StatusBadge status="APPROVED" /> : <StatusBadge status={job.status === 'APPROVED' ? 'CLOSED' : job.status} />}
                    </div>
                    <p className="mt-1 text-sm text-gray-600">{job.company?.name} · {job.category?.name}</p>
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500">
                      <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{job.location}</span>
                      <span>Saved {new Date(createdAt).toLocaleDateString()}</span>
                      {job.deadline && <span>Deadline {new Date(job.deadline).toLocaleDateString()}</span>}
                    </div>
                    {!available && <p className="mt-2 text-xs text-amber-700">This vacancy is no longer accepting applications.</p>}
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {available && <Link to={`/jobs/${job.id}`} className="btn-primary px-4 py-2 text-sm">View vacancy</Link>}
                    <button
                      type="button"
                      onClick={() => removeSavedJob(job.id)}
                      aria-label={`Remove ${job.title} from saved jobs`}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-red-600 transition-colors hover:bg-red-50 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                    >
                      <Trash2 className="h-5 w-5" />
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
