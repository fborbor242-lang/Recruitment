import React, { useEffect, useState } from 'react'
import { LockKeyhole, Save } from 'lucide-react'
import DashboardLayout from '../../components/DashboardLayout'
import LoadingSpinner from '../../components/LoadingSpinner'
import api from '../../lib/axios'
import { useAuth } from '../../contexts/AuthContext'
import { employerNav } from './employerNav'

const defaultPreferences = { applications: true, messages: true, interviews: true, institutionUpdates: true }

export default function EmployerSettings() {
  const { user, refreshUser } = useAuth()
  const [preferences, setPreferences] = useState(defaultPreferences)
  const [password, setPassword] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' })
  const [account, setAccount] = useState({ firstName: '', lastName: '' })
  const [loading, setLoading] = useState(true)
  const [savingPreferences, setSavingPreferences] = useState(false)
  const [changingPassword, setChangingPassword] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    api.get('/employer/settings')
      .then(({ data }) => {
        setPreferences({ ...defaultPreferences, ...(data.data.settings.notificationPreferences || {}) })
        setAccount({ firstName: data.data.settings.firstName, lastName: data.data.settings.lastName })
      })
      .catch((err) => setError(err.response?.data?.message || 'Failed to load account settings.'))
      .finally(() => setLoading(false))
  }, [])

  const updateAccount = async (event) => {
    event.preventDefault()
    setError(''); setMessage('')
    try {
      await api.patch('/auth/profile', account)
      await refreshUser()
      setMessage('Account details updated.')
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update account details.')
    }
  }

  const savePreferences = async (event) => {
    event.preventDefault()
    setSavingPreferences(true); setError(''); setMessage('')
    try {
      await api.patch('/employer/settings', { notificationPreferences: preferences })
      setMessage('Notification preferences saved.')
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save notification preferences.')
    } finally { setSavingPreferences(false) }
  }

  const changePassword = async (event) => {
    event.preventDefault()
    setError(''); setMessage('')
    if (password.newPassword !== password.confirmPassword) {
      setError('New password and confirmation do not match.')
      return
    }
    if (password.newPassword.length < 8) {
      setError('New password must be at least 8 characters.')
      return
    }
    setChangingPassword(true)
    try {
      await api.patch('/auth/change-password', { currentPassword: password.currentPassword, newPassword: password.newPassword })
      setPassword({ currentPassword: '', newPassword: '', confirmPassword: '' })
      setMessage('Password changed successfully.')
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to change password.')
    } finally { setChangingPassword(false) }
  }

  if (loading) return <DashboardLayout navItems={employerNav} title="Settings"><div className="flex justify-center py-20"><LoadingSpinner /></div></DashboardLayout>

  return (
    <DashboardLayout navItems={employerNav} title="Settings">
      {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {message && <p role="status" className="mb-4 rounded-lg bg-green-50 px-4 py-3 text-sm text-green-700">{message}</p>}
      <div className="grid gap-5 lg:grid-cols-2">
        <form onSubmit={updateAccount} className="card">
          <h2 className="text-lg font-semibold">Account details</h2>
          <p className="mt-1 text-sm text-gray-500">The email address is used for login and cannot be changed here.</p>
          <div className="mt-5 space-y-3">
            <label className="block text-sm font-medium text-gray-700">First name<input required maxLength={80} value={account.firstName} onChange={(event) => setAccount((current) => ({ ...current, firstName: event.target.value }))} className="input-field mt-1" /></label>
            <label className="block text-sm font-medium text-gray-700">Last name<input required maxLength={80} value={account.lastName} onChange={(event) => setAccount((current) => ({ ...current, lastName: event.target.value }))} className="input-field mt-1" /></label>
            <label className="block text-sm font-medium text-gray-700">Login email<input readOnly value={user?.email || ''} className="input-field mt-1 bg-gray-50" /></label>
          </div>
          <button type="submit" className="btn-primary mt-5">Save account details</button>
        </form>

        <form onSubmit={savePreferences} className="card">
          <div className="flex items-center gap-2"><Save className="h-5 w-5 text-primary-700" /><h2 className="text-lg font-semibold">Notification preferences</h2></div>
          <p className="mt-1 text-sm text-gray-500">Choose which in-app employer notifications to receive. Email notifications are unavailable because email delivery is not configured.</p>
          <div className="mt-5 space-y-3">
            {[
              ['applications', 'New applications and applicant updates'],
              ['messages', 'Recruitment messages'],
              ['interviews', 'Interview scheduling and changes'],
              ['institutionUpdates', 'Institution verification and subscription updates'],
            ].map(([key, label]) => (
              <label key={key} className="flex items-start gap-3 rounded-lg border border-gray-100 p-3 text-sm text-gray-700">
                <input type="checkbox" checked={preferences[key]} onChange={(event) => setPreferences((current) => ({ ...current, [key]: event.target.checked }))} className="mt-0.5 rounded text-primary-600" />
                {label}
              </label>
            ))}
          </div>
          <button type="submit" disabled={savingPreferences} className="btn-primary mt-5">{savingPreferences ? 'Saving…' : 'Save preferences'}</button>
        </form>

        <form onSubmit={changePassword} className="card">
          <div className="flex items-center gap-2"><LockKeyhole className="h-5 w-5 text-primary-700" /><h2 className="text-lg font-semibold">Change password</h2></div>
          <p className="mt-1 text-sm text-gray-500">Use at least 8 characters. Your current password is required to make this change.</p>
          <div className="mt-5 space-y-3">
            <label className="block text-sm font-medium text-gray-700">Current password<input type="password" autoComplete="current-password" required value={password.currentPassword} onChange={(event) => setPassword((current) => ({ ...current, currentPassword: event.target.value }))} className="input-field mt-1" /></label>
            <label className="block text-sm font-medium text-gray-700">New password<input type="password" autoComplete="new-password" minLength={8} required value={password.newPassword} onChange={(event) => setPassword((current) => ({ ...current, newPassword: event.target.value }))} className="input-field mt-1" /></label>
            <label className="block text-sm font-medium text-gray-700">Confirm new password<input type="password" autoComplete="new-password" minLength={8} required value={password.confirmPassword} onChange={(event) => setPassword((current) => ({ ...current, confirmPassword: event.target.value }))} className="input-field mt-1" /></label>
          </div>
          <button type="submit" disabled={changingPassword} className="btn-primary mt-5">{changingPassword ? 'Changing…' : 'Change password'}</button>
        </form>
      </div>
    </DashboardLayout>
  )
}
