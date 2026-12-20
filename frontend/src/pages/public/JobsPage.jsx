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

      <section className="bg-gradient-to-br from-primary-800 via-primary-700 to-primary-700 text-white">
        <div className="mx-auto max-w-7xl px-4 py-9 sm:px-6 sm:py-11 lg:px-8">
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-primary-200">Career opportunities</p>
          <h1 className="text-3xl font-bold sm:text-4xl">Find your next opportunity</h1>
          <p className="mt-2 max-w-2xl text-sm text-primary-100 sm:text-base">Explore vacancies and discover the next step in your career.</p>
        </div>
      </section>

      <div className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <form onSubmit={handleSearch} className="mb-8 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-700">
                <Filter className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-bold text-gray-900">Find the right vacancy</h2>
                <p className="mt-1 text-sm text-gray-500">Showing approved, active vacancies from verified institutions.</p>
              </div>
            </div>
            {hasFilters && (
              <button type="button" onClick={clearFilters} className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 transition-colors hover:text-red-600">
                <X className="h-4 w-4" aria-hidden="true" /> Clear filters
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            <div>
              <label htmlFor="job-search" className="mb-1.5 block text-sm font-semibold text-gray-700">Job title or keywords</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" aria-hidden="true" />
                <input id="job-search" type="text" placeholder="e.g. Accountant" value={search} onChange={(e) => setSearch(e.target.value)} className="input-field pl-10" />
              </div>
            </div>

            <div>
              <label htmlFor="institution-search" className="mb-1.5 block text-sm font-semibold text-gray-700">Institution</label>
              <input id="institution-search" type="text" placeholder="Institution name" value={institution} onChange={(e) => setInstitution(e.target.value)} className="input-field" />
            </div>

            <div>
              <label htmlFor="location-search" className="mb-1.5 block text-sm font-semibold text-gray-700">Location</label>
              <input id="location-search" type="text" placeholder="City, county, or region" value={location} onChange={(e) => setLocation(e.target.value)} className="input-field" />
            </div>

            <div>
              <label htmlFor="category-filter" className="mb-1.5 block text-sm font-semibold text-gray-700">Category</label>
              <select id="category-filter" value={category} onChange={(e) => { setCategory(e.target.value); setPage(1) }} className="input-field">
                <option value="">All categories</option>
                {categories.map((item) => <option key={item.id} value={item.slug}>{item.name}</option>)}
              </select>
            </div>

            <div>
              <label htmlFor="job-type-filter" className="mb-1.5 block text-sm font-semibold text-gray-700">Employment type</label>
              <select id="job-type-filter" value={jobType} onChange={(e) => { setJobType(e.target.value); setPage(1) }} className="input-field">
                <option value="">All types</option>
                {JOB_TYPES.map((type) => <option key={type} value={type}>{type.replace('_', ' ')}</option>)}
              </select>
            </div>

            <div>
              <label htmlFor="work-arrangement" className="mb-1.5 block text-sm font-semibold text-gray-700">Work arrangement</label>
              <select id="work-arrangement" value={remote} onChange={(e) => { setRemote(e.target.value); setPage(1) }} className="input-field">
                <option value="">All arrangements</option>
                <option value="true">Remote</option>
                <option value="false">On-site</option>
              </select>
            </div>

            <div>
              <label htmlFor="minimum-salary" className="mb-1.5 block text-sm font-semibold text-gray-700">Minimum salary</label>
              <input id="minimum-salary" type="number" min="0" placeholder="No minimum" value={minSalary} onChange={(e) => { setMinSalary(e.target.value); setPage(1) }} className="input-field" />
            </div>

            <div>
              <label htmlFor="maximum-salary" className="mb-1.5 block text-sm font-semibold text-gray-700">Maximum salary</label>
              <input id="maximum-salary" type="number" min="0" placeholder="No maximum" value={maxSalary} onChange={(e) => { setMaxSalary(e.target.value); setPage(1) }} className="input-field" />
            </div>

            <div>
              <label htmlFor="job-sort" className="mb-1.5 block text-sm font-semibold text-gray-700">Sort by</label>
              <select id="job-sort" value={sortBy} onChange={(e) => { setSortBy(e.target.value); setPage(1) }} className="input-field">
                <option value="newest">Newest</option>
                <option value="oldest">Oldest</option>
                <option value="salary-high">Highest salary</option>
                <option value="salary-low">Lowest salary</option>
              </select>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-3 border-t border-gray-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-gray-500">
              {loading ? 'Searching vacancies…' : `${pagination.total || 0} ${pagination.total === 1 ? 'vacancy' : 'vacancies'} found`}
            </p>
            <button type="submit" className="btn-primary inline-flex items-center justify-center gap-2 px-6 py-3">
              <Search className="h-4 w-4" aria-hidden="true" /> Search vacancies
            </button>
          </div>
        </form>

        <main>
          <div className="mb-5">
            <h2 className="text-xl font-bold text-gray-900">Available vacancies</h2>
            <p className="mt-1 text-sm text-gray-500">Explore roles matched to your interests and experience.</p>
          </div>

            {loading ? (
              <div className="flex justify-center py-20"><LoadingSpinner text="Loading jobs..." /></div>
            ) : jobs.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-gray-200 bg-white px-6 py-14 text-center">
                <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary-50 text-primary-700">
                  <Search className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="font-semibold text-gray-800">No vacancies found</h3>
                <p className="mt-1 text-sm text-gray-500">Try changing your search terms or filters.</p>
                {hasFilters && <button type="button" onClick={clearFilters} className="mt-4 text-sm font-medium text-primary-700 hover:underline">Clear filters</button>}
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

      <Footer />
    </div>
  )
}
