import React, { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { LayoutDashboard, Briefcase, PlusCircle, Building2, ArrowLeft, Download, Mail, CalendarDays, MessageSquare, Send } from 'lucide-react'
import DashboardLayout from '../../components/DashboardLayout'
import StatusBadge from '../../components/StatusBadge'
import LoadingSpinner from '../../components/LoadingSpinner'
import api from '../../lib/axios'

const navItems = [
  { to: '/employer', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/employer/jobs', label: 'My Jobs', icon: Briefcase },
  { to: '/employer/post-job', label: 'Post a Job', icon: PlusCircle },
  { to: '/employer/profile', label: 'Company Profile', icon: Building2 },
]

const APP_STATUSES = ['PENDING', 'REVIEWED', 'SHORTLISTED', 'REJECTED', 'HIRED']

export default function EmployerApplicants() {
  const { jobId } = useParams()
  const [applications, setApplications] = useState([])
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState(null)
  const [downloadingCV, setDownloadingCV] = useState(null)
  const [error, setError] = useState('')
  const [scheduleOpen, setScheduleOpen] = useState(null)
  const [scheduling, setScheduling] = useState(null)
  const [interviewForm, setInterviewForm] = useState({ scheduledAt: '', location: '', meetingUrl: '', instructions: '' })
  const [sendingMessage, setSendingMessage] = useState(null)
  const [conversationId, setConversationId] = useState(null)
  const [messages, setMessages] = useState([])
  const [messageDraft, setMessageDraft] = useState('')
  const [loadingMessages, setLoadingMessages] = useState(false)

  useEffect(() => {
    api.get(`/applications/job/${jobId}`)
      .then((res) => setApplications(res.data.data.applications))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load applicants.'))
      .finally(() => setLoading(false))
  }, [jobId])

  const updateStatus = async (appId, status) => {
    setUpdating(appId)
    setError('')
    try {
      await api.patch(`/applications/${appId}/status`, { status })
      setApplications(apps => apps.map(a => a.id === appId ? { ...a, status } : a))
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update status.')
    } finally {
      setUpdating(null)
    }
  }

  const downloadCV = async (userId, fileName) => {
    setDownloadingCV(userId)
    try {
      const response = await api.get(`/users/${userId}/cv`, { responseType: 'blob' })
      const downloadUrl = URL.createObjectURL(response.data)
      const link = document.createElement('a')
      link.href = downloadUrl
      link.download = fileName || 'candidate-cv'
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000)
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to download CV.')
    } finally {
      setDownloadingCV(null)
    }
  }

  const openConversation = async (appId) => {
    if (conversationId === appId) {
      setConversationId(null)
      return
    }
    setConversationId(appId)
    setMessages([])
    setLoadingMessages(true)
    setError('')
    try {
      const response = await api.get(`/applications/${appId}/messages`)
      setMessages(response.data.data.messages)
      setApplications((current) => current.map((app) => app.id === appId
        ? { ...app, _count: { ...app._count, messages: 0 } }
        : app))
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load messages.')
    } finally {
      setLoadingMessages(false)
    }
  }

  const sendMessage = async (event, appId) => {
    event.preventDefault()
    const body = messageDraft.trim()
    if (!body) return
    setSendingMessage(appId)
    setError('')
    try {
      const response = await api.post(`/applications/${appId}/messages`, { body })
      setMessages((current) => [...current, response.data.data.message])
      setMessageDraft('')
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send message.')
    } finally {
      setSendingMessage(null)
    }
  }

  const scheduleInterview = async (event, appId) => {
    event.preventDefault()
    setScheduling(appId)
    setError('')
    try {
      const response = await api.post(`/applications/${appId}/interviews`, interviewForm)
      setApplications((current) => current.map((app) => app.id === appId
        ? { ...app, interviews: [...(app.interviews || []), response.data.data.interview] }
        : app))
      setInterviewForm({ scheduledAt: '', location: '', meetingUrl: '', instructions: '' })
      setScheduleOpen(null)
      setError('')
      window.alert('Interview scheduled and the applicant was notified.')
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to schedule interview.')
    } finally {
      setScheduling(null)
    }
  }

  if (loading) return <DashboardLayout navItems={navItems} title="Applicants"><div className="flex justify-center py-20"><LoadingSpinner /></div></DashboardLayout>

  return (
    <DashboardLayout navItems={navItems} title="Job Applicants">
      <Link to="/employer/jobs" className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-primary-600 mb-5">
        <ArrowLeft className="w-4 h-4" /> Back to Jobs
      </Link>

      <div className="card">
        <div className="mb-5">
          <h2 className="text-lg font-semibold">Applicants <span className="text-gray-400 font-normal text-sm">({applications.length})</span></h2>
        </div>
        {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

        {applications.length === 0 ? (
          <div className="text-center py-16 text-gray-400">No applications received yet.</div>
        ) : (
          <div className="space-y-4">
            {applications.map((app) => (
              <div key={app.id} className="border border-gray-100 rounded-xl p-4 hover:border-gray-200 transition-colors">
                <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <div className="w-9 h-9 bg-primary-100 rounded-full flex items-center justify-center text-primary-700 font-semibold text-sm">
                        {app.user?.firstName?.[0]}{app.user?.lastName?.[0]}
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900">{app.user?.firstName} {app.user?.lastName}</p>
                        <p className="text-xs text-gray-500">{app.user?.jobSeekerProfile?.headline || 'No headline'}</p>
                      </div>
                    </div>

                    <div className="ml-11 space-y-1 text-sm text-gray-500">
                      <p className="flex items-center gap-1"><Mail className="w-3.5 h-3.5" /> {app.user?.email}</p>
                      {app.user?.jobSeekerProfile?.phone && <p>📞 {app.user.jobSeekerProfile.phone}</p>}
                      {app.user?.jobSeekerProfile?.location && <p>📍 {app.user.jobSeekerProfile.location}</p>}
                      {(app.user?.seekerSkills?.length > 0 || app.user?.jobSeekerProfile?.skills) && <p>🛠 {[...(app.user?.seekerSkills || []).map((skill) => skill.name), ...(app.user?.jobSeekerProfile?.skills ? [app.user.jobSeekerProfile.skills] : [])].join(', ')}</p>}
                      {app.user?.jobSeekerProfile?.experience !== undefined && <p>⏱ {app.user.jobSeekerProfile.experience} years experience</p>}
                      {app.user?.educationRecords?.length > 0 && <p>Education: {app.user.educationRecords.map((record) => `${record.qualification} — ${record.institution}`).join('; ')}</p>}
                      {app.user?.workExperiences?.length > 0 && <p>Experience: {app.user.workExperiences.map((record) => `${record.jobTitle} — ${record.organization}`).join('; ')}</p>}
                      {app.user?.certifications?.length > 0 && <p>Certifications: {app.user.certifications.map((record) => record.name).join(', ')}</p>}
                      {app.coverLetter && (
                        <div className="mt-2 p-2 bg-gray-50 rounded text-xs">
                          <span className="font-medium">Cover Letter:</span> {app.coverLetter.slice(0, 150)}...
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-2 sm:min-w-[160px]">
                    <StatusBadge status={app.status} />
                    <p className="text-xs text-gray-400">Applied {new Date(app.createdAt).toLocaleDateString()}</p>

                    {/* CV download */}
                    {app.user?.jobSeekerProfile?.cvUrl && (
                      <button
                        type="button"
                        onClick={() => downloadCV(app.user.id, app.user.jobSeekerProfile.cvFileName)}
                        disabled={downloadingCV === app.user.id}
                        className="flex items-center gap-1 text-xs text-primary-700 hover:underline disabled:opacity-50"
                      >
                        <Download className="w-3.5 h-3.5" />
                        {downloadingCV === app.user.id ? 'Downloading…' : 'Download CV'}
                      </button>
                    )}

                    {/* Status update */}
                    <select
                      value={app.status}
                      onChange={(e) => updateStatus(app.id, e.target.value)}
                      disabled={updating === app.id}
                      className="text-xs border border-gray-200 rounded-lg px-2 py-1 outline-none focus:ring-1 focus:ring-primary-500"
                    >
                      {[...APP_STATUSES, ...(APP_STATUSES.includes(app.status) ? [] : [app.status])].map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>

                    <button type="button" onClick={() => setScheduleOpen(scheduleOpen === app.id ? null : app.id)} className="inline-flex items-center gap-1 text-xs text-primary-700 hover:underline">
                      <CalendarDays className="h-3.5 w-3.5" /> Schedule interview
                    </button>
                    <button type="button" onClick={() => openConversation(app.id)} className="inline-flex items-center gap-1 text-xs text-primary-700 hover:underline">
                      <MessageSquare className="h-3.5 w-3.5" /> {conversationId === app.id ? 'Hide messages' : `Message applicant${app._count?.messages ? ` · ${app._count.messages} new` : ''}`}
                    </button>
                  </div>
                </div>
                {scheduleOpen === app.id && (
                  <form onSubmit={(event) => scheduleInterview(event, app.id)} className="mt-4 grid gap-3 border-t border-gray-100 pt-4 sm:grid-cols-2">
                    <label className="text-xs font-medium text-gray-600">Interview date and time
                      <input type="datetime-local" required min={new Date(Date.now() + 60000).toISOString().slice(0, 16)} value={interviewForm.scheduledAt} onChange={(event) => setInterviewForm((current) => ({ ...current, scheduledAt: event.target.value }))} className="input-field mt-1 text-sm" />
                    </label>
                    <label className="text-xs font-medium text-gray-600">Location
                      <input value={interviewForm.location} onChange={(event) => setInterviewForm((current) => ({ ...current, location: event.target.value }))} className="input-field mt-1 text-sm" placeholder="Office or venue" />
                    </label>
                    <label className="text-xs font-medium text-gray-600">Online meeting URL
                      <input type="url" value={interviewForm.meetingUrl} onChange={(event) => setInterviewForm((current) => ({ ...current, meetingUrl: event.target.value }))} className="input-field mt-1 text-sm" placeholder="https://" />
                    </label>
                    <label className="text-xs font-medium text-gray-600">Instructions
                      <input value={interviewForm.instructions} onChange={(event) => setInterviewForm((current) => ({ ...current, instructions: event.target.value }))} className="input-field mt-1 text-sm" />
                    </label>
                    <button type="submit" disabled={scheduling === app.id} className="btn-primary text-sm disabled:opacity-50 sm:col-span-2">
                      {scheduling === app.id ? 'Scheduling…' : 'Confirm interview'}
                    </button>
                  </form>
                )}
                {app.interviews?.map((interview) => (
                  <p key={interview.id} className="mt-3 border-t border-gray-100 pt-3 text-xs text-gray-600">
                    Interview: {new Date(interview.scheduledAt).toLocaleString()} · {interview.seekerResponse.toLowerCase()}
                  </p>
                ))}
                {conversationId === app.id && (
                  <div className="mt-4 border-t border-gray-100 pt-4">
                    {loadingMessages ? <p className="text-sm text-gray-500">Loading conversation…</p> : (
                      <div className="mb-3 max-h-60 space-y-3 overflow-y-auto">
                        {messages.length === 0 ? <p className="text-sm text-gray-500">No messages yet.</p> : messages.map((message) => (
                          <div key={message.id} className="rounded-lg bg-gray-50 p-3">
                            <p className="text-xs font-medium text-gray-600">{message.sender.firstName} {message.sender.lastName} · {new Date(message.createdAt).toLocaleString()}</p>
                            <p className="mt-1 whitespace-pre-wrap text-sm text-gray-800">{message.body}</p>
                          </div>
                        ))}
                      </div>
                    )}
                    <form onSubmit={(event) => sendMessage(event, app.id)} className="flex gap-2">
                      <textarea required maxLength={4000} rows={2} value={messageDraft} onChange={(event) => setMessageDraft(event.target.value)} className="input-field" placeholder="Write a recruitment message..." />
                      <button type="submit" disabled={sendingMessage === app.id || !messageDraft.trim()} aria-label="Send message" className="btn-primary self-end px-3 disabled:opacity-50"><Send className="h-4 w-4" /></button>
                    </form>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
