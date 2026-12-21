import React, { useEffect, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { Briefcase, LogOut, Menu, X } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import api from '../lib/axios'
import ThemeToggle from './ThemeToggle'

export default function DashboardLayout({ children, navItems = [], title }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [unreadNotifications, setUnreadNotifications] = useState(0)
  const notificationsPath = navItems.find((item) => item.to.endsWith('/notifications'))?.to
  const hasNotificationsNav = Boolean(notificationsPath)
  const dashboardHome = user?.role === 'ADMIN' ? '/admin' : user?.role === 'EMPLOYER' ? '/employer' : '/seeker'

  const handleLogout = () => { logout(); navigate('/') }

  useEffect(() => {
    if (!hasNotificationsNav) return undefined
    let active = true
    const refreshUnreadCount = () => api.get('/notifications/unread-count')
      .then(({ data }) => {
        if (active) setUnreadNotifications(data.data.unreadCount)
      })
      .catch((error) => console.error('Failed to load unread notification badge:', error))
    refreshUnreadCount()
    const refreshInterval = window.setInterval(refreshUnreadCount, 30000)
    window.addEventListener('focus', refreshUnreadCount)
    window.addEventListener('notifications-updated', refreshUnreadCount)
    return () => {
      active = false
      window.clearInterval(refreshInterval)
      window.removeEventListener('focus', refreshUnreadCount)
      window.removeEventListener('notifications-updated', refreshUnreadCount)
    }
  }, [hasNotificationsNav])

  useEffect(() => {
    if (!sidebarOpen) return undefined

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setSidebarOpen(false)
    }
    window.addEventListener('keydown', closeOnEscape)

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', closeOnEscape)
    }
  }, [sidebarOpen])

  return (
    <div className="flex h-dvh min-h-0 overflow-hidden bg-gray-50">
      {/* Sidebar */}
      <aside id="dashboard-sidebar" className={`print:hidden fixed inset-y-0 left-0 z-50 flex w-60 flex-col overflow-hidden bg-gradient-to-b from-primary-800 to-primary-900 shadow-lg transform transition-transform duration-200 ${sidebarOpen ? 'translate-x-0 visible' : '-translate-x-full invisible'} lg:sticky lg:top-0 lg:h-dvh lg:translate-x-0 lg:visible`}>
        <div className="flex items-center justify-between p-5 border-b border-primary-700">
          <Link to={dashboardHome} className="flex items-center gap-2 text-white font-bold text-lg transition-colors hover:text-primary-100">
            <Briefcase className="w-5 h-5" /> JobConnect
          </Link>
          <button type="button" aria-label="Close navigation" onClick={() => setSidebarOpen(false)} className="lg:hidden text-primary-100 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"><X className="w-5 h-5" /></button>
        </div>

        {/* User info */}
        <div className="p-4 border-b border-primary-700">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-primary-700 rounded-full flex items-center justify-center ring-1 ring-white/20">
              <span className="text-white font-semibold text-sm">{user?.firstName?.[0]}{user?.lastName?.[0]}</span>
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white truncate">{user?.firstName} {user?.lastName}</p>
              <p className="text-xs text-primary-200">{user?.role?.replace('_', ' ')}</p>
            </div>
          </div>
        </div>

        <nav className="min-h-0 flex-1 touch-pan-y overflow-x-hidden overflow-y-auto overscroll-contain p-3 [-webkit-overflow-scrolling:touch]">
          <ul className="space-y-0.5">
            {navItems.map(({ to, label, icon: Icon }) => (
              <li key={to}>
                <NavLink to={to} end
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white ${isActive ? 'bg-white text-primary-800 shadow-sm' : 'text-primary-100 hover:bg-primary-700 hover:text-white'}`
                  }
                  onClick={() => setSidebarOpen(false)}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="min-w-0 flex-1 truncate">{label}</span>
                  {to === notificationsPath && unreadNotifications > 0 && (
                    <span className="rounded-full bg-red-600 px-2 py-0.5 text-xs font-semibold text-white" aria-label={`${unreadNotifications} unread notifications`}>
                      {unreadNotifications > 99 ? '99+' : unreadNotifications}
                    </span>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="p-3 border-t border-primary-700">
          <button onClick={handleLogout} className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-sm font-medium text-red-200 hover:bg-white/10 hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white">
            <LogOut className="w-4 h-4" /> Logout
          </button>
        </div>
      </aside>

      {/* Overlay */}
      {sidebarOpen && <button type="button" aria-label="Close navigation" className="fixed inset-0 z-40 bg-black/30 lg:hidden" onClick={() => setSidebarOpen(false)} />}

      {/* Main content */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="print:hidden bg-white border-b border-gray-100 px-4 sm:px-6 py-4 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button type="button" aria-label="Open navigation" aria-controls="dashboard-sidebar" aria-expanded={sidebarOpen} onClick={() => setSidebarOpen(true)} className="lg:hidden text-gray-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500">
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-lg font-bold text-gray-900">{title}</h1>
          </div>
          <ThemeToggle />
        </header>

        <main className="min-h-0 flex-1 overflow-auto p-4 sm:p-6">
          {children}
        </main>
      </div>
    </div>
  )
}
