import React, { useEffect, useState } from 'react'
import { BellRing, Pencil, Trash2 } from 'lucide-react'
import DashboardLayout from '../../components/DashboardLayout'
import LoadingSpinner from '../../components/LoadingSpinner'
import api from '../../lib/axios'
import { seekerNav } from './seekerNav'

const EMPTY_FORM = { keyword: '', location: '', jobType: '', categoryId: '', isActive: true }
const JOB_TYPES = ['FULL_TIME', 'PART_TIME', 'CONTRACT', 'TEMPORARY', 'INTERNSHIP', 'APPRENTICESHIP', 'VOLUNTEER', 'REMOTE', 'FREELANCE']

export default function SeekerJobAlerts() {
  const [alerts, setAlerts] = useState([])
  const [categories, setCategories] = useState([])
  const [form, setForm] = useState(EMPTY_FORM)
  const [editingId, setEditingId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const loadData = async () => {
    const [alertsResult, categoriesResult] = await Promise.all([api.get('/seeker/job-alerts'), api.get('/categories')])
    setAlerts(alertsResult.data.data.alerts)
    setCategories(categoriesResult.data.data.categories)
  }

  useEffect(() => {
    loadData()
      .catch((err) => setError(err.response?.data?.message || 'Failed to load job alerts.'))
      .finally(() => setLoading(false))
  }, [])

  const reset = () => {
    setForm(EMPTY_FORM)
    setEditingId(null)
  }

  const submit = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    setSuccess('')
    try {
      const payload = { ...form, jobType: form.jobType || null, categoryId: form.categoryId || null }
      if (editingId) {
        await api.put(`/seeker/job-alerts/${editingId}`, payload)
        setSuccess('Job alert updated.')
      } else {
        await api.post('/seeker/job-alerts', payload)
        setSuccess('Job alert created. Matching vacancies will appear in Notifications when published.')
      }
      reset()
      await loadData()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save job alert.')
    } finally {
      setSaving(false)
    }
  }

  const edit = (alert) => {
    setEditingId(alert.id)
    setForm({
      keyword: alert.keyword || '',
      location: alert.location || '',
      jobType: alert.jobType || '',
      categoryId: alert.categoryId || '',
      isActive: alert.isActive,
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const toggle = async (alert) => {
    setError('')
    try {
      await api.put(`/seeker/job-alerts/${alert.id}`, {
        keyword: alert.keyword || '',
        location: alert.location || '',
        jobType: alert.jobType || '',
        categoryId: alert.categoryId || '',
        isActive: !alert.isActive,
      })
      await loadData()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update job alert.')
    }
  }

  const remove = async (alert) => {
    if (!window.confirm('Delete this job alert?')) return
    try {
      await api.delete(`/seeker/job-alerts/${alert.id}`)
      setAlerts((current) => current.filter((item) => item.id !== alert.id))
      if (editingId === alert.id) reset()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete job alert.')
    }
  }

  if (loading) return <DashboardLayout navItems={seekerNav} title="Job Alerts"><div className="flex justify-center py-20"><LoadingSpinner /></div></DashboardLayout>

  return (
    <DashboardLayout navItems={seekerNav} title="Job Alerts">
      <div className="mx-auto max-w-4xl space-y-5">
        <form onSubmit={submit} className="card">
          <h2 className="mb-1 text-lg font-semibold">{editingId ? 'Edit job alert' : 'Create a job alert'}</h2>
          <p className="mb-4 text-sm text-gray-500">Choose one or more matching filters. Alerts are delivered in the portal’s Notifications page.</p>
          {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
          {success && <p role="status" className="mb-4 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">{success}</p>}
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium text-gray-700">Keyword or job title
              <input maxLength={100} value={form.keyword} onChange={(event) => setForm((current) => ({ ...current, keyword: event.target.value }))} className="input-field mt-1" placeholder="e.g. Accountant" />
            </label>
            <label className="text-sm font-medium text-gray-700">Location
              <input maxLength={100} value={form.location} onChange={(event) => setForm((current) => ({ ...current, location: event.target.value }))} className="input-field mt-1" placeholder="City, county, or region" />
            </label>
            <label className="text-sm font-medium text-gray-700">Employment type
              <select value={form.jobType} onChange={(event) => setForm((current) => ({ ...current, jobType: event.target.value }))} className="input-field mt-1">
                <option value="">Any employment type</option>
                {JOB_TYPES.map((type) => <option key={type} value={type}>{type.replaceAll('_', ' ')}</option>)}
              </select>
            </label>
            <label className="text-sm font-medium text-gray-700">Category
              <select value={form.categoryId} onChange={(event) => setForm((current) => ({ ...current, categoryId: event.target.value }))} className="input-field mt-1">
                <option value="">Any category</option>
                {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
              </select>
            </label>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button type="submit" disabled={saving} className="btn-primary disabled:opacity-50">{saving ? 'Saving…' : editingId ? 'Save changes' : 'Create alert'}</button>
            {editingId && <button type="button" onClick={reset} className="rounded-lg border border-gray-200 px-4 py-2 text-sm">Cancel</button>}
          </div>
        </form>

        <section className="card">
          <h2 className="mb-4 text-lg font-semibold">Your alerts ({alerts.length})</h2>
          {alerts.length === 0 ? (
            <p className="py-8 text-center text-sm text-gray-500">No alerts yet. Add filters above to be notified about matching vacancies.</p>
          ) : (
            <div className="divide-y divide-gray-100">
              {alerts.map((alert) => (
                <article key={alert.id} className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center">
                  <div className="flex items-start gap-3">
                    <BellRing className={`mt-1 h-5 w-5 shrink-0 ${alert.isActive ? 'text-primary-700' : 'text-gray-400'}`} />
                    <div>
                      <p className="font-medium text-gray-900">{[alert.keyword, alert.location, alert.jobType?.replaceAll('_', ' '), alert.category?.name].filter(Boolean).join(' · ')}</p>
                      <p className="mt-1 text-xs text-gray-500">{alert.isActive ? 'Active' : 'Paused'} · In-app notifications</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" onClick={() => toggle(alert)} className="rounded-lg border border-gray-200 px-3 py-2 text-sm">{alert.isActive ? 'Pause' : 'Activate'}</button>
                    <button type="button" onClick={() => edit(alert)} className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-2 text-sm"><Pencil className="h-4 w-4" /> Edit</button>
                    <button type="button" onClick={() => remove(alert)} className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-2 text-sm text-red-600 hover:bg-red-50"><Trash2 className="h-4 w-4" /> Delete</button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </DashboardLayout>
  )
}
