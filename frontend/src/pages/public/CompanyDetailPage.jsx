import React, { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { Building2, MapPin, Globe, Users, Calendar, Briefcase, ArrowLeft, ExternalLink, BadgeCheck, ShieldAlert } from 'lucide-react'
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

  const logo = company.logoUrl?.startsWith('/api/')
    ? new URL(company.logoUrl, api.defaults.baseURL).toString()
    : company.logoUrl
  const openJobCount = company._count?.jobs ?? company.jobs?.length ?? 0
  const companyDetails = [
    { label: 'Location', value: company.location, icon: MapPin },
    { label: 'Team size', value: company.size ? `${company.size} employees` : null, icon: Users },
    { label: 'Founded', value: company.foundedYear ? `Founded ${company.foundedYear}` : null, icon: Calendar },
  ].filter((detail) => detail.value)

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <Link to="/companies" className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-gray-500 transition-colors hover:text-primary-600">
          <ArrowLeft className="h-4 w-4" /> Back to companies
        </Link>

        <section className="mb-8 overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-sm">
          <div className="h-1.5 bg-gradient-to-r from-primary-700 via-primary-500 to-cyan-400" />
          <div className="p-5 sm:p-8">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
              <div className="flex h-20 w-20 flex-shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-primary-50 text-primary-700 ring-1 ring-primary-100">
                {logo ? (
                  <img src={logo} alt={`${company.name} logo`} className="h-full w-full object-contain p-2" />
                ) : (
                  <Building2 className="h-10 w-10" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-primary-700">Institution profile</p>
                <div className="flex flex-wrap items-center gap-3">
                  <h1 className="text-3xl font-bold leading-tight text-gray-900 sm:text-4xl">{company.name}</h1>
                  {company.isVerified ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">
                      <BadgeCheck className="h-4 w-4" aria-hidden="true" /> Verified institution
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
                      <ShieldAlert className="h-4 w-4" aria-hidden="true" /> Verification pending
                    </span>
                  )}
                </div>
                {company.industry && (
                  <span className="mt-3 inline-flex rounded-full bg-primary-50 px-3 py-1 text-sm font-medium text-primary-800">
                    {company.industry}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-3 rounded-2xl bg-primary-50 px-5 py-4 sm:min-w-40">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-primary-700 shadow-sm">
                  <Briefcase className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-2xl font-bold leading-none text-primary-800">{openJobCount}</p>
                  <p className="mt-1 text-xs font-medium text-primary-700">Open {openJobCount === 1 ? 'position' : 'positions'}</p>
                </div>
              </div>
            </div>

            <div className="mt-7 grid gap-3 border-t border-gray-100 pt-6 sm:grid-cols-2 xl:grid-cols-4">
              {companyDetails.map(({ label, value, icon: Icon }) => (
                <div key={label} className="flex min-w-0 items-center gap-3 rounded-2xl bg-gray-50 p-3.5">
                  <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-white text-primary-700 shadow-sm">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-gray-500">{label}</p>
                    <p className="truncate text-sm font-semibold text-gray-800" title={value}>{value}</p>
                  </div>
                </div>
              ))}
              {company.website && (
                <a
                  href={company.website}
                  target="_blank"
                  rel="noreferrer"
                  className="flex min-w-0 items-center gap-3 rounded-2xl bg-gray-50 p-3.5 transition-colors hover:bg-primary-50"
                >
                  <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-white text-primary-700 shadow-sm">
                    <Globe className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-medium text-gray-500">Website</span>
                    <span className="block text-sm font-semibold text-primary-700">Visit institution</span>
                  </span>
                  <ExternalLink className="h-4 w-4 flex-shrink-0 text-primary-700" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        </section>

        {company.description && (
          <section className="mb-8 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8">
            <div className="mb-4 flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-50 text-primary-700">
                <Building2 className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-lg font-bold text-gray-900">About {company.name}</h2>
                <p className="text-sm text-gray-500">Learn more about this institution</p>
              </div>
            </div>
            <p className="whitespace-pre-line text-[15px] leading-7 text-gray-600">{company.description}</p>
          </section>
        )}

        <section>
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="mb-1 text-xs font-bold uppercase tracking-[0.16em] text-primary-700">Career opportunities</p>
              <h2 className="text-2xl font-bold text-gray-900">Open positions</h2>
            </div>
            <span className="rounded-full bg-gray-100 px-3 py-1 text-sm font-semibold text-gray-600">
              {openJobCount} {openJobCount === 1 ? 'opening' : 'openings'}
            </span>
          </div>
          {!company.jobs?.length ? (
            <div className="rounded-2xl border border-dashed border-gray-200 bg-white px-6 py-12 text-center">
              <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 text-gray-500">
                <Briefcase className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="font-semibold text-gray-800">No open positions right now</h3>
              <p className="mt-1 text-sm text-gray-500">Check back later for new opportunities.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {company.jobs.map((job) => <JobCard key={job.id} job={job} />)}
            </div>
          )}
        </section>
      </main>
      <Footer />
    </div>
  )
}
