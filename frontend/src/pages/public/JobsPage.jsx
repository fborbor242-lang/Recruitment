import React, { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search, Filter, X } from 'lucide-react'
import Navbar from '../../components/Navbar'
import Footer from '../../components/Footer'
import JobCard from '../../components/JobCard'
import LoadingSpinner from '../../components/LoadingSpinner'
import api from '../../lib/axios'

const JOB_TYPES = ['FULL_TIME', 'PART_TIME', 'CONTRACT', 'TEMPORARY', 'INTERNSHIP', 'APPRENTICESHIP', 'VOLUNTEER', 'REMOTE', 'FREELANCE']

export default function JobsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [jobs, setJobs] = useState([])
  const [categories, setCategories] = useState([])
  const [pagination, setPagination] = useState({})
  const [loading, setLoading] = useState(true)

  const [search, setSearch] = useState(searchParams.get('search') || '')
  const [institution, setInstitution] = useState(searchParams.get('institution') || '')
  const [location, setLocation] = useState(searchParams.get('location') || '')
  const [category, setCategory] = useState(searchParams.get('category') || '')
  const [jobType, setJobType] = useState(searchParams.get('jobType') || '')
  const [sortBy, setSortBy] = useState(searchParams.get('sortBy') || 'newest')
  const [remote, setRemote] = useState(searchParams.get('remote') || '')
  const [minSalary, setMinSalary] = useState(searchParams.get('minSalary') || '')
  const [maxSalary, setMaxSalary] = useState(searchParams.get('maxSalary') || '')
  const [page, setPage] = useState(1)

  useEffect(() => {
    api.get('/categories').then((res) => setCategories(res.data.data.categories)).catch(() => {})
  }, [])

  useEffect(() => {
    fetchJobs()
  }, [page, category, jobType, sortBy, remote, minSalary, maxSalary])

  const fetchJobs = async (filters = {}) => {
    setLoading(true)
    try {
      const current = {
        page: filters.page ?? page,
        search: filters.search ?? search,
        institution: filters.institution ?? institution,
        location: filters.location ?? location,
        category: filters.category ?? category,
        jobType: filters.jobType ?? jobType,
        sortBy: filters.sortBy ?? sortBy,
        remote: filters.remote ?? remote,
        minSalary: filters.minSalary ?? minSalary,
        maxSalary: filters.maxSalary ?? maxSalary,
      }
      const params = { page: current.page, limit: 9, sortBy: current.sortBy }
      if (current.search) params.search = current.search
      if (current.institution) params.institution = current.institution
      if (current.location) params.location = current.location
      if (current.category) params.category = current.category
      if (current.jobType) params.jobType = current.jobType
      if (current.remote) params.remote = current.remote
      if (current.minSalary) params.minSalary = current.minSalary
      if (current.maxSalary) params.maxSalary = current.maxSalary
      const res = await api.get('/jobs', { params })
      setJobs(res.data.data.jobs)
      setPagination(res.data.data.pagination)
    } catch (err) {
      console.error('Job search error:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = (e) => {
    e.preventDefault()
    setPage(1)
    fetchJobs({ page: 1 })
  }

  const clearFilters = () => {
    setSearch('')
    setInstitution('')
    setLocation('')
    setCategory('')
    setJobType('')
    setSortBy('newest')
    setRemote('')
    setMinSalary('')
    setMaxSalary('')
    setPage(1)
    fetchJobs({
      page: 1,
      search: '',
      institution: '',
      location: '',
      category: '',
      jobType: '',
      sortBy: 'newest',
      remote: '',
      minSalary: '',
      maxSalary: '',
    })
  }

  const hasFilters = search || institution || location || category || jobType || remote || minSalary || maxSalary

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <div className="bg-primary-700 text-white py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-bold mb-2">Browse Jobs</h1>
          <p className="text-primary-200">Find your perfect opportunity</p>
          <form onSubmit={handleSearch} className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text" placeholder="Job title, keywords..."
                value={search} onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border-0 text-gray-800 text-sm outline-none"
              />
            </div>
            <input
              type="text" placeholder="Institution..."
              value={institution} onChange={(e) => setInstitution(e.target.value)}
              className="px-4 py-2.5 rounded-xl border-0 text-gray-800 text-sm outline-none"
            />
            <input
              type="text" placeholder="Location..."
              value={location} onChange={(e) => setLocation(e.target.value)}
              className="sm:w-48 px-4 py-2.5 rounded-xl border-0 text-gray-800 text-sm outline-none"
            />
            <button type="submit" className="bg-white text-primary-700 font-semibold px-6 py-2.5 rounded-xl hover:bg-gray-100 transition-colors">Search Jobs</button>
          </form>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1 w-full">
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Sidebar filters */}
          <aside className="lg:w-56 flex-shrink-0">
            <div className="card">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold flex items-center gap-2"><Filter className="w-4 h-4" /> Filters</h3>
                {hasFilters && <button onClick={clearFilters} className="text-xs text-red-500 hover:underline">Clear all</button>}
              </div>

              <div className="mb-4">
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2 block">Category</label>
                <select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1) }} className="input-field text-sm py-1.5">
                  <option value="">All Categories</option>
                  {categories.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2 block">Job Type</label>
                <div className="space-y-1.5">
                  {JOB_TYPES.map((type) => (
                    <label key={type} className="flex items-center gap-2 cursor-pointer">
                      <input type="radio" name="jobType" value={type} checked={jobType === type}
                        onChange={() => { setJobType(type); setPage(1) }} className="text-primary-600" />
                      <span className="text-sm text-gray-700">{type.replace('_', ' ')}</span>
                    </label>
                  ))}
                  {jobType && (
                    <button onClick={() => { setJobType(''); setPage(1) }} className="text-xs text-primary-600 hover:underline mt-1">Clear type</button>
                  )}
                </div>
              </div>

              <div className="mt-5">
                <label htmlFor="work-arrangement" className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2 block">Work Arrangement</label>
                <select id="work-arrangement" value={remote} onChange={(e) => { setRemote(e.target.value); setPage(1) }} className="input-field text-sm py-1.5">
                  <option value="">All arrangements</option>
                  <option value="true">Remote</option>
                  <option value="false">On-site</option>
                </select>
              </div>

              <div className="mt-5">
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2 block">Salary range</label>
                <div className="grid grid-cols-2 gap-2">
                  <input aria-label="Minimum salary" type="number" min="0" placeholder="Min" value={minSalary} onChange={(e) => { setMinSalary(e.target.value); setPage(1) }} className="input-field text-sm py-1.5" />
                  <input aria-label="Maximum salary" type="number" min="0" placeholder="Max" value={maxSalary} onChange={(e) => { setMaxSalary(e.target.value); setPage(1) }} className="input-field text-sm py-1.5" />
                </div>
              </div>
            </div>
          </aside>

          {/* Job listing */}
          <main className="flex-1">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mb-5">
              <p className="text-gray-600 text-sm">
                {loading ? 'Loading...' : `${pagination.total || 0} jobs found`}
              </p>
              <label className="flex items-center gap-2 text-sm text-gray-600">
                Sort by
                <select value={sortBy} onChange={(e) => { setSortBy(e.target.value); setPage(1) }} className="input-field py-1.5">
                  <option value="newest">Newest</option>
                  <option value="oldest">Oldest</option>
                  <option value="salary-high">Highest salary</option>
                  <option value="salary-low">Lowest salary</option>
                </select>
              </label>
            </div>

            {loading ? (
              <div className="flex justify-center py-20"><LoadingSpinner text="Loading jobs..." /></div>
            ) : jobs.length === 0 ? (
              <div className="text-center py-20">
                <p className="text-gray-400 text-lg mb-2">No jobs found</p>
                <p className="text-gray-400 text-sm">Try adjusting your search filters</p>
                {hasFilters && <button onClick={clearFilters} className="mt-4 text-primary-600 hover:underline text-sm">Clear filters</button>}
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {jobs.map((job) => <JobCard key={job.id} job={job} />)}
                </div>

                {/* Pagination */}
                {pagination.pages > 1 && (
                  <div className="flex justify-center gap-2 mt-8">
                    <button disabled={page === 1} onClick={() => setPage(p => p - 1)}
                      className="px-4 py-2 rounded-lg border text-sm disabled:opacity-40 hover:bg-gray-50">Prev</button>
                    {Array.from({ length: Math.min(pagination.pages, 5) }, (_, i) => i + 1).map((p) => (
                      <button key={p} onClick={() => setPage(p)}
                        className={`px-4 py-2 rounded-lg border text-sm ${page === p ? 'bg-primary-600 text-white border-primary-600' : 'hover:bg-gray-50'}`}>
                        {p}
                      </button>
                    ))}
                    <button disabled={page === pagination.pages} onClick={() => setPage(p => p + 1)}
                      className="px-4 py-2 rounded-lg border text-sm disabled:opacity-40 hover:bg-gray-50">Next</button>
                  </div>
                )}
              </>
            )}
          </main>
        </div>
      </div>

      <Footer />
    </div>
  )
}
