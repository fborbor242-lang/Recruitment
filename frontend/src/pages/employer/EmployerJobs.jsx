import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { LayoutDashboard, Briefcase, PlusCircle, Building2, Users, Trash2, Edit, Eye } from 'lucide-react'
import DashboardLayout from '../../components/DashboardLayout'
import StatusBadge from '../../components/StatusBadge'
import LoadingSpinner from '../../components/LoadingSpinner'
import api from '../../lib/axios'

const navItems = [
  { to: '/employer', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/employer/jobs', label: 'My Jobs', icon: Briefcase },
  { to: '/employer/post-job', label: 'Post a Job', icon: PlusCircle },
  { to: '/employer/profile', label: 'Company Profile', icon: Building2 },
]

export default function EmployerJobs() {
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(true)
  const [deleting, setDeleting] = useState(null)

  useEffect(() => {
    api.get('/jobs/employer/my-jobs').then((res) => setJobs(res.data.data.jobs)).finally(() => setLoading(false))
  }, [])

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this job? This cannot be undone.')) return
    setDeleting(id)
    try {
      await api.delete(`/jobs/${id}`)
      setJobs(jobs.filter((j) => j.id !== id))
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete job.')
    } finally {
      setDeleting(null)
    }
  }

  if (loading) return <DashboardLayout navItems={navItems} title="My Jobs"><div className="flex justify-center py-20"><LoadingSpinner /></div></DashboardLayout>

  return (
    <DashboardLayout navItems={navItems} title="My Jobs">
      <div className="card">
        <div className="flex justify-between items-center mb-5">
          <h2 className="font-semibold text-lg">All Job Posts <span className="text-gray-400 font-normal text-sm">({jobs.length})</span></h2>
          <Link to="/employer/post-job" className="btn-primary text-sm py-1.5 px-4 inline-flex items-center gap-1">
            <PlusCircle className="w-4 h-4" /> Post Job
          </Link>
        </div>

        {jobs.length === 0 ? (
          <div className="text-center py-16">
            <Briefcase className="w-12 h-12 text-gray-200 mx-auto mb-3" />
            <p className="text-gray-500 mb-3">You haven't posted any jobs yet.</p>
            <Link to="/employer/post-job" className="btn-primary">Post Your First Job</Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-gray-500 border-b border-gray-100">
                <th className="pb-3 font-medium">Title</th>
                <th className="pb-3 font-medium">Category</th>
                <th className="pb-3 font-medium">Type</th>
                <th className="pb-3 font-medium">Applicants</th>
                <th className="pb-3 font-medium">Status</th>
                <th className="pb-3 font-medium">Posted</th>
                <th className="pb-3 font-medium">Actions</th>
              </tr></thead>
              <tbody className="divide-y divide-gray-50">
                {jobs.map((job) => (
                  <tr key={job.id} className="hover:bg-gray-50">
                    <td className="py-3 font-medium text-gray-900">{job.title}</td>
                    <td className="py-3 text-gray-500">{job.category?.name}</td>
                    <td className="py-3 text-gray-500">{job.jobType?.replace('_', ' ')}</td>
                    <td className="py-3">
                      <Link to={`/employer/jobs/${job.id}/applicants`} className="flex items-center gap-1 text-primary-600 hover:underline">
                        <Users className="w-3.5 h-3.5" /> {job._count?.applications || 0}
                      </Link>
                    </td>
                    <td className="py-3"><StatusBadge status={job.status} /></td>
                    <td className="py-3 text-gray-500">{new Date(job.createdAt).toLocaleDateString()}</td>
                    <td className="py-3">
                      <div className="flex items-center gap-2">
                        <Link to={`/jobs/${job.id}`} className="text-gray-400 hover:text-blue-600 transition-colors" title="View"><Eye className="w-4 h-4" /></Link>
                        <button onClick={() => handleDelete(job.id)} disabled={deleting === job.id}
                          className="text-gray-400 hover:text-red-600 transition-colors" title="Delete">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
