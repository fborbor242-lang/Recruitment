import React, { useState, useEffect } from 'react'
import { LayoutDashboard, User, FileText, Search, Upload, CheckCircle } from 'lucide-react'
import DashboardLayout from '../../components/DashboardLayout'
import LoadingSpinner from '../../components/LoadingSpinner'
import { useAuth } from '../../contexts/AuthContext'
import api from '../../lib/axios'

const navItems = [
  { to: '/seeker', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/seeker/profile', label: 'My Profile', icon: User },
  { to: '/seeker/applications', label: 'My Applications', icon: FileText },
  { to: '/seeker/jobs', label: 'Browse Jobs', icon: Search },
]

export default function SeekerProfile() {
  const { user, refreshUser } = useAuth()
  const [profile, setProfile] = useState({ headline: '', bio: '', phone: '', location: '', website: '', linkedIn: '', skills: '', experience: 0, isAvailable: true })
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
      const res = await api.post('/users/cv', formData, { headers: { 'Content-Type': 'multipart/form-data' } })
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

  if (loading) return <DashboardLayout navItems={navItems} title="My Profile"><div className="flex justify-center py-20"><LoadingSpinner /></div></DashboardLayout>

  return (
    <DashboardLayout navItems={navItems} title="My Profile">
      <div className="max-w-2xl">
        {message && (
          <div className={`mb-4 p-3 rounded-lg text-sm ${message.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
            {message.text}
          </div>
        )}

        {/* CV Upload Section */}
        <div className="card mb-6">
          <h2 className="text-lg font-semibold mb-4">CV / Resume</h2>
          {profile.cvUrl ? (
            <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg mb-4">
              <div className="flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-green-600" />
                <span className="text-sm font-medium text-green-800">{profile.cvFileName || 'CV uploaded'}</span>
              </div>
              <a href={`${import.meta.env.VITE_API_URL?.replace('/api', '')}${profile.cvUrl}`} target="_blank" rel="noreferrer"
                className="text-sm text-primary-600 hover:underline">View CV</a>
            </div>
          ) : (
            <p className="text-sm text-gray-500 mb-4">No CV uploaded yet. Upload a PDF to allow employers to download it.</p>
          )}

          <div className="flex items-center gap-3">
            <label className="cursor-pointer flex-1">
              <input type="file" accept=".pdf" className="hidden" onChange={(e) => setCvFile(e.target.files[0])} />
              <div className={`border-2 border-dashed rounded-lg p-4 text-center hover:border-primary-400 transition-colors ${cvFile ? 'border-primary-400 bg-primary-50' : 'border-gray-300'}`}>
                <Upload className="w-6 h-6 mx-auto mb-1 text-gray-400" />
                <span className="text-sm text-gray-500">{cvFile ? cvFile.name : 'Click to select PDF (max 5MB)'}</span>
              </div>
            </label>
            {cvFile && (
              <button onClick={handleCvUpload} disabled={uploading} className="btn-primary py-2 px-4 text-sm">
                {uploading ? 'Uploading...' : 'Upload'}
              </button>
            )}
          </div>
        </div>

        {/* Profile Form */}
        <div className="card">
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
                <label className="block text-sm font-medium text-gray-700 mb-1">Location</label>
                <input type="text" value={profile.location || ''} onChange={(e) => setProfile({ ...profile, location: e.target.value })} className="input-field" placeholder="City, Country" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Skills <span className="text-gray-400 font-normal">(comma-separated)</span></label>
              <input type="text" value={profile.skills || ''} onChange={(e) => setProfile({ ...profile, skills: e.target.value })} className="input-field" placeholder="React, Node.js, SQL..." />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Experience (years)</label>
                <input type="number" min={0} max={50} value={profile.experience || 0} onChange={(e) => setProfile({ ...profile, experience: parseInt(e.target.value) })} className="input-field" />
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
        </div>
      </div>
    </DashboardLayout>
  )
}
