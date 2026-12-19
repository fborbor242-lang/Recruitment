import React, { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { LayoutDashboard, Briefcase, PlusCircle, Building2, ArrowLeft, Download, Mail } from 'lucide-react'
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

  useEffect(() => {
    api.get(`/applications/job/${jobId}`).then((res) => setApplications(res.data.data.applications)).finally(() => setLoading(false))
  }, [jobId])

  const updateStatus = async (appId, status) => {
    setUpdating(appId)
    try {
      await api.patch(`/applications/${appId}/status`, { status })
      setApplications(apps => apps.map(a => a.id === appId ? { ...a, status } : a))
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update status.')
    } finally {
      setUpdating(null)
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
        URL.revokeObjectURL(downloadUrl)
      } catch (err) {
        alert(err.response?.data?.message || 'Failed to download CV.')
      } finally {
        setDownloadingCV(null)
      }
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
                      {app.user?.jobSeekerProfile?.skills && <p>🛠 {app.user.jobSeekerProfile.skills}</p>}
                      {app.user?.jobSeekerProfile?.experience !== undefined && <p>⏱ {app.user.jobSeekerProfile.experience} years experience</p>}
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
                      {APP_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
