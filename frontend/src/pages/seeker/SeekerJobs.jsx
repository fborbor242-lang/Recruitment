import React, { useEffect, useState } from 'react'
import { Filter, Search, X } from 'lucide-react'
import DashboardLayout from '../../components/DashboardLayout'
import JobCard from '../../components/JobCard'
import LoadingSpinner from '../../components/LoadingSpinner'
import api from '../../lib/axios'
import { seekerNav } from './seekerNav'

const JOB_TYPES = ['FULL_TIME', 'PART_TIME', 'CONTRACT', 'TEMPORARY', 'INTERNSHIP', 'APPRENTICESHIP', 'VOLUNTEER', 'REMOTE', 'FREELANCE']
const EMPTY_FILTERS = { search: '', location: '', category: '', jobType: '', remote: '', minSalary: '', maxSalary: '', sortBy: 'newest' }

export default function SeekerJobs() {
  const [jobs, setJobs] = useState([])
  const [categories, setCategories] = useState([])
  const [filters, setFilters] = useState(EMPTY_FILTERS)
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 })
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchJobs = async (requestedPage = page, currentFilters = filters) => {
    setLoading(true)
    setError('')
    const params = { page: requestedPage, limit: 9, sortBy: currentFilters.sortBy }
    Object.entries(currentFilters).forEach(([key, value]) => {
      if (value && key !== 'sortBy') params[key] = value
    })
    try {
      const response = await api.get('/jobs', { params })
      setJobs(response.data.data.jobs)
      setPagination(response.data.data.pagination)
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load vacancies.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchJobs(page)
  }, [page])

  useEffect(() => {
    api.get('/categories')
      .then((response) => setCategories(response.data.data.categories))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load job categories.'))
  }, [])

  const updateFilter = (key, value) => setFilters((current) => ({ ...current, [key]: value }))
  const hasFilters = Object.entries(filters).some(([key, value]) => key === 'sortBy' ? value !== 'newest' : Boolean(value))

  const submitSearch = (event) => {
    event.preventDefault()
    if (page !== 1) setPage(1)
    else fetchJobs(1)
  }

  const clearFilters = () => {
    setFilters(EMPTY_FILTERS)
    if (page !== 1) setPage(1)
    else fetchJobs(1, EMPTY_FILTERS)
  }

  return (
    <DashboardLayout navItems={seekerNav} title="Find Jobs">
      <form onSubmit={submitSearch} className="card mb-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 font-semibold text-gray-900"><Filter className="h-4 w-4 text-primary-700" /> Search and filter vacancies</h2>
            <p className="mt-1 text-sm text-gray-500">Showing approved, active vacancies from verified institutions.</p>
          </div>
          {hasFilters && (
            <button type="button" onClick={clearFilters} className="inline-flex items-center gap-1 text-sm font-medium text-primary-700 hover:underline">
              <X className="h-4 w-4" /> Clear filters
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <label className="text-sm font-medium text-gray-700">
            Job title or keywords
            <div className="relative mt-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input value={filters.search} onChange={(event) => updateFilter('search', event.target.value)} className="input-field pl-9" placeholder="e.g. Accountant" />
            </div>
          </label>
          <label className="text-sm font-medium text-gray-700">
            Location
            <input value={filters.location} onChange={(event) => updateFilter('location', event.target.value)} className="input-field mt-1" placeholder="City, county, or region" />
          </label>
          <label className="text-sm font-medium text-gray-700">
            Category
            <select value={filters.category} onChange={(event) => updateFilter('category', event.target.value)} className="input-field mt-1">
              <option value="">All categories</option>
              {categories.map((category) => <option key={category.id} value={category.slug}>{category.name}</option>)}
            </select>
          </label>
          <label className="text-sm font-medium text-gray-700">
            Employment type
            <select value={filters.jobType} onChange={(event) => updateFilter('jobType', event.target.value)} className="input-field mt-1">
              <option value="">All types</option>
              {JOB_TYPES.map((type) => <option key={type} value={type}>{type.replace('_', ' ')}</option>)}
            </select>
          </label>
          <label className="text-sm font-medium text-gray-700">
            Work arrangement
            <select value={filters.remote} onChange={(event) => updateFilter('remote', event.target.value)} className="input-field mt-1">
              <option value="">All arrangements</option>
              <option value="true">Remote</option>
              <option value="false">On-site</option>
            </select>
          </label>
          <label className="text-sm font-medium text-gray-700">
            Minimum salary
            <input type="number" min="0" value={filters.minSalary} onChange={(event) => updateFilter('minSalary', event.target.value)} className="input-field mt-1" placeholder="No minimum" />
          </label>
          <label className="text-sm font-medium text-gray-700">
            Maximum salary
            <input type="number" min="0" value={filters.maxSalary} onChange={(event) => updateFilter('maxSalary', event.target.value)} className="input-field mt-1" placeholder="No maximum" />
          </label>
          <label className="text-sm font-medium text-gray-700">
            Sort by
            <select value={filters.sortBy} onChange={(event) => updateFilter('sortBy', event.target.value)} className="input-field mt-1">
              <option value="newest">Newest</option>
              <option value="oldest">Oldest</option>
              <option value="salary-high">Highest salary</option>
              <option value="salary-low">Lowest salary</option>
            </select>
          </label>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-gray-500">{loading ? 'Searching vacancies…' : `${pagination.total || 0} vacancies found`}</p>
          <button type="submit" className="btn-primary inline-flex items-center gap-2 px-5">
            <Search className="h-4 w-4" /> Search vacancies
          </button>
        </div>
      </form>

      {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {loading ? <div className="flex justify-center py-16"><LoadingSpinner text="Loading vacancies..." /></div> : jobs.length === 0 ? (
        <div className="card py-14 text-center">
          <p className="font-medium text-gray-700">No vacancies match these filters.</p>
          <p className="mt-1 text-sm text-gray-500">Try different keywords or clear some filters.</p>
          {hasFilters && <button type="button" onClick={clearFilters} className="mt-4 text-sm font-semibold text-primary-700 hover:underline">Clear filters</button>}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {jobs.map((job) => <JobCard key={job.id} job={job} />)}
          </div>
          {pagination.pages > 1 && (
            <div className="mt-6 flex items-center justify-center gap-3">
              <button type="button" disabled={page === 1} onClick={() => setPage((current) => current - 1)} className="rounded-lg border border-gray-200 px-4 py-2 text-sm disabled:opacity-40">Previous</button>
              <span className="text-sm text-gray-600">Page {page} of {pagination.pages}</span>
              <button type="button" disabled={page === pagination.pages} onClick={() => setPage((current) => current + 1)} className="rounded-lg border border-gray-200 px-4 py-2 text-sm disabled:opacity-40">Next</button>
            </div>
          )}
        </>
      )}
    </DashboardLayout>
  )
}
