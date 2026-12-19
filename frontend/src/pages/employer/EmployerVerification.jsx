import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Download, FileCheck2, Trash2, Upload } from 'lucide-react'
import DashboardLayout from '../../components/DashboardLayout'
import LoadingSpinner from '../../components/LoadingSpinner'
import StatusBadge from '../../components/StatusBadge'
import { useAuth } from '../../contexts/AuthContext'
import api from '../../lib/axios'
import { employerNav } from './employerNav'

export default function EmployerVerification() {
  const { user, refreshUser } = useAuth()
  const [documents, setDocuments] = useState([])
  const [file, setFile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [working, setWorking] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const load = async () => {
    const response = await api.get('/companies/my/verification-documents')
    setDocuments(response.data.data.documents)
  }

  useEffect(() => {
    load().catch((err) => setError(err.response?.data?.message || 'Failed to load verification documents.'))
      .finally(() => setLoading(false))
  }, [])

  const upload = async (event) => {
    event.preventDefault()
    if (!file) return
    const payload = new FormData()
    payload.append('document', file)
    setWorking(true); setError(''); setMessage('')
    try {
      await api.post('/companies/my/verification-documents', payload)
      setFile(null)
      event.target.reset()
      await load()
      setMessage('Verification document uploaded.')
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to upload verification document.')
    } finally { setWorking(false) }
  }

  const submit = async () => {
    if (!window.confirm('Submit your institution documents for administrator review?')) return
    setWorking(true); setError(''); setMessage('')
    try {
      await api.post('/companies/my/verification-submit')
      await refreshUser()
      setMessage('Your institution verification is under review.')
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit verification.')
    } finally { setWorking(false) }
  }

  const remove = async (document) => {
    if (!window.confirm(`Remove "${document.originalName}"?`)) return
    setWorking(true); setError('')
    try {
      await api.delete(`/companies/my/verification-documents/${document.id}`)
      await load()
      setMessage('Document removed.')
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to remove document.')
    } finally { setWorking(false) }
  }

  const download = async (document) => {
    try {
      const response = await api.get(`/companies/my/verification-documents/${document.id}/download`, { responseType: 'blob' })
      const url = URL.createObjectURL(response.data)
      const link = window.document.createElement('a')
      link.href = url; link.download = document.originalName; link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to download document.')
    }
  }

  if (loading) return <DashboardLayout navItems={employerNav} title="Institution Verification"><div className="flex justify-center py-20"><LoadingSpinner /></div></DashboardLayout>

  const company = user?.company
  const canEditDocuments = ['PENDING_VERIFICATION', 'REJECTED'].includes(company?.status)

  return (
    <DashboardLayout navItems={employerNav} title="Institution Verification">
      {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {message && <p role="status" className="mb-4 rounded-lg bg-green-50 px-4 py-3 text-sm text-green-700">{message}</p>}
      {!company ? (
        <section className="card">
          <h2 className="text-lg font-semibold">Set up your institution first</h2>
          <p className="mt-2 text-sm text-gray-600">Add your organization details before uploading documents for verification.</p>
          <Link to="/employer/profile" className="btn-primary mt-4 inline-flex">Create institution profile</Link>
        </section>
      ) : (
        <div className="space-y-5">
          <section className="card">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold">{company.name}</h2>
                <p className="mt-1 text-sm text-gray-600">Verification status and feedback are updated by the platform administrator.</p>
              </div>
              <StatusBadge status={company.status || 'PENDING_VERIFICATION'} />
            </div>
            {company.verificationReason && <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Administrator feedback: {company.verificationReason}</p>}
            <div className="mt-4 flex flex-wrap gap-2">
              <Link to="/employer/profile" className="btn-secondary text-sm">Review institution profile</Link>
              {canEditDocuments && <button type="button" onClick={submit} disabled={working || documents.length === 0} className="btn-primary text-sm disabled:opacity-50">{working ? 'Submitting…' : 'Submit for verification'}</button>}
            </div>
          </section>

          <section className="card">
            <div className="mb-4">
              <h2 className="text-lg font-semibold">Verification documents</h2>
              <p className="mt-1 text-sm text-gray-500">Documents are private and available only to your institution and administrators. PDF, PNG, or JPEG; max 5MB each.</p>
            </div>
            {canEditDocuments && (
              <form onSubmit={upload} className="mb-5 flex flex-wrap items-end gap-3 rounded-lg bg-gray-50 p-4">
                <label className="min-w-[14rem] flex-1 text-sm font-medium text-gray-700">Choose a supporting document
                  <input required type="file" accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg" onChange={(event) => setFile(event.target.files?.[0] || null)} className="mt-1 block w-full text-sm" />
                </label>
                <button type="submit" disabled={!file || working} className="btn-primary inline-flex items-center gap-2 text-sm"><Upload className="h-4 w-4" />{working ? 'Uploading…' : 'Upload document'}</button>
              </form>
            )}
            {documents.length === 0 ? <p className="py-8 text-center text-sm text-gray-500">No verification documents uploaded yet.</p> : (
              <ul className="divide-y divide-gray-100">
                {documents.map((document) => (
                  <li key={document.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <FileCheck2 className="h-5 w-5 shrink-0 text-primary-700" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-gray-900">{document.originalName}</p>
                        <p className="text-xs text-gray-500">{(document.size / 1024).toFixed(0)} KB · {new Date(document.createdAt).toLocaleDateString()}</p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => download(document)} className="inline-flex items-center gap-1 text-sm text-primary-700 hover:underline"><Download className="h-4 w-4" />Download</button>
                      {canEditDocuments && <button type="button" onClick={() => remove(document)} disabled={working} className="inline-flex items-center gap-1 text-sm text-red-600 hover:underline"><Trash2 className="h-4 w-4" />Remove</button>}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </DashboardLayout>
  )
}
