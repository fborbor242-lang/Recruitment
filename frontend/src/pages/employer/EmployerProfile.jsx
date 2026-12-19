import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Upload } from 'lucide-react'
import DashboardLayout from '../../components/DashboardLayout'
import LoadingSpinner from '../../components/LoadingSpinner'
import StatusBadge from '../../components/StatusBadge'
import { useAuth } from '../../contexts/AuthContext'
import api from '../../lib/axios'
import { employerNav } from './employerNav'

export default function EmployerProfile() {
  const { user, refreshUser } = useAuth()
  const [form, setForm] = useState({ name: '', description: '', website: '', location: '', industry: '', size: '', foundedYear: '', organizationType: '', address: '', contactEmail: '', contactPhone: '' })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploadingLogo, setUploadingLogo] = useState(false)
  const [logoFile, setLogoFile] = useState(null)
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
        organizationType: user.company.organizationType || '',
        address: user.company.address || '',
        contactEmail: user.company.contactEmail || '',
        contactPhone: user.company.contactPhone || '',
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

  const handleLogoUpload = async (event) => {
    event.preventDefault()
    if (!logoFile) return
    const data = new FormData()
    data.append('logo', logoFile)
    setUploadingLogo(true)
    try {
      await api.post('/companies/my/logo', data)
      setLogoFile(null)
      await refreshUser()
      setMessage({ type: 'success', text: 'Institution logo updated.' })
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Logo upload failed.' })
    } finally { setUploadingLogo(false) }
  }

  const logoSrc = user?.company?.logoUrl?.startsWith('/api/')
    ? new URL(user.company.logoUrl, api.defaults.baseURL).toString()
    : user?.company?.logoUrl

  if (loading) return <DashboardLayout navItems={employerNav} title="Institution Profile"><div className="flex justify-center py-20"><LoadingSpinner /></div></DashboardLayout>

  return (
    <DashboardLayout navItems={employerNav} title="Institution Profile">
      <div className="max-w-4xl space-y-4">
        {user?.company && (
          <div className="card mb-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-semibold text-gray-900">Verification status</h2>
                <p className="mt-1 text-sm text-gray-600">
                  {user.company.status === 'VERIFIED'
                    ? 'Your institution is verified and may publish eligible vacancies.'
                    : user.company.verificationReason || 'Your institution must be verified before vacancies can be published.'}
                </p>
              </div>
              <Link to="/employer/verification" className="btn-secondary text-sm">Manage verification</Link>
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
          <form onSubmit={handleLogoUpload} className="mb-5 flex flex-wrap items-center gap-4 border-b border-gray-100 pb-5">
            {logoSrc ? <img src={logoSrc} alt={`${user?.company?.name || 'Institution'} logo`} className="h-16 w-16 rounded-lg border object-contain p-1" /> : <div className="flex h-16 w-16 items-center justify-center rounded-lg bg-gray-100 text-xs text-gray-500">Logo</div>}
            <label className="min-w-[14rem] flex-1 text-sm font-medium text-gray-700">Institution logo (PNG, JPEG or WebP; max 2MB)
              <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => setLogoFile(event.target.files?.[0] || null)} className="mt-1 block w-full text-sm text-gray-600" />
            </label>
            <button type="submit" disabled={!logoFile || uploadingLogo || !user?.company} className="btn-secondary inline-flex items-center gap-2"><Upload className="h-4 w-4" />{uploadingLogo ? 'Uploading…' : 'Upload logo'}</button>
          </form>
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
                <label className="block text-sm font-medium text-gray-700 mb-1">Institution type</label>
                <input type="text" value={form.organizationType} onChange={(e) => setForm({ ...form, organizationType: e.target.value })} className="input-field" placeholder="Company, nonprofit, government..." />
              </div>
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
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Business contact email</label>
                  <input type="email" required value={form.contactEmail} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} className="input-field" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Business contact phone</label>
                  <input type="tel" value={form.contactPhone} onChange={(e) => setForm({ ...form, contactPhone: e.target.value })} className="input-field" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Street address</label>
                <input type="text" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="input-field" />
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
