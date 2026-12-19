import React, { useEffect, useState } from 'react'
import DashboardLayout from '../../components/DashboardLayout'
import LoadingSpinner from '../../components/LoadingSpinner'
import api from '../../lib/axios'
import { adminNav } from './adminNav'

const Page = ({ title, loading, error, message, children }) => (
  <DashboardLayout navItems={adminNav} title={title}>
    {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
    {message && <p role="status" className="mb-4 rounded-lg bg-green-50 px-4 py-3 text-sm text-green-700">{message}</p>}
    {loading ? <div className="flex justify-center py-16"><LoadingSpinner /></div> : children}
  </DashboardLayout>
)

export function AdminLocations() {
  const [locations, setLocations] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [form, setForm] = useState({ name: '', code: '', type: 'COUNTRY', parentId: '' })

  const load = () => api.get('/admin/locations').then((res) => setLocations(res.data.data.locations)).catch((err) => setError(err.response?.data?.message || 'Failed to load locations.'))
  useEffect(() => { load().finally(() => setLoading(false)) }, [])
  const save = async (event) => {
    event.preventDefault()
    setSaving(true); setError(''); setMessage('')
    try {
      await api.post('/admin/locations', { ...form, parentId: form.parentId || null })
      setForm({ name: '', code: '', type: 'COUNTRY', parentId: '' })
      await load()
      setMessage('Location saved.')
    } catch (err) { setError(err.response?.data?.message || 'Failed to save location.') } finally { setSaving(false) }
  }

  return (
    <Page title="Locations" loading={loading} error={error} message={message}>
      <section className="space-y-5">
        <form onSubmit={save} className="card">
          <h2 className="font-semibold text-gray-900">Add location</h2>
          <div className="mt-4 grid grid-cols-1 items-end gap-3 md:grid-cols-2 xl:grid-cols-5">
            <input className="input-field" placeholder="Location name" aria-label="Location name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            <input className="input-field" placeholder="Code (optional)" aria-label="Location code" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
            <select className="input-field" aria-label="Location type" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              {['COUNTRY', 'REGION', 'COUNTY', 'DISTRICT', 'CITY'].map((type) => <option key={type} value={type}>{type}</option>)}
            </select>
            <select className="input-field" aria-label="Parent location" value={form.parentId} onChange={(e) => setForm({ ...form, parentId: e.target.value })}>
              <option value="">No parent</option>
              {locations.filter((item) => item.isActive).map((item) => <option key={item.id} value={item.id}>{item.name} ({item.type})</option>)}
            </select>
            <button className="btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save location'}</button>
          </div>
        </form>
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[38rem] text-sm">
            <thead className="sticky top-0 z-10 bg-gradient-to-r from-primary-800 to-primary-900">
              <tr className="border-b border-primary-700 text-left text-xs uppercase tracking-wide text-white">
                <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">Name</th>
                <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">Type</th>
                <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">Code</th>
                <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {locations.map((item) => (
                <tr key={item.id}>
                  <td className="whitespace-nowrap px-4 py-3 font-medium">{item.name}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-gray-600">{item.type}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-gray-600">{item.code || '-'}</td>
                  <td className="whitespace-nowrap px-4 py-3">{item.isActive ? 'Active' : 'Inactive'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!locations.length && <p className="py-10 text-center text-sm text-gray-500">No locations configured.</p>}
        </div>
      </section>
    </Page>
  )
}

export function AdminSubscriptions() {
  const [data, setData] = useState({ plans: [], subscriptions: [] })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [form, setForm] = useState({ name: '', description: '', price: 0, currency: 'USD', jobPostingLimit: 0, vacancyDurationDays: 30, featuredVacancies: 0, isActive: true })
  const load = () => api.get('/admin/subscriptions').then((res) => setData(res.data.data)).catch((err) => setError(err.response?.data?.message || 'Failed to load subscriptions.'))
  useEffect(() => { load().finally(() => setLoading(false)) }, [])
  const save = async (event) => {
    event.preventDefault(); setSaving(true); setError(''); setMessage('')
    try {
      await api.post('/admin/subscriptions', form)
      await load()
      setMessage('Subscription plan saved.')
    } catch (err) { setError(err.response?.data?.message || 'Failed to save plan.') } finally { setSaving(false) }
  }
  const setNumber = (key, value) => setForm({ ...form, [key]: Number(value) })
  return (
    <Page title="Subscriptions" loading={loading} error={error} message={message}>
      <div className="space-y-5">
        <form onSubmit={save} className="card">
          <h2 className="font-semibold">Create subscription plan</h2>
          <div className="mt-4 grid grid-cols-1 items-end gap-3 sm:grid-cols-2 xl:grid-cols-4 2xl:grid-cols-8">
            <input className="input-field" placeholder="Plan name" aria-label="Plan name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            <textarea className="input-field min-h-20" placeholder="Description" aria-label="Plan description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            <input className="input-field" type="number" min="0" step="0.01" placeholder="Price" aria-label="Price" value={form.price} onChange={(e) => setNumber('price', e.target.value)} />
            <input className="input-field" placeholder="Currency" aria-label="Currency" value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value.toUpperCase() })} />
            <input className="input-field" type="number" min="0" value={form.jobPostingLimit} onChange={(e) => setNumber('jobPostingLimit', e.target.value)} placeholder="Job posting limit" />
            <input className="input-field" type="number" min="1" value={form.vacancyDurationDays} onChange={(e) => setNumber('vacancyDurationDays', e.target.value)} placeholder="Vacancy duration (days)" />
            <input className="input-field" type="number" min="0" value={form.featuredVacancies} onChange={(e) => setNumber('featuredVacancies', e.target.value)} placeholder="Featured vacancy allowance" />
            <button className="btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save plan'}</button>
          </div>
        </form>
        <section className="card overflow-x-auto">
          <h2 className="mb-4 font-semibold">Plans</h2>
          <table className="w-full min-w-[40rem] text-sm">
            <thead className="sticky top-0 z-10 bg-gradient-to-r from-primary-800 to-primary-900">
              <tr className="border-b border-primary-700 text-left text-xs uppercase tracking-wide text-white">
                <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">Name</th>
                <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">Price</th>
                <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">Posting limit</th>
                <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">Duration</th>
                <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {data.plans.map((plan) => (
                <tr key={plan.id}>
                  <td className="whitespace-nowrap px-4 py-3 font-medium">{plan.name}</td>
                  <td className="whitespace-nowrap px-4 py-3">{plan.currency} {plan.price}</td>
                  <td className="whitespace-nowrap px-4 py-3">{plan.jobPostingLimit}</td>
                  <td className="whitespace-nowrap px-4 py-3">{plan.vacancyDurationDays} days</td>
                  <td className="whitespace-nowrap px-4 py-3">{plan.isActive ? 'Active' : 'Inactive'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <section className="card overflow-x-auto">
          <h2 className="mb-4 font-semibold">Institution subscriptions</h2>
          <table className="w-full min-w-[40rem] text-sm">
            <thead className="sticky top-0 z-10 bg-gradient-to-r from-primary-800 to-primary-900">
              <tr className="border-b border-primary-700 text-left text-xs uppercase tracking-wide text-white">
                <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">Institution</th>
                <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">Plan</th>
                <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">Status</th>
                <th scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">Expires</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {data.subscriptions.map((item) => (
                <tr key={item.id}>
                  <td className="whitespace-nowrap px-4 py-3">{item.company.name}</td>
                  <td className="whitespace-nowrap px-4 py-3">{item.plan.name}</td>
                  <td className="whitespace-nowrap px-4 py-3">{item.status}</td>
                  <td className="whitespace-nowrap px-4 py-3">{new Date(item.expiresAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!data.subscriptions.length && <p className="py-8 text-center text-sm text-gray-500">No institution subscriptions yet.</p>}
        </section>
      </div>
    </Page>
  )
}

export function AdminPayments() {
  const [data, setData] = useState({ payments: [], totals: [] })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [updating, setUpdating] = useState(null)
  const load = () => api.get('/admin/payments').then((res) => setData(res.data.data))
  useEffect(() => { load().catch((err) => setError(err.response?.data?.message || 'Failed to load payments.')).finally(() => setLoading(false)) }, [])
  const reviewPayment = async (payment, status) => {
    let confirmationReference = ''
    let reason = ''
    if (status === 'SUCCEEDED') {
      confirmationReference = window.prompt('Enter the verified bank/mobile-money receipt reference:')
      if (!confirmationReference?.trim()) return
      if (!window.confirm(`Confirm that ${payment.currency} ${payment.amount} has been received and verified against reference ${confirmationReference.trim()}?`)) return
    } else {
      reason = window.prompt(`Why is this payment ${status.toLowerCase()}?`)
      if (!reason?.trim()) return
    }
    setUpdating(payment.id); setError(''); setMessage('')
    try {
      await api.patch(`/admin/payments/${payment.id}/status`, { status, confirmationReference, reason })
      await load()
      setMessage(`Manual payment ${status.toLowerCase()}.`)
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to review payment.')
    } finally { setUpdating(null) }
  }
  const succeeded = data.totals.find((item) => item.status === 'SUCCEEDED')?._sum.amount || 0
  return (
    <Page title="Payments" loading={loading} error={error} message={message}>
      <section className="card mb-5"><p className="text-sm text-gray-500">Successful payment amount</p><p className="mt-1 text-2xl font-bold text-primary-700">{succeeded}</p></section>
      <div className="card overflow-x-auto">
        <p className="mb-4 text-sm text-amber-800">Manual requests must be checked against an external payment receipt before they are confirmed. No online payment is processed here.</p>
        <table className="w-full min-w-[54rem] text-sm"><thead><tr className="border-b text-left text-gray-500"><th className="pb-3">Institution</th><th className="pb-3">Reference</th><th className="pb-3">Amount</th><th className="pb-3">Status</th><th className="pb-3">Date</th><th className="pb-3">Actions</th></tr></thead><tbody className="divide-y">{data.payments.map((payment) => <tr key={payment.id}><td className="py-3">{payment.company.name}</td><td className="py-3">{payment.transactionRef || '-'}</td><td className="py-3">{payment.currency} {payment.amount}</td><td className="py-3">{payment.status}</td><td className="py-3">{new Date(payment.createdAt).toLocaleString()}</td><td className="py-3">{payment.status === 'PENDING' && payment.provider === 'MANUAL' ? <div className="flex gap-2"><button type="button" disabled={updating === payment.id} onClick={() => reviewPayment(payment, 'SUCCEEDED')} className="rounded bg-green-50 px-2 py-1 text-xs font-medium text-green-700 hover:bg-green-100 disabled:opacity-50">Confirm receipt</button><button type="button" disabled={updating === payment.id} onClick={() => reviewPayment(payment, 'FAILED')} className="rounded bg-red-50 px-2 py-1 text-xs font-medium text-red-700 hover:bg-red-100 disabled:opacity-50">Reject</button></div> : '—'}</td></tr>)}</tbody></table>
        {!data.payments.length && <p className="py-10 text-center text-sm text-gray-500">No payment records. Online payment processing is not enabled by this deployment.</p>}
      </div>
    </Page>
  )
}

export function AdminAnnouncements() {
  const [announcements, setAnnouncements] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [form, setForm] = useState({ title: '', body: '', audience: 'ALL', isActive: true })
  const load = () => api.get('/admin/announcements').then((res) => setAnnouncements(res.data.data.announcements)).catch((err) => setError(err.response?.data?.message || 'Failed to load announcements.'))
  useEffect(() => { load().finally(() => setLoading(false)) }, [])
  const save = async (event) => {
    event.preventDefault()
    setSaving(true); setError(''); setMessage('')
    try { await api.post('/admin/announcements', form); setForm({ title: '', body: '', audience: 'ALL', isActive: true }); await load(); setMessage('Announcement published.') } catch (err) { setError(err.response?.data?.message || 'Failed to save announcement.') } finally { setSaving(false) }
  }
  return (
    <Page title="Notifications & Announcements" loading={loading} error={error} message={message}>
      <div className="grid gap-5 lg:grid-cols-[22rem_1fr]">
        <form onSubmit={save} className="card h-fit space-y-3"><h2 className="font-semibold">Create announcement</h2><input className="input-field" placeholder="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required /><textarea className="input-field min-h-32" placeholder="Announcement text" value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} required /><select className="input-field" value={form.audience} onChange={(e) => setForm({ ...form, audience: e.target.value })}>{['ALL','EMPLOYER','JOB_SEEKER','SELECTED'].map((audience) => <option key={audience}>{audience}</option>)}</select><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} /> Publish now</label><button className="btn-primary w-full" disabled={saving}>{saving ? 'Saving...' : 'Publish announcement'}</button></form>
        <div className="space-y-3">{announcements.map((item) => <article key={item.id} className="card"><div className="flex items-start justify-between gap-3"><div><h2 className="font-semibold">{item.title}</h2><p className="mt-2 whitespace-pre-wrap text-sm text-gray-600">{item.body}</p></div><span className="rounded-full bg-cyan-50 px-2 py-1 text-xs text-cyan-700">{item.audience}</span></div><p className="mt-3 text-xs text-gray-500">{item.isActive ? 'Published' : 'Inactive'} · {item.createdAt ? new Date(item.createdAt).toLocaleString() : ''}</p></article>)}{!announcements.length && <div className="card py-10 text-center text-sm text-gray-500">No announcements.</div>}</div>
      </div>
    </Page>
  )
}

export function AdminContent() {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [form, setForm] = useState({ platformName: '', contactEmail: '', contactPhone: '', homepageHeadline: '', homepageDescription: '', aboutContent: '', footerContent: '' })
  useEffect(() => { api.get('/admin/settings').then((res) => setForm((current) => ({ ...current, ...res.data.data.settings }))).catch((err) => setError(err.response?.data?.message || 'Failed to load content.')).finally(() => setLoading(false)) }, [])
  const save = async (event) => {
    event.preventDefault(); setSaving(true); setError(''); setMessage('')
    try { await api.patch('/admin/settings', form); setMessage('Public content saved.') } catch (err) { setError(err.response?.data?.message || 'Failed to save content.') } finally { setSaving(false) }
  }
  return (
    <Page title="Content Management" loading={loading} error={error} message={message}>
      <form onSubmit={save} className="card max-w-4xl space-y-4">
        <div className="grid gap-4 sm:grid-cols-2"><input className="input-field" placeholder="Platform name" value={form.platformName} onChange={(e) => setForm({ ...form, platformName: e.target.value })} /><input className="input-field" type="email" placeholder="Contact email" value={form.contactEmail} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} /><input className="input-field" placeholder="Contact phone" value={form.contactPhone} onChange={(e) => setForm({ ...form, contactPhone: e.target.value })} /></div>
        <input className="input-field" placeholder="Homepage headline" value={form.homepageHeadline} onChange={(e) => setForm({ ...form, homepageHeadline: e.target.value })} />
        <textarea className="input-field min-h-24" placeholder="Homepage description" value={form.homepageDescription} onChange={(e) => setForm({ ...form, homepageDescription: e.target.value })} />
        <textarea className="input-field min-h-32" placeholder="About Us content" value={form.aboutContent} onChange={(e) => setForm({ ...form, aboutContent: e.target.value })} />
        <textarea className="input-field min-h-24" placeholder="Footer content" value={form.footerContent} onChange={(e) => setForm({ ...form, footerContent: e.target.value })} />
        <button className="btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save public content'}</button>
      </form>
    </Page>
  )
}
