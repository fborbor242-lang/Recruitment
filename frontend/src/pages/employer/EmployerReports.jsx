import React, { useEffect, useState } from 'react'
import { Download, Printer } from 'lucide-react'
import DashboardLayout from '../../components/DashboardLayout'
import LoadingSpinner from '../../components/LoadingSpinner'
import api from '../../lib/axios'
import { employerNav } from './employerNav'

const csvCell = (value) => `"${String(value ?? '').replaceAll('"', '""')}"`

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

  if (loading) return <DashboardLayout navItems={employerNav} title="Reports & Analytics"><div className="flex justify-center py-20"><LoadingSpinner /></div></DashboardLayout>

  return (
    <DashboardLayout navItems={employerNav} title="Reports & Analytics">
      {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <section className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div><h2 className="text-lg font-semibold">Recruitment performance</h2><p className="text-sm text-gray-500">Based on your institution's vacancy, applicant and interview records.</p></div>
          <div className="flex gap-2">
            <button type="button" onClick={exportCsv} disabled={!data} className="btn-secondary inline-flex items-center gap-2 text-sm"><Download className="h-4 w-4" />Export Excel-compatible CSV</button>
            <button type="button" onClick={() => window.print()} className="btn-primary inline-flex items-center gap-2 text-sm"><Printer className="h-4 w-4" />Print / Save PDF</button>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {Object.entries(data?.totals || {}).map(([label, value]) => (
            <div key={label} className="card">
              <p className="text-xs capitalize text-gray-500">{label.replaceAll(/([A-Z])/g, ' $1')}</p>
              <p className="mt-1 text-2xl font-bold text-primary-800">{value}</p>
            </div>
          ))}
        </div>
        <div className="grid gap-5 lg:grid-cols-2">
          <section className="card overflow-x-auto">
            <h3 className="mb-4 font-semibold">Applications over the last 12 months</h3>
            <table className="w-full min-w-[28rem] text-sm">
              <thead><tr className="border-b text-left text-xs uppercase text-gray-500"><th className="px-2 py-2">Month</th><th className="px-2 py-2">Applications</th><th className="px-2 py-2">Hired</th></tr></thead>
              <tbody className="divide-y">{(data?.monthly || []).map((item) => <tr key={`${item.year}-${item.month}`}><td className="px-2 py-2">{item.month} {item.year}</td><td className="px-2 py-2">{item.applications}</td><td className="px-2 py-2">{item.hired}</td></tr>)}</tbody>
            </table>
          </section>
          <section className="card overflow-x-auto">
            <h3 className="mb-4 font-semibold">Vacancy performance</h3>
            <table className="w-full min-w-[34rem] text-sm">
              <thead><tr className="border-b text-left text-xs uppercase text-gray-500"><th className="px-2 py-2">Vacancy</th><th className="px-2 py-2">Status</th><th className="px-2 py-2">Views</th><th className="px-2 py-2">Applicants</th></tr></thead>
              <tbody className="divide-y">{(data?.vacancies || []).map((job) => <tr key={job.id}><td className="px-2 py-2 font-medium">{job.title}</td><td className="px-2 py-2">{job.status}</td><td className="px-2 py-2">{job.viewCount}</td><td className="px-2 py-2">{job._count.applications}</td></tr>)}</tbody>
            </table>
            {!data?.vacancies?.length && <p className="py-6 text-center text-sm text-gray-500">No vacancy data to report yet.</p>}
          </section>
        </div>
        <p className="text-xs text-gray-500 print:hidden">CSV exports open in Excel. The PDF action uses your browser's print dialog; select “Save as PDF”.</p>
      </section>
    </DashboardLayout>
  )
}
