import React, { useState, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { Upload, UploadCloud, CheckCircle, Download, Trash2, FileText } from 'lucide-react'
import DashboardLayout from '../../components/DashboardLayout'
import LoadingSpinner from '../../components/LoadingSpinner'
import { useAuth } from '../../contexts/AuthContext'
import api from '../../lib/axios'
import { seekerNav } from './seekerNav'

export default function SeekerProfile() {
  const { user, refreshUser } = useAuth()
  const { pathname } = useLocation()
  const cvOnly = pathname === '/seeker/cv'
  const pageTitle = cvOnly ? 'My CV' : 'My Profile'
  const [profile, setProfile] = useState({ headline: '', bio: '', phone: '', country: '', location: '', website: '', linkedIn: '', skills: '', experience: 0, isAvailable: true })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [message, setMessage] = useState(null)
  const [cvFile, setCvFile] = useState(null)

  useEffect(() => {
    api.get('/users/profile').then((res) => {
      if (res.data.data.profile) setProfile(res.data.data.profile)
    }).finally(() => setLoading(false))
  }, [])

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await api.put('/users/profile', profile)
      await refreshUser()
      setMessage({ type: 'success', text: 'Profile updated successfully!' })
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Failed to update.' })
    } finally {
      setSaving(false)
      setTimeout(() => setMessage(null), 4000)
    }
  }

  const handleCvUpload = async () => {
    if (!cvFile) return
    setUploading(true)
    const formData = new FormData()
    formData.append('cv', cvFile)
    try {
      await api.post('/users/cv', formData, { headers: { 'Content-Type': 'multipart/form-data' } })
      await refreshUser()
      setMessage({ type: 'success', text: 'CV uploaded successfully!' })
      setCvFile(null)
      // Refresh profile
      const profileRes = await api.get('/users/profile')
      if (profileRes.data.data.profile) setProfile(profileRes.data.data.profile)
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Upload failed.' })
    } finally {
      setUploading(false)
    }
  }

  const handleCvDownload = async () => {
    try {
      const response = await api.get('/users/me/cv', { responseType: 'blob' })
      const downloadUrl = URL.createObjectURL(response.data)
      const link = document.createElement('a')
      link.href = downloadUrl
      link.download = profile.cvFileName || 'my-cv'
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000)
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Failed to download CV.' })
    }
  }

  const handleCvDelete = async () => {
    if (!window.confirm('Delete your uploaded CV? You can upload another one at any time.')) return
    try {
      await api.delete('/users/me/cv')
      const profileRes = await api.get('/users/profile')
      if (profileRes.data.data.profile) setProfile(profileRes.data.data.profile)
      await refreshUser()
      setMessage({ type: 'success', text: 'CV deleted.' })
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Failed to delete CV.' })
    }
  }

  if (loading) return <DashboardLayout navItems={seekerNav} title={pageTitle}><div className="flex justify-center py-20"><LoadingSpinner /></div></DashboardLayout>

  return (
    <DashboardLayout navItems={seekerNav} title={pageTitle}>
      <div className={cvOnly ? 'max-w-3xl' : 'max-w-2xl'}>
        {message && (
          <div className={`mb-4 p-3 rounded-lg text-sm ${message.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
            {message.text}
          </div>
        )}

        {/* CV Upload Section */}
        <div id="cv" className="mb-6 overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-100 p-5 sm:p-6">
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-50 text-primary-700">
                <FileText className="h-6 w-6" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-lg font-bold text-gray-900">CV / Resume</h2>
                <p className="mt-0.5 text-sm text-gray-500">Share your experience with potential employers.</p>
              </div>
            </div>
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${profile.cvUrl ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
              {profile.cvUrl ? 'CV uploaded' : 'Not uploaded'}
            </span>
          </div>

          <div className="p-5 sm:p-6">
            {profile.cvUrl ? (
              <div className="flex flex-col gap-4 rounded-xl border border-green-100 bg-green-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-white text-green-700 shadow-sm">
                    <CheckCircle className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-green-700">Your resume is available to employers</p>
                    <p className="mt-0.5 truncate text-sm font-semibold text-gray-800" title={profile.cvFileName || 'CV uploaded'}>
                      {profile.cvFileName || 'CV uploaded'}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 sm:flex-shrink-0">
                  <button type="button" onClick={handleCvDownload} className="btn-secondary inline-flex items-center gap-2 px-3 py-2 text-sm">
                    <Download className="h-4 w-4" aria-hidden="true" /> Download
                  </button>
                  <button type="button" onClick={handleCvDelete} className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-white px-3 py-2 text-sm font-medium text-red-600 transition-colors hover:bg-red-50">
                    <Trash2 className="h-4 w-4" aria-hidden="true" /> Delete
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border-2 border-dashed border-gray-200 bg-gray-50/70 px-5 py-7 text-center sm:px-8">
                <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-white text-primary-700 shadow-sm">
                  <UploadCloud className="h-6 w-6" aria-hidden="true" />
                </span>
                <h3 className="font-semibold text-gray-900">Make your CV work for you</h3>
                <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-gray-500">
                  No CV uploaded yet. Add your latest resume so employers can review your experience and download a copy.
                </p>

                <div className="mt-5 flex flex-col items-center justify-center gap-3 sm:flex-row">
                  <label htmlFor="cv-upload" className="btn-secondary inline-flex cursor-pointer items-center justify-center gap-2 px-5 py-2.5">
                    <Upload className="h-4 w-4" aria-hidden="true" /> Choose a file
                  </label>
                  <input id="cv-upload" type="file" accept=".pdf,.doc,.docx" className="sr-only" onChange={(e) => setCvFile(e.target.files[0] || null)} />
                  {cvFile && (
                    <button type="button" onClick={handleCvUpload} disabled={uploading} className="btn-primary inline-flex items-center justify-center gap-2 px-5 py-2.5">
                      <UploadCloud className="h-4 w-4" aria-hidden="true" /> {uploading ? 'Uploading...' : 'Upload resume'}
                    </button>
                  )}
                </div>

                {cvFile && (
                  <p className="mx-auto mt-3 max-w-full truncate text-sm font-medium text-primary-700" title={cvFile.name}>
                    Selected: {cvFile.name}
                  </p>
                )}
                <p className="mt-4 text-xs text-gray-500">Accepted formats: PDF, DOC, or DOCX <span className="mx-1.5 text-gray-300">|</span> Maximum file size: 5 MB</p>
              </div>
            )}
          </div>
        </div>

        {/* Profile Form */}
        {!cvOnly && <div className="card">
          <h2 className="text-lg font-semibold mb-4">Profile Information</h2>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">First Name</label>
                <input type="text" value={user?.firstName || ''} disabled className="input-field bg-gray-50" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Last Name</label>
                <input type="text" value={user?.lastName || ''} disabled className="input-field bg-gray-50" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input type="email" value={user?.email || ''} disabled className="input-field bg-gray-50" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Professional Headline</label>
              <input type="text" placeholder="e.g. Full-Stack Developer" value={profile.headline || ''} onChange={(e) => setProfile({ ...profile, headline: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Bio</label>
              <textarea rows={3} value={profile.bio || ''} onChange={(e) => setProfile({ ...profile, bio: e.target.value })} className="input-field" placeholder="Tell employers about yourself..." />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                <input type="tel" value={profile.phone || ''} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} className="input-field" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Country</label>
                <input type="text" value={profile.country || ''} onChange={(e) => setProfile({ ...profile, country: e.target.value })} className="input-field" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">City or Region</label>
              <input type="text" value={profile.location || ''} onChange={(e) => setProfile({ ...profile, location: e.target.value })} className="input-field" placeholder="City, Country" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Skills <span className="text-gray-400 font-normal">(comma-separated)</span></label>
              <input type="text" value={profile.skills || ''} onChange={(e) => setProfile({ ...profile, skills: e.target.value })} className="input-field" placeholder="React, Node.js, SQL..." />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Experience (years)</label>
                <input type="number" min={0} max={60} value={profile.experience || 0} onChange={(e) => setProfile({ ...profile, experience: Number.parseInt(e.target.value, 10) || 0 })} className="input-field" />
              </div>
              <div className="flex items-center pt-6">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={profile.isAvailable} onChange={(e) => setProfile({ ...profile, isAvailable: e.target.checked })} className="rounded text-primary-600" />
                  <span className="text-sm text-gray-700">Available for work</span>
                </label>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">LinkedIn URL</label>
              <input type="url" value={profile.linkedIn || ''} onChange={(e) => setProfile({ ...profile, linkedIn: e.target.value })} className="input-field" placeholder="https://linkedin.com/in/..." />
            </div>
            <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Saving...' : 'Save Profile'}</button>
          </form>
        </div>}
      </div>
    </DashboardLayout>
  )
}
