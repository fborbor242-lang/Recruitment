import React, { useState } from 'react'
import { Link, useNavigate, useLocation, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Briefcase, Eye, EyeOff } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'

export default function RegisterPage() {
  const navigate = useNavigate()
  const location = useLocation()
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
      const user = await register(form)
      const returnTo = location.state?.from
      const validReturnPath = typeof returnTo === 'string'
        && returnTo.startsWith('/jobs/')
        && !returnTo.startsWith('//')
      if (user.role === 'EMPLOYER') navigate('/employer/profile')
      else navigate(validReturnPath ? returnTo : '/seeker')
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-primary-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-8">
        <Link
          to="/"
          className="mb-6 inline-flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to public site
        </Link>
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2 text-primary-600 font-bold text-xl mb-2">
            <Briefcase className="w-6 h-6" /> Liberia Job Portal
          </Link>
          <h1 className="text-2xl font-bold text-gray-900">Create account</h1>
          <p className="text-gray-500 text-sm mt-1">Join thousands of professionals</p>
        </div>

        {/* Role selector */}
        <div className="grid grid-cols-2 gap-3 mb-6">
          {[{ value: 'JOB_SEEKER', label: 'Job Seeker', desc: 'Find jobs & apply' }, { value: 'EMPLOYER', label: 'Employer', desc: 'Post jobs & hire' }].map((r) => (
            <button key={r.value} type="button" onClick={() => setForm({ ...form, role: r.value })}
              className={`p-3 rounded-xl border-2 text-left transition-all ${form.role === r.value ? 'border-primary-500 bg-primary-50' : 'border-gray-200 hover:border-gray-300'}`}>
              <div className="font-semibold text-sm text-gray-900">{r.label}</div>
              <div className="text-xs text-gray-500">{r.desc}</div>
            </button>
          ))}
        </div>

        {error && <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">First Name</label>
              <input type="text" required value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} className="input-field" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Last Name</label>
              <input type="text" required value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} className="input-field" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input-field" />
          </div>
          {form.role === 'JOB_SEEKER' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
                <input type="tel" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input-field" autoComplete="tel" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Country</label>
                <input type="text" required value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} className="input-field" autoComplete="country-name" />
              </div>
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
            <div className="relative">
              <input type={showPass ? 'text' : 'password'} minLength={8} required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="input-field pr-10" autoComplete="new-password" />
              <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Confirm Password</label>
            <input type="password" autoComplete="new-password" minLength={8} required value={form.confirmPassword} onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })} className="input-field" />
          </div>
          {form.role === 'JOB_SEEKER' && (
            <div className="space-y-2">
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

        <p className="text-center text-sm text-gray-500 mt-6">
          Already have an account?{' '}
          <Link to="/login" className="text-primary-600 font-medium hover:underline">Sign in</Link>
        </p>
      </div>
    </div>
  )
}
