import React, { useEffect, useState } from 'react'
import { MessageSquare, Send } from 'lucide-react'
import DashboardLayout from '../../components/DashboardLayout'
import LoadingSpinner from '../../components/LoadingSpinner'
import api from '../../lib/axios'
import { employerNav } from './employerNav'

export default function EmployerMessages() {
  const [applications, setApplications] = useState([])
  const [selectedId, setSelectedId] = useState('')
  const [messages, setMessages] = useState([])
  const [draft, setDraft] = useState('')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [loadingConversation, setLoadingConversation] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/applications/employer/my')
      .then((response) => setApplications(response.data.data.applications))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load applicant conversations.'))
      .finally(() => setLoading(false))
  }, [])

  const openConversation = async (application) => {
    setSelectedId(application.id)
    setLoadingConversation(true); setError('')
    try {
      const { data } = await api.get(`/applications/${application.id}/messages`)
      setMessages(data.data.messages)
      setApplications((current) => current.map((item) => item.id === application.id
        ? { ...item, _count: { ...item._count, messages: 0 } }
        : item))
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load conversation.')
    } finally { setLoadingConversation(false) }
  }

  const send = async (event) => {
    event.preventDefault()
    if (!draft.trim() || !selectedId) return
    setSending(true); setError('')
    try {
      const { data } = await api.post(`/applications/${selectedId}/messages`, { body: draft.trim() })
      setMessages((current) => [...current, data.data.message])
      setDraft('')
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send message.')
    } finally { setSending(false) }
  }

  const visibleApplications = applications.filter((application) => {
    const text = `${application.user?.firstName || ''} ${application.user?.lastName || ''} ${application.user?.email || ''} ${application.job?.title || ''}`.toLowerCase()
    return text.includes(search.toLowerCase())
  })
  const selected = applications.find((application) => application.id === selectedId)

  if (loading) return <DashboardLayout navItems={employerNav} title="Messages"><div className="flex justify-center py-20"><LoadingSpinner /></div></DashboardLayout>

  return (
    <DashboardLayout navItems={employerNav} title="Messages">
      {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <section className="card grid min-h-[34rem] gap-4 p-0 md:grid-cols-[18rem_minmax(0,1fr)]">
        <aside className="border-b border-gray-100 p-4 md:border-b-0 md:border-r">
          <h2 className="font-semibold">Applicant conversations</h2>
          <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search candidates or vacancies" className="input-field mt-3 text-sm" />
          <div className="mt-3 max-h-[28rem] space-y-1 overflow-y-auto">
            {visibleApplications.map((application) => (
              <button key={application.id} type="button" onClick={() => openConversation(application)} className={`w-full rounded-lg p-3 text-left hover:bg-gray-50 ${selectedId === application.id ? 'bg-primary-50' : ''}`}>
                <span className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm font-medium text-gray-900">{application.user?.firstName} {application.user?.lastName}</span>
                  {application._count?.messages > 0 && <span className="rounded-full bg-primary-700 px-2 py-0.5 text-xs text-white">{application._count.messages}</span>}
                </span>
                <span className="mt-1 block truncate text-xs text-gray-500">{application.job?.title}</span>
              </button>
            ))}
            {!visibleApplications.length && <p className="py-5 text-center text-sm text-gray-500">No applicant conversations found.</p>}
          </div>
        </aside>
        <div className="flex min-h-[30rem] flex-col p-4">
          {!selected ? (
            <div className="flex flex-1 flex-col items-center justify-center text-center text-gray-500"><MessageSquare className="mb-3 h-10 w-10 text-gray-300" /><p>Select an applicant to view messages.</p></div>
          ) : (
            <>
              <div className="border-b border-gray-100 pb-3">
                <h3 className="font-semibold text-gray-900">{selected.user?.firstName} {selected.user?.lastName}</h3>
                <p className="text-sm text-gray-500">{selected.job?.title} · {selected.user?.email}</p>
              </div>
              {loadingConversation ? <div className="flex flex-1 justify-center py-12"><LoadingSpinner /></div> : (
                <div className="flex-1 space-y-3 overflow-y-auto py-4">
                  {!messages.length && <p className="py-8 text-center text-sm text-gray-500">No messages yet. Send a message to start the conversation.</p>}
                  {messages.map((message) => (
                    <div key={message.id} className={`max-w-[85%] rounded-xl p-3 ${message.senderId === selected.user?.id ? 'bg-gray-100' : 'ml-auto bg-primary-50'}`}>
                      <p className="text-xs font-medium text-gray-500">{message.sender.firstName} {message.sender.lastName} · {new Date(message.createdAt).toLocaleString()}</p>
                      <p className="mt-1 whitespace-pre-wrap text-sm text-gray-800">{message.body}</p>
                    </div>
                  ))}
                </div>
              )}
              <form onSubmit={send} className="flex gap-2 border-t border-gray-100 pt-3">
                <textarea required maxLength={4000} rows={2} value={draft} onChange={(event) => setDraft(event.target.value)} className="input-field" placeholder="Write a recruitment message..." />
                <button type="submit" disabled={sending || !draft.trim()} className="btn-primary self-end px-3 disabled:opacity-50" aria-label="Send message"><Send className="h-4 w-4" /></button>
              </form>
            </>
          )}
        </div>
      </section>
    </DashboardLayout>
  )
}
