import React, { useState, useEffect } from 'react'
import { LayoutDashboard, Briefcase, PlusCircle, Building2 } from 'lucide-react'
import DashboardLayout from '../../components/DashboardLayout'
import LoadingSpinner from '../../components/LoadingSpinner'
import StatusBadge from '../../components/StatusBadge'
import { useAuth } from '../../contexts/AuthContext'
import api from '../../lib/axios'

const navItems = [
  { to: '/employer', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/employer/jobs', label: 'My Jobs', icon: Briefcase },
  { to: '/employer/post-job', label: 'Post a Job', icon: PlusCircle },
  { to: '/employer/profile', label: 'Company Profile', icon: Building2 },
]

export default function EmployerProfile() {
  const { user, refreshUser } = useAuth()
  const [form, setForm] = useState({ name: '', description: '', website: '', location: '', industry: '', size: '', foundedYear: '' })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState(null)

  useEffect(() => {
    if (user?.company) {
      setForm({
        name: user.company.name || '',
        description: user.company.description || '',
        website: user.company.website || '',
        location: user.company.location || '',
        industry: user.company.industry || '',
        size: user.company.size || '',
        foundedYear: user.company.foundedYear || '',
      })
    }
    setLoading(false)
  }, [user])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await api.put('/companies/my', form)
      await refreshUser()
      setMessage({ type: 'success', text: 'Company profile saved!' })
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Save failed.' })
    } finally {
      setSaving(false)
      setTimeout(() => setMessage(null), 4000)
    }
  }

  if (loading) return <DashboardLayout navItems={navItems} title="Company Profile"><div className="flex justify-center py-20"><LoadingSpinner /></div></DashboardLayout>

  return (
    <DashboardLayout navItems={navItems} title="Company Profile">
      <div className="max-w-2xl">
        {user?.company && (
          <div className="card mb-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-semibold text-gray-900">Institution verification</h2>
                <p className="mt-1 text-sm text-gray-600">
                  {user.company.status === 'VERIFIED'
                    ? 'Your institution is verified and may publish eligible vacancies.'
                    : user.company.verificationReason || 'Your institution must be verified before vacancies can be published.'}
                </p>
              </div>
              <StatusBadge status={user.company.status || (user.company.isVerified ? 'VERIFIED' : 'PENDING_VERIFICATION')} />
            </div>
          </div>
        )}
        <div className="card">
          {!user?.company && (
            <div className="mb-4 p-3 bg-blue-50 text-blue-700 rounded-lg text-sm">
              Set up your company profile to start posting jobs.
            </div>
          )}
          {message && (
            <div className={`mb-4 p-3 rounded-lg text-sm ${message.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
              {message.text}
            </div>
          )}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Company Name *</label>
              <input type="text" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input-field" placeholder="Tell job seekers about your company..." />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Industry</label>
                <input type="text" value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} className="input-field" placeholder="e.g. Technology" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Company Size</label>
                <select value={form.size} onChange={(e) => setForm({ ...form, size: e.target.value })} className="input-field">
                  <option value="">Select size</option>
                  {['1-10', '11-50', '51-100', '100-500', '500-1000', '1000+'].map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Location</label>
                <input type="text" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className="input-field" placeholder="City, Country" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Founded Year</label>
                <input type="number" min={1900} max={new Date().getFullYear()} value={form.foundedYear} onChange={(e) => setForm({ ...form, foundedYear: e.target.value })} className="input-field" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Website</label>
              <input type="url" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} className="input-field" placeholder="https://..." />
            </div>
            <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Saving...' : 'Save Company Profile'}</button>
          </form>
        </div>
      </div>
    </DashboardLayout>
  )
}
