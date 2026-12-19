import React from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BriefcaseBusiness, FileText, ShieldCheck } from 'lucide-react'
import Navbar from '../../components/Navbar'
import Footer from '../../components/Footer'

const resources = [
  {
    icon: FileText,
    title: 'Prepare a clear CV',
    description: 'Make your experience easy for employers to understand.',
    tips: [
      'Put your name and current contact information at the top.',
      'List relevant work experience and education in reverse chronological order.',
      'Use concise bullet points to describe your responsibilities and achievements.',
      'Save a readable PDF and check it before uploading.',
    ],
  },
  {
    icon: BriefcaseBusiness,
    title: 'Apply with care',
    description: 'Submit complete, accurate applications for roles that fit your goals.',
    tips: [
      'Read the vacancy requirements and application instructions carefully.',
      'Tailor your CV and cover letter to the role.',
      'Check that your contact details and attached documents are correct.',
      'Keep a record of the vacancies you apply for and their deadlines.',
    ],
  },
  {
    icon: ShieldCheck,
    title: 'Stay safe while job searching',
    description: 'Protect your personal information throughout the recruitment process.',
    tips: [
      'Review the institution and its official contact information.',
      'Be cautious if someone asks you to pay to apply or promises guaranteed work.',
      'Do not share passwords, banking details, or identity documents unnecessarily.',
      'Use the platform to track application updates and interview invitations.',
    ],
  },
]

export default function CareerResourcesPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <header className="bg-primary-800 text-white py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-primary-200 font-medium mb-2">Career Resources</p>
          <h1 className="text-3xl sm:text-4xl font-bold">Move forward with confidence</h1>
          <p className="text-primary-100 mt-3 max-w-2xl">
            Practical guidance to help you prepare applications, search for opportunities, and protect yourself while job hunting.
          </p>
        </div>
      </header>

      <main className="flex-1 bg-gray-50 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid gap-6 md:grid-cols-3">
          {resources.map(({ icon: Icon, title, description, tips }) => (
            <article key={title} className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
              <div className="w-11 h-11 rounded-xl bg-primary-50 text-primary-700 flex items-center justify-center mb-4">
                <Icon className="w-5 h-5" aria-hidden="true" />
              </div>
              <h2 className="text-lg font-bold text-gray-900">{title}</h2>
              <p className="text-sm text-gray-600 mt-2">{description}</p>
              <ul className="mt-5 space-y-3">
                {tips.map((tip) => (
                  <li key={tip} className="flex gap-2 text-sm text-gray-700">
                    <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-primary-500 flex-shrink-0" />
                    {tip}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
        <div className="text-center mt-10">
          <Link to="/jobs" className="btn-primary inline-flex items-center gap-2">
            Explore vacancies <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  )
}
