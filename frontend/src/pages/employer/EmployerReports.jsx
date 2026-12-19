import React, { useEffect, useState } from 'react'
import {
  BarChart3,
  Briefcase,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Download,
  Eye,
  FileText,
  Printer,
  UserCheck,
  Users,
} from 'lucide-react'
import DashboardLayout from '../../components/DashboardLayout'
import LoadingSpinner from '../../components/LoadingSpinner'
import StatusBadge from '../../components/StatusBadge'
import api from '../../lib/axios'
import { employerNav } from './employerNav'

const csvCell = (value) => `"${String(value ?? '').replaceAll('"', '""')}"`

const reportMetrics = [
  { key: 'vacancies', label: 'Total vacancies', icon: Briefcase, tone: 'bg-primary-50 text-primary-700', accent: 'from-primary-500 to-primary-700' },
  { key: 'published', label: 'Published', icon: CheckCircle2, tone: 'bg-emerald-50 text-emerald-700', accent: 'from-emerald-400 to-emerald-600' },
  { key: 'drafts', label: 'Drafts', icon: FileText, tone: 'bg-slate-100 text-slate-600', accent: 'from-slate-300 to-slate-500' },
  { key: 'expired', label: 'Expired', icon: Clock3, tone: 'bg-amber-50 text-amber-700', accent: 'from-amber-300 to-amber-500' },
  { key: 'applicants', label: 'Applicants', icon: Users, tone: 'bg-sky-50 text-sky-700', accent: 'from-sky-400 to-sky-600' },
  { key: 'views', label: 'Vacancy views', icon: Eye, tone: 'bg-violet-50 text-violet-700', accent: 'from-violet-400 to-violet-600' },
  { key: 'scheduledInterviews', label: 'Scheduled interviews', icon: CalendarDays, tone: 'bg-indigo-50 text-indigo-700', accent: 'from-indigo-400 to-indigo-600' },
  { key: 'hired', label: 'Hired', icon: UserCheck, tone: 'bg-teal-50 text-teal-700', accent: 'from-teal-400 to-teal-600' },
]

export default function EmployerReports() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/employer/reports').then((response) => setData(response.data.data))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load reports.'))
      .finally(() => setLoading(false))
  }, [])

  const exportCsv = () => {
    if (!data) return
    const rows = [
      ['Employer recruitment report'],
      ['Generated', new Date().toLocaleString()],
      [],
      ['Summary', 'Value'],
      ...Object.entries(data.totals),
      [],
      ['Monthly applications'],
      ['Month', 'Year', 'Applications', 'Hired'],
      ...data.monthly.map((item) => [item.month, item.year, item.applications, item.hired]),
      [],
      ['Vacancy performance'],
      ['Title', 'Status', 'Views', 'Applications', 'Created', 'Deadline'],
      ...data.vacancies.map((job) => [job.title, job.status, job.viewCount, job._count.applications, new Date(job.createdAt).toLocaleDateString(), job.deadline ? new Date(job.deadline).toLocaleDateString() : '']),
    ]
    const csv = rows.map((row) => row.map(csvCell).join(',')).join('\r\n')
    const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url; link.download = `employer-report-${new Date().toISOString().slice(0, 10)}.csv`; link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const monthly = data?.monthly || []
  const vacancies = data?.vacancies || []
  const maxMonthlyApplications = Math.max(1, ...monthly.map((item) => item.applications))

  if (loading) return <DashboardLayout navItems={employerNav} title="Reports & Analytics"><div className="flex justify-center py-20"><LoadingSpinner /></div></DashboardLayout>

  return (
    <DashboardLayout navItems={employerNav} title="Reports & Analytics">
      {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <section className="space-y-6 print:space-y-4">
        <header className="relative isolate overflow-hidden rounded-2xl bg-gradient-to-br from-primary-900 via-primary-800 to-primary-700 px-5 py-6 text-white shadow-lg sm:px-8 sm:py-8 print:rounded-none print:shadow-none">
          <div aria-hidden="true" className="absolute -right-10 -top-20 -z-10 h-64 w-64 rounded-full border-[32px] border-white/5" />
          <div aria-hidden="true" className="absolute -bottom-28 right-1/4 -z-10 h-56 w-56 rounded-full bg-white/5 blur-2xl" />
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide text-primary-50">
                <BarChart3 className="h-4 w-4" aria-hidden="true" />
                INSTITUTION ANALYTICS
              </div>
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Recruitment performance</h2>
              <p className="mt-2 max-w-xl text-sm leading-6 text-primary-100 sm:text-base">
                A clear view of your vacancies, applicants and hiring activity, all in one place.
              </p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row print:hidden">
              <button
                type="button"
                onClick={exportCsv}
                disabled={!data}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/30 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                Export CSV
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-primary-800 shadow-sm transition-colors hover:bg-primary-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-primary-800"
              >
                <Printer className="h-4 w-4" aria-hidden="true" />
                Print / Save PDF
              </button>
            </div>
          </div>
        </header>

        <section aria-label="Recruitment summary">
          <div className="mb-3 flex items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-gray-900">At a glance</h3>
              <p className="mt-0.5 text-sm text-gray-500">Your institution’s recruitment snapshot</p>
            </div>
            <span className="hidden rounded-full border border-primary-100 bg-primary-50 px-3 py-1 text-xs font-semibold text-primary-800 sm:inline-flex">
              Current snapshot
            </span>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {reportMetrics.map(({ key, label, icon: Icon, tone, accent }) => (
              <article key={key} className="group relative overflow-hidden rounded-xl border border-gray-100 bg-white p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary-100 hover:shadow-md sm:p-5 print:break-inside-avoid print:shadow-none">
                <div className={`mb-4 flex h-10 w-10 items-center justify-center rounded-xl ${tone}`}>
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <p className="text-sm font-medium text-gray-500">{label}</p>
                <p className="mt-1 text-3xl font-bold tracking-tight text-gray-900">{data ? (data.totals?.[key] ?? 0) : '—'}</p>
                <div className={`absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r ${accent} opacity-80`} />
              </article>
            ))}
          </div>
        </section>

        <div className="grid gap-5 xl:grid-cols-[1.4fr_0.9fr]">
          <section className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm print:break-inside-avoid print:shadow-none">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-gray-100 px-5 py-5 sm:px-6">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-700">
                  <BarChart3 className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="font-bold text-gray-900">Applications over time</h3>
                  <p className="mt-1 text-sm text-gray-500">Monthly activity for the last 12 months</p>
                </div>
              </div>
              <span className="rounded-full bg-gray-50 px-3 py-1 text-xs font-semibold text-gray-600">Last 12 months</span>
            </div>
            {monthly.length ? (
              <div className="px-5 py-5 sm:px-6">
                <div className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-gray-600">
                  <span className="inline-flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-sm bg-primary-600" />Applications</span>
                  <span className="inline-flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />Hired</span>
                  <span className="ml-auto text-gray-400">Monthly totals</span>
                </div>
                <div role="img" aria-label="Bar chart comparing monthly applications and hires" className="overflow-x-auto">
                  <div className="flex h-48 min-w-[38rem] items-stretch gap-2 border-b border-l border-gray-100 px-2 sm:gap-3">
                    {monthly.map((item) => (
                      <div key={`${item.year}-${item.month}`} className="flex min-w-0 flex-1 flex-col items-center justify-end">
                        <div className="flex w-full flex-1 items-end justify-center gap-1">
                          <div
                            title={`${item.month} ${item.year}: ${item.applications} applications`}
                            className="w-2.5 rounded-t bg-primary-600 transition-all sm:w-3"
                            style={{ height: `${(item.applications / maxMonthlyApplications) * 100}%` }}
                          />
                          <div
                            title={`${item.month} ${item.year}: ${item.hired} hired`}
                            className="w-2.5 rounded-t bg-emerald-500 transition-all sm:w-3"
                            style={{ height: `${(item.hired / maxMonthlyApplications) * 100}%` }}
                          />
                        </div>
                        <span className="pb-2 pt-2 text-[10px] font-medium text-gray-500 sm:text-xs">{item.month}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="px-6 py-12 text-center">
                <BarChart3 className="mx-auto h-9 w-9 text-gray-300" aria-hidden="true" />
                <p className="mt-3 text-sm font-medium text-gray-700">No application activity yet</p>
                <p className="mt-1 text-sm text-gray-500">Monthly trends will appear here as candidates apply.</p>
              </div>
            )}
          </section>

          <section className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm print:break-inside-avoid print:shadow-none">
            <div className="flex items-start gap-3 border-b border-gray-100 px-5 py-5 sm:px-6">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <CalendarDays className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h3 className="font-bold text-gray-900">Monthly breakdown</h3>
                <p className="mt-1 text-sm text-gray-500">Applications and hires by month</p>
              </div>
            </div>
            <div className="max-h-[22rem] overflow-auto print:max-h-none print:overflow-visible">
              <table className="w-full min-w-[19rem] text-left text-sm">
                <thead className="sticky top-0 bg-gray-50 text-xs font-semibold uppercase tracking-wide text-gray-500">
                  <tr>
                    <th scope="col" className="px-5 py-3">Month</th>
                    <th scope="col" className="px-4 py-3 text-right">Applications</th>
                    <th scope="col" className="px-5 py-3 text-right">Hired</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {monthly.map((item) => (
                    <tr key={`${item.year}-${item.month}`} className="transition-colors hover:bg-primary-50/40">
                      <th scope="row" className="whitespace-nowrap px-5 py-3 font-medium text-gray-700">{item.month} {item.year}</th>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums text-gray-900">{item.applications}</td>
                      <td className="px-5 py-3 text-right font-semibold tabular-nums text-emerald-700">{item.hired}</td>
                    </tr>
                  ))}
                  {!monthly.length && (
                    <tr><td colSpan="3" className="px-5 py-8 text-center text-sm text-gray-500">No monthly data available.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <section className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm print:break-inside-avoid print:shadow-none">
          <div className="flex flex-col gap-3 border-b border-gray-100 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-700">
                <Briefcase className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h3 className="font-bold text-gray-900">Vacancy performance</h3>
                <p className="mt-1 text-sm text-gray-500">Views and applications for each vacancy</p>
              </div>
            </div>
            <span className="self-start rounded-full border border-gray-200 px-3 py-1 text-xs font-semibold text-gray-600 sm:self-auto">
              {vacancies.length} {vacancies.length === 1 ? 'vacancy' : 'vacancies'}
            </span>
          </div>
          {vacancies.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[38rem] text-left text-sm">
                <thead className="bg-gradient-to-r from-primary-800 to-primary-900 text-xs font-semibold uppercase tracking-wide text-white">
                  <tr>
                    <th scope="col" className="px-5 py-3.5 sm:px-6">Vacancy</th>
                    <th scope="col" className="px-4 py-3.5">Status</th>
                    <th scope="col" className="px-4 py-3.5 text-right">Views</th>
                    <th scope="col" className="px-5 py-3.5 text-right sm:px-6">Applicants</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {vacancies.map((job) => (
                    <tr key={job.id} className="transition-colors hover:bg-primary-50/40">
                      <th scope="row" className="px-5 py-4 font-semibold text-gray-900 sm:px-6">{job.title}</th>
                      <td className="px-4 py-4"><StatusBadge status={job.status} /></td>
                      <td className="px-4 py-4 text-right font-medium tabular-nums text-gray-700">{job.viewCount}</td>
                      <td className="px-5 py-4 text-right font-semibold tabular-nums text-primary-800 sm:px-6">{job._count.applications}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="px-6 py-12 text-center">
              <Briefcase className="mx-auto h-9 w-9 text-gray-300" aria-hidden="true" />
              <p className="mt-3 text-sm font-medium text-gray-700">No vacancies to report yet</p>
              <p className="mt-1 text-sm text-gray-500">Vacancy performance will appear here once you post a vacancy.</p>
            </div>
          )}
        </section>

        <p className="text-xs leading-5 text-gray-500 print:hidden">
          CSV exports are compatible with Excel. To save a PDF, choose “Save as PDF” in your browser’s print dialog.
        </p>
      </section>
    </DashboardLayout>
  )
}
