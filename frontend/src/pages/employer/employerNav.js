import {
  BarChart3,
  Bell,
  Briefcase,
  Building2,
  CalendarDays,
  CreditCard,
  LayoutDashboard,
  MessageSquare,
  PlusCircle,
  Settings,
  ShieldCheck,
  Users,
} from 'lucide-react'

export const employerNav = [
  { to: '/employer', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/employer/profile', label: 'Institution Profile', icon: Building2 },
  { to: '/employer/verification', label: 'Verification', icon: ShieldCheck },
  { to: '/employer/post-job', label: 'Post a Job', icon: PlusCircle },
  { to: '/employer/jobs', label: 'My Vacancies', icon: Briefcase },
  { to: '/employer/applicants', label: 'Applicants', icon: Users },
  { to: '/employer/interviews', label: 'Interviews', icon: CalendarDays },
  { to: '/employer/messages', label: 'Messages', icon: MessageSquare },
  { to: '/employer/notifications', label: 'Notifications', icon: Bell },
  { to: '/employer/reports', label: 'Reports & Analytics', icon: BarChart3 },
  { to: '/employer/subscription', label: 'Subscription & Payments', icon: CreditCard },
  { to: '/employer/settings', label: 'Settings', icon: Settings },
]
