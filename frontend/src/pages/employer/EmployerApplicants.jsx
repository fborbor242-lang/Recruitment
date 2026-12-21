import React, { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { ArrowLeft, Award, Briefcase, CalendarDays, Clock3, Download, FileText, GraduationCap, ImagePlus, Mail, MapPin, MessageSquare, Phone, Save, Send } from 'lucide-react'
import DashboardLayout from '../../components/DashboardLayout'
import StatusBadge from '../../components/StatusBadge'
import LoadingSpinner from '../../components/LoadingSpinner'
import api from '../../lib/axios'
import { employerNav } from './employerNav'

const APP_STATUSES = ['PENDING', 'REVIEWED', 'SHORTLISTED', 'INTERVIEW_SCHEDULED', 'INTERVIEWED', 'ASSESSMENT', 'OFFERED', 'REJECTED', 'HIRED', 'WITHDRAWN']
const formatStatus = (status) => status.toLowerCase().replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())

export default function EmployerApplicants() {
  const { jobId } = useParams()
  const [applications, setApplications] = useState([])
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState(null)
  const [downloadingCV, setDownloadingCV] = useState(null)
  const [downloadingDocument, setDownloadingDocument] = useState(null)
  const [error, setError] = useState('')
  const [scheduleOpen, setScheduleOpen] = useState(null)
  const [scheduling, setScheduling] = useState(null)
  const [interviewForm, setInterviewForm] = useState({ scheduledAt: '', location: '', meetingUrl: '', instructions: '', interviewType: 'ONSITE' })
  const [sendingMessage, setSendingMessage] = useState(null)
  const [conversationId, setConversationId] = useState(null)
  const [messages, setMessages] = useState([])
  const [messageDraft, setMessageDraft] = useState('')
  const [loadingMessages, setLoadingMessages] = useState(false)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [savingNotes, setSavingNotes] = useState(null)
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 })

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    const endpoint = jobId ? `/applications/job/${jobId}` : '/applications/employer/my'
    api.get(endpoint, { params: { page, limit: 25, ...(search && { search }), ...(statusFilter && { status: statusFilter }) } })
      .then((res) => {
        if (!active) return
        setApplications(res.data.data.applications)
        setPagination(res.data.data.pagination || { page: 1, pages: 1, total: res.data.data.applications.length })
      })
      .catch((err) => setError(err.response?.data?.message || 'Failed to load applicants.'))
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [jobId, page, search, statusFilter])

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

  const saveNotes = async (application) => {
    setSavingNotes(application.id)
    setError('')
    try {
      await api.patch(`/applications/${application.id}/status`, { status: application.status, notes: application.notes || '' })
      setError('')
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save private notes.')
    } finally { setSavingNotes(null) }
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

  const downloadApplicationDocument = async (application, documentType, fileName) => {
    const key = `${application.id}-${documentType}`
    setDownloadingDocument(key)
    setError('')
    try {
      const response = await api.get(`/applications/${application.id}/documents/${documentType}`, { responseType: 'blob' })
      const downloadUrl = URL.createObjectURL(response.data)
      const link = document.createElement('a')
      link.href = downloadUrl
      link.download = fileName
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000)
    } catch (err) {
      setError(err.response?.data instanceof Blob ? 'Failed to download application document. Please check your access and try again.' : err.response?.data?.message || 'Failed to download application document.')
    } finally {
      setDownloadingDocument(null)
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
        ? { ...app, status: 'INTERVIEW_SCHEDULED', interviews: [...(app.interviews || []), response.data.data.interview] }
        : app))
      setInterviewForm({ scheduledAt: '', location: '', meetingUrl: '', instructions: '', interviewType: 'ONSITE' })
      setScheduleOpen(null)
      setError('')
      window.alert('Interview scheduled and the applicant was notified.')
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to schedule interview.')
    } finally {
      setScheduling(null)
    }
  }

  const visibleApplications = applications

  if (loading) return <DashboardLayout navItems={employerNav} title="Applicants"><div className="flex justify-center py-20"><LoadingSpinner /></div></DashboardLayout>

  return (
    <DashboardLayout navItems={employerNav} title="Applicants">
      {jobId && <Link to="/employer/jobs" className="mb-5 inline-flex items-center gap-1 text-sm text-gray-500 hover:text-primary-600">
        <ArrowLeft className="w-4 h-4" /> Back to Jobs
      </Link>}

      <div className="card">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="text-lg font-semibold">Applicants <span className="text-gray-400 font-normal text-sm">({pagination.total || 0})</span></h2><p className="text-sm text-gray-500">Filter candidates and review each vacancy application.</p></div>
          <div className="flex flex-wrap gap-2">
            <input type="search" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} placeholder="Search candidate or vacancy" className="input-field w-full py-2 text-sm sm:w-64" />
            <select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1) }} className="input-field py-2 text-sm" aria-label="Filter applicants by status">
              <option value="">All statuses</option>{APP_STATUSES.map((status) => <option key={status} value={status}>{formatStatus(status)}</option>)}
            </select>
          </div>
        </div>
        {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

        {visibleApplications.length === 0 ? (
          <div className="py-16 text-center text-gray-500">No applications received yet.</div>
        ) : (
          <div className="space-y-5">
            {visibleApplications.map((app) => {
              const profile = app.user?.jobSeekerProfile || {}
              const firstName = app.user?.firstName || ''
              const lastName = app.user?.lastName || ''
              const fullName = `${firstName} ${lastName}`.trim() || 'Applicant'
              const initials = `${firstName[0] || ''}${lastName[0] || ''}`.toUpperCase() || 'A'
              const hasExperience = profile.experience !== undefined && profile.experience !== null
              const skills = [
                ...(app.user?.seekerSkills || []).map((skill) => skill.name),
                ...(profile.skills ? [profile.skills] : []),
              ]

              return (
                <article key={app.id} className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition-shadow hover:shadow-md">
                  <header className="flex flex-col gap-4 border-b border-gray-100 bg-gradient-to-r from-primary-50 via-white to-white p-5 sm:flex-row sm:items-center">
                    <div className="flex min-w-0 flex-1 items-center gap-4">
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-primary-100 text-lg font-bold text-primary-700">
                        {initials}
                      </div>
                      <div className="min-w-0">
                        <h3 className="truncate text-lg font-semibold text-gray-900">{fullName}</h3>
                        <p className="mt-0.5 text-sm text-gray-600">{profile.headline || 'Job applicant'}</p>
                        <p className="mt-1 text-sm text-gray-500">
                          Applied for{' '}
                          <Link to={`/employer/jobs/${app.job?.id || app.jobId}/applicants`} className="font-medium text-primary-700 hover:underline">
                            {app.job?.title || 'Vacancy'}
                          </Link>
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 sm:flex-col sm:items-end sm:gap-2">
                      <StatusBadge status={app.status} />
                      <p className="text-xs text-gray-500">
                        Applied {new Date(app.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
                      </p>
                    </div>
                  </header>

                  <div className="grid gap-6 p-5 lg:grid-cols-[minmax(0,1fr)_17rem]">
                    <div className="min-w-0 space-y-6">
                      <section>
                        <h4 className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-500">Contact information</h4>
                        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                          <div className="rounded-xl bg-gray-50 p-3">
                            <p className="text-xs font-medium text-gray-500">Email</p>
                            <p className="mt-1 flex min-w-0 items-center gap-2 break-all text-sm font-medium text-gray-800">
                              <Mail className="h-4 w-4 shrink-0 text-primary-600" />{app.user?.email || 'Not provided'}
                            </p>
                          </div>
                          <div className="rounded-xl bg-gray-50 p-3">
                            <p className="text-xs font-medium text-gray-500">Phone</p>
                            <p className="mt-1 flex items-center gap-2 text-sm font-medium text-gray-800">
                              <Phone className="h-4 w-4 shrink-0 text-primary-600" />{profile.phone || 'Not provided'}
                            </p>
                          </div>
                          <div className="rounded-xl bg-gray-50 p-3">
                            <p className="text-xs font-medium text-gray-500">Location</p>
                            <p className="mt-1 flex items-center gap-2 text-sm font-medium text-gray-800">
                              <MapPin className="h-4 w-4 shrink-0 text-primary-600" />{profile.location || 'Not provided'}
                            </p>
                          </div>
                        </div>
                      </section>

                      {(skills.length > 0 || hasExperience) && (
                        <section>
                          <h4 className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-500">Professional profile</h4>
                          <div className="space-y-3">
                            {hasExperience && (
                              <p className="flex items-center gap-2 text-sm text-gray-700">
                                <Clock3 className="h-4 w-4 text-primary-600" />
                                <span><strong>{profile.experience} years</strong> of experience</span>
                              </p>
                            )}
                            {skills.length > 0 && (
                              <div className="flex flex-wrap gap-2">
                                {skills.map((skill, index) => (
                                  <span key={`${skill}-${index}`} className="rounded-full bg-primary-50 px-3 py-1 text-xs font-medium text-primary-700">{skill}</span>
                                ))}
                              </div>
                            )}
                          </div>
                        </section>
                      )}

                      {(app.user?.educationRecords?.length > 0 || app.user?.workExperiences?.length > 0 || app.user?.certifications?.length > 0) && (
                        <section className="grid gap-4 md:grid-cols-2">
                          {app.user?.educationRecords?.length > 0 && (
                            <div>
                              <h4 className="mb-2 flex items-center gap-2 text-sm font-semibold text-gray-700"><GraduationCap className="h-4 w-4 text-primary-600" />Education</h4>
                              <ul className="space-y-2 text-sm text-gray-600">
                                {app.user.educationRecords.map((record) => (
                                  <li key={record.id}>
                                    <p className="font-medium text-gray-800">{record.qualification}</p>
                                    <p>{record.institution}</p>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                          {app.user?.workExperiences?.length > 0 && (
                            <div>
                              <h4 className="mb-2 flex items-center gap-2 text-sm font-semibold text-gray-700"><Briefcase className="h-4 w-4 text-primary-600" />Work experience</h4>
                              <ul className="space-y-2 text-sm text-gray-600">
                                {app.user.workExperiences.map((record) => (
                                  <li key={record.id}>
                                    <p className="font-medium text-gray-800">{record.jobTitle}</p>
                                    <p>{record.organization}</p>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                          {app.user?.certifications?.length > 0 && (
                            <div>
                              <h4 className="mb-2 flex items-center gap-2 text-sm font-semibold text-gray-700"><Award className="h-4 w-4 text-primary-600" />Certifications</h4>
                              <ul className="space-y-1 text-sm text-gray-600">
                                {app.user.certifications.map((record) => <li key={record.id}>{record.name}</li>)}
                              </ul>
                            </div>
                          )}
                        </section>
                      )}

                      {app.coverLetter && (
                        <details className="group rounded-xl border border-gray-200">
                          <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 text-sm font-semibold text-gray-800">
                            <FileText className="h-4 w-4 text-primary-600" />Cover letter
                            <span className="ml-auto text-xs font-normal text-primary-700">Expand to read</span>
                          </summary>
                          <p className="whitespace-pre-wrap border-t border-gray-100 px-4 py-4 text-sm leading-6 text-gray-700">{app.coverLetter}</p>
                        </details>
                      )}

                      {Object.entries(app.screeningAnswers || {}).length > 0 && (
                        <section className="rounded-xl border border-blue-100 bg-blue-50/60 p-4">
                          <h4 className="mb-3 text-sm font-semibold text-gray-800">Screening responses</h4>
                          <div className="space-y-3">
                            {Object.entries(app.screeningAnswers).map(([questionId, answer]) => {
                              const question = app.job?.screeningQuestions?.find((item) => item.id === questionId)
                              const questionText = typeof answer === 'object' ? answer.question : question?.text
                              const responseText = typeof answer === 'object' ? answer.answer : answer
                              return (
                                <div key={questionId} className="border-l-2 border-blue-300 pl-3">
                                  <p className="text-xs font-semibold text-gray-600">{questionText || questionId}</p>
                                  <p className="mt-1 whitespace-pre-wrap text-sm text-gray-800">{responseText}</p>
                                </div>
                              )
                            })}
                          </div>
                        </section>
                      )}

                      <section className="rounded-xl border border-amber-200 bg-amber-50/60 p-4">
                        <label htmlFor={`notes-${app.id}`} className="block text-sm font-semibold text-gray-800">
                          Private recruitment notes
                          <span className="mt-1 block text-xs font-normal text-gray-500">Visible only to your institution.</span>
                        </label>
                        <textarea id={`notes-${app.id}`} maxLength={5000} rows={3} value={app.notes || ''}
                          onChange={(event) => setApplications((current) => current.map((item) => item.id === app.id ? { ...item, notes: event.target.value } : item))}
                          className="input-field mt-3 bg-white text-sm" placeholder="Record interview feedback or follow-up notes..." />
                        <button type="button" onClick={() => saveNotes(app)} disabled={savingNotes === app.id || app.status === 'WITHDRAWN'}
                          className="btn-secondary mt-3 inline-flex items-center gap-2 text-sm disabled:opacity-50">
                          <Save className="h-4 w-4" />{savingNotes === app.id ? 'Saving notes...' : 'Save private notes'}
                        </button>
                      </section>
                    </div>

                    <aside className="space-y-4">
                      <section className="rounded-xl border border-gray-200 p-4">
                        <h4 className="mb-3 text-sm font-semibold text-gray-800">Application actions</h4>
                        <label htmlFor={`status-${app.id}`} className="mb-1 block text-xs font-medium text-gray-500">Update application stage</label>
                        <select id={`status-${app.id}`} value={app.status}
                          onChange={(event) => updateStatus(app.id, event.target.value)}
                          disabled={updating === app.id || app.status === 'WITHDRAWN'}
                          className="input-field mb-3 py-2 text-sm disabled:opacity-60">
                          {[...APP_STATUSES, ...(APP_STATUSES.includes(app.status) ? [] : [app.status])].map((status) => (
                            <option key={status} value={status}>{formatStatus(status)}</option>
                          ))}
                        </select>
                        {profile.cvUrl ? (
                          <button type="button" onClick={() => downloadCV(app.user.id, profile.cvFileName)}
                            disabled={downloadingCV === app.user.id} className="btn-secondary mb-2 flex w-full items-center justify-center gap-2 text-sm disabled:opacity-50">
                            <Download className="h-4 w-4" />{downloadingCV === app.user.id ? 'Downloading CV...' : 'Download CV'}
                          </button>
                        ) : (
                          <p className="mb-3 rounded-lg bg-gray-50 px-3 py-2 text-center text-xs text-gray-500">No CV uploaded</p>
                        )}
                        {(app.applicationLetterFileName || app.passportPhotoFileName) && (
                          <div className="mb-3 space-y-2 rounded-lg border border-gray-200 p-3">
                            <p className="text-xs font-semibold text-gray-700">Application documents</p>
                            {app.applicationLetterFileName && (
                              <button type="button" onClick={() => downloadApplicationDocument(app, 'applicationLetter', app.applicationLetterFileName)}
                                disabled={downloadingDocument === `${app.id}-applicationLetter`}
                                className="flex w-full items-center gap-2 text-left text-xs font-medium text-primary-700 hover:text-primary-900 disabled:opacity-50">
                                <FileText className="h-4 w-4 flex-shrink-0" />
                                <span className="min-w-0 flex-1 truncate">{downloadingDocument === `${app.id}-applicationLetter` ? 'Downloading letter...' : app.applicationLetterFileName}</span>
                                <Download className="h-3.5 w-3.5 flex-shrink-0" />
                              </button>
                            )}
                            {app.passportPhotoFileName && (
                              <button type="button" onClick={() => downloadApplicationDocument(app, 'passportPhoto', app.passportPhotoFileName)}
                                disabled={downloadingDocument === `${app.id}-passportPhoto`}
                                className="flex w-full items-center gap-2 text-left text-xs font-medium text-primary-700 hover:text-primary-900 disabled:opacity-50">
                                <ImagePlus className="h-4 w-4 flex-shrink-0" />
                                <span className="min-w-0 flex-1 truncate">{downloadingDocument === `${app.id}-passportPhoto` ? 'Downloading photo...' : app.passportPhotoFileName}</span>
                                <Download className="h-3.5 w-3.5 flex-shrink-0" />
                              </button>
                            )}
                          </div>
                        )}
                        <button type="button" onClick={() => setScheduleOpen(scheduleOpen === app.id ? null : app.id)}
                          className="btn-primary mb-2 flex w-full items-center justify-center gap-2 text-sm">
                          <CalendarDays className="h-4 w-4" />Schedule interview
                        </button>
                        <button type="button" onClick={() => openConversation(app.id)}
                          className="btn-secondary flex w-full items-center justify-center gap-2 text-sm">
                          <MessageSquare className="h-4 w-4" />
                          {conversationId === app.id ? 'Hide messages' : `Message applicant${app._count?.messages ? ` · ${app._count.messages} new` : ''}`}
                        </button>
                      </section>

                      {app.interviews?.length > 0 && (
                        <section className="rounded-xl border border-gray-200 p-4">
                          <h4 className="mb-3 text-sm font-semibold text-gray-800">Interview activity</h4>
                          <ul className="space-y-3">
                            {app.interviews.map((interview) => (
                              <li key={interview.id} className="border-l-2 border-primary-200 pl-3">
                                <p className="text-sm font-medium text-gray-800">{new Date(interview.scheduledAt).toLocaleString()}</p>
                                <p className="mt-1 text-xs text-gray-500">
                                  {formatStatus(interview.status)} · Candidate {formatStatus(interview.seekerResponse || 'PENDING').toLowerCase()}
                                </p>
                              </li>
                            ))}
                          </ul>
                        </section>
                      )}

                      {app.statusHistory?.length > 0 && (
                        <details className="rounded-xl border border-gray-200 p-4">
                          <summary className="cursor-pointer text-sm font-semibold text-gray-800">
                            Status history <span className="font-normal text-gray-500">({app.statusHistory.length})</span>
                          </summary>
                          <ul className="mt-3 space-y-3 border-l border-gray-200 pl-3">
                            {app.statusHistory.map((event) => (
                              <li key={event.id}>
                                <p className="text-sm font-medium text-gray-700">{formatStatus(event.status)}</p>
                                <p className="text-xs text-gray-500">{new Date(event.createdAt).toLocaleString()}</p>
                              </li>
                            ))}
                          </ul>
                        </details>
                      )}
                    </aside>
                  </div>

                  {scheduleOpen === app.id && (
                    <form onSubmit={(event) => scheduleInterview(event, app.id)} className="grid gap-4 border-t border-gray-100 bg-gray-50/70 p-5 sm:grid-cols-2 lg:grid-cols-3">
                      <div className="sm:col-span-2 lg:col-span-3">
                        <h4 className="text-sm font-semibold text-gray-900">Schedule an interview</h4>
                        <p className="mt-1 text-xs text-gray-500">Choose a time and provide a location or meeting link.</p>
                      </div>
                      <label className="text-xs font-medium text-gray-600">Date and time
                        <input type="datetime-local" required min={new Date(Date.now() + 60000).toISOString().slice(0, 16)} value={interviewForm.scheduledAt}
                          onChange={(event) => setInterviewForm((current) => ({ ...current, scheduledAt: event.target.value }))} className="input-field mt-1 text-sm" />
                      </label>
                      <label className="text-xs font-medium text-gray-600">Interview type
                        <select value={interviewForm.interviewType} onChange={(event) => setInterviewForm((current) => ({ ...current, interviewType: event.target.value }))} className="input-field mt-1 text-sm">
                          <option value="ONSITE">In person</option><option value="VIDEO">Video</option><option value="PHONE">Phone</option>
                        </select>
                      </label>
                      <label className="text-xs font-medium text-gray-600">Location
                        <input value={interviewForm.location} onChange={(event) => setInterviewForm((current) => ({ ...current, location: event.target.value }))} className="input-field mt-1 text-sm" placeholder="Office or venue" />
                      </label>
                      <label className="text-xs font-medium text-gray-600">Online meeting URL
                        <input type="url" value={interviewForm.meetingUrl} onChange={(event) => setInterviewForm((current) => ({ ...current, meetingUrl: event.target.value }))} className="input-field mt-1 text-sm" placeholder="https://" />
                      </label>
                      <label className="text-xs font-medium text-gray-600">Instructions
                        <input value={interviewForm.instructions} onChange={(event) => setInterviewForm((current) => ({ ...current, instructions: event.target.value }))} className="input-field mt-1 text-sm" placeholder="Anything the candidate should prepare" />
                      </label>
                      <div className="flex items-end gap-2">
                        <button type="submit" disabled={scheduling === app.id} className="btn-primary text-sm disabled:opacity-50">
                          {scheduling === app.id ? 'Scheduling...' : 'Confirm interview'}
                        </button>
                        <button type="button" onClick={() => setScheduleOpen(null)} className="btn-secondary text-sm">Cancel</button>
                      </div>
                    </form>
                  )}

                  {conversationId === app.id && (
                    <section className="border-t border-gray-100 p-5">
                      <h4 className="mb-3 text-sm font-semibold text-gray-800">Conversation with {fullName}</h4>
                      {loadingMessages ? <p className="text-sm text-gray-500">Loading conversation...</p> : (
                        <div className="mb-4 max-h-72 space-y-3 overflow-y-auto">
                          {messages.length === 0 ? <p className="text-sm text-gray-500">No messages yet.</p> : messages.map((message) => (
                            <div key={message.id} className="rounded-xl bg-gray-50 p-3">
                              <p className="text-xs font-medium text-gray-600">{message.sender.firstName} {message.sender.lastName} · {new Date(message.createdAt).toLocaleString()}</p>
                              <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-gray-800">{message.body}</p>
                            </div>
                          ))}
                        </div>
                      )}
                      <form onSubmit={(event) => sendMessage(event, app.id)} className="flex items-end gap-2">
                        <textarea required maxLength={4000} rows={2} value={messageDraft} onChange={(event) => setMessageDraft(event.target.value)}
                          className="input-field" placeholder="Write a recruitment message..." />
                        <button type="submit" disabled={sendingMessage === app.id || !messageDraft.trim()} aria-label="Send message"
                          className="btn-primary self-end px-3 disabled:opacity-50"><Send className="h-4 w-4" /></button>
                      </form>
                    </section>
                  )}
                </article>
              )
            })}
            {pagination.pages > 1 && (
              <div className="flex items-center justify-center gap-3 py-2">
                <button type="button" disabled={page <= 1} onClick={() => setPage((current) => current - 1)} className="btn-secondary text-sm disabled:opacity-40">Previous</button>
                <span className="text-sm text-gray-500">Page {page} of {pagination.pages}</span>
                <button type="button" disabled={page >= pagination.pages} onClick={() => setPage((current) => current + 1)} className="btn-secondary text-sm disabled:opacity-40">Next</button>
              </div>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
