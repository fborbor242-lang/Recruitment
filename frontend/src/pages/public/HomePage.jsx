import React, { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Search, MapPin, Briefcase, Users, Building2, TrendingUp, ArrowRight, CheckCircle } from 'lucide-react'
import Navbar from '../../components/Navbar'
import Footer from '../../components/Footer'
import JobCard from '../../components/JobCard'
import LoadingSpinner from '../../components/LoadingSpinner'
import api from '../../lib/axios'
import educationImage from '../../assets/category-education.jpg'
import marketingImage from '../../assets/category-marketing.jpg'
import financeImage from '../../assets/category-finance.jpg'
import healthcareImage from '../../assets/category-healthcare.jpg'
import designImage from '../../assets/category-design.jpg'
import salesImage from '../../assets/category-sales.jpg'
import technologyImage from '../../assets/category-technology.jpg'
import engineeringImage from '../../assets/category-engineering.jpg'
import borborSaahLogo from '../../assets/borbor-saah-logo.jpg'

const categoryImages = {
  education: educationImage,
  marketing: marketingImage,
  finance: financeImage,
  healthcare: healthcareImage,
  design: designImage,
  sales: salesImage,
  technology: technologyImage,
  engineering: engineeringImage,
}

export default function HomePage() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [institution, setInstitution] = useState('')
  const [location, setLocation] = useState('')
  const [category, setCategory] = useState('')
  const [stats, setStats] = useState(null)
  const [latestJobs, setLatestJobs] = useState([])
  const [featuredJobs, setFeaturedJobs] = useState([])
  const [categories, setCategories] = useState([])
  const [companies, setCompanies] = useState([])
  const [jobsByLocation, setJobsByLocation] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, jobsRes, featuredRes, catsRes, companiesRes, locationsRes] = await Promise.all([
          api.get('/stats'),
          api.get('/stats/latest-jobs'),
          api.get('/stats/featured-jobs'),
          api.get('/stats/popular-categories'),
          api.get('/stats/featured-companies'),
          api.get('/stats/jobs-by-location'),
        ])
        setStats(statsRes.data.data.stats)
        setLatestJobs(jobsRes.data.data.jobs)
        setFeaturedJobs(featuredRes.data.data.jobs)
        setCategories(catsRes.data.data.categories)
        setCompanies(companiesRes.data.data.companies)
        setJobsByLocation(locationsRes.data.data.locations)
      } catch (err) {
        console.error('Homepage data error:', err)
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  const handleSearch = (e) => {
    e.preventDefault()
    const params = new URLSearchParams()
    if (search) params.set('search', search)
    if (institution) params.set('institution', institution)
    if (location) params.set('location', location)
    if (category) params.set('category', category)
    navigate(`/jobs?${params.toString()}`)
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      {/* Hero */}
      <section className="bg-gradient-to-br from-primary-700 via-primary-600 to-primary-800 py-14 text-white sm:py-20">
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 sm:px-6 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-12 lg:px-8">
          <div className="flex justify-center lg:justify-start">
            <img
              src={borborSaahLogo}
              alt="Borbor Saah logo"
              className="h-40 w-40 rounded-full border-4 border-white/80 object-cover shadow-2xl ring-8 ring-white/10 sm:h-48 sm:w-48 lg:h-56 lg:w-56"
            />
          </div>

          <div className="text-center">
            <h1 className="mb-4 text-4xl font-bold leading-tight md:text-5xl">
              Discover Great <span className="text-primary-200">Job Opportunities</span>
            </h1>
            <p className="mx-auto mb-10 max-w-2xl text-lg text-primary-100">
              Connect with trusted institutions and start your career journey today.
            </p>

            {/* Search box */}
            <form onSubmit={handleSearch} className="mx-auto grid max-w-5xl grid-cols-1 gap-2 rounded-2xl bg-white p-3 shadow-xl sm:grid-cols-2 lg:grid-cols-5">
              <div className="flex items-center gap-2 px-3">
                <Search className="w-5 h-5 text-gray-400 flex-shrink-0" />
                <input
                  type="text"
                  placeholder="Job title or keyword"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full py-2 text-gray-800 outline-none text-sm"
                />
              </div>
              <div className="flex items-center gap-2 px-3">
                <Building2 className="w-5 h-5 text-gray-400 flex-shrink-0" />
                <input
                  type="text"
                  placeholder="Institution"
                  value={institution}
                  onChange={(e) => setInstitution(e.target.value)}
                  className="w-full py-2 text-gray-800 outline-none text-sm"
                />
              </div>
              <div className="flex items-center gap-2 px-3">
                <MapPin className="w-5 h-5 text-gray-400 flex-shrink-0" />
                <input
                  type="text"
                  placeholder="Location in Liberia"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full py-2 text-gray-800 outline-none text-sm"
                />
              </div>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 text-gray-600 text-sm rounded-lg outline-none"
                aria-label="Job category"
              >
                <option value="">All categories</option>
                {categories.map((item) => <option key={item.id} value={item.slug}>{item.name}</option>)}
              </select>
              <button type="submit" className="btn-primary px-5 py-2.5 rounded-xl whitespace-nowrap">
                Search Jobs
              </button>
            </form>

            {/* Stats */}
            {stats && (
              <div className="mx-auto mt-12 grid max-w-3xl grid-cols-2 gap-6 md:grid-cols-4">
                {[
                  { label: 'Live Jobs', value: stats.totalJobs.toLocaleString(), icon: Briefcase },
                  { label: 'Institutions', value: stats.totalCompanies.toLocaleString(), icon: Building2 },
                  { label: 'Job Seekers', value: stats.totalSeekers.toLocaleString(), icon: Users },
                  { label: 'Categories', value: stats.totalCategories, icon: TrendingUp },
                ].map(({ label, value, icon: Icon }) => (
                  <div key={label} className="text-center">
                    <div className="text-2xl font-bold text-white">{value}</div>
                    <div className="text-primary-200 text-sm">{label}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Popular Categories */}
      <section id="categories" className="scroll-mt-20 bg-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-end mb-8">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">Popular Categories</h2>
              <p className="text-gray-500 mt-1">Explore jobs in top industries</p>
            </div>
            <Link to="/jobs" className="text-primary-600 text-sm font-medium hover:underline flex items-center gap-1">
              View all <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          {loading ? (
            <div className="flex justify-center py-10"><LoadingSpinner /></div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {categories.map((cat) => (
                <Link
                  key={cat.id}
                  to={`/jobs?category=${cat.slug}`}
                  className="overflow-hidden border border-gray-100 rounded-xl hover:border-primary-300 hover:shadow-md transition-all group text-center"
                >
                  <div className="relative h-28 overflow-hidden bg-gray-100">
                    <img
                      src={categoryImages[cat.slug] || technologyImage}
                      alt={`${cat.name} industry`}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
                  </div>
                  <div className="p-4">
                    <h3 className="font-semibold text-gray-800 group-hover:text-primary-600 transition-colors">{cat.name}</h3>
                    <p className="text-sm text-gray-500 mt-1">{cat._count?.jobs || 0} jobs</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {jobsByLocation.length > 0 && (
        <section className="py-14 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="text-2xl font-bold text-gray-900">Jobs by Location</h2>
            <p className="text-gray-600 mt-1 mb-6">Explore current vacancies across Liberia.</p>
            <div className="flex flex-wrap gap-3">
              {jobsByLocation.map(({ location: jobLocation, jobs }) => (
                <Link
                  key={jobLocation}
                  to={`/jobs?location=${encodeURIComponent(jobLocation)}`}
                  className="inline-flex items-center gap-2 rounded-full border border-primary-100 bg-primary-50 px-4 py-2 text-sm text-primary-800 hover:border-primary-300 hover:bg-primary-100 transition-colors"
                >
                  <MapPin className="w-4 h-4" aria-hidden="true" />
                  <span>{jobLocation}</span>
                  <span className="text-primary-600">{jobs}</span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Latest Jobs */}
      {featuredJobs.length > 0 && (
        <section className="py-16 bg-primary-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="text-2xl font-bold text-gray-900">Featured Vacancies</h2>
            <p className="mb-8 mt-1 text-gray-600">Highlighted opportunities from verified institutions.</p>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {featuredJobs.map((job) => <JobCard key={job.id} job={job} />)}
            </div>
          </div>
        </section>
      )}

      {/* Latest Jobs */}
      <section className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-end mb-8">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">Latest Job Openings</h2>
              <p className="text-gray-500 mt-1">Fresh opportunities posted recently</p>
            </div>
            <Link to="/jobs" className="text-primary-600 text-sm font-medium hover:underline flex items-center gap-1">
              View all <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          {loading ? (
            <div className="flex justify-center py-10"><LoadingSpinner /></div>
          ) : latestJobs.length === 0 ? (
            <div className="text-center py-10 text-gray-400">No jobs posted yet.</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {latestJobs.map((job) => <JobCard key={job.id} job={job} />)}
            </div>
          )}
        </div>
      </section>

      {/* Featured Companies */}
      {companies.length > 0 && (
        <section className="py-16 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Featured Institutions</h2>
            <p className="text-gray-500 mb-8">Top employers actively hiring</p>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              {companies.map((company) => (
                <Link
                  key={company.id}
                  to={`/companies/${company.id}`}
                  className="p-4 border border-gray-100 rounded-xl hover:shadow-md transition-all text-center"
                >
                  <div className="w-12 h-12 mx-auto bg-gray-100 rounded-lg flex items-center justify-center mb-2">
                    <Building2 className="w-6 h-6 text-gray-400" />
                  </div>
                  <p className="text-sm font-medium text-gray-800 line-clamp-1">{company.name}</p>
                  <p className="text-xs text-gray-500">{company._count?.jobs || 0} jobs</p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="py-16 bg-primary-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">Career Resources</h2>
              <p className="text-gray-600 mt-1">Prepare strong applications and search safely.</p>
            </div>
            <Link to="/career-resources" className="text-primary-700 text-sm font-semibold hover:underline inline-flex items-center gap-1">
              View guidance <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              ['Prepare your CV', 'Organize your experience and make your strengths easy to see.'],
              ['Apply thoughtfully', 'Match your application to the vacancy and follow its instructions.'],
              ['Search safely', 'Protect your personal information and be cautious of requests for payment.'],
            ].map(([title, description]) => (
              <Link key={title} to="/career-resources" className="bg-white border border-primary-100 rounded-xl p-5 hover:shadow-sm transition-shadow">
                <h3 className="font-semibold text-gray-900">{title}</h3>
                <p className="text-sm text-gray-600 mt-2">{description}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-primary-700 py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center text-white">
          <h2 className="text-3xl font-bold mb-4">Ready to Get Started?</h2>
          <p className="text-primary-100 mb-8 text-lg">Find your next opportunity or recruit talent for your institution.</p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/register" className="bg-white text-primary-700 font-semibold px-8 py-3 rounded-xl hover:bg-primary-50 transition-colors">
              Find a Job
            </Link>
            <Link to="/register?role=EMPLOYER" className="border-2 border-white text-white font-semibold px-8 py-3 rounded-xl hover:bg-primary-700 transition-colors">
              Post a Job
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  )
}
