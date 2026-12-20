import React, { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Briefcase, Eye, EyeOff } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import ThemeToggle from '../../components/ThemeToggle'

export default function RegisterPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { register } = useAuth()

  const [form, setForm] = useState({
    firstName: '', lastName: '', email: '', password: '',
    confirmPassword: '', phone: '', country: '', termsAccepted: false, privacyAccepted: false,
    role: searchParams.get('role') === 'EMPLOYER' ? 'EMPLOYER' : 'JOB_SEEKER',
  })
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (form.password.length < 8) { setError('Password must be at least 8 characters.'); return }
    if (form.password !== form.confirmPassword) { setError('Passwords do not match.'); return }
    if (form.role === 'JOB_SEEKER' && (!form.phone.trim() || !form.country.trim()
      || !form.termsAccepted || !form.privacyAccepted)) {
      setError('Enter your phone and country, and accept the Terms and Privacy Policy.')
      return
    }
    setLoading(true)
    try {
      await register(form)
      navigate(`/verify-email?email=${encodeURIComponent(form.email)}`)
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="relative isolate min-h-screen overflow-hidden bg-gradient-to-br from-primary-900 via-primary-800 to-primary-700 px-4 py-8 sm:px-6 lg:py-12">
      <div aria-hidden="true" className="pointer-events-none absolute -left-36 -top-40 h-[28rem] w-[28rem] rounded-full border border-white/10 bg-primary-500/10 blur-2xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-48 -right-36 h-[34rem] w-[34rem] rounded-full border border-cyan-200/10 bg-cyan-300/10 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.08] [background-image:radial-gradient(#fff_1px,transparent_1px)] [background-size:28px_28px]" />
      <div className="fixed right-4 top-4 z-20 rounded-xl border border-white/20 bg-white/10 p-1 backdrop-blur-sm">
        <ThemeToggle className="border-transparent text-white hover:bg-white/20 hover:text-white" />
      </div>

      <main className="relative mx-auto grid min-h-[calc(100vh-4rem)] w-full max-w-6xl items-center gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
        <section className="hidden text-white lg:block">
          <Link to="/" className="inline-flex items-center gap-3 font-semibold tracking-wide text-white">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/20">
              <Briefcase className="h-6 w-6 text-cyan-200" aria-hidden="true" />
            </span>
            <span className="text-lg">Liberia Job Portal</span>
          </Link>
          <div className="mt-12 max-w-lg">
            <p className="mb-4 inline-flex items-center rounded-full border border-cyan-200/30 bg-cyan-200/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-cyan-100">
              Opportunity starts here
            </p>
            <h1 className="text-4xl font-bold leading-tight xl:text-5xl">
              Find meaningful work. <span className="text-cyan-200">Build what’s next.</span>
            </h1>
            <p className="mt-5 max-w-md text-base leading-7 text-primary-100">
              Create your account to connect with opportunities and institutions across Liberia.
            </p>
          </div>
          <div className="mt-10 flex items-center gap-3 text-sm text-primary-100">
            <span className="h-px w-10 bg-cyan-300/70" />
            A better path to your next opportunity
          </div>
        </section>

        <section className="mx-auto w-full max-w-xl rounded-3xl border border-white/60 bg-white p-6 shadow-2xl shadow-primary-950/30 sm:p-8 lg:p-10">
          <Link
            to="/"
            className="mb-6 inline-flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-semibold text-primary-700 transition-colors hover:bg-primary-50 focus:outline-none focus:ring-2 focus:ring-primary-500"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to public site
          </Link>
          <div className="mb-7 text-center">
            <Link to="/" className="mb-3 inline-flex items-center gap-2 text-lg font-bold text-primary-700 lg:hidden">
              <Briefcase className="h-5 w-5" /> Liberia Job Portal
            </Link>
            <h2 className="text-2xl font-bold text-gray-900">Create account</h2>
            <p className="mt-1 text-sm text-gray-500">Join thousands of professionals</p>
          </div>

          <div className="mb-6 grid grid-cols-2 gap-3">
            {[{ value: 'JOB_SEEKER', label: 'Job Seeker', desc: 'Find jobs & apply' }, { value: 'EMPLOYER', label: 'Employer', desc: 'Post jobs & hire' }].map((r) => (
              <button key={r.value} type="button" onClick={() => setForm({ ...form, role: r.value })}
                className={`rounded-xl border-2 p-3 text-left transition-all ${form.role === r.value ? 'border-primary-500 bg-primary-50' : 'border-gray-200 hover:border-gray-300'}`}>
                <span className="block text-sm font-semibold text-gray-900">{r.label}</span>
                <span className="mt-0.5 block text-xs text-gray-500">{r.desc}</span>
              </button>
            ))}
          </div>

          {error && <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">First Name</label>
                <input type="text" required value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} className="input-field" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Last Name</label>
                <input type="text" required value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} className="input-field" />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">Email</label>
              <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input-field" />
            </div>
            {form.role === 'JOB_SEEKER' && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">Phone Number</label>
                  <input type="tel" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input-field" autoComplete="tel" />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">Country</label>
                  <input type="text" required value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} className="input-field" autoComplete="country-name" />
                </div>
              </div>
            )}
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">Password</label>
              <div className="relative">
                <input type={showPass ? 'text' : 'password'} minLength={8} required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="input-field pr-10" autoComplete="new-password" />
                <button type="button" aria-label={showPass ? 'Hide password' : 'Show password'} onClick={() => setShowPass(!showPass)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                  {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">Confirm Password</label>
              <input type="password" autoComplete="new-password" minLength={8} required value={form.confirmPassword} onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })} className="input-field" />
            </div>
            {form.role === 'JOB_SEEKER' && (
              <div className="space-y-2 pt-1">
                <label className="flex items-start gap-2 text-sm text-gray-600">
                  <input type="checkbox" required checked={form.termsAccepted} onChange={(e) => setForm({ ...form, termsAccepted: e.target.checked })} className="mt-1 rounded text-primary-600" />
                  <span>I agree to the Terms and Conditions.</span>
                </label>
                <label className="flex items-start gap-2 text-sm text-gray-600">
                  <input type="checkbox" required checked={form.privacyAccepted} onChange={(e) => setForm({ ...form, privacyAccepted: e.target.checked })} className="mt-1 rounded text-primary-600" />
                  <span>I agree to the Privacy Policy.</span>
                </label>
              </div>
            )}
            <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
              {loading ? 'Creating account...' : 'Create Account'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-gray-500">
            Already have an account?{' '}
            <Link to="/login" className="font-medium text-primary-600 hover:underline">Sign in</Link>
          </p>
        </section>
      </main>
    </div>
  )
}
