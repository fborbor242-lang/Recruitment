import { LayoutDashboard, User, FileText, Search, Bookmark, Settings } from 'lucide-react'

export const seekerNav = [
  { to: '/seeker', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/seeker/profile', label: 'My Profile', icon: User },
  { to: '/seeker/cv', label: 'My CV', icon: FileText },
  { to: '/seeker/jobs', label: 'Find Jobs', icon: Search },
  { to: '/seeker/saved-jobs', label: 'Saved Jobs', icon: Bookmark },
  { to: '/seeker/applications', label: 'My Applications', icon: FileText },
  { to: '/seeker/settings', label: 'Settings', icon: Settings },
]
