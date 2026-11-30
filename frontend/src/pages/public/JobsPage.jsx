import React, { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search, Filter, X } from 'lucide-react'
import Navbar from '../../components/Navbar'
import Footer from '../../components/Footer'
import JobCard from '../../components/JobCard'
import LoadingSpinner from '../../components/LoadingSpinner'
import api from '../../lib/axios'

const JOB_TYPES = ['FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERNSHIP', 'REMOTE', 'FREELANCE']

export default function JobsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [jobs, setJobs] = useState([])
  const [categories, setCategories] = useState([])
  const [pagination, setPagination] = useState({})
  const [loading, setLoading] = useState(true)

  const [search, setSearch] = useState(searchParams.get('search') || '')
  const [location, setLocation] = useState(searchParams.get('location') || '')
  const [category, setCategory] = useState(searchParams.get('category') || '')
  const [jobType, setJobType] = useState(searchParams.get('jobType') || '')
  const [page, setPage] = useState(1)

  useEffect(() => {
    api.get('/categories').then((res) => setCategories(res.data.data.categories)).catch(() => {})
  }, [])

  useEffect(() => {
    fetchJobs()
  }, [page, category, jobType])

  const fetchJobs = async (s = search, l = location) => {
    setLoading(true)
    try {
      const params = { page, limit: 9 }
      if (s) params.search = s
      if (l) params.location = l
      if (category) params.category = category
      if (jobType) params.jobType = jobType
      const res = await api.get('/jobs', { params })
      setJobs(res.data.data.jobs)
      setPagination(res.data.data.pagination)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = (e) => {
    e.preventDefault()
    setPage(1)
    fetchJobs(search, location)
  }

  const clearFilters = () => {
    setSearch(''); setLocation(''); setCategory(''); setJobType(''); setPage(1)
    setTimeout(() => fetchJobs('', ''), 0)
  }

  const hasFilters = search || location || category || jobType

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <div className="bg-primary-700 text-white py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-bold mb-2">Browse Jobs</h1>
          <p className="text-primary-200">Find your perfect opportunity</p>
          <form onSubmit={handleSearch} className="mt-6 flex flex-col sm:flex-row gap-2">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text" placeholder="Job title, keywords..."
                value={search} onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border-0 text-gray-800 text-sm outline-none"
              />
            </div>
            <input
              type="text" placeholder="Location..."
              value={location} onChange={(e) => setLocation(e.target.value)}
              className="sm:w-48 px-4 py-2.5 rounded-xl border-0 text-gray-800 text-sm outline-none"
            />
            <button type="submit" className="bg-white text-primary-700 font-semibold px-6 py-2.5 rounded-xl hover:bg-gray-100 transition-colors">Search</button>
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
            </div>
          </aside>

          {/* Job listing */}
          <main className="flex-1">
            <div className="flex justify-between items-center mb-5">
              <p className="text-gray-600 text-sm">
                {loading ? 'Loading...' : `${pagination.total || 0} jobs found`}
              </p>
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
