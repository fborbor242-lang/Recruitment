import React from 'react'
import { Link } from 'react-router-dom'
import { MapPin, Clock, DollarSign, Briefcase, Building2, Star } from 'lucide-react'
import api from '../lib/axios'

const jobTypeColors = {
  FULL_TIME: 'bg-green-100 text-green-700',
  PART_TIME: 'bg-yellow-100 text-yellow-700',
  CONTRACT: 'bg-orange-100 text-orange-700',
  INTERNSHIP: 'bg-purple-100 text-purple-700',
  REMOTE: 'bg-blue-100 text-blue-700',
  FREELANCE: 'bg-pink-100 text-pink-700',
}

export default function JobCard({ job }) {
  const logo = job.company?.logoUrl?.startsWith('/api/')
    ? new URL(job.company.logoUrl, api.defaults.baseURL).toString()
    : job.company?.logoUrl
  const salary = job.salaryMin || job.salaryMax
    ? `${job.currency} ${job.salaryMin ? job.salaryMin.toLocaleString() : '?'} – ${job.salaryMax ? job.salaryMax.toLocaleString() : '?'}`
    : null

  return (
    <Link to={`/jobs/${job.id}`} className="card hover:shadow-md hover:border-primary-200 transition-all duration-200 flex flex-col gap-3 group">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center flex-shrink-0">
            {logo ? (
              <img src={logo} alt={job.company.name} className="w-10 h-10 object-contain" />
            ) : (
              <Building2 className="w-6 h-6 text-gray-400" />
            )}
          </div>
          <div>
            <h3 className="font-semibold text-gray-900 group-hover:text-primary-600 transition-colors line-clamp-1">{job.title}</h3>
            <p className="text-sm text-gray-500">{job.company?.name}</p>
          </div>
        </div>
        <div className="flex flex-shrink-0 flex-col items-end gap-1">
          {job.isFeatured && (
            <span className="inline-flex items-center gap-1 rounded-full bg-cyan-50 px-2 py-1 text-[10px] font-semibold text-cyan-800">
              <Star className="h-3 w-3 fill-current" aria-hidden="true" /> Featured
            </span>
          )}
          <span className={`badge ${jobTypeColors[job.jobType] || 'bg-gray-100 text-gray-700'}`}>
            {job.jobType?.replace('_', ' ')}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap gap-3 text-sm text-gray-500">
        <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> {job.location}</span>
        {salary && <span className="flex items-center gap-1"><DollarSign className="w-3.5 h-3.5" /> {salary}</span>}
        {job.category && <span className="flex items-center gap-1"><Briefcase className="w-3.5 h-3.5" /> {job.category.name}</span>}
      </div>

      <div className="flex items-center justify-between pt-1 border-t border-gray-50">
        <span className="text-xs text-gray-400 flex items-center gap-1">
          <Clock className="w-3.5 h-3.5" />
          {new Date(job.createdAt).toLocaleDateString()}
        </span>
        {job._count?.applications !== undefined && (
          <span className="text-xs text-gray-400">{job._count.applications} applicants</span>
        )}
      </div>
    </Link>
  )
}
