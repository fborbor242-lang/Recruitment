import React from 'react'
import { Link } from 'react-router-dom'
import { Target, Users, Award, TrendingUp } from 'lucide-react'
import Navbar from '../../components/Navbar'
import Footer from '../../components/Footer'

export default function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <div className="bg-primary-700 text-white py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center">
          <h1 className="text-4xl font-bold mb-4">About JobConnect</h1>
          <p className="text-primary-100 text-lg">Bridging the gap between talent and opportunity since 2020.</p>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-16 flex-1">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 mb-16">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Our Mission</h2>
            <p className="text-gray-600 leading-relaxed mb-4">
              JobConnect is built to simplify the hiring process for employers and job seekers alike. We believe everyone deserves access to meaningful work, and every company deserves to find the right talent.
            </p>
            <p className="text-gray-600 leading-relaxed">
              Our platform provides tools to search, apply, and manage job opportunities with transparency and ease.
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

        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-16">
          {[{ icon: Users, label: 'Job Seekers', value: '10,000+' }, { icon: Target, label: 'Jobs Posted', value: '5,000+' }, { icon: Award, label: 'Companies', value: '500+' }, { icon: TrendingUp, label: 'Placements', value: '2,000+' }].map(({ icon: Icon, label, value }) => (
            <div key={label} className="card text-center">
              <Icon className="w-8 h-8 text-primary-600 mx-auto mb-2" />
              <div className="text-2xl font-bold text-gray-900">{value}</div>
              <div className="text-sm text-gray-500">{label}</div>
            </div>
          ))}
        </div>

        <div className="text-center bg-primary-50 rounded-2xl p-10">
          <h2 className="text-2xl font-bold mb-4">Ready to Get Started?</h2>
          <p className="text-gray-600 mb-6">Join our growing community of professionals and employers.</p>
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
