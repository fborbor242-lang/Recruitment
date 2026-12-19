import React, { useEffect, useState } from 'react'
import { Download } from 'lucide-react'
import DashboardLayout from '../../components/DashboardLayout'
import LoadingSpinner from '../../components/LoadingSpinner'
import api from '../../lib/axios'
import { adminNav } from './adminNav'

const csvCell = (value) => `"${String(value ?? '').replaceAll('"', '""')}"`

export default function AdminAnalytics() {
  const [months, setMonths] = useState(12)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    api.get('/dashboard/admin', { params: { months } })
      .then((res) => { if (active) setData(res.data.data) })
      .catch((err) => { if (active) setError(err.response?.data?.message || 'Failed to load analytics.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [months])

  const exportCsv = () => {
    if (!data?.trends?.length) return
    const header = ['Month', 'Institutions', 'Job seekers', 'Vacancies', 'Applications']
    const rows = data.trends.map((row) => [row.month, row.institutions, row.jobSeekers, row.vacancies, row.applications])
    const csv = [header, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'liberia-job-portal-activity.csv'
    link.click()
    URL.revokeObjectURL(url)
  }

  const totals = data?.trends?.reduce((result, month) => ({
    institutions: result.institutions + month.institutions,
    jobSeekers: result.jobSeekers + month.jobSeekers,
    vacancies: result.vacancies + month.vacancies,
    applications: result.applications + month.applications,
  }), { institutions: 0, jobSeekers: 0, vacancies: 0, applications: 0 })

  return (
    <DashboardLayout navItems={adminNav} title="Analytics & Reports">
      {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {loading ? <div className="flex justify-center py-16"><LoadingSpinner /></div> : (
        <div className="space-y-5">
          <section className="card flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-semibold text-gray-900">Platform activity report</h2>
              <p className="mt-1 text-sm text-gray-500">Monthly counts calculated from platform database records.</p>
            </div>
            <div className="flex gap-2">
              <select value={months} onChange={(event) => setMonths(Number(event.target.value))} className="input-field text-sm" aria-label="Report period">
                {[3, 6, 12, 24].map((period) => <option key={period} value={period}>Last {period} months</option>)}
              </select>
              <button type="button" onClick={exportCsv} disabled={!data?.trends?.length} className="btn-primary inline-flex items-center gap-2 text-sm disabled:opacity-50">
                <Download className="h-4 w-4" /> Export CSV
              </button>
            </div>
          </section>

          <section className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            {[
              ['New institutions', totals?.institutions],
              ['New job seekers', totals?.jobSeekers],
              ['Vacancies posted', totals?.vacancies],
              ['Applications submitted', totals?.applications],
            ].map(([label, value]) => (
              <div key={label} className="card">
                <p className="text-sm text-gray-500">{label}</p>
                <p className="mt-2 text-2xl font-bold text-primary-700">{value ?? 0}</p>
              </div>
            ))}
          </section>

          <section className="card">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[42rem] text-sm">
                <thead><tr className="border-b border-gray-100 text-left text-gray-500">
                  <th className="pb-3 font-medium">Month</th>
                  <th className="pb-3 font-medium">Institutions</th>
                  <th className="pb-3 font-medium">Job seekers</th>
                  <th className="pb-3 font-medium">Vacancies</th>
                  <th className="pb-3 font-medium">Applications</th>
                </tr></thead>
                <tbody className="divide-y divide-gray-50">
                  {data?.trends?.map((row) => (
                    <tr key={row.month}>
                      <td className="py-3 font-medium text-gray-800">{row.month}</td>
                      <td className="py-3 text-gray-600">{row.institutions}</td>
                      <td className="py-3 text-gray-600">{row.jobSeekers}</td>
                      <td className="py-3 text-gray-600">{row.vacancies}</td>
                      <td className="py-3 text-gray-600">{row.applications}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
          <p className="text-xs text-gray-500">Interview, payment, and subscription reports are not shown because those records or integrations are not configured in this deployment.</p>
        </div>
      )}
    </DashboardLayout>
  )
}
