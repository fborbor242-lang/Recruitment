import React, { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { ArrowLeft, Briefcase, Eye, EyeOff } from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'

export default function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { login, verifyLoginOtp } = useAuth()
  const [form, setForm] = useState({ email: '', password: '' })
  const [challengeId, setChallengeId] = useState('')
  const [otp, setOtp] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const getDashboard = (role) => {
    if (role === 'ADMIN') return '/admin'
    if (role === 'EMPLOYER') return '/employer'
    return '/seeker'
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setNotice('')
    setLoading(true)
    try {
      if (!challengeId) {
        const result = await login(form.email, form.password)
        if (result?.code === 'OTP_REQUIRED') {
          setChallengeId(result.data.challengeId)
          setNotice(result.message)
          return
        }
        const user = result
        const dest = location.state?.from || getDashboard(user.role)
        navigate(dest, { replace: true })
        return
      }
      const user = await verifyLoginOtp(challengeId, otp)
      const dest = location.state?.from || getDashboard(user.role)
      navigate(dest, { replace: true })
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to sign in. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const resendCode = async () => {
    setError('')
    setNotice('')
    setLoading(true)
    try {
      const result = await login(form.email, form.password)
      if (result?.code === 'OTP_REQUIRED') {
        setChallengeId(result.data.challengeId)
        setNotice(result.message)
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to send a new sign-in code.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-primary-100 flex items-center justify-center p-4">
      <div className="bg-white border-2 border-primary-500 rounded-2xl shadow-xl w-full max-w-md p-8">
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
          <h1 className="text-2xl font-bold text-gray-900">Welcome back</h1>
          <p className="text-gray-500 text-sm mt-1">Sign in to your account</p>
        </div>

        {error && <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}
        {notice && <div role="status" className="mb-4 rounded-lg bg-primary-50 p-3 text-sm text-primary-800">{notice}</div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input type="email" required placeholder="you@example.com"
              value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="input-field" autoComplete="email" readOnly={Boolean(challengeId)} />
          </div>
          {challengeId ? (
            <div>
              <label htmlFor="loginOtp" className="mb-1 block text-sm font-medium text-gray-700">8-digit email code</label>
              <input id="loginOtp" type="text" inputMode="numeric" autoComplete="one-time-code"
                pattern="[0-9]{8}" maxLength={8} required value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 8))}
                className="input-field text-center text-lg tracking-[0.3em]" />
              <p className="mt-1 text-xs text-gray-500">The code expires in 10 minutes.</p>
            </div>
          ) : (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                <div className="relative">
                  <input type={showPass ? 'text' : 'password'} required placeholder="••••••••"
                    value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })}
                    className="input-field pr-10" autoComplete="current-password" />
                  <button type="button" onClick={() => setShowPass(!showPass)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <div className="flex items-center justify-between text-sm">
                <Link to="/forgot-password" className="text-primary-600 font-medium hover:underline">Forgot password?</Link>
                <Link to="/verify-email" className="text-primary-600 font-medium hover:underline">Resend verification</Link>
              </div>
            </>
          )}
          <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
            {loading ? 'Please wait...' : challengeId ? 'Verify and Sign In' : 'Sign In'}
          </button>
          {challengeId && (
            <div className="flex items-center justify-between text-sm">
              <button type="button" onClick={resendCode} disabled={loading} className="font-medium text-primary-600 hover:underline">
                Send a new code
              </button>
              <button type="button" onClick={() => { setChallengeId(''); setOtp(''); setNotice(''); setError('') }}
                className="text-gray-500 hover:text-gray-700">
                Use another account
              </button>
            </div>
          )}
        </form>

        <p className="text-center text-sm text-gray-500 mt-6">
          Don't have an account?{' '}
          <Link to="/register" state={location.state} className="text-primary-600 font-medium hover:underline">Create account</Link>
        </p>

      </div>
    </div>
  )
}
