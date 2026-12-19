import React, { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import DashboardLayout from '../../components/DashboardLayout'
import LoadingSpinner from '../../components/LoadingSpinner'
import api from '../../lib/axios'
import { seekerNav } from './seekerNav'

const configs = {
  '/seeker/education': {
    type: 'education',
    title: 'Education',
    empty: 'Add your education and qualifications to strengthen your profile.',
    fields: [
      { key: 'institution', label: 'Institution name', required: true },
      { key: 'qualification', label: 'Qualification or degree', required: true },
      { key: 'fieldOfStudy', label: 'Field of study' },
      { key: 'startDate', label: 'Start date', type: 'date' },
      { key: 'completionDate', label: 'Completion date', type: 'date' },
      { key: 'isCurrent', label: 'I am currently studying here', type: 'checkbox' },
      { key: 'details', label: 'Additional information', type: 'textarea' },
    ],
  },
  '/seeker/experience': {
    type: 'experience',
    title: 'Work Experience',
    empty: 'Add your employment history and responsibilities.',
    fields: [
      { key: 'organization', label: 'Company or organization', required: true },
      { key: 'jobTitle', label: 'Job title', required: true },
      { key: 'startDate', label: 'Start date', type: 'date' },
      { key: 'endDate', label: 'End date', type: 'date' },
      { key: 'isCurrent', label: 'I currently work here', type: 'checkbox' },
      { key: 'responsibilities', label: 'Responsibilities and achievements', type: 'textarea' },
    ],
  },
  '/seeker/skills-certifications': {
    type: 'certification',
    title: 'Skills & Certifications',
    empty: 'Record a certification or add skills to your profile.',
    fields: [
      { key: 'name', label: 'Certification name', required: true },
      { key: 'issuingOrganization', label: 'Issuing organization' },
      { key: 'issuedAt', label: 'Issue date', type: 'date' },
      { key: 'expiresAt', label: 'Expiry date', type: 'date' },
      { key: 'credentialUrl', label: 'Credential URL', type: 'url' },
    ],
    skillMode: true,
  },
}

const emptyForm = (fields) => Object.fromEntries(fields.map(({ key, type }) => [key, type === 'checkbox' ? false : '']))
const formValue = (record, field) => {
  const value = record[field.key]
  if (field.type === 'checkbox') return Boolean(value)
  if (field.type === 'date' && value) return new Date(value).toISOString().slice(0, 10)
  return value || ''
}

export default function SeekerRecords() {
  const { pathname } = useLocation()
  const config = configs[pathname] || configs['/seeker/education']
  const [records, setRecords] = useState([])
  const [form, setForm] = useState(emptyForm(config.fields))
  const [editingId, setEditingId] = useState(null)
  const [recordType, setRecordType] = useState('certification')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const isSkills = config.skillMode && recordType === 'skill'
  const visibleFields = config.skillMode && isSkills
    ? [{ key: 'name', label: 'Skill name', required: true }]
    : config.fields

  const loadRecords = async () => {
    setError('')
    try {
      const { data } = await api.get(`/seeker/records/${config.skillMode ? recordType : config.type}`)
      setRecords(data.data.records)
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load profile records.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    setRecordType('certification')
    setEditingId(null)
    setForm(emptyForm(config.fields))
  }, [config.type])

  useEffect(() => {
    setLoading(true)
    setRecords([])
    loadRecords()
  }, [config.type, recordType])

  const resetForm = () => {
    setForm(emptyForm(visibleFields))
    setEditingId(null)
    setError('')
  }

  const editRecord = (record) => {
    setEditingId(record.id)
    setForm(Object.fromEntries(visibleFields.map((field) => [field.key, formValue(record, field)])))
    setError('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const saveRecord = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    setSuccess('')
    try {
      const currentRecordType = config.skillMode ? recordType : config.type
      if (editingId) {
        await api.put(`/seeker/records/${currentRecordType}/${editingId}`, form)
      } else {
        await api.post(`/seeker/records/${currentRecordType}`, form)
      }
      setSuccess(editingId ? 'Record updated.' : 'Record added.')
      resetForm()
      await loadRecords()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save profile record.')
    } finally {
      setSaving(false)
    }
  }

  const removeRecord = async (record) => {
    if (!window.confirm(`Delete "${record.name || record.qualification || record.jobTitle}" from your profile?`)) return
    try {
      await api.delete(`/seeker/records/${config.skillMode ? recordType : config.type}/${record.id}`)
      setRecords((current) => current.filter((item) => item.id !== record.id))
      setSuccess('Record deleted.')
      if (editingId === record.id) resetForm()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete profile record.')
    }
  }

  const formatDate = (date) => date ? new Date(date).toLocaleDateString() : ''
  const recordTitle = (record) => isSkills
    ? record.name
    : config.type === 'education'
      ? record.qualification
      : config.type === 'experience'
        ? record.jobTitle
        : record.name
  const recordSubtitle = (record) => isSkills
    ? ''
    : config.type === 'education'
      ? [record.institution, record.fieldOfStudy].filter(Boolean).join(' · ')
      : config.type === 'experience'
        ? record.organization
        : record.issuingOrganization
  const listDate = (record) => {
    if (config.type === 'education') return `${formatDate(record.startDate)}${record.isCurrent ? ' – Present' : record.completionDate ? ` – ${formatDate(record.completionDate)}` : ''}`
    if (config.type === 'experience') return `${formatDate(record.startDate)}${record.isCurrent ? ' – Present' : record.endDate ? ` – ${formatDate(record.endDate)}` : ''}`
    if (config.type === 'certification') return [record.issuedAt && `Issued ${formatDate(record.issuedAt)}`, record.expiresAt && `Expires ${formatDate(record.expiresAt)}`].filter(Boolean).join(' · ')
    return ''
  }

  if (loading) return <DashboardLayout navItems={seekerNav} title={config.title}><div className="flex justify-center py-20"><LoadingSpinner /></div></DashboardLayout>

  return (
    <DashboardLayout navItems={seekerNav} title={config.title}>
      <div className="mx-auto max-w-4xl space-y-5">
        <form onSubmit={saveRecord} className="card">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">{editingId ? 'Edit record' : 'Add to your profile'}</h2>
              {config.skillMode && <p className="mt-1 text-sm text-gray-500">Skills are stored separately from certifications.</p>}
            </div>
            {config.skillMode && (
              <label className="text-sm font-medium text-gray-700">
                Record type
                <select value={recordType} onChange={(event) => { setRecordType(event.target.value); setEditingId(null); setForm(emptyForm(event.target.value === 'skill' ? [{ key: 'name' }] : config.fields)); setError('') }} className="input-field mt-1">
                  <option value="certification">Certification</option>
                  <option value="skill">Skill</option>
                </select>
              </label>
            )}
          </div>
          {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
          {success && <p role="status" className="mb-4 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">{success}</p>}
          <div className="grid gap-4 sm:grid-cols-2">
            {visibleFields.map((field) => (
              field.type === 'checkbox' ? (
                <label key={field.key} className="flex items-center gap-2 text-sm text-gray-700 sm:col-span-2">
                  <input type="checkbox" checked={Boolean(form[field.key])} onChange={(event) => setForm((current) => ({ ...current, [field.key]: event.target.checked }))} />
                  {field.label}
                </label>
              ) : (
                <label key={field.key} className={`block text-sm font-medium text-gray-700 ${field.type === 'textarea' ? 'sm:col-span-2' : ''}`}>
                  {field.label}
                  {field.type === 'textarea' ? (
                    <textarea rows={3} required={field.required} value={form[field.key] || ''} onChange={(event) => setForm((current) => ({ ...current, [field.key]: event.target.value }))} className="input-field mt-1" />
                  ) : (
                    <input type={field.type || 'text'} required={field.required} value={form[field.key] || ''} onChange={(event) => setForm((current) => ({ ...current, [field.key]: event.target.value }))} className="input-field mt-1" />
                  )}
                </label>
              )
            ))}
          </div>
          <div className="mt-4 flex gap-2">
            <button type="submit" disabled={saving} className="btn-primary inline-flex items-center gap-2 disabled:opacity-50">
              <Plus className="h-4 w-4" /> {saving ? 'Saving…' : editingId ? 'Save changes' : 'Add record'}
            </button>
            {editingId && <button type="button" onClick={resetForm} className="rounded-lg border border-gray-200 px-4 py-2 text-sm">Cancel</button>}
          </div>
        </form>

        <section className="card">
          <h2 className="mb-4 text-lg font-semibold">{isSkills ? 'Skills' : config.title} ({records.length})</h2>
          {records.length === 0 ? (
            <p className="py-8 text-center text-sm text-gray-500">{config.empty}</p>
          ) : (
            <div className="divide-y divide-gray-100">
              {records.map((record) => (
                <article key={record.id} className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-start">
                  <div className="min-w-0">
                    <h3 className="font-semibold text-gray-900">{recordTitle(record)}</h3>
                    {recordSubtitle(record) && <p className="mt-1 text-sm text-gray-600">{recordSubtitle(record)}</p>}
                    {listDate(record) && <p className="mt-1 text-xs text-gray-500">{listDate(record)}</p>}
                    {(record.details || record.responsibilities) && <p className="mt-2 whitespace-pre-wrap text-sm text-gray-600">{record.details || record.responsibilities}</p>}
                    {record.credentialUrl && <a className="mt-2 inline-block text-sm text-primary-700 underline" href={record.credentialUrl} target="_blank" rel="noreferrer">View credential</a>}
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <button type="button" onClick={() => editRecord(record)} className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-2 text-sm hover:bg-gray-50"><Pencil className="h-4 w-4" /> Edit</button>
                    <button type="button" onClick={() => removeRecord(record)} className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-2 text-sm text-red-600 hover:bg-red-50"><Trash2 className="h-4 w-4" /> Delete</button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </DashboardLayout>
  )
}
