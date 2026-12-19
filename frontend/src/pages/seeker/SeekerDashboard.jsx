import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Briefcase, Clock, CheckCircle, Star, Bookmark, XCircle, Eye, CalendarDays, Bell } from 'lucide-react'
import DashboardLayout from '../../components/DashboardLayout'
import StatusBadge from '../../components/StatusBadge'
import LoadingSpinner from '../../components/LoadingSpinner'
import JobCard from '../../components/JobCard'
import { useAuth } from '../../contexts/AuthContext'
import api from '../../lib/axios'
import { seekerNav } from './seekerNav'

export default function SeekerDashboard() {
  const { user } = useAuth()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/dashboard/seeker')
      .then((res) => setData(res.data.data))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load dashboard data.'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <DashboardLayout navItems={seekerNav} title="Dashboard"><div className="flex justify-center py-20"><LoadingSpinner /></div></DashboardLayout>

  const stats = data?.stats || {}

  return (
    <DashboardLayout navItems={seekerNav} title="Job Seeker Dashboard">
      {error && <p role="alert" className="mb-5 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <section className="mb-6 flex flex-col gap-4 rounded-2xl bg-gradient-to-r from-primary-800 to-primary-900 p-6 text-white sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm text-primary-100">Your career workspace</p>
          <h2 className="mt-1 text-2xl font-bold">Welcome back, {user?.firstName || 'Job Seeker'}</h2>
          <p className="mt-1 text-sm text-primary-100">Track applications and discover your next opportunity.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/seeker/jobs" className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-primary-800 transition-colors hover:bg-primary-50">Find jobs</Link>
          <Link to="/seeker/profile" className="rounded-lg border border-white/40 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-white/10">Update profile</Link>
        </div>
      </section>

      {/* Stats */}
      <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-3 2xl:grid-cols-6">
        {[
          { label: 'Applications', value: stats.totalApplications || 0, icon: Briefcase, color: 'bg-primary-50 text-primary-700' },
          { label: 'In review', value: stats.pendingApplications || 0, icon: Clock, color: 'bg-amber-50 text-amber-700' },
          { label: 'Shortlisted', value: stats.shortlistedApplications || 0, icon: Star, color: 'bg-violet-50 text-violet-700' },
          { label: 'Successful offers', value: stats.hiredApplications || 0, icon: CheckCircle, color: 'bg-green-50 text-green-700' },
          { label: 'Not selected', value: stats.rejectedApplications || 0, icon: XCircle, color: 'bg-red-50 text-red-700' },
          { label: 'Saved jobs', value: stats.savedJobs || 0, icon: Bookmark, color: 'bg-cyan-50 text-cyan-800' },
          { label: 'Jobs viewed', value: stats.totalJobsViewed || 0, icon: Eye, color: 'bg-sky-50 text-sky-700' },
          { label: 'Upcoming interviews', value: stats.upcomingInterviews || 0, icon: CalendarDays, color: 'bg-indigo-50 text-indigo-700' },
          { label: 'Unread notifications', value: stats.unreadNotifications || 0, icon: Bell, color: 'bg-orange-50 text-orange-700' },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="card">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${color}`}><Icon className="w-5 h-5" /></div>
              <div>
                <div className="text-2xl font-bold text-gray-900">{value}</div>
                <div className="text-sm text-gray-500">{label}</div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Profile completion warning */}
      {!stats.profileComplete && (
        <div className="mb-6 rounded-xl border border-primary-100 bg-white p-4 shadow-sm">
          <div>
            <div className="flex items-center justify-between gap-3">
              <p className="font-medium text-gray-900">Profile completion</p>
              <span className="text-sm font-semibold text-primary-700">{stats.profileCompletion || 0}%</span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-gray-100">
              <div className="h-full rounded-full bg-primary-500 transition-all" style={{ width: `${stats.profileCompletion || 0}%` }} />
            </div>
            <p className="mt-2 text-sm text-gray-500">Add your headline, skills, and CV to help institutions understand your experience.</p>
          </div>
          <Link to="/seeker/profile" className="mt-3 inline-flex text-sm font-semibold text-primary-700 hover:underline">Complete profile</Link>
        </div>
      )}

      <section className="mb-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Recommended vacancies</h2>
            <p className="mt-1 text-sm text-gray-500">Active opportunities from verified institutions.</p>
          </div>
          <Link to="/seeker/jobs" className="text-sm font-medium text-primary-700 hover:underline">View all jobs</Link>
        </div>
        {data?.recommendedJobs?.length ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            {data.recommendedJobs.map((job) => <JobCard key={job.id} job={job} />)}
          </div>
        ) : (
          <div className="card py-8 text-center text-sm text-gray-500">No active vacancies match your profile yet. Update your skills and location or browse all jobs.</div>
        )}
      </section>

      <section className="mb-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Recently posted jobs</h2>
            <p className="mt-1 text-sm text-gray-500">The latest active vacancies from verified institutions.</p>
          </div>
          <Link to="/seeker/jobs" className="text-sm font-medium text-primary-700 hover:underline">Browse jobs</Link>
        </div>
        {data?.recentJobs?.length ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            {data.recentJobs.map((job) => <JobCard key={job.id} job={job} />)}
          </div>
        ) : <div className="card py-8 text-center text-sm text-gray-500">No active vacancies have been posted yet.</div>}
      </section>

      {/* Recent Applications */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">Recent Applications</h2>
          <Link to="/seeker/applications" className="text-sm text-primary-600 hover:underline">View all</Link>
        </div>
        {data?.recentApplications?.length === 0 ? (
          <div className="text-center py-8 text-gray-400">
            <p>No applications yet.</p>
            <Link to="/seeker/jobs" className="text-primary-700 hover:underline text-sm mt-1 block">Browse jobs</Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-gray-500 border-b border-gray-100">
                <th className="pb-2 font-medium">Job</th>
                <th className="pb-2 font-medium">Company</th>
                <th className="pb-2 font-medium">Date</th>
                <th className="pb-2 font-medium">Status</th>
              </tr></thead>
              <tbody className="divide-y divide-gray-50">
                {data.recentApplications.map((app) => (
                  <tr key={app.id} className="hover:bg-gray-50">
                    <td className="py-3 font-medium text-gray-900">{app.job?.title}</td>
                    <td className="py-3 text-gray-500">{app.job?.company?.name}</td>
                    <td className="py-3 text-gray-500">{new Date(app.createdAt).toLocaleDateString()}</td>
                    <td className="py-3"><StatusBadge status={app.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <section className="card">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Upcoming interviews</h2>
            <Link to="/seeker/interviews" className="text-sm text-primary-700 hover:underline">View all</Link>
          </div>
          {data?.upcomingInterviews?.length ? (
            <div className="space-y-3">
              {data.upcomingInterviews.map((interview) => (
                <div key={interview.id} className="rounded-lg border border-gray-100 p-3">
                  <p className="font-medium text-gray-900">{interview.application.job.title}</p>
                  <p className="mt-1 text-sm text-gray-500">{interview.application.job.company.name} · {new Date(interview.scheduledAt).toLocaleString()}</p>
                  {interview.location && <p className="mt-1 text-xs text-gray-500">{interview.location}</p>}
                </div>
              ))}
            </div>
          ) : <p className="py-6 text-center text-sm text-gray-500">No upcoming interviews.</p>}
        </section>

        <section className="card">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Recent notifications</h2>
            <Link to="/seeker/notifications" className="text-sm text-primary-700 hover:underline">View all</Link>
          </div>
          {data?.recentNotifications?.length ? (
            <div className="divide-y divide-gray-100">
              {data.recentNotifications.slice(0, 4).map((notification) => (
                <Link key={notification.id} to={notification.link || '/seeker/notifications'} className="block py-3">
                  <p className="font-medium text-gray-900">{notification.title}</p>
                  <p className="mt-1 text-sm text-gray-500">{notification.body}</p>
                </Link>
              ))}
            </div>
          ) : <p className="py-6 text-center text-sm text-gray-500">No notifications yet.</p>}
        </section>
      </div>
    </DashboardLayout>
  )
}
