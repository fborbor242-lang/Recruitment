import React, { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { Building2, MapPin, Globe, Users, Calendar, Briefcase, ArrowLeft } from 'lucide-react'
import Navbar from '../../components/Navbar'
import Footer from '../../components/Footer'
import JobCard from '../../components/JobCard'
import LoadingSpinner from '../../components/LoadingSpinner'
import api from '../../lib/axios'

export default function CompanyDetailPage() {
  const { id } = useParams()
  const [company, setCompany] = useState(null)
  const [loading, setLoading] = useState(true)
  const [unavailable, setUnavailable] = useState(false)

  useEffect(() => {
    setCompany(null)
    setLoading(true)
    setUnavailable(false)
    api.get(`/companies/${id}`)
      .then((res) => setCompany(res.data.data.company))
      .catch((err) => setUnavailable(err.response?.status === 404))
      .finally(() => setLoading(false))
  }, [id])

  if (loading) return <div className="min-h-screen flex flex-col"><Navbar /><div className="flex-1 flex items-center justify-center"><LoadingSpinner /></div></div>
  if (!company) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-1 flex flex-col items-center justify-center px-4 text-center">
          <p className="text-gray-600">{unavailable ? 'This institution is unavailable or has not been verified.' : 'Institution details could not be loaded.'}</p>
          <Link to="/companies" className="mt-4 text-primary-600 hover:underline">Browse institutions</Link>
        </main>
        <Footer />
      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full flex-1">
        <Link to="/companies" className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-primary-600 mb-6">
          <ArrowLeft className="w-4 h-4" /> Back to Companies
        </Link>

        <div className="card mb-6">
          <div className="flex items-start gap-5">
            <div className="w-20 h-20 bg-gray-100 rounded-xl flex items-center justify-center flex-shrink-0">
              <Building2 className="w-10 h-10 text-gray-400" />
            </div>
            <div className="flex-1">
              <h1 className="text-2xl font-bold text-gray-900">{company.name}</h1>
              {company.industry && <p className="text-primary-600 font-medium mt-1">{company.industry}</p>}
              <div className="flex flex-wrap gap-4 mt-3 text-sm text-gray-500">
                {company.location && <span className="flex items-center gap-1"><MapPin className="w-4 h-4" />{company.location}</span>}
                {company.website && <a href={company.website} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-primary-600 hover:underline"><Globe className="w-4 h-4" />Website</a>}
                {company.size && <span className="flex items-center gap-1"><Users className="w-4 h-4" />{company.size} employees</span>}
                {company.foundedYear && <span className="flex items-center gap-1"><Calendar className="w-4 h-4" />Founded {company.foundedYear}</span>}
              </div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-primary-600">{company._count?.jobs || 0}</div>
              <div className="text-sm text-gray-500">Open Jobs</div>
            </div>
          </div>
          {company.description && (
            <div className="mt-4 pt-4 border-t border-gray-100">
              <h3 className="font-semibold mb-2">About</h3>
              <p className="text-gray-600 text-sm leading-relaxed">{company.description}</p>
            </div>
          )}
        </div>

        <h2 className="text-xl font-bold mb-4">Open Positions</h2>
        {company.jobs?.length === 0 ? (
          <div className="text-center py-10 text-gray-400">No open positions at this time.</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {company.jobs?.map((job) => <JobCard key={job.id} job={job} />)}
          </div>
        )}
      </div>
      <Footer />
    </div>
  )
}
