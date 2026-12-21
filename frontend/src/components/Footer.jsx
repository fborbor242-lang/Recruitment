import React from 'react'
import { Link } from 'react-router-dom'
import { Briefcase, Mail, Phone, MessageCircle } from 'lucide-react'

export default function Footer() {
  return (
    <footer className="bg-gray-900 text-gray-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="col-span-1 md:col-span-2">
            <Link to="/" className="mb-4 inline-flex items-center gap-2 text-xl font-bold text-white transition-colors hover:text-primary-300">
              <Briefcase className="w-6 h-6 text-primary-400" />
              <span>Liberia Job Portal</span>
            </Link>
            <p className="mb-4 max-w-md text-sm leading-relaxed text-gray-400">
              Connecting job seekers with trusted institutions across Liberia.
            </p>
            <Link to="/contact" className="inline-flex items-center rounded-lg border border-gray-700 px-3 py-2 text-sm font-medium text-gray-200 transition-colors hover:border-primary-500 hover:text-primary-300">
              Get in touch
            </Link>
          </div>

          {/* Quick links */}
          <div>
            <h3 className="text-white font-semibold mb-4">Quick Links</h3>
            <ul className="space-y-2 text-sm">
              {[['/', 'Home'], ['/jobs', 'Find Jobs'], ['/companies', 'Institutions'], ['/#categories', 'Categories'], ['/career-resources', 'Career Resources'], ['/about', 'About Us'], ['/contact', 'Contact']].map(([to, label]) => (
                <li key={to}>
                  <Link to={to} className="hover:text-primary-400 transition-colors">{label}</Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="text-white font-semibold mb-4">Contact</h3>
            <ul className="space-y-3 text-sm">
              <li className="flex items-center gap-2"><Mail className="w-4 h-4 flex-shrink-0 text-primary-400" /><a href="mailto:fborbor242@gmail.com" className="transition-colors hover:text-primary-300">fborbor242@gmail.com</a></li>
              <li className="flex items-center gap-2"><Phone className="w-4 h-4 flex-shrink-0 text-primary-400" /><a href="tel:+231886111007" className="transition-colors hover:text-primary-300">+231 886 111 007</a></li>
              <li className="flex items-center gap-2"><MessageCircle className="w-4 h-4 flex-shrink-0 text-primary-400" /><a href="https://wa.me/231886111007" target="_blank" rel="noreferrer" className="transition-colors hover:text-primary-300">Chat on WhatsApp</a></li>
            </ul>
          </div>
        </div>
      </div>
      <div className="border-t border-gray-800 py-4 text-center text-sm text-gray-500">
        © {new Date().getFullYear()} Liberia Job Portal. All rights reserved.
      </div>
    </footer>
  )
}
