import React from 'react'
import { LayoutDashboard, User, FileText, Search } from 'lucide-react'
import DashboardLayout from '../../components/DashboardLayout'
import JobsPage from '../public/JobsPage'

const navItems = [
  { to: '/seeker', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/seeker/profile', label: 'My Profile', icon: User },
  { to: '/seeker/applications', label: 'My Applications', icon: FileText },
  { to: '/seeker/jobs', label: 'Browse Jobs', icon: Search },
]

// Reuse the public jobs page inside the seeker layout
export default function SeekerJobs() {
  return (
    <DashboardLayout navItems={navItems} title="Browse Jobs">
      <div className="-m-4 sm:-m-6">
        {/* Render jobs page content without its own navbar/footer */}
        <JobsBrowse />
      </div>
    </DashboardLayout>
  )
}

import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import JobCard from '../../components/JobCard'
import LoadingSpinner from '../../components/LoadingSpinner'
import api from '../../lib/axios'

function JobsBrowse() {
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState({})

  useEffect(() => {
    fetchJobs()
  }, [page])

  const fetchJobs = async (s = search) => {
    setLoading(true)
    try {
      const params = { page, limit: 9 }
      if (s) params.search = s
      const res = await api.get('/jobs', { params })
      setJobs(res.data.data.jobs)
      setPagination(res.data.data.pagination)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="p-4 sm:p-6">
      <div className="flex gap-2 mb-6">
        <input type="text" placeholder="Search jobs..." value={search} onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && fetchJobs()}
          className="input-field flex-1" />
        <button onClick={() => fetchJobs()} className="btn-primary px-5">Search</button>
      </div>
      {loading ? <div className="flex justify-center py-20"><LoadingSpinner /></div> : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {jobs.map((job) => <JobCard key={job.id} job={job} />)}
        </div>
      )}
    </div>
  )
}
