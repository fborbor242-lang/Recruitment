import React, { useState, useEffect } from 'react'
import { useParams, Link, useNavigate, useLocation } from 'react-router-dom'
import { MapPin, Briefcase, DollarSign, Calendar, Building2, ArrowLeft, ExternalLink, Flag, Bookmark, BadgeCheck } from 'lucide-react'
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
      await api.post('/applications', { jobId: id, coverLetter, screeningAnswers })
      setAlreadyApplied(true)
      setShowApplyForm(false)
      setMessage({ type: 'success', text: 'Application submitted successfully!' })
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Failed to apply.' })
    } finally {
      setApplying(false)
    }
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

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full flex-1">
        <Link to="/jobs" className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-primary-600 mb-6">
          <ArrowLeft className="w-4 h-4" /> Back to Jobs
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main content */}
          <div className="lg:col-span-2 space-y-5">
            <div className="card">
              <div className="flex items-start gap-4">
                <div className="w-16 h-16 bg-gray-100 rounded-xl flex items-center justify-center flex-shrink-0">
                  <Building2 className="w-8 h-8 text-gray-400" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold text-gray-900">{job.title}</h1>
                  <p className="mt-1 flex items-center gap-1.5 font-medium text-primary-700">
                    {job.company?.name}
                    {job.company?.isVerified && <span className="inline-flex items-center gap-1 rounded-full bg-primary-50 px-2 py-0.5 text-xs text-primary-800"><BadgeCheck className="h-3.5 w-3.5" />Verified</span>}
                  </p>
                  <div className="flex flex-wrap gap-3 mt-2 text-sm text-gray-500">
                    <span className="flex items-center gap-1"><MapPin className="w-4 h-4" /> {job.location}</span>
                    <span className="flex items-center gap-1"><DollarSign className="w-4 h-4" /> {salary}</span>
                    <span className="flex items-center gap-1"><Briefcase className="w-4 h-4" /> {job.jobType?.replace('_', ' ')}</span>
                    {job.deadline && <span className="flex items-center gap-1"><Calendar className="w-4 h-4" /> Deadline: {new Date(job.deadline).toLocaleDateString()}</span>}
                  </div>
                </div>
              </div>
            </div>

            <div className="card">
              <h2 className="text-lg font-semibold mb-3">Job Description</h2>
              <div className="text-gray-600 text-sm leading-relaxed whitespace-pre-line">{job.description}</div>
            </div>

            {job.requirements && (
              <div className="card">
                <h2 className="text-lg font-semibold mb-3">Requirements</h2>
                <div className="text-gray-600 text-sm leading-relaxed whitespace-pre-line">{job.requirements}</div>
              </div>
            )}

            {job.responsibilities && <div className="card"><h2 className="mb-3 text-lg font-semibold">Responsibilities</h2><div className="whitespace-pre-line text-sm leading-relaxed text-gray-600">{job.responsibilities}</div></div>}
            {job.educationRequirements && <div className="card"><h2 className="mb-3 text-lg font-semibold">Education requirements</h2><div className="whitespace-pre-line text-sm leading-relaxed text-gray-600">{job.educationRequirements}</div></div>}
            {job.experienceRequirements && <div className="card"><h2 className="mb-3 text-lg font-semibold">Experience requirements</h2><div className="whitespace-pre-line text-sm leading-relaxed text-gray-600">{job.experienceRequirements}</div></div>}
            {job.skills && <div className="card"><h2 className="mb-3 text-lg font-semibold">Skills</h2><div className="whitespace-pre-line text-sm leading-relaxed text-gray-600">{job.skills}</div></div>}
            {job.requiredDocuments && <div className="card"><h2 className="mb-3 text-lg font-semibold">Required application documents</h2><div className="whitespace-pre-line text-sm leading-relaxed text-gray-600">{job.requiredDocuments}</div></div>}

            {job.benefits && (
              <div className="card">
                <h2 className="text-lg font-semibold mb-3">Benefits</h2>
                <div className="text-gray-600 text-sm leading-relaxed whitespace-pre-line">{job.benefits}</div>
              </div>
            )}

            {/* Apply form */}
            {showApplyForm && (
              <div className="card border-primary-200">
                <h2 className="text-lg font-semibold mb-4">Submit Application</h2>
                {message && (
                  <div className={`mb-4 p-3 rounded-lg text-sm ${message.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                    {message.text}
                  </div>
                )}
                <form onSubmit={handleApply}>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Cover Letter (optional)</label>
                  <textarea
                    rows={5} value={coverLetter} onChange={(e) => setCoverLetter(e.target.value)}
                    className="input-field mb-4" placeholder="Introduce yourself and explain why you're a great fit..."
                  />
                  {job.screeningQuestions?.length > 0 && (
                    <div className="mb-4 space-y-3">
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
                    </div>
                  )}
                  {job.applicationInstructions && <p className="mb-4 rounded-lg bg-blue-50 p-3 text-sm text-blue-800">{job.applicationInstructions}</p>}
                  <div className="flex gap-3">
                    <button type="submit" disabled={applying} className="btn-primary">
                      {applying ? 'Submitting...' : 'Submit Application'}
                    </button>
                    <button type="button" onClick={() => setShowApplyForm(false)} className="btn-secondary">Cancel</button>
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
          <div className="space-y-5">
            {/* Apply button */}
            <div className="card text-center">
              {!user ? (
                <>
                  <p className="text-sm text-gray-500 mb-3">Login to apply for this job</p>
                  <Link to="/login" state={{ from: location.pathname }} className="btn-primary w-full block">Login to Apply</Link>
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
                    <button onClick={() => setShowApplyForm(true)} className="btn-primary w-full">Apply Now</button>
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
              <h3 className="font-semibold mb-3">Job Overview</h3>
              <ul className="space-y-3 text-sm">
                <li className="flex justify-between"><span className="text-gray-500">Category</span><span className="font-medium">{job.category?.name}</span></li>
                <li className="flex justify-between"><span className="text-gray-500">Job Type</span><span className="font-medium">{job.jobType?.replace('_', ' ')}</span></li>
                <li className="flex justify-between"><span className="text-gray-500">Location</span><span className="font-medium">{job.location}</span></li>
                <li className="flex justify-between"><span className="text-gray-500">Salary</span><span className="font-medium">{salary}</span></li>
                <li className="flex justify-between"><span className="text-gray-500">Posted</span><span className="font-medium">{new Date(job.createdAt).toLocaleDateString()}</span></li>
                <li className="flex justify-between"><span className="text-gray-500">Applicants</span><span className="font-medium">{job._count?.applications || 0}</span></li>
                <li className="flex justify-between"><span className="text-gray-500">Status</span><StatusBadge status={job.status} /></li>
              </ul>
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
              <h3 className="font-semibold mb-3">About {job.company?.name}</h3>
              {job.company?.description && (
                <p className="text-sm text-gray-600 mb-3 line-clamp-3">{job.company.description}</p>
              )}
              {job.company?.website && (
                <a href={job.company.website} target="_blank" rel="noreferrer"
                  className="text-sm text-primary-600 hover:underline flex items-center gap-1">
                  Visit website <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
              <Link to={`/companies/${job.company?.id}`} className="text-sm text-primary-600 hover:underline block mt-2">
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
