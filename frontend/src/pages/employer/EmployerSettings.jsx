import React, { useEffect, useState } from 'react'
import { Bell, ChevronDown, LockKeyhole, UserRound } from 'lucide-react'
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
      <div className="mx-auto max-w-4xl space-y-4">
        <details className="group overflow-hidden rounded-xl border border-primary-100 bg-white shadow-sm transition-shadow open:shadow-md">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-5 transition-colors hover:bg-primary-50/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500 sm:px-6">
            <span className="flex min-w-0 items-center gap-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-700">
                <UserRound className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block font-semibold text-gray-900">Account details</span>
                <span className="mt-1 block text-sm text-gray-500">Update your name and review your login email.</span>
              </span>
            </span>
            <ChevronDown className="h-5 w-5 shrink-0 text-primary-700 transition-transform group-open:rotate-180" aria-hidden="true" />
          </summary>
          <form onSubmit={updateAccount} className="space-y-4 border-t border-gray-100 px-5 py-5 sm:px-6">
            <p className="text-sm text-gray-500">The email address is used for login and cannot be changed here.</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium text-gray-700">First name<input required maxLength={80} value={account.firstName} onChange={(event) => setAccount((current) => ({ ...current, firstName: event.target.value }))} className="input-field mt-1" /></label>
              <label className="block text-sm font-medium text-gray-700">Last name<input required maxLength={80} value={account.lastName} onChange={(event) => setAccount((current) => ({ ...current, lastName: event.target.value }))} className="input-field mt-1" /></label>
            </div>
            <label className="block text-sm font-medium text-gray-700 sm:max-w-md">Login email<input readOnly value={user?.email || ''} className="input-field mt-1 bg-gray-50" /></label>
            <button type="submit" className="btn-primary">Save account details</button>
          </form>
        </details>

        <details className="group overflow-hidden rounded-xl border border-primary-100 bg-white shadow-sm transition-shadow open:shadow-md">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-5 transition-colors hover:bg-primary-50/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500 sm:px-6">
            <span className="flex min-w-0 items-center gap-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-700">
                <Bell className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block font-semibold text-gray-900">Notification preferences</span>
                <span className="mt-1 block text-sm text-gray-500">Choose which in-app updates you receive.</span>
              </span>
            </span>
            <ChevronDown className="h-5 w-5 shrink-0 text-primary-700 transition-transform group-open:rotate-180" aria-hidden="true" />
          </summary>
          <form onSubmit={savePreferences} className="space-y-4 border-t border-gray-100 px-5 py-5 sm:px-6">
            <p className="text-sm text-gray-500">Email notifications are unavailable because email delivery is not configured.</p>
            <div className="space-y-3">
              {[
                ['applications', 'New applications and applicant updates'],
                ['messages', 'Recruitment messages'],
                ['interviews', 'Interview scheduling and changes'],
                ['institutionUpdates', 'Institution verification and subscription updates'],
              ].map(([key, label]) => (
                <label key={key} className="flex items-start gap-3 rounded-lg border border-gray-100 p-3 text-sm text-gray-700 transition-colors hover:border-primary-200 hover:bg-primary-50/30">
                  <input type="checkbox" checked={preferences[key]} onChange={(event) => setPreferences((current) => ({ ...current, [key]: event.target.checked }))} className="mt-0.5 rounded text-primary-600" />
                  {label}
                </label>
              ))}
            </div>
            <button type="submit" disabled={savingPreferences} className="btn-primary">{savingPreferences ? 'Saving…' : 'Save preferences'}</button>
          </form>
        </details>

        <details className="group overflow-hidden rounded-xl border border-primary-100 bg-white shadow-sm transition-shadow open:shadow-md">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-5 transition-colors hover:bg-primary-50/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500 sm:px-6">
            <span className="flex min-w-0 items-center gap-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-700">
                <LockKeyhole className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block font-semibold text-gray-900">Change password</span>
                <span className="mt-1 block text-sm text-gray-500">Keep your account secure with a new password.</span>
              </span>
            </span>
            <ChevronDown className="h-5 w-5 shrink-0 text-primary-700 transition-transform group-open:rotate-180" aria-hidden="true" />
          </summary>
          <form onSubmit={changePassword} className="space-y-4 border-t border-gray-100 px-5 py-5 sm:px-6">
            <p className="text-sm text-gray-500">Use at least 8 characters. Your current password is required to make this change.</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium text-gray-700 sm:col-span-2">Current password<input type="password" autoComplete="current-password" required value={password.currentPassword} onChange={(event) => setPassword((current) => ({ ...current, currentPassword: event.target.value }))} className="input-field mt-1 sm:max-w-md" /></label>
              <label className="block text-sm font-medium text-gray-700">New password<input type="password" autoComplete="new-password" minLength={8} required value={password.newPassword} onChange={(event) => setPassword((current) => ({ ...current, newPassword: event.target.value }))} className="input-field mt-1" /></label>
              <label className="block text-sm font-medium text-gray-700">Confirm new password<input type="password" autoComplete="new-password" minLength={8} required value={password.confirmPassword} onChange={(event) => setPassword((current) => ({ ...current, confirmPassword: event.target.value }))} className="input-field mt-1" /></label>
            </div>
            <button type="submit" disabled={changingPassword} className="btn-primary">{changingPassword ? 'Changing…' : 'Change password'}</button>
          </form>
        </details>
      </div>
    </DashboardLayout>
  )
}
