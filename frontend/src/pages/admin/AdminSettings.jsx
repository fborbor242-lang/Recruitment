import React, { useEffect, useState } from 'react'
import { AlertTriangle } from 'lucide-react'
import DashboardLayout from '../../components/DashboardLayout'
import LoadingSpinner from '../../components/LoadingSpinner'
import api from '../../lib/axios'
import { adminNav } from './adminNav'

export default function AdminSettings() {
  const [moderationEnabled, setModerationEnabled] = useState(true)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/admin/settings')
      .then((res) => setModerationEnabled(res.data.data.settings.vacancyModerationEnabled))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load system settings.'))
      .finally(() => setLoading(false))
  }, [])

  const saveSettings = async () => {
    if (!moderationEnabled && !window.confirm('Disable vacancy moderation? Eligible verified institutions will be able to publish vacancies immediately.')) {
      return
    }
    setSaving(true)
    setError('')
    setMessage('')
    try {
      const res = await api.patch('/admin/settings', { vacancyModerationEnabled: moderationEnabled })
      setModerationEnabled(res.data.data.settings.vacancyModerationEnabled)
      setMessage('System settings saved.')
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save system settings.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <DashboardLayout navItems={adminNav} title="System Settings">
      {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {message && <p role="status" className="mb-4 rounded-lg bg-green-50 px-4 py-3 text-sm text-green-700">{message}</p>}
      {loading ? <div className="flex justify-center py-16"><LoadingSpinner /></div> : (
        <section className="card max-w-3xl">
          <h2 className="font-semibold text-gray-900">Vacancy moderation</h2>
          <p className="mt-1 text-sm text-gray-600">Choose whether vacancies from verified institutions require Super Admin approval before publication.</p>
          <label className="mt-6 flex cursor-pointer items-start gap-3 rounded-xl border border-gray-100 p-4">
            <input
              type="checkbox"
              checked={moderationEnabled}
              onChange={(event) => setModerationEnabled(event.target.checked)}
              className="mt-1 h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
            />
            <span>
              <span className="block font-medium text-gray-900">Require approval for new and edited vacancies</span>
              <span className="mt-1 block text-sm text-gray-500">When enabled, eligible submissions remain pending until reviewed. Existing published vacancies are not changed by this setting.</span>
            </span>
          </label>
          {!moderationEnabled && (
            <div className="mt-4 flex gap-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
              <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0" aria-hidden="true" />
              Disabling moderation allows verified institutions to publish directly. Institution verification and expiry rules still apply.
            </div>
          )}
          <button type="button" onClick={saveSettings} disabled={saving} className="btn-primary mt-5 disabled:opacity-50">
            {saving ? 'Saving…' : 'Save settings'}
          </button>
        </section>
      )}
    </DashboardLayout>
  )
}
