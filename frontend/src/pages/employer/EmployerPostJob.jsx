import React, { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Eye, FileText } from 'lucide-react'
import DashboardLayout from '../../components/DashboardLayout'
import LoadingSpinner from '../../components/LoadingSpinner'
import api from '../../lib/axios'
import { employerNav } from './employerNav'

const JOB_TYPES = ['FULL_TIME', 'PART_TIME', 'CONTRACT', 'TEMPORARY', 'INTERNSHIP', 'APPRENTICESHIP', 'VOLUNTEER', 'REMOTE', 'FREELANCE']
const emptyForm = {
  title: '', description: '', requirements: '', responsibilities: '', benefits: '',
  educationRequirements: '', experienceRequirements: '', skills: '', requiredDocuments: '',
  applicationInstructions: '', location: '', jobType: 'FULL_TIME', positionCount: 1,
  salaryMin: '', salaryMax: '', currency: 'LRD', deadline: '', categoryId: '', isRemote: false,
}

export default function EmployerPostJob() {
  const navigate = useNavigate()
  const { jobId } = useParams()
  const editing = Boolean(jobId)
  const [categories, setCategories] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [questionsText, setQuestionsText] = useState('')
  const [questionsRequired, setQuestionsRequired] = useState(false)
  const [loading, setLoading] = useState(editing)
  const [saving, setSaving] = useState('')
  const [error, setError] = useState('')
  const [preview, setPreview] = useState(false)

  useEffect(() => {
    let active = true
    Promise.all([
      api.get('/categories'),
      editing ? api.get(`/jobs/employer/${jobId}`) : Promise.resolve(null),
    ]).then(([categoryResponse, jobResponse]) => {
      if (!active) return
      setCategories(categoryResponse.data.data.categories)
      if (jobResponse) {
        const job = jobResponse.data.data.job
        setForm({
          ...emptyForm,
          ...job,
          deadline: job.deadline ? new Date(job.deadline).toISOString().slice(0, 10) : '',
          salaryMin: job.salaryMin ?? '',
          salaryMax: job.salaryMax ?? '',
        })
        setQuestionsText((job.screeningQuestions || []).map((question) => question.text).join('\n'))
        setQuestionsRequired(Boolean(job.screeningQuestions?.some((question) => question.required)))
      }
    }).catch((err) => setError(err.response?.data?.message || 'Failed to load vacancy form.'))
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [editing, jobId])

  const save = async (status) => {
    if (!form.categoryId) { setError('Please select a category.'); return }
    const questions = questionsText.split('\n').map((text) => text.trim()).filter(Boolean)
    if (questions.length > 10) { setError('Add no more than 10 screening questions.'); return }
    setSaving(status)
    setError('')
    const payload = {
      ...form,
      positionCount: Number(form.positionCount),
      screeningQuestions: questions.map((text, index) => ({ id: `question-${index + 1}`, text, required: questionsRequired })),
      status,
    }
    try {
      if (editing) await api.put(`/jobs/${jobId}`, payload)
      else await api.post('/jobs', payload)
      navigate('/employer/jobs')
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save vacancy.')
    } finally {
      setSaving('')
    }
  }

  const field = (label, key, props = {}) => (
    <label className="block text-sm font-medium text-gray-700">
      {label}
      <input {...props} value={form[key]} onChange={(event) => setForm((current) => ({ ...current, [key]: props.type === 'checkbox' ? event.target.checked : event.target.value }))} className={props.type === 'checkbox' ? 'ml-2 rounded text-primary-600' : 'input-field mt-1'} />
    </label>
  )

  if (loading) return <DashboardLayout navItems={employerNav} title={editing ? 'Edit Vacancy' : 'Post a Vacancy'}><div className="flex justify-center py-20"><LoadingSpinner /></div></DashboardLayout>

  return (
    <DashboardLayout navItems={employerNav} title={editing ? 'Edit Vacancy' : 'Post a Vacancy'}>
      {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {!categories.length && <div className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">No active job categories are configured. Contact the platform administrator.</div>}
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <form className="card space-y-5" onSubmit={(event) => event.preventDefault()}>
          <div className="grid gap-4 md:grid-cols-2">
            {field('Vacancy title *', 'title', { required: true, maxLength: 200, placeholder: 'e.g. Senior Accountant' })}
            <label className="block text-sm font-medium text-gray-700">Category *
              <select required value={form.categoryId} onChange={(event) => setForm((current) => ({ ...current, categoryId: event.target.value }))} className="input-field mt-1">
                <option value="">Select category</option>
                {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
              </select>
            </label>
            <label className="block text-sm font-medium text-gray-700">Employment type
              <select value={form.jobType} onChange={(event) => setForm((current) => ({ ...current, jobType: event.target.value }))} className="input-field mt-1">
                {JOB_TYPES.map((type) => <option key={type} value={type}>{type.replaceAll('_', ' ')}</option>)}
              </select>
            </label>
            {field('Work location *', 'location', { required: true, maxLength: 200, placeholder: 'City, County' })}
            {field('Number of positions', 'positionCount', { type: 'number', min: 1, max: 10000, required: true })}
            {field('Application deadline', 'deadline', { type: 'date', min: new Date().toISOString().slice(0, 10) })}
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            {field('Minimum salary', 'salaryMin', { type: 'number', min: 0, step: '0.01' })}
            {field('Maximum salary', 'salaryMax', { type: 'number', min: 0, step: '0.01' })}
            <label className="block text-sm font-medium text-gray-700">Currency
              <select value={form.currency} onChange={(event) => setForm((current) => ({ ...current, currency: event.target.value }))} className="input-field mt-1">
                {['LRD', 'USD', 'EUR', 'GBP', 'CAD'].map((currency) => <option key={currency}>{currency}</option>)}
              </select>
            </label>
          </div>

          {[
            ['Description *', 'description', 6, true],
            ['Responsibilities', 'responsibilities', 4],
            ['Requirements', 'requirements', 4],
            ['Education requirements', 'educationRequirements', 3],
            ['Experience requirements', 'experienceRequirements', 3],
            ['Skills', 'skills', 2],
            ['Benefits', 'benefits', 3],
            ['Required application documents', 'requiredDocuments', 2],
            ['Application instructions', 'applicationInstructions', 3],
          ].map(([label, key, rows, required]) => (
            <label key={key} className="block text-sm font-medium text-gray-700">
              {label}
              <textarea required={required} rows={rows} maxLength={10000} value={form[key]} onChange={(event) => setForm((current) => ({ ...current, [key]: event.target.value }))} className="input-field mt-1" />
            </label>
          ))}

          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input type="checkbox" checked={form.isRemote} onChange={(event) => setForm((current) => ({ ...current, isRemote: event.target.checked }))} className="rounded text-primary-600" />
            Remote position
          </label>

          <div>
            <label className="block text-sm font-medium text-gray-700">Screening questions (one question per line, up to 10)
              <textarea rows={4} maxLength={5000} value={questionsText} onChange={(event) => setQuestionsText(event.target.value)} className="input-field mt-1" placeholder="How many years of relevant experience do you have?" />
            </label>
            {!!questionsText.trim() && <label className="mt-2 flex items-center gap-2 text-sm text-gray-600"><input type="checkbox" checked={questionsRequired} onChange={(event) => setQuestionsRequired(event.target.checked)} /> Require answers to all questions</label>}
          </div>

          <div className="flex flex-wrap gap-3 border-t border-gray-100 pt-4">
            <button type="button" onClick={() => save('DRAFT')} disabled={Boolean(saving)} className="btn-secondary">{saving === 'DRAFT' ? 'Saving draft…' : 'Save as draft'}</button>
            <button type="button" onClick={() => save('PENDING')} disabled={Boolean(saving)} className="btn-primary">{saving === 'PENDING' ? 'Submitting…' : (editing ? 'Save and submit for approval' : 'Submit for approval')}</button>
            <button type="button" onClick={() => setPreview((current) => !current)} className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm text-gray-700"><Eye className="h-4 w-4" />{preview ? 'Hide preview' : 'Preview'}</button>
            <Link to="/employer/jobs" className="btn-secondary">Cancel</Link>
          </div>
          <p className="text-xs text-gray-500">Drafts are private. Submitted vacancies are reviewed according to the platform's moderation settings.</p>
        </form>

        <aside className="space-y-4">
          <div className="card">
            <div className="flex items-center gap-2 font-semibold text-gray-900"><FileText className="h-5 w-5 text-primary-700" /> Vacancy publication</div>
            <p className="mt-2 text-sm text-gray-600">Complete the required fields, preview the details, then save a private draft or submit it for review.</p>
          </div>
          {preview && (
            <div className="card">
              <p className="text-xs font-semibold uppercase tracking-wide text-primary-700">Preview</p>
              <h2 className="mt-2 text-lg font-bold text-gray-900">{form.title || 'Vacancy title'}</h2>
              <p className="mt-1 text-sm text-gray-500">{form.location || 'Location'} · {form.jobType.replaceAll('_', ' ')} · {form.positionCount} position(s)</p>
              <h3 className="mt-4 font-semibold">Description</h3>
              <p className="mt-1 whitespace-pre-line text-sm text-gray-600">{form.description || 'Add a description to preview the vacancy.'}</p>
              {form.requirements && <><h3 className="mt-4 font-semibold">Requirements</h3><p className="mt-1 whitespace-pre-line text-sm text-gray-600">{form.requirements}</p></>}
              {form.deadline && <p className="mt-4 text-xs text-gray-500">Deadline: {new Date(`${form.deadline}T00:00:00`).toLocaleDateString()}</p>}
            </div>
          )}
        </aside>
      </div>
    </DashboardLayout>
  )
}
