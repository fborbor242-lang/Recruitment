import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bell, Check, Trash2 } from 'lucide-react'
import DashboardLayout from '../../components/DashboardLayout'
import LoadingSpinner from '../../components/LoadingSpinner'
import api from '../../lib/axios'
import { seekerNav } from './seekerNav'

export default function SeekerNotifications({ navItems = seekerNav }) {
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [deletingIds, setDeletingIds] = useState(() => new Set())

  const loadNotifications = async () => {
    const { data } = await api.get('/notifications')
    setNotifications(data.data.notifications)
    setUnreadCount(data.data.unreadCount)
  }

  useEffect(() => {
    loadNotifications()
      .catch((err) => setError(err.response?.data?.message || 'Failed to load notifications.'))
      .finally(() => setLoading(false))
  }, [])

  const markRead = async (notification) => {
    if (notification.readAt) return
    try {
      await api.patch(`/notifications/${notification.id}/read`)
      const readAt = new Date().toISOString()
      setNotifications((current) => current.map((item) => item.id === notification.id ? { ...item, readAt } : item))
      setUnreadCount((count) => Math.max(0, count - 1))
      window.dispatchEvent(new Event('notifications-updated'))
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to mark notification as read.')
    }
  }

  const markAllRead = async () => {
    try {
      await api.patch('/notifications/read-all')
      const readAt = new Date().toISOString()
      setNotifications((current) => current.map((item) => ({ ...item, readAt: item.readAt || readAt })))
      setUnreadCount(0)
      window.dispatchEvent(new Event('notifications-updated'))
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to mark notifications as read.')
    }
  }

  const deleteNotification = async (notification) => {
    if (deletingIds.has(notification.id)) return
    setDeletingIds((current) => new Set(current).add(notification.id))
    try {
      await api.delete(`/notifications/${notification.id}`)
      setNotifications((current) => current.filter((item) => item.id !== notification.id))
      if (!notification.readAt) setUnreadCount((count) => Math.max(0, count - 1))
      window.dispatchEvent(new Event('notifications-updated'))
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete notification.')
    } finally {
      setDeletingIds((current) => {
        const next = new Set(current)
        next.delete(notification.id)
        return next
      })
    }
  }

  if (loading) return <DashboardLayout navItems={navItems} title="Notifications"><div className="flex justify-center py-20"><LoadingSpinner /></div></DashboardLayout>

  return (
    <DashboardLayout navItems={navItems} title="Notifications">
      {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <section className="card mx-auto max-w-4xl">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Notification history</h2>
            <p className="text-sm text-gray-500">{unreadCount} unread</p>
          </div>
          {unreadCount > 0 && <button type="button" onClick={markAllRead} className="inline-flex items-center gap-2 text-sm font-medium text-primary-700 hover:underline"><Check className="h-4 w-4" /> Mark all as read</button>}
        </div>
        {notifications.length === 0 ? (
          <div className="py-12 text-center">
            <Bell className="mx-auto mb-3 h-10 w-10 text-gray-300" />
            <p className="text-sm text-gray-500">You have no notifications yet.</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {notifications.map((notification) => (
              <div key={notification.id} className={`flex gap-3 rounded-lg px-3 py-4 ${notification.readAt ? '' : 'bg-primary-50/70'}`}>
                <span className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${notification.readAt ? 'bg-gray-200' : 'bg-primary-600'}`} />
                <div className="min-w-0 flex-1">
                  {notification.link ? (
                    <Link to={notification.link} onClick={() => markRead(notification)} className="block rounded-md hover:text-primary-800">
                      <p className="font-medium text-gray-900">{notification.title}</p>
                      <p className="mt-1 text-sm text-gray-600">{notification.body}</p>
                      <p className="mt-2 text-xs text-gray-400">{new Date(notification.createdAt).toLocaleString()}</p>
                    </Link>
                  ) : (
                    <>
                      <p className="font-medium text-gray-900">{notification.title}</p>
                      <p className="mt-1 text-sm text-gray-600">{notification.body}</p>
                      <p className="mt-2 text-xs text-gray-400">{new Date(notification.createdAt).toLocaleString()}</p>
                    </>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  {!notification.readAt && (
                    <button type="button" onClick={() => markRead(notification)} className="text-xs font-medium text-primary-700 hover:underline">
                      Mark read
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => deleteNotification(notification)}
                    disabled={deletingIds.has(notification.id)}
                    aria-label={`Delete notification: ${notification.title}`}
                    title="Delete notification"
                    className="rounded-md p-2 text-gray-500 hover:bg-red-50 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </DashboardLayout>
  )
}
