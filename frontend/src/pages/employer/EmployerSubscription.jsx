import React, { useEffect, useState } from 'react'
import { Download, RefreshCw } from 'lucide-react'
import DashboardLayout from '../../components/DashboardLayout'
import LoadingSpinner from '../../components/LoadingSpinner'
import StatusBadge from '../../components/StatusBadge'
import api from '../../lib/axios'
import { employerNav } from './employerNav'

const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[character]))

export default function EmployerSubscription() {
  const [data, setData] = useState({ plans: [], subscriptions: [], payments: [] })
  const [loading, setLoading] = useState(true)
  const [requesting, setRequesting] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const load = () => api.get('/employer/subscriptions').then((response) => setData(response.data.data))
  useEffect(() => { load().catch((err) => setError(err.response?.data?.message || 'Failed to load subscription details.')).finally(() => setLoading(false)) }, [])

  const requestPlan = async (plan) => {
    if (!window.confirm(plan.price === 0
      ? `Activate the free ${plan.name} plan?`
      : `Request the ${plan.name} plan? This will create a pending manual payment request. No payment is processed online.`)) return
    setRequesting(plan.id); setError(''); setMessage('')
    try {
      const { data: response } = await api.post('/employer/subscriptions', { planId: plan.id })
      setMessage(response.message)
      await load()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to request subscription.')
    } finally { setRequesting('') }
  }

  const downloadReceipt = (payment) => {
    if (payment.status !== 'SUCCEEDED') return
    const receipt = `<!doctype html><html><head><meta charset="utf-8"><title>Payment receipt</title><style>body{font:16px Arial,sans-serif;max-width:680px;margin:40px auto;color:#222}h1{color:#164e63}table{width:100%;border-collapse:collapse}td{padding:10px;border-bottom:1px solid #ddd}button{margin-top:24px;padding:10px 16px}</style></head><body><h1>Liberia Job Portal</h1><h2>Payment receipt</h2><table><tr><td>Institution</td><td>${escapeHtml(payment.company?.name || 'Institution')}</td></tr><tr><td>Plan</td><td>${escapeHtml(payment.plan?.name || 'Subscription')}</td></tr><tr><td>Amount</td><td>${escapeHtml(payment.currency)} ${escapeHtml(payment.amount)}</td></tr><tr><td>Transaction reference</td><td>${escapeHtml(payment.transactionRef)}</td></tr><tr><td>Paid</td><td>${escapeHtml(new Date(payment.updatedAt).toLocaleString())}</td></tr><tr><td>Status</td><td>Confirmed</td></tr></table><button onclick="window.print()">Print / Save PDF</button></body></html>`
    const url = URL.createObjectURL(new Blob([receipt], { type: 'text/html' }))
    const link = document.createElement('a')
    link.href = url; link.download = `payment-receipt-${payment.id}.html`; link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  if (loading) return <DashboardLayout navItems={employerNav} title="Subscription & Payments"><div className="flex justify-center py-20"><LoadingSpinner /></div></DashboardLayout>

  return (
    <DashboardLayout navItems={employerNav} title="Subscription & Payments">
      {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {message && <p role="status" className="mb-4 rounded-lg bg-blue-50 px-4 py-3 text-sm text-blue-800">{message}</p>}
      <div className="space-y-5">
        <section className="card">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div><h2 className="text-lg font-semibold">Available plans</h2><p className="text-sm text-gray-500">Plan purchase is manual. Online payment processing is not configured.</p></div>
            <button type="button" onClick={() => load().catch((err) => setError(err.response?.data?.message || 'Failed to refresh plans.'))} className="btn-secondary inline-flex items-center gap-2 text-sm"><RefreshCw className="h-4 w-4" />Refresh</button>
          </div>
          {!data.plans.length ? <p className="py-8 text-center text-sm text-gray-500">No subscription plans are available.</p> : (
            <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {data.plans.map((plan) => (
                <article key={plan.id} className="rounded-xl border border-gray-200 p-4">
                  <h3 className="font-semibold">{plan.name}</h3>
                  <p className="mt-2 text-2xl font-bold text-primary-800">{plan.currency} {plan.price.toLocaleString()}</p>
                  {plan.description && <p className="mt-2 text-sm text-gray-600">{plan.description}</p>}
                  <ul className="mt-3 space-y-1 text-sm text-gray-600">
                    <li>{plan.jobPostingLimit === 0 ? 'No posting limit' : `${plan.jobPostingLimit} vacancies`}</li>
                    <li>{plan.vacancyDurationDays} day(s)</li>
                    <li>{plan.featuredVacancies} featured vacancy slot(s)</li>
                  </ul>
                  <button type="button" onClick={() => requestPlan(plan)} disabled={Boolean(requesting)} className="btn-primary mt-4 w-full text-sm">{requesting === plan.id ? 'Requesting…' : (plan.price === 0 ? 'Activate free plan' : 'Request plan / renewal')}</button>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="card overflow-x-auto">
          <h2 className="mb-4 text-lg font-semibold">Institution subscriptions</h2>
          <table className="w-full min-w-[42rem] text-sm">
            <thead className="bg-gradient-to-r from-primary-800 to-primary-900 text-left text-xs uppercase text-white"><tr><th className="px-4 py-3">Plan</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Started</th><th className="px-4 py-3">Renewal / expiry</th></tr></thead>
            <tbody className="divide-y">{data.subscriptions.map((item) => <tr key={item.id}><td className="px-4 py-3 font-medium">{item.plan.name}</td><td className="px-4 py-3"><StatusBadge status={item.status} /></td><td className="px-4 py-3">{new Date(item.startsAt).toLocaleDateString()}</td><td className="px-4 py-3">{new Date(item.expiresAt).toLocaleDateString()}</td></tr>)}</tbody>
          </table>
          {!data.subscriptions.length && <p className="py-8 text-center text-sm text-gray-500">No subscription history yet.</p>}
        </section>

        <section className="card overflow-x-auto">
          <h2 className="mb-4 text-lg font-semibold">Payment history</h2>
          <table className="w-full min-w-[48rem] text-sm">
            <thead className="bg-gradient-to-r from-primary-800 to-primary-900 text-left text-xs uppercase text-white"><tr><th className="px-4 py-3">Plan</th><th className="px-4 py-3">Amount</th><th className="px-4 py-3">Reference</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Date</th><th className="px-4 py-3">Receipt</th></tr></thead>
            <tbody className="divide-y">{data.payments.map((payment) => <tr key={payment.id}><td className="px-4 py-3">{payment.plan?.name || 'Subscription'}</td><td className="px-4 py-3">{payment.currency} {payment.amount}</td><td className="px-4 py-3">{payment.transactionRef || '—'}</td><td className="px-4 py-3"><StatusBadge status={payment.status} /></td><td className="px-4 py-3">{new Date(payment.createdAt).toLocaleDateString()}</td><td className="px-4 py-3">{payment.status === 'SUCCEEDED' ? <button type="button" onClick={() => downloadReceipt(payment)} className="inline-flex items-center gap-1 text-primary-700 hover:underline"><Download className="h-4 w-4" />Download</button> : '—'}</td></tr>)}</tbody>
          </table>
          {!data.payments.length && <p className="py-8 text-center text-sm text-gray-500">No payment records yet.</p>}
          <p className="mt-3 text-xs text-gray-500">Paid receipts are saved as printable HTML files; open one and choose “Print / Save PDF”.</p>
        </section>
      </div>
    </DashboardLayout>
  )
}
