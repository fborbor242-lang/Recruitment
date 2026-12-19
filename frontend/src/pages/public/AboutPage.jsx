import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Target, Users, Award, TrendingUp } from 'lucide-react'
import Navbar from '../../components/Navbar'
import Footer from '../../components/Footer'
import api from '../../lib/axios'

export default function AboutPage() {
  const [stats, setStats] = useState(null)

  useEffect(() => {
    api.get('/stats')
      .then((response) => setStats(response.data.data.stats))
      .catch((error) => console.error('About page stats error:', error))
  }, [])

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <div className="bg-primary-700 text-white py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center">
          <h1 className="text-4xl font-bold mb-4">About Liberia Job Portal</h1>
          <p className="text-primary-100 text-lg">Connecting people in Liberia with trusted employers and meaningful work.</p>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-16 flex-1">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 mb-16">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Our Mission</h2>
            <p className="text-gray-600 leading-relaxed mb-4">
              Liberia Job Portal helps job seekers discover opportunities and helps institutions connect with qualified local talent.
            </p>
            <p className="text-gray-600 leading-relaxed">
              Search vacancies, apply online, and follow your application progress in one place.
            </p>
          </div>
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Why Choose Us?</h2>
            <ul className="space-y-3 text-gray-600">
              {['Thousands of verified job listings', 'Direct connection with employers', 'Secure CV uploads and management', 'Real-time application tracking', 'Free to use for job seekers'].map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-primary-500 rounded-full flex-shrink-0" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-16">
            {[
              { icon: Users, label: 'Job Seekers', value: stats.totalSeekers },
              { icon: Target, label: 'Approved Vacancies', value: stats.totalJobs },
              { icon: Award, label: 'Institutions', value: stats.totalCompanies },
              { icon: TrendingUp, label: 'Categories', value: stats.totalCategories },
            ].map(({ icon: Icon, label, value }) => (
              <div key={label} className="card text-center">
                <Icon className="w-8 h-8 text-primary-600 mx-auto mb-2" />
                <div className="text-2xl font-bold text-gray-900">{value.toLocaleString()}</div>
                <div className="text-sm text-gray-500">{label}</div>
              </div>
            ))}
          </div>
        )}

        <div className="text-center bg-primary-50 rounded-2xl p-10">
          <h2 className="text-2xl font-bold mb-4">Ready to Get Started?</h2>
          <p className="text-gray-600 mb-6">Discover opportunities or connect your institution with local talent.</p>
          <div className="flex gap-4 justify-center">
            <Link to="/register" className="btn-primary px-8 py-3">Create Account</Link>
            <Link to="/jobs" className="btn-secondary px-8 py-3">Browse Jobs</Link>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  )
}
