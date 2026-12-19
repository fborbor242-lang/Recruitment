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
  const [location, setLocation] = useState('')
  const [stats, setStats] = useState(null)
  const [latestJobs, setLatestJobs] = useState([])
  const [categories, setCategories] = useState([])
  const [companies, setCompanies] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, jobsRes, catsRes, companiesRes] = await Promise.all([
          api.get('/stats'),
          api.get('/stats/latest-jobs'),
          api.get('/stats/popular-categories'),
          api.get('/stats/featured-companies'),
        ])
        setStats(statsRes.data.data.stats)
        setLatestJobs(jobsRes.data.data.jobs)
        setCategories(catsRes.data.data.categories)
        setCompanies(companiesRes.data.data.companies)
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
    if (location) params.set('location', location)
    navigate(`/jobs?${params.toString()}`)
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      {/* Hero */}
      <section className="bg-gradient-to-br from-primary-700 via-primary-600 to-primary-800 text-white py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl md:text-5xl font-bold mb-4 leading-tight">
            Find Your <span className="text-primary-200">Dream Job</span>
          </h1>
          <p className="text-primary-100 text-lg mb-10 max-w-2xl mx-auto">
            Connect with top employers. Browse thousands of job opportunities tailored for you.
          </p>

          {/* Search box */}
          <form onSubmit={handleSearch} className="bg-white rounded-2xl shadow-xl p-2 max-w-3xl mx-auto flex flex-col sm:flex-row gap-2">
            <div className="flex-1 flex items-center gap-2 px-4">
              <Search className="w-5 h-5 text-gray-400 flex-shrink-0" />
              <input
                type="text"
                placeholder="Job title, keywords..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full py-2 text-gray-800 outline-none text-sm"
              />
            </div>
            <div className="flex items-center gap-2 px-4 border-l border-gray-200">
              <MapPin className="w-5 h-5 text-gray-400 flex-shrink-0" />
              <input
                type="text"
                placeholder="Location..."
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full py-2 text-gray-800 outline-none text-sm"
              />
            </div>
            <button type="submit" className="btn-primary px-6 py-2.5 rounded-xl whitespace-nowrap">
              Search Jobs
            </button>
          </form>

          {/* Stats */}
          {stats && (
            <div className="mt-12 grid grid-cols-2 md:grid-cols-4 gap-6 max-w-3xl mx-auto">
              {[
                { label: 'Live Jobs', value: stats.totalJobs.toLocaleString(), icon: Briefcase },
                { label: 'Companies', value: stats.totalCompanies.toLocaleString(), icon: Building2 },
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
      </section>

      {/* Popular Categories */}
      <section className="py-16 bg-white">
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
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Featured Companies</h2>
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

      {/* CTA */}
      <section className="bg-primary-600 py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center text-white">
          <h2 className="text-3xl font-bold mb-4">Ready to Get Started?</h2>
          <p className="text-primary-100 mb-8 text-lg">Join thousands of professionals and companies on JobConnect.</p>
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
