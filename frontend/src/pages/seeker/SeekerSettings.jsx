import React, { useState } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import DashboardLayout from '../../components/DashboardLayout'
import api from '../../lib/axios'
import { seekerNav } from './seekerNav'

export default function SeekerSettings() {
  const { user } = useAuth()
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' })
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState(null)

  const changePassword = async (event) => {
    event.preventDefault()
    setMessage(null)
    if (form.newPassword.length < 8) {
      setMessage({ type: 'error', text: 'Your new password must be at least 8 characters.' })
      return
    }
    if (form.newPassword !== form.confirmPassword) {
      setMessage({ type: 'error', text: 'The new passwords do not match.' })
      return
    }

    setSaving(true)
    try {
      await api.patch('/auth/change-password', {
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      })
      setForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
      setMessage({ type: 'success', text: 'Password changed successfully.' })
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Failed to change password.' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <DashboardLayout navItems={seekerNav} title="Account Settings">
      <div className="mx-auto max-w-3xl space-y-5">
        <section className="card">
          <h2 className="text-lg font-semibold text-gray-900">Account information</h2>
          <dl className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-sm text-gray-500">Name</dt>
              <dd className="mt-1 font-medium text-gray-900">{user?.firstName} {user?.lastName}</dd>
            </div>
            <div>
              <dt className="text-sm text-gray-500">Email</dt>
              <dd className="mt-1 font-medium text-gray-900">{user?.email}</dd>
            </div>
          </dl>
        </section>

        <section className="card">
          <h2 className="text-lg font-semibold text-gray-900">Password and security</h2>
          <p className="mt-1 text-sm text-gray-500">Choose a strong password with at least 8 characters.</p>
          {message && (
            <p role={message.type === 'error' ? 'alert' : 'status'} className={`mt-4 rounded-lg px-4 py-3 text-sm ${message.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
              {message.text}
            </p>
          )}
          <form onSubmit={changePassword} className="mt-5 max-w-xl space-y-4">
            <label className="block text-sm font-medium text-gray-700">
              Current password
              <input type="password" autoComplete="current-password" required value={form.currentPassword} onChange={(event) => setForm((current) => ({ ...current, currentPassword: event.target.value }))} className="input-field mt-1" />
            </label>
            <label className="block text-sm font-medium text-gray-700">
              New password
              <input type="password" autoComplete="new-password" minLength={8} required value={form.newPassword} onChange={(event) => setForm((current) => ({ ...current, newPassword: event.target.value }))} className="input-field mt-1" />
            </label>
            <label className="block text-sm font-medium text-gray-700">
              Confirm new password
              <input type="password" autoComplete="new-password" minLength={8} required value={form.confirmPassword} onChange={(event) => setForm((current) => ({ ...current, confirmPassword: event.target.value }))} className="input-field mt-1" />
            </label>
            <button type="submit" disabled={saving} className="btn-primary disabled:opacity-50">{saving ? 'Updating…' : 'Change password'}</button>
          </form>
        </section>
      </div>
    </DashboardLayout>
  )
}
