import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { LayoutDashboard, Briefcase, PlusCircle, Building2 } from 'lucide-react'
import DashboardLayout from '../../components/DashboardLayout'
import api from '../../lib/axios'

const navItems = [
  { to: '/employer', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/employer/jobs', label: 'My Jobs', icon: Briefcase },
  { to: '/employer/post-job', label: 'Post a Job', icon: PlusCircle },
  { to: '/employer/profile', label: 'Company Profile', icon: Building2 },
]

const JOB_TYPES = ['FULL_TIME', 'PART_TIME', 'CONTRACT', 'TEMPORARY', 'INTERNSHIP', 'APPRENTICESHIP', 'VOLUNTEER', 'REMOTE', 'FREELANCE']

export default function EmployerPostJob() {
  const navigate = useNavigate()
  const [categories, setCategories] = useState([])
  const [form, setForm] = useState({
    title: '', description: '', requirements: '', benefits: '', location: '',
    jobType: 'FULL_TIME', salaryMin: '', salaryMax: '', currency: 'LRD',
    deadline: '', categoryId: '', isRemote: false,
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/categories').then((res) => setCategories(res.data.data.categories))
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.categoryId) { setError('Please select a category.'); return }
    setLoading(true)
    setError('')
    try {
      await api.post('/jobs', form)
      navigate('/employer/jobs')
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to post job.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <DashboardLayout navItems={navItems} title="Post a New Job">
      <div className="max-w-2xl">
        <div className="card">
          {error && <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Job Title *</label>
              <input type="text" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="input-field" placeholder="e.g. Senior React Developer" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Category *</label>
                <select required value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })} className="input-field">
                  <option value="">Select category</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Job Type *</label>
                <select value={form.jobType} onChange={(e) => setForm({ ...form, jobType: e.target.value })} className="input-field">
                  {JOB_TYPES.map((t) => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Location *</label>
              <input type="text" required value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className="input-field" placeholder="e.g. Monrovia, Liberia" />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Min Salary</label>
                <input type="number" min={0} value={form.salaryMin} onChange={(e) => setForm({ ...form, salaryMin: e.target.value })} className="input-field" placeholder="50000" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Max Salary</label>
                <input type="number" min={0} value={form.salaryMax} onChange={(e) => setForm({ ...form, salaryMax: e.target.value })} className="input-field" placeholder="80000" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Currency</label>
                <select value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })} className="input-field">
                  {['LRD', 'USD', 'EUR', 'GBP', 'CAD'].map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Application Deadline</label>
              <input type="date" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} className="input-field" min={new Date().toISOString().split('T')[0]} />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Job Description *</label>
              <textarea rows={6} required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input-field" placeholder="Describe the role, responsibilities, and expectations..." />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Requirements</label>
              <textarea rows={4} value={form.requirements} onChange={(e) => setForm({ ...form, requirements: e.target.value })} className="input-field" placeholder="Required skills, experience, education..." />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Benefits</label>
              <textarea rows={3} value={form.benefits} onChange={(e) => setForm({ ...form, benefits: e.target.value })} className="input-field" placeholder="Health insurance, remote work, etc..." />
            </div>

            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.isRemote} onChange={(e) => setForm({ ...form, isRemote: e.target.checked })} className="rounded text-primary-600" />
              <span className="text-sm text-gray-700">This is a remote position</span>
            </label>

            <div className="flex gap-3 pt-2">
              <button type="submit" disabled={loading} className="btn-primary">
                {loading ? 'Posting...' : 'Post Job'}
              </button>
              <button type="button" onClick={() => navigate('/employer/jobs')} className="btn-secondary">Cancel</button>
            </div>

            <p className="text-xs text-gray-400">Jobs are submitted for admin review before going live.</p>
          </form>
        </div>
      </div>
    </DashboardLayout>
  )
}
