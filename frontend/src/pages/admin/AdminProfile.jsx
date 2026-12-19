import React, { useState } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import DashboardLayout from '../../components/DashboardLayout'
import api from '../../lib/axios'
import { adminNav } from './adminNav'

export default function AdminProfile() {
  const { user, refreshUser } = useAuth()
  const [profile, setProfile] = useState({ firstName: user?.firstName || '', lastName: user?.lastName || '' })
  const [password, setPassword] = useState({ currentPassword: '', newPassword: '' })
  const [message, setMessage] = useState(null)
  const [saving, setSaving] = useState(false)

  const saveProfile = async (event) => {
    event.preventDefault()
    setSaving(true)
    setMessage(null)
    try {
      await api.patch('/admin/profile', profile)
      await refreshUser()
      setMessage({ type: 'success', text: 'Profile updated.' })
    } catch (error) {
      setMessage({ type: 'error', text: error.response?.data?.message || 'Failed to update profile.' })
    } finally {
      setSaving(false)
    }
  }

  const changePassword = async (event) => {
    event.preventDefault()
    setSaving(true)
    setMessage(null)
    try {
      await api.patch('/auth/change-password', password)
      setPassword({ currentPassword: '', newPassword: '' })
      setMessage({ type: 'success', text: 'Password changed. Your current session remains active.' })
    } catch (error) {
      setMessage({ type: 'error', text: error.response?.data?.message || 'Failed to change password.' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <DashboardLayout navItems={adminNav} title="My Profile">
      <div className="grid max-w-4xl grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="card">
          <h2 className="font-semibold text-gray-900">Administrator details</h2>
          <p className="mb-5 mt-1 text-sm text-gray-500">The account email is read-only. Email changes require a verified-email workflow.</p>
          {message && <p role="status" className={`mb-4 rounded-lg px-3 py-2 text-sm ${message.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>{message.text}</p>}
          <form onSubmit={saveProfile} className="space-y-4">
            <div>
              <label htmlFor="admin-email" className="mb-1 block text-sm font-medium text-gray-700">Email</label>
              <input id="admin-email" value={user?.email || ''} disabled className="input-field bg-gray-50" />
            </div>
            <div>
              <label htmlFor="admin-first-name" className="mb-1 block text-sm font-medium text-gray-700">First name</label>
              <input id="admin-first-name" value={profile.firstName} onChange={(event) => setProfile((current) => ({ ...current, firstName: event.target.value }))} required maxLength={80} className="input-field" />
            </div>
            <div>
              <label htmlFor="admin-last-name" className="mb-1 block text-sm font-medium text-gray-700">Last name</label>
              <input id="admin-last-name" value={profile.lastName} onChange={(event) => setProfile((current) => ({ ...current, lastName: event.target.value }))} required maxLength={80} className="input-field" />
            </div>
            <button type="submit" disabled={saving} className="btn-primary disabled:opacity-50">{saving ? 'Saving…' : 'Save profile'}</button>
          </form>
        </section>

        <section className="card">
          <h2 className="font-semibold text-gray-900">Change password</h2>
          <p className="mb-5 mt-1 text-sm text-gray-500">Confirm your current password before setting a new one.</p>
          <form onSubmit={changePassword} className="space-y-4">
            <div>
              <label htmlFor="current-password" className="mb-1 block text-sm font-medium text-gray-700">Current password</label>
              <input id="current-password" type="password" autoComplete="current-password" required value={password.currentPassword} onChange={(event) => setPassword((current) => ({ ...current, currentPassword: event.target.value }))} className="input-field" />
            </div>
            <div>
              <label htmlFor="new-password" className="mb-1 block text-sm font-medium text-gray-700">New password</label>
              <input id="new-password" type="password" autoComplete="new-password" minLength={8} required value={password.newPassword} onChange={(event) => setPassword((current) => ({ ...current, newPassword: event.target.value }))} className="input-field" />
              <p className="mt-1 text-xs text-gray-500">Use at least 8 characters.</p>
            </div>
            <button type="submit" disabled={saving} className="btn-primary disabled:opacity-50">{saving ? 'Updating…' : 'Change password'}</button>
          </form>
        </section>
      </div>
    </DashboardLayout>
  )
}
