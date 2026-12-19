import React, { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { MessageSquare, Send } from 'lucide-react'
import DashboardLayout from '../../components/DashboardLayout'
import LoadingSpinner from '../../components/LoadingSpinner'
import { useAuth } from '../../contexts/AuthContext'
import api from '../../lib/axios'
import { seekerNav } from './seekerNav'

export default function SeekerMessages() {
  const { user } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const [applications, setApplications] = useState([])
  const [selectedId, setSelectedId] = useState(searchParams.get('application') || '')
  const [messages, setMessages] = useState([])
  const [draft, setDraft] = useState('')
  const [loading, setLoading] = useState(true)
  const [threadLoading, setThreadLoading] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/applications/my')
      .then(({ data }) => {
        const items = data.data.applications
        setApplications(items)
        const fromUrl = searchParams.get('application')
        setSelectedId(items.some((item) => item.id === fromUrl) ? fromUrl : items[0]?.id || '')
      })
      .catch((err) => setError(err.response?.data?.message || 'Failed to load your applications.'))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (!selectedId) {
      setMessages([])
      return
    }
    let active = true
    setMessages([])
    setThreadLoading(true)
    setError('')
    api.get(`/applications/${selectedId}/messages`)
      .then(({ data }) => { if (active) setMessages(data.data.messages) })
      .catch((err) => { if (active) setError(err.response?.data?.message || 'Failed to load this conversation.') })
      .finally(() => { if (active) setThreadLoading(false) })
    return () => { active = false }
  }, [selectedId])

  const selectApplication = (id) => {
    setSelectedId(id)
    setSearchParams(id ? { application: id } : {})
  }

  const sendMessage = async (event) => {
    event.preventDefault()
    const body = draft.trim()
    if (!body || !selectedId) return
    setSending(true)
    setError('')
    try {
      const { data } = await api.post(`/applications/${selectedId}/messages`, { body })
      setMessages((current) => [...current, data.data.message])
      setDraft('')
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send your message.')
    } finally {
      setSending(false)
    }
  }

  if (loading) return <DashboardLayout navItems={seekerNav} title="Messages"><div className="flex justify-center py-20"><LoadingSpinner /></div></DashboardLayout>

  const selectedApplication = applications.find((application) => application.id === selectedId)

  return (
    <DashboardLayout navItems={seekerNav} title="Messages">
      {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {applications.length === 0 ? (
        <div className="card py-14 text-center">
          <MessageSquare className="mx-auto mb-3 h-10 w-10 text-gray-300" />
          <p className="text-gray-600">Recruitment conversations are linked to your job applications.</p>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[280px_minmax(0,1fr)]">
          <aside className="card h-fit p-2">
            <h2 className="px-3 py-2 text-sm font-semibold text-gray-700">Applications</h2>
            <div className="space-y-1">
              {applications.map((application) => (
                <button key={application.id} type="button" onClick={() => selectApplication(application.id)} className={`w-full rounded-lg px-3 py-2 text-left ${selectedId === application.id ? 'bg-primary-50 text-primary-900' : 'hover:bg-gray-50'}`}>
                  <span className="block truncate text-sm font-medium">{application.job.title}</span>
                  <span className="block truncate text-xs text-gray-500">{application.job.company.name}</span>
                </button>
              ))}
            </div>
          </aside>
          <section className="card flex min-h-[420px] flex-col">
            <div className="border-b border-gray-100 pb-3">
              <h2 className="font-semibold text-gray-900">{selectedApplication?.job.title}</h2>
              <p className="text-sm text-gray-500">{selectedApplication?.job.company.name}</p>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto py-4">
              {threadLoading ? <div className="flex justify-center py-10"><LoadingSpinner /></div> : messages.length === 0 ? (
                <p className="py-10 text-center text-sm text-gray-500">No messages in this conversation yet.</p>
              ) : messages.map((message) => (
                <div key={message.id} className={`max-w-[85%] rounded-xl px-4 py-3 ${message.senderId === user?.id ? 'ml-auto bg-primary-50' : 'mr-auto bg-gray-100'}`}>
                  <p className="text-xs font-medium text-gray-600">{message.sender.firstName} {message.sender.lastName}</p>
                  <p className="mt-1 whitespace-pre-wrap break-words text-sm text-gray-800">{message.body}</p>
                  <p className="mt-2 text-right text-[11px] text-gray-500">{new Date(message.createdAt).toLocaleString()}</p>
                </div>
              ))}
            </div>
            <form onSubmit={sendMessage} className="flex gap-2 border-t border-gray-100 pt-3">
              <textarea required rows={2} maxLength={4000} value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Write a message..." className="input-field resize-y" />
              <button type="submit" disabled={sending || !draft.trim()} aria-label="Send message" className="btn-primary self-end px-3 disabled:opacity-50">
                <Send className="h-4 w-4" />
              </button>
            </form>
          </section>
        </div>
      )}
    </DashboardLayout>
  )
}
