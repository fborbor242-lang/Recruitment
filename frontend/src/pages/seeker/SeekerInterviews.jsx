import React, { useEffect, useState } from 'react'
import { CalendarDays, ExternalLink, MapPin } from 'lucide-react'
import DashboardLayout from '../../components/DashboardLayout'
import LoadingSpinner from '../../components/LoadingSpinner'
import api from '../../lib/axios'
import { seekerNav } from './seekerNav'

export default function SeekerInterviews() {
  const [interviews, setInterviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [updating, setUpdating] = useState(null)

  const loadInterviews = () => api.get('/applications/interviews/my')
    .then((response) => setInterviews(response.data.data.interviews))
    .catch((err) => setError(err.response?.data?.message || 'Failed to load interviews.'))
    .finally(() => setLoading(false))

  useEffect(() => { loadInterviews() }, [])

  const respond = async (interview, response) => {
    setUpdating(interview.id)
    setError('')
    try {
      const result = await api.patch(`/applications/interviews/${interview.id}/response`, { response })
      setInterviews((current) => current.map((item) => item.id === interview.id ? result.data.data.interview : item))
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update interview response.')
    } finally {
      setUpdating(null)
    }
  }

  if (loading) return <DashboardLayout navItems={seekerNav} title="Interviews"><div className="flex justify-center py-20"><LoadingSpinner /></div></DashboardLayout>

  return (
    <DashboardLayout navItems={seekerNav} title="Interviews">
      {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {interviews.length === 0 ? (
        <div className="card py-14 text-center">
          <CalendarDays className="mx-auto mb-3 h-10 w-10 text-gray-300" />
          <p className="text-gray-600">No interviews have been scheduled for your applications.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {interviews.map((interview) => (
            <article key={interview.id} className="card">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-semibold text-gray-900">{interview.application.job.title}</h2>
                  <p className="mt-1 text-sm text-gray-500">{interview.application.job.company.name}</p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${interview.status === 'SCHEDULED' ? 'bg-primary-50 text-primary-800' : 'bg-gray-100 text-gray-600'}`}>
                  {interview.status.toLowerCase()}
                </span>
              </div>
              <p className="mt-4 flex items-center gap-2 text-sm text-gray-700">
                <CalendarDays className="h-4 w-4 text-primary-700" /> {new Date(interview.scheduledAt).toLocaleString()}
              </p>
              {interview.location && <p className="mt-2 flex items-center gap-2 text-sm text-gray-700"><MapPin className="h-4 w-4 text-primary-700" /> {interview.location}</p>}
              {interview.meetingUrl && <a href={interview.meetingUrl} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-sm text-primary-700 underline">Join online interview <ExternalLink className="h-3.5 w-3.5" /></a>}
              {interview.instructions && <p className="mt-3 whitespace-pre-wrap text-sm text-gray-600">{interview.instructions}</p>}
              <p className="mt-3 text-sm text-gray-500">Your response: <span className="font-medium capitalize">{interview.seekerResponse.toLowerCase()}</span></p>
              {interview.status === 'SCHEDULED' && interview.seekerResponse === 'PENDING' && (
                <div className="mt-4 flex gap-2">
                  <button type="button" disabled={updating === interview.id} onClick={() => respond(interview, 'ACCEPTED')} className="btn-primary text-sm disabled:opacity-50">Accept</button>
                  <button type="button" disabled={updating === interview.id} onClick={() => respond(interview, 'DECLINED')} className="rounded-lg border border-gray-200 px-4 py-2 text-sm text-gray-700 disabled:opacity-50">Decline</button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </DashboardLayout>
  )
}
