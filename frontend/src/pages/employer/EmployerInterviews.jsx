import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarDays, CheckCircle2, Clock3, ExternalLink, XCircle } from 'lucide-react'
import DashboardLayout from '../../components/DashboardLayout'
import LoadingSpinner from '../../components/LoadingSpinner'
import StatusBadge from '../../components/StatusBadge'
import api from '../../lib/axios'
import { employerNav } from './employerNav'

const asLocalInput = (date) => {
  const parsed = new Date(date)
  return new Date(parsed.getTime() - parsed.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}

export default function EmployerInterviews() {
  const [interviews, setInterviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(null)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({ scheduledAt: '', location: '', meetingUrl: '', instructions: '', interviewType: 'ONSITE', outcome: '' })

  const load = () => api.get('/applications/employer/interviews').then((response) => setInterviews(response.data.data.interviews))
  useEffect(() => { load().catch((err) => setError(err.response?.data?.message || 'Failed to load interviews.')).finally(() => setLoading(false)) }, [])

  const beginEdit = (interview) => {
    setEditing(interview.id)
    setForm({
      scheduledAt: asLocalInput(interview.scheduledAt),
      location: interview.location || '',
      meetingUrl: interview.meetingUrl || '',
      instructions: interview.instructions || '',
      interviewType: interview.interviewType || 'ONSITE',
      outcome: interview.outcome || '',
    })
  }

  const update = async (event) => {
    event.preventDefault()
    setSaving(true); setError('')
    try {
      const { data } = await api.patch(`/applications/employer/interviews/${editing}`, form)
      setInterviews((current) => current.map((item) => item.id === editing ? { ...item, ...data.data.interview } : item))
      setEditing(null)
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update interview.')
    } finally { setSaving(false) }
  }

  const complete = async (interview) => {
    const outcome = window.prompt('Record the interview outcome:')
    if (!outcome?.trim()) return
    setSaving(true); setError('')
    try {
      const { data } = await api.patch(`/applications/employer/interviews/${interview.id}`, { status: 'COMPLETED', outcome: outcome.trim() })
      setInterviews((current) => current.map((item) => item.id === interview.id ? { ...item, ...data.data.interview } : item))
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to record interview outcome.')
    } finally { setSaving(false) }
  }

  const cancel = async (interview) => {
    if (!window.confirm('Cancel this interview and notify the applicant?')) return
    setSaving(true); setError('')
    try {
      const { data } = await api.patch(`/applications/employer/interviews/${interview.id}`, { status: 'CANCELLED' })
      setInterviews((current) => current.map((item) => item.id === interview.id ? { ...item, ...data.data.interview } : item))
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to cancel interview.')
    } finally { setSaving(false) }
  }

  if (loading) return <DashboardLayout navItems={employerNav} title="Interviews"><div className="flex justify-center py-20"><LoadingSpinner /></div></DashboardLayout>

  return (
    <DashboardLayout navItems={employerNav} title="Interviews">
      {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <section className="card">
        <div className="mb-5">
          <h2 className="text-lg font-semibold">Interview schedule <span className="text-sm font-normal text-gray-500">({interviews.length})</span></h2>
          <p className="text-sm text-gray-500">Manage interview times, applicant responses, outcomes and cancellations.</p>
        </div>
        {!interviews.length ? <p className="py-12 text-center text-sm text-gray-500">No interviews scheduled yet. Schedule an interview from an applicant's profile.</p> : (
          <div className="space-y-4">
            {interviews.map((interview) => (
              <article key={interview.id} className="rounded-xl border border-gray-200 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-gray-900">{interview.application.user.firstName} {interview.application.user.lastName}</h3>
                    <p className="text-sm text-gray-600">{interview.application.job.title} · {interview.application.user.email}</p>
                    <p className="mt-2 flex items-center gap-2 text-sm text-gray-700"><CalendarDays className="h-4 w-4 text-primary-700" />{new Date(interview.scheduledAt).toLocaleString()} · {interview.interviewType.replaceAll('_', ' ').toLowerCase()}</p>
                    {interview.location && <p className="mt-1 text-sm text-gray-600">Location: {interview.location}</p>}
                    {interview.meetingUrl && <a className="mt-1 inline-flex items-center gap-1 text-sm text-primary-700 hover:underline" href={interview.meetingUrl} target="_blank" rel="noreferrer">Join link <ExternalLink className="h-3.5 w-3.5" /></a>}
                    {interview.instructions && <p className="mt-1 whitespace-pre-line text-sm text-gray-600">{interview.instructions}</p>}
                    {interview.outcome && <p className="mt-2 rounded-lg bg-gray-50 p-2 text-sm text-gray-700"><span className="font-medium">Outcome:</span> {interview.outcome}</p>}
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <StatusBadge status={interview.status} />
                    <span className="text-xs text-gray-500">Applicant: {interview.seekerResponse.toLowerCase()}</span>
                  </div>
                </div>
                {interview.status === 'SCHEDULED' && (
                  <div className="mt-4 flex flex-wrap gap-2 border-t border-gray-100 pt-3">
                    <button type="button" onClick={() => beginEdit(interview)} className="btn-secondary text-sm"><Clock3 className="mr-1 inline h-4 w-4" />Reschedule / edit</button>
                    <button type="button" onClick={() => complete(interview)} disabled={saving} className="btn-primary text-sm"><CheckCircle2 className="mr-1 inline h-4 w-4" />Record outcome</button>
                    <button type="button" onClick={() => cancel(interview)} disabled={saving} className="inline-flex items-center rounded-lg border border-red-200 px-3 py-2 text-sm text-red-700 hover:bg-red-50"><XCircle className="mr-1 h-4 w-4" />Cancel</button>
                    <Link to={`/employer/jobs/${interview.application.job.id}/applicants`} className="btn-secondary text-sm">Applicant record</Link>
                  </div>
                )}
                {editing === interview.id && (
                  <form onSubmit={(event) => update(event)} className="mt-4 grid gap-3 border-t border-gray-100 pt-4 sm:grid-cols-2">
                    <label className="text-sm font-medium text-gray-700">Date and time
                      <input type="datetime-local" min={new Date(Date.now() + 60000).toISOString().slice(0, 16)} value={form.scheduledAt} onChange={(event) => setForm((current) => ({ ...current, scheduledAt: event.target.value }))} className="input-field mt-1" required />
                    </label>
                    <label className="text-sm font-medium text-gray-700">Interview type
                      <select value={form.interviewType} onChange={(event) => setForm((current) => ({ ...current, interviewType: event.target.value }))} className="input-field mt-1"><option value="ONSITE">In person</option><option value="VIDEO">Video</option><option value="PHONE">Phone</option></select>
                    </label>
                    <label className="text-sm font-medium text-gray-700">Location
                      <input value={form.location} onChange={(event) => setForm((current) => ({ ...current, location: event.target.value }))} className="input-field mt-1" />
                    </label>
                    <label className="text-sm font-medium text-gray-700">Meeting URL
                      <input type="url" value={form.meetingUrl} onChange={(event) => setForm((current) => ({ ...current, meetingUrl: event.target.value }))} className="input-field mt-1" />
                    </label>
                    <label className="text-sm font-medium text-gray-700 sm:col-span-2">Instructions
                      <textarea rows={2} maxLength={2000} value={form.instructions} onChange={(event) => setForm((current) => ({ ...current, instructions: event.target.value }))} className="input-field mt-1" />
                    </label>
                    <label className="text-sm font-medium text-gray-700 sm:col-span-2">Outcome (required to complete)
                      <textarea rows={2} maxLength={2000} value={form.outcome} onChange={(event) => setForm((current) => ({ ...current, outcome: event.target.value }))} className="input-field mt-1" />
                    </label>
                    <div className="flex gap-2 sm:col-span-2">
                      <button type="submit" disabled={saving} className="btn-primary text-sm">{saving ? 'Saving…' : 'Save changes'}</button>
                      <button type="button" onClick={() => setEditing(null)} className="text-sm text-gray-600">Cancel</button>
                    </div>
                  </form>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </DashboardLayout>
  )
}
