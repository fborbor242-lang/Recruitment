import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  Building2,
  Briefcase,
  ClipboardList,
  Users,
  ShieldCheck,
} from 'lucide-react'
import DashboardLayout from '../../components/DashboardLayout'
import StatusBadge from '../../components/StatusBadge'
import LoadingSpinner from '../../components/LoadingSpinner'
import api from '../../lib/axios'
import { adminNav } from './adminNav'

const cards = [
  { label: 'Institutions', value: 'totalCompanies', detail: 'verifiedCompanies', detailLabel: 'verified', icon: Building2, color: 'text-cyan-700', bg: 'bg-cyan-50' },
  { label: 'Pending Verifications', value: 'pendingCompanies', icon: ShieldCheck, color: 'text-amber-700', bg: 'bg-amber-50', link: '/admin/verification' },
  { label: 'Rejected Institutions', value: 'rejectedCompanies', icon: Building2, color: 'text-rose-700', bg: 'bg-rose-50', link: '/admin/companies' },
  { label: 'Suspended Institutions', value: 'suspendedCompanies', icon: Building2, color: 'text-orange-700', bg: 'bg-orange-50', link: '/admin/companies' },
  { label: 'Job Seekers', value: 'totalSeekers', detail: 'activeSeekers', detailLabel: 'active', icon: Users, color: 'text-indigo-700', bg: 'bg-indigo-50', link: '/admin/seekers' },
  { label: 'Suspended Seekers', value: 'inactiveSeekers', icon: Users, color: 'text-rose-700', bg: 'bg-rose-50', link: '/admin/seekers' },
  { label: 'Total Vacancies', value: 'totalJobs', detail: 'approvedJobs', detailLabel: 'approved', icon: Briefcase, color: 'text-blue-700', bg: 'bg-blue-50', link: '/admin/jobs' },
  { label: 'Active Vacancies', value: 'activeJobs', detail: 'pendingJobs', detailLabel: 'pending review', icon: Briefcase, color: 'text-emerald-700', bg: 'bg-emerald-50', link: '/admin/jobs' },
  { label: 'Expired Vacancies', value: 'expiredJobs', detail: 'closedJobs', detailLabel: 'closed', icon: Briefcase, color: 'text-gray-700', bg: 'bg-gray-100', link: '/admin/jobs' },
  { label: 'Applications', value: 'totalApplications', icon: ClipboardList, color: 'text-blue-700', bg: 'bg-blue-50', link: '/admin/applications' },
  { label: 'Job Categories', value: 'totalCategories', icon: Activity, color: 'text-violet-700', bg: 'bg-violet-50', link: '/admin/categories' },
]

function TrendChart({ trends }) {
  const series = [
    { key: 'institutions', label: 'Institutions', color: 'bg-cyan-500' },
    { key: 'jobSeekers', label: 'Job seekers', color: 'bg-indigo-500' },
    { key: 'vacancies', label: 'Vacancies', color: 'bg-emerald-500' },
    { key: 'applications', label: 'Applications', color: 'bg-violet-500' },
  ]
  const maximum = Math.max(1, ...trends.flatMap((item) => series.map(({ key }) => item[key])))

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-4">
        {series.map((item) => (
          <span key={item.key} className="inline-flex items-center gap-2 text-xs text-gray-600">
            <span className={`h-2.5 w-2.5 rounded-full ${item.color}`} />
            {item.label}
          </span>
        ))}
      </div>
      <div className="space-y-3">
        {trends.map((month) => (
          <div key={month.month} className="grid grid-cols-[3.5rem_1fr] items-center gap-3">
            <span className="text-xs text-gray-500">{month.month}</span>
            <div className="space-y-1.5">
              {series.map((item) => (
                <div key={item.key} className="flex items-center gap-2">
                  <div
                    className={`h-2 rounded-full ${item.color}`}
                    style={{ width: `${Math.max(month[item.key] ? 3 : 0, (month[item.key] / maximum) * 100)}%` }}
                    role="img"
                    aria-label={`${month[item.key]} ${item.label.toLowerCase()} in ${month.month}`}
                  />
                  <span className="text-[11px] text-gray-500">{month[item.key]}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function AdminDashboard() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/dashboard/admin')
      .then((res) => setData(res.data.data))
      .catch((err) => setError(err.response?.data?.message || 'Dashboard data could not be loaded.'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return <DashboardLayout navItems={adminNav} title="Super Admin Dashboard"><div className="flex justify-center py-20"><LoadingSpinner /></div></DashboardLayout>
  }

  const stats = data?.stats || {}

  return (
    <DashboardLayout navItems={adminNav} title="Super Admin Dashboard">
      {error && <div role="alert" className="mb-5 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      <section aria-label="Platform summary" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ label, value, detail, detailLabel, icon: Icon, color, bg, link }) => {
          const content = (
            <div className="card h-full transition-shadow hover:shadow-md">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm text-gray-500">{label}</p>
                  <p className={`mt-2 text-3xl font-bold ${color}`}>{stats[value] ?? 0}</p>
                </div>
                <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${bg} ${color}`}>
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>
              {detail && <p className="mt-3 text-xs text-gray-500">{stats[detail] ?? 0} {detailLabel}</p>}
            </div>
          )
          return link ? <Link key={label} to={link} className="block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500">{content}</Link> : <div key={label}>{content}</div>
        })}
      </section>

      <section className="mt-6 grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="card xl:col-span-2">
          <div className="mb-5">
            <h2 className="font-semibold text-gray-900">Platform activity</h2>
            <p className="mt-1 text-xs text-gray-500">Monthly registrations, vacancies, and applications from database records.</p>
          </div>
          {data?.trends?.length ? <TrendChart trends={data.trends} /> : <p className="py-8 text-center text-sm text-gray-500">No activity data available.</p>}
        </div>

        <div className="card">
          <h2 className="mb-4 font-semibold text-gray-900">Popular categories</h2>
          {data?.popularCategories?.length ? (
            <ul className="space-y-4">
              {data.popularCategories.map((category) => {
                const count = category._count.jobs || 0
                const maxCount = Math.max(1, ...data.popularCategories.map((item) => item._count.jobs))
                return (
                  <li key={category.id}>
                    <div className="mb-1 flex justify-between text-sm">
                      <span className="text-gray-700">{category.name}</span>
                      <span className="text-gray-500">{count}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-gray-100">
                      <div className="h-full rounded-full bg-primary-500" style={{ width: `${(count / maxCount) * 100}%` }} />
                    </div>
                  </li>
                )
              })}
            </ul>
          ) : <p className="py-8 text-center text-sm text-gray-500">No categorized vacancies yet.</p>}
        </div>
      </section>

      <section className="mt-6 grid grid-cols-1 gap-5 xl:grid-cols-2">
        <div className="card">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold text-gray-900">Recent vacancies</h2>
            <Link to="/admin/jobs" className="text-sm font-medium text-primary-700 hover:underline">Review vacancies</Link>
          </div>
          {data?.recentJobs?.length ? (
            <div className="divide-y divide-gray-100">
              {data.recentJobs.map((job) => (
                <div key={job.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-gray-900">{job.title}</p>
                    <p className="truncate text-xs text-gray-500">{job.company?.name} · {new Date(job.createdAt).toLocaleDateString()}</p>
                  </div>
                  <StatusBadge status={job.status} />
                </div>
              ))}
            </div>
          ) : <p className="py-8 text-center text-sm text-gray-500">No vacancies have been posted yet.</p>}
        </div>

        <div className="card">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold text-gray-900">Recent registrations</h2>
            <Link to="/admin/seekers" className="text-sm font-medium text-primary-700 hover:underline">View job seekers</Link>
          </div>
          {data?.recentUsers?.length ? (
            <div className="divide-y divide-gray-100">
              {data.recentUsers.map((user) => (
                <div key={user.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-gray-900">{user.firstName} {user.lastName}</p>
                    <p className="truncate text-xs text-gray-500">{user.email} · {new Date(user.createdAt).toLocaleDateString()}</p>
                  </div>
                  <span className="rounded-full bg-gray-100 px-2 py-1 text-[10px] font-medium text-gray-700">{user.role.replace('_', ' ')}</span>
                </div>
              ))}
            </div>
          ) : <p className="py-8 text-center text-sm text-gray-500">No user registrations yet.</p>}
        </div>

        <div className="card">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold text-gray-900">Recent institution registrations</h2>
            <Link to="/admin/companies" className="text-sm font-medium text-primary-700 hover:underline">View institutions</Link>
          </div>
          {data?.recentCompanies?.length ? (
            <div className="divide-y divide-gray-100">
              {data.recentCompanies.map((company) => (
                <div key={company.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-gray-900">{company.name}</p>
                    <p className="truncate text-xs text-gray-500">{company.user.email} · {new Date(company.createdAt).toLocaleDateString()}</p>
                  </div>
                  <StatusBadge status={company.status} />
                </div>
              ))}
            </div>
          ) : <p className="py-8 text-center text-sm text-gray-500">No institutions have registered yet.</p>}
        </div>

        <div className="card">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold text-gray-900">Recent applications</h2>
            <Link to="/admin/applications" className="text-sm font-medium text-primary-700 hover:underline">Monitor applications</Link>
          </div>
          {data?.recentApplications?.length ? (
            <div className="divide-y divide-gray-100">
              {data.recentApplications.map((application) => (
                <div key={application.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-gray-900">
                      {application.user.firstName} {application.user.lastName} · {application.job.title}
                    </p>
                    <p className="truncate text-xs text-gray-500">{application.job.company.name} · {new Date(application.createdAt).toLocaleDateString()}</p>
                  </div>
                  <StatusBadge status={application.status} />
                </div>
              ))}
            </div>
          ) : <p className="py-8 text-center text-sm text-gray-500">No applications have been submitted yet.</p>}
        </div>
      </section>

      <section className="mt-6 card">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-gray-900">Recent administrative activity</h2>
            <p className="mt-1 text-xs text-gray-500">Recorded administrative actions.</p>
          </div>
          <Link to="/admin/audit-logs" className="text-sm font-medium text-primary-700 hover:underline">View audit log</Link>
        </div>
        {data?.recentAuditLogs?.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[36rem] text-left text-sm">
              <thead><tr className="border-b border-gray-100 text-xs uppercase text-gray-500"><th className="pb-2 font-medium">Action</th><th className="pb-2 font-medium">Record</th><th className="pb-2 font-medium">Administrator</th><th className="pb-2 font-medium">Time</th></tr></thead>
              <tbody className="divide-y divide-gray-50">
                {data.recentAuditLogs.map((entry) => (
                  <tr key={entry.id}>
                    <td className="py-3 font-medium text-gray-800">{entry.action.replaceAll('_', ' ')}</td>
                    <td className="py-3 text-gray-500">{entry.entityType} {entry.entityId ? `· ${entry.entityId.slice(0, 8)}` : ''}</td>
                    <td className="py-3 text-gray-500">{entry.admin ? `${entry.admin.firstName} ${entry.admin.lastName}` : 'Former administrator'}</td>
                    <td className="py-3 text-gray-500">{new Date(entry.createdAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="py-6 text-center text-sm text-gray-500">No administrative actions have been recorded yet.</p>}
      </section>
    </DashboardLayout>
  )
}
