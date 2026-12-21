import React, { useState, useEffect } from 'react'
import { useParams, Link, useNavigate, useLocation } from 'react-router-dom'
import { MapPin, Briefcase, DollarSign, Calendar, Building2, ArrowLeft, ExternalLink, Flag, Bookmark, BadgeCheck, FileText, ImagePlus } from 'lucide-react'
import Navbar from '../../components/Navbar'
import Footer from '../../components/Footer'
import LoadingSpinner from '../../components/LoadingSpinner'
import StatusBadge from '../../components/StatusBadge'
import { useAuth } from '../../contexts/AuthContext'
import api from '../../lib/axios'

export default function JobDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const { user } = useAuth()
  const [job, setJob] = useState(null)
  const [loading, setLoading] = useState(true)
  const [applying, setApplying] = useState(false)
  const [coverLetter, setCoverLetter] = useState('')
  const [screeningAnswers, setScreeningAnswers] = useState({})
  const [applicationLetter, setApplicationLetter] = useState(null)
  const [passportPhoto, setPassportPhoto] = useState(null)
  const [showApplyForm, setShowApplyForm] = useState(false)
  const [alreadyApplied, setAlreadyApplied] = useState(false)
  const [isSaved, setIsSaved] = useState(false)
  const [savingJob, setSavingJob] = useState(false)
  const [showReportForm, setShowReportForm] = useState(false)
  const [report, setReport] = useState({ reason: 'MISLEADING', details: '' })
  const [reporting, setReporting] = useState(false)
  const [message, setMessage] = useState(null)

  useEffect(() => {
    api.get(`/jobs/${id}`)
      .then((res) => setJob(res.data.data.job))
      .catch(() => navigate('/jobs'))
      .finally(() => setLoading(false))
  }, [id])

  useEffect(() => {
    if (user?.role === 'JOB_SEEKER') {
      api.get('/applications/my').then((res) => {
        const applied = res.data.data.applications.some((a) => a.job.id === id)
        setAlreadyApplied(applied)
      }).catch((err) => setMessage({ type: 'error', text: err.response?.data?.message || 'Failed to check your application status.' }))
      api.get('/users/saved-jobs').then((res) => {
        setIsSaved(res.data.data.savedJobs.some((savedJob) => savedJob.jobId === id))
      }).catch((err) => setMessage({ type: 'error', text: err.response?.data?.message || 'Failed to check saved jobs.' }))
    }
  }, [user, id])

  const toggleSavedJob = async () => {
    setSavingJob(true)
    try {
      if (isSaved) {
        await api.delete(`/users/saved-jobs/${id}`)
        setIsSaved(false)
        setMessage({ type: 'success', text: 'Vacancy removed from saved jobs.' })
      } else {
        await api.post(`/users/saved-jobs/${id}`)
        setIsSaved(true)
        setMessage({ type: 'success', text: 'Vacancy saved.' })
      }
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Failed to update saved jobs.' })
    } finally {
      setSavingJob(false)
    }
  }

  const handleApply = async (e) => {
    e.preventDefault()
    setApplying(true)
    try {
      const formData = new FormData()
      formData.append('jobId', id)
      formData.append('coverLetter', coverLetter)
      formData.append('screeningAnswers', JSON.stringify(screeningAnswers))
      if (applicationLetter) formData.append('applicationLetter', applicationLetter)
      if (passportPhoto) formData.append('passportPhoto', passportPhoto)
      await api.post('/applications', formData)
      setAlreadyApplied(true)
      setShowApplyForm(false)
      setApplicationLetter(null)
      setPassportPhoto(null)
      setMessage({ type: 'success', text: 'Application submitted successfully!' })
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Failed to apply.' })
    } finally {
      setApplying(false)
    }
  }

  const handleApplicationFile = (event, type) => {
    const file = event.target.files?.[0]
    if (!file) return
    const allowedExtensions = type === 'applicationLetter' ? /\.(pdf|doc|docx)$/i : /\.(jpe?g|png)$/i
    if (!allowedExtensions.test(file.name) || file.size > 5 * 1024 * 1024) {
      setMessage({
        type: 'error',
        text: type === 'applicationLetter'
          ? 'Choose a PDF, DOC, or DOCX application letter no larger than 5MB.'
          : 'Choose a JPG, JPEG, or PNG passport photograph no larger than 5MB.',
      })
      event.target.value = ''
      return
    }
    if (type === 'applicationLetter') setApplicationLetter(file)
    else setPassportPhoto(file)
    setMessage(null)
  }

  const handleReport = async (event) => {
    event.preventDefault()
    setReporting(true)
    try {
      await api.post('/reports', { jobId: id, ...report })
      setShowReportForm(false)
      setMessage({ type: 'success', text: 'Thank you. Your report was submitted for review.' })
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Failed to submit report.' })
    } finally {
      setReporting(false)
    }
  }

  if (loading) return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <div className="flex-1 flex items-center justify-center"><LoadingSpinner /></div>
    </div>
  )

  if (!job) return null

  const salary = job.salaryMin || job.salaryMax
    ? `${job.currency} ${job.salaryMin?.toLocaleString() || '?'} – ${job.salaryMax?.toLocaleString() || '?'}`
    : 'Not specified'
  const formatDate = (value) => new Date(value).toLocaleDateString(undefined, { timeZone: 'UTC' })

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <Link to="/jobs" className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-gray-500 transition-colors hover:text-primary-600">
          <ArrowLeft className="h-4 w-4" /> Back to jobs
        </Link>

        <section className="mb-6 overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
          <div className="h-1.5 bg-gradient-to-r from-primary-600 via-cyan-500 to-primary-300" />
          <div className="p-5 sm:p-8">
            <div className="flex items-start gap-4 sm:gap-5">
              <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-2xl bg-primary-50 text-primary-700 sm:h-16 sm:w-16">
                <Building2 className="h-7 w-7 sm:h-8 sm:w-8" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  {job.category?.name && (
                    <span className="rounded-full bg-primary-50 px-3 py-1 text-xs font-semibold text-primary-800">
                      {job.category.name}
                    </span>
                  )}
                  {job.jobType && (
                    <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-gray-600">
                      {job.jobType.replace('_', ' ')}
                    </span>
                  )}
                </div>
                <h1 className="text-2xl font-bold leading-tight text-gray-900 sm:text-3xl">{job.title}</h1>
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
                  <span className="font-semibold text-gray-700">{job.company?.name}</span>
                  {job.company?.isVerified ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-2.5 py-1 text-xs font-medium text-green-700">
                      <BadgeCheck className="h-3.5 w-3.5" /> Verified employer
                    </span>
                  ) : (
                    <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700">
                      Not verified
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-6 grid gap-4 border-t border-gray-100 pt-5 text-sm sm:grid-cols-2 lg:grid-cols-3">
              <div className="flex min-w-0 items-center gap-3 text-gray-600">
                <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-gray-50 text-primary-700">
                  <MapPin className="h-4 w-4" />
                </span>
                <span className="truncate">{job.location}</span>
              </div>
              <div className="flex min-w-0 items-center gap-3 text-gray-600">
                <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-gray-50 text-primary-700">
                  <DollarSign className="h-4 w-4" />
                </span>
                <span className="font-semibold text-gray-900">{salary}</span>
              </div>
              {job.deadline && (
                <div className="flex min-w-0 items-center gap-3 text-gray-600">
                  <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-gray-50 text-primary-700">
                    <Calendar className="h-4 w-4" />
                  </span>
                  <span>Apply by <strong className="font-semibold text-gray-900">{formatDate(job.deadline)}</strong></span>
                </div>
              )}
            </div>
          </div>
        </section>

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          {/* Main content */}
          <div className="space-y-5">
            <div className="card">
              <h2 className="mb-3 text-lg font-bold text-gray-900">Job description</h2>
              <div className="whitespace-pre-line text-[15px] leading-7 text-gray-600">{job.description}</div>
            </div>

            {job.requirements && (
              <div className="card">
                <h2 className="mb-3 text-lg font-bold text-gray-900">Requirements</h2>
                <div className="whitespace-pre-line text-[15px] leading-7 text-gray-600">{job.requirements}</div>
              </div>
            )}

            {job.responsibilities && <div className="card"><h2 className="mb-3 text-lg font-semibold">Responsibilities</h2><div className="whitespace-pre-line text-sm leading-relaxed text-gray-600">{job.responsibilities}</div></div>}
            {job.educationRequirements && <div className="card"><h2 className="mb-3 text-lg font-semibold">Education requirements</h2><div className="whitespace-pre-line text-sm leading-relaxed text-gray-600">{job.educationRequirements}</div></div>}
            {job.experienceRequirements && <div className="card"><h2 className="mb-3 text-lg font-semibold">Experience requirements</h2><div className="whitespace-pre-line text-sm leading-relaxed text-gray-600">{job.experienceRequirements}</div></div>}
            {job.skills && <div className="card"><h2 className="mb-3 text-lg font-semibold">Skills</h2><div className="whitespace-pre-line text-sm leading-relaxed text-gray-600">{job.skills}</div></div>}
            {job.requiredDocuments && <div className="card"><h2 className="mb-3 text-lg font-semibold">Required application documents</h2><div className="whitespace-pre-line text-sm leading-relaxed text-gray-600">{job.requiredDocuments}</div></div>}

            {job.benefits && (
              <div className="card">
                <h2 className="mb-3 text-lg font-bold text-gray-900">Benefits</h2>
                <div className="whitespace-pre-line text-[15px] leading-7 text-gray-600">{job.benefits}</div>
              </div>
            )}

            {/* Apply form */}
            {showApplyForm && (
              <div className="overflow-hidden rounded-2xl border border-primary-100 bg-white shadow-sm">
                <div className="border-b border-primary-100 bg-gradient-to-r from-primary-50 to-white px-5 py-5 sm:px-7">
                  <h2 className="text-xl font-bold text-gray-900">Submit Application</h2>
                  <p className="mt-1 text-sm text-gray-600">Share your details and supporting documents with the employer.</p>
                </div>
                {message && (
                  <div className={`mx-5 mt-5 rounded-lg p-3 text-sm sm:mx-7 ${message.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                    {message.text}
                  </div>
                )}
                <form onSubmit={handleApply} className="space-y-6 p-5 sm:p-7">
                  <label className="block text-sm font-semibold text-gray-800">
                    Cover letter <span className="font-normal text-gray-500">(optional)</span>
                    <textarea
                      rows={5} value={coverLetter} onChange={(e) => setCoverLetter(e.target.value)}
                      maxLength={10000} className="input-field mt-2" placeholder="Introduce yourself and explain why you're a great fit..."
                    />
                  </label>

                  <section className="space-y-4">
                    <div>
                      <h3 className="text-sm font-bold text-gray-900">Supporting documents</h3>
                      <p className="mt-1 text-xs text-gray-500">Both uploads are optional. Maximum file size: 5MB each.</p>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <label className="block rounded-xl border border-dashed border-gray-300 bg-gray-50/70 p-4 transition hover:border-primary-400 hover:bg-primary-50/40">
                        <span className="flex items-center gap-2 text-sm font-semibold text-gray-800"><FileText className="h-4 w-4 text-primary-700" />Application letter</span>
                        <span className="mt-1 block text-xs text-gray-500">PDF, DOC, or DOCX</span>
                        <input type="file" accept=".pdf,.doc,.docx" onChange={(event) => handleApplicationFile(event, 'applicationLetter')} className="mt-3 block w-full text-xs text-gray-600 file:mr-3 file:rounded-lg file:border-0 file:bg-white file:px-3 file:py-2 file:text-xs file:font-semibold file:text-primary-700" />
                        {applicationLetter && <span className="mt-2 block truncate text-xs font-medium text-green-700">{applicationLetter.name}</span>}
                      </label>
                      <label className="block rounded-xl border border-dashed border-gray-300 bg-gray-50/70 p-4 transition hover:border-primary-400 hover:bg-primary-50/40">
                        <span className="flex items-center gap-2 text-sm font-semibold text-gray-800"><ImagePlus className="h-4 w-4 text-primary-700" />Passport photograph</span>
                        <span className="mt-1 block text-xs text-gray-500">JPG, JPEG, or PNG</span>
                        <input type="file" accept=".jpg,.jpeg,.png,image/jpeg,image/png" onChange={(event) => handleApplicationFile(event, 'passportPhoto')} className="mt-3 block w-full text-xs text-gray-600 file:mr-3 file:rounded-lg file:border-0 file:bg-white file:px-3 file:py-2 file:text-xs file:font-semibold file:text-primary-700" />
                        {passportPhoto && <span className="mt-2 block truncate text-xs font-medium text-green-700">{passportPhoto.name}</span>}
                      </label>
                    </div>
                  </section>

                  {job.screeningQuestions?.length > 0 && (
                    <section className="space-y-3 border-t border-gray-100 pt-5">
                      <h3 className="font-semibold text-gray-900">Screening questions</h3>
                      {job.screeningQuestions.map((question) => (
                        <label key={question.id} className="block text-sm font-medium text-gray-700">
                          {question.text}{question.required ? ' *' : ''}
                          <textarea
                            required={question.required}
                            maxLength={2000}
                            rows={2}
                            value={screeningAnswers[question.id] || ''}
                            onChange={(event) => setScreeningAnswers((current) => ({ ...current, [question.id]: event.target.value }))}
                            className="input-field mt-1"
                          />
                        </label>
                      ))}
                    </section>
                  )}
                  {job.applicationInstructions && <p className="rounded-lg bg-blue-50 p-3 text-sm text-blue-800">{job.applicationInstructions}</p>}
                  <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-5 sm:flex-row">
                    <button type="button" onClick={() => setShowApplyForm(false)} className="btn-secondary">Cancel</button>
                    <button type="submit" disabled={applying} className="btn-primary disabled:cursor-not-allowed disabled:opacity-60">
                      {applying ? 'Submitting...' : 'Submit Application'}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {message && !showApplyForm && (
              <div className={`p-3 rounded-lg text-sm ${message.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                {message.text}
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-5 lg:sticky lg:top-6">
            {/* Apply button */}
            <div className="rounded-2xl border border-primary-100 bg-white p-6 text-center shadow-sm">
              <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-primary-50 text-primary-700">
                <Briefcase className="h-5 w-5" />
              </div>
              <h2 className="mb-1 font-bold text-gray-900">Interested in this role?</h2>
              {!user ? (
                <>
                  <p className="mb-4 text-sm text-gray-500">Sign in to submit your application.</p>
                  <Link to="/login" state={{ from: location.pathname }} className="btn-primary block w-full">Login to apply</Link>
                </>
              ) : user.role === 'JOB_SEEKER' ? (
                <>
                  {alreadyApplied ? (
                    <div className="text-center">
                      <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-2">
                        <Briefcase className="w-6 h-6 text-green-600" />
                      </div>
                      <p className="text-green-700 font-medium">Already Applied</p>
                      <Link to="/seeker/applications" className="text-sm text-primary-600 hover:underline mt-1 block">View your applications</Link>
                    </div>
                  ) : (
                    <button onClick={() => { setMessage(null); setShowApplyForm(true) }} className="btn-primary w-full">Apply Now</button>
                  )}
                  <button
                    type="button"
                    onClick={toggleSavedJob}
                    disabled={savingJob}
                    className="btn-secondary mt-2 inline-flex w-full items-center justify-center gap-2"
                  >
                    <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} />
                    {savingJob ? 'Saving…' : isSaved ? 'Remove saved job' : 'Save job'}
                  </button>
                </>
              ) : (
                <p className="text-sm text-gray-400">Only job seekers can apply</p>
              )}
            </div>

            {/* Job summary */}
            <div className="card">
              <h3 className="mb-4 text-base font-bold text-gray-900">Job overview</h3>
              <dl className="divide-y divide-gray-100 text-sm">
                {[
                  ['Category', job.category?.name],
                  ['Job type', job.jobType?.replace('_', ' ')],
                  ['Location', job.location],
                  ['Salary', salary],
                  ['Posted', formatDate(job.createdAt)],
                  ['Applicants', job._count?.applications || 0],
                ].filter(([, value]) => value !== undefined && value !== null && value !== '').map(([label, value]) => (
                  <div key={label} className="flex items-start justify-between gap-4 py-3 first:pt-0">
                    <dt className="text-gray-500">{label}</dt>
                    <dd className="text-right font-medium capitalize text-gray-800">{value}</dd>
                  </div>
                ))}
                <div className="flex items-center justify-between gap-4 pt-3">
                  <dt className="text-gray-500">Status</dt>
                  <dd><StatusBadge status={job.status} /></dd>
                </div>
              </dl>
            </div>

            {user?.role === 'JOB_SEEKER' && (
              <div className="card">
                {!showReportForm ? (
                  <button type="button" onClick={() => setShowReportForm(true)} className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-red-700">
                    <Flag className="h-4 w-4" aria-hidden="true" /> Report this vacancy
                  </button>
                ) : (
                  <form onSubmit={handleReport} className="space-y-3">
                    <h3 className="font-semibold text-gray-900">Report this vacancy</h3>
                    <label className="block text-sm font-medium text-gray-700">
                      Reason
                      <select value={report.reason} onChange={(event) => setReport((current) => ({ ...current, reason: event.target.value }))} className="input-field mt-1">
                        <option value="FRAUD">Suspected fraud</option>
                        <option value="MISLEADING">Misleading information</option>
                        <option value="DISCRIMINATORY">Discriminatory content</option>
                        <option value="DUPLICATE">Duplicate vacancy</option>
                        <option value="OTHER">Other</option>
                      </select>
                    </label>
                    <label className="block text-sm font-medium text-gray-700">
                      Details (optional)
                      <textarea value={report.details} onChange={(event) => setReport((current) => ({ ...current, details: event.target.value }))} maxLength={2000} rows={3} className="input-field mt-1" />
                    </label>
                    <div className="flex gap-2">
                      <button type="submit" disabled={reporting} className="btn-primary text-sm disabled:opacity-50">{reporting ? 'Submitting…' : 'Submit report'}</button>
                      <button type="button" onClick={() => setShowReportForm(false)} className="btn-secondary text-sm">Cancel</button>
                    </div>
                  </form>
                )}
              </div>
            )}

            {/* Company info */}
            <div className="card">
              <h3 className="mb-3 text-base font-bold text-gray-900">About {job.company?.name}</h3>
              {job.company?.description && (
                <p className="mb-4 line-clamp-4 text-sm leading-6 text-gray-600">{job.company.description}</p>
              )}
              {job.company?.website && (
                <a href={job.company.website} target="_blank" rel="noreferrer"
                  className="mb-3 inline-flex items-center gap-2 text-sm font-medium text-primary-700 hover:underline">
                  Visit website <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
              <Link to={`/companies/${job.company?.id}`} className="block text-sm font-medium text-primary-700 hover:underline">
                View company profile
              </Link>
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  )
}
