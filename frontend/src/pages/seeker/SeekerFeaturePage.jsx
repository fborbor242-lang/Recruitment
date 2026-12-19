import React from 'react'
import { useLocation } from 'react-router-dom'
import { Info } from 'lucide-react'
import DashboardLayout from '../../components/DashboardLayout'
import { seekerNav } from './seekerNav'

const sections = {
  '/seeker/education': {
    title: 'Education',
    description: 'Education records are not yet available in the current portal.',
  },
  '/seeker/experience': {
    title: 'Work Experience',
    description: 'Work history records are not yet available in the current portal.',
  },
  '/seeker/skills-certifications': {
    title: 'Skills & Certifications',
    description: 'Certification records are not yet available in the current portal.',
  },
  '/seeker/application-tracking': {
    title: 'Application Tracking',
    description: 'Application status history is not yet available. Current application statuses are shown under My Applications.',
  },
  '/seeker/interviews': {
    title: 'Interviews',
    description: 'Interview scheduling is not yet available in the current portal.',
  },
  '/seeker/messages': {
    title: 'Messages',
    description: 'Recruitment messaging is not yet available in the current portal.',
  },
  '/seeker/notifications': {
    title: 'Notifications',
    description: 'A notification center is not yet available in the current portal.',
  },
  '/seeker/job-alerts': {
    title: 'Job Alerts',
    description: 'Saved job searches and job alert delivery are not yet available in the current portal.',
  },
}

export default function SeekerFeaturePage() {
  const { pathname } = useLocation()
  const section = sections[pathname] || { title: 'Job Seeker', description: 'This section is not available.' }

  return (
    <DashboardLayout navItems={seekerNav} title={section.title}>
      <div className="card flex items-start gap-3">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-primary-600" aria-hidden="true" />
        <p className="text-sm text-gray-600">{section.description}</p>
      </div>
    </DashboardLayout>
  )
}
