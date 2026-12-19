import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Search, Building2, MapPin, Briefcase } from 'lucide-react'
import Navbar from '../../components/Navbar'
import Footer from '../../components/Footer'
import LoadingSpinner from '../../components/LoadingSpinner'
import api from '../../lib/axios'

export default function CompaniesPage() {
  const [companies, setCompanies] = useState([])
  const [pagination, setPagination] = useState({})
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)

  useEffect(() => {
    fetchCompanies()
  }, [page])

  const fetchCompanies = async (s = search) => {
    setLoading(true)
    try {
      const params = { page, limit: 12 }
      if (s) params.search = s
      const res = await api.get('/companies', { params })
      setCompanies(res.data.data.companies)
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
    fetchCompanies(search)
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <div className="bg-primary-700 text-white py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-bold mb-2">Institutions</h1>
          <p className="text-primary-200 mb-6">Explore organizations hiring across Liberia</p>
          <form onSubmit={handleSearch} className="flex gap-2 max-w-md">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input type="text" placeholder="Search institutions..." value={search} onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl text-gray-800 text-sm outline-none" />
            </div>
            <button type="submit" className="bg-white text-primary-700 font-semibold px-5 py-2.5 rounded-xl hover:bg-gray-100">Search</button>
          </form>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1 w-full">
        {loading ? (
          <div className="flex justify-center py-20"><LoadingSpinner /></div>
        ) : companies.length === 0 ? (
          <div className="text-center py-20 text-gray-400">No institutions found.</div>
        ) : (
          <>
            <p className="text-gray-500 text-sm mb-5">{pagination.total || 0} institutions</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
              {companies.map((company) => (
                <Link key={company.id} to={`/companies/${company.id}`}
                  className="card hover:shadow-md hover:border-primary-200 transition-all">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center">
                      <Building2 className="w-6 h-6 text-gray-400" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900 line-clamp-1">{company.name}</h3>
                      {company.industry && <p className="text-xs text-gray-500">{company.industry}</p>}
                    </div>
                  </div>
                  {company.description && (
                    <p className="text-sm text-gray-500 line-clamp-2 mb-3">{company.description}</p>
                  )}
                  <div className="flex items-center justify-between text-xs text-gray-400">
                    {company.location && <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{company.location}</span>}
                    <span className="flex items-center gap-1"><Briefcase className="w-3.5 h-3.5" />{company._count?.jobs || 0} jobs</span>
                  </div>
                </Link>
              ))}
            </div>
            {pagination.pages > 1 && (
              <div className="flex justify-center gap-2 mt-8">
                <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className="px-4 py-2 rounded-lg border text-sm disabled:opacity-40 hover:bg-gray-50">Prev</button>
                <button disabled={page === pagination.pages} onClick={() => setPage(p => p + 1)} className="px-4 py-2 rounded-lg border text-sm disabled:opacity-40 hover:bg-gray-50">Next</button>
              </div>
            )}
          </>
        )}
      </div>
      <Footer />
    </div>
  )
}
