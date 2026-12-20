import React from 'react'
import { Link } from 'react-router-dom'
import { MapPin, Clock, DollarSign, Briefcase, Building2, Star, Users, BadgeCheck } from 'lucide-react'
import api from '../lib/axios'

const jobTypeColors = {
  FULL_TIME: 'bg-emerald-50 text-emerald-700',
  PART_TIME: 'bg-amber-50 text-amber-700',
  CONTRACT: 'bg-orange-50 text-orange-700',
  INTERNSHIP: 'bg-violet-50 text-violet-700',
  REMOTE: 'bg-blue-50 text-blue-700',
  FREELANCE: 'bg-rose-50 text-rose-700',
}

export default function JobCard({ job }) {
  const logo = job.company?.logoUrl?.startsWith('/api/')
    ? new URL(job.company.logoUrl, api.defaults.baseURL).toString()
    : job.company?.logoUrl
  const salary = job.salaryMin || job.salaryMax
    ? `${job.currency} ${job.salaryMin ? job.salaryMin.toLocaleString() : '?'} – ${job.salaryMax ? job.salaryMax.toLocaleString() : '?'}`
    : null
  const applicants = job._count?.applications
  const postedDate = new Date(job.createdAt).toLocaleDateString(undefined, { timeZone: 'UTC' })

  return (
    <Link to={`/jobs/${job.id}`} className="group flex h-full flex-col rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-primary-200 hover:shadow-lg">
      <div className="flex items-start gap-3">
        <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-2xl bg-gray-50">
            {logo ? (
                <img src={logo} alt={`${job.company?.name || 'Company'} logo`} className="h-11 w-11 rounded-xl object-contain" />
            ) : (
                <Building2 className="h-7 w-7 text-gray-400" />
            )}
        </div>
        <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <h3 className="line-clamp-2 text-base font-bold leading-6 text-gray-900 transition-colors group-hover:text-primary-700 sm:text-lg">{job.title}</h3>
              {job.jobType && (
                <span className={`flex-shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide sm:text-xs ${jobTypeColors[job.jobType] || 'bg-gray-100 text-gray-700'}`}>
                  {job.jobType.replace('_', ' ')}
                </span>
              )}
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
              <p className="truncate text-sm font-medium text-gray-600">{job.company?.name}</p>
              {job.company?.isVerified && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-green-700">
                  <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" /> Verified
                </span>
              )}
              {job.isFeatured && (
                <span className="inline-flex items-center gap-1 rounded-full bg-cyan-50 px-2 py-0.5 text-[10px] font-semibold text-cyan-800">
                  <Star className="h-3 w-3 fill-current" aria-hidden="true" /> Featured
                </span>
              )}
            </div>
        </div>
      </div>

      <div className="mt-5 space-y-3">
        <span className="flex min-w-0 items-center gap-2 text-sm text-gray-600">
            <MapPin className="h-4 w-4 flex-shrink-0 text-primary-700" aria-hidden="true" />
            <span className="truncate">{job.location}</span>
        </span>
        {(salary || job.category) && (
            <div className="flex flex-wrap gap-2">
              {salary && (
                <span className="inline-flex items-center gap-1.5 rounded-xl bg-gray-50 px-2.5 py-2 text-xs font-semibold text-gray-800">
                  <DollarSign className="h-4 w-4 flex-shrink-0 text-primary-700" aria-hidden="true" />
                  <span className="whitespace-nowrap">{salary}</span>
                </span>
              )}
              {job.category && (
                <span className="inline-flex min-w-0 items-center gap-1.5 rounded-xl bg-gray-50 px-2.5 py-2 text-xs text-gray-600">
                  <Briefcase className="h-4 w-4 flex-shrink-0 text-primary-700" aria-hidden="true" />
                  <span className="truncate" title={job.category.name}>{job.category.name}</span>
                </span>
              )}
            </div>
        )}
      </div>

      <div className="mt-auto flex items-center justify-between gap-3 border-t border-gray-100 pt-4">
        <span className="flex items-center gap-1.5 text-xs text-gray-500">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            {postedDate}
        </span>
        {applicants !== undefined && (
            <span className="flex items-center gap-1.5 text-xs text-gray-500">
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              {applicants} {applicants === 1 ? 'applicant' : 'applicants'}
            </span>
        )}
      </div>
    </Link>
  )
}
