import React, { useEffect, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Briefcase } from 'lucide-react'
import api from '../../lib/axios'
import ThemeToggle from '../../components/ThemeToggle'

export default function EmailActionPage() {
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') || ''
  const [email, setEmail] = useState(searchParams.get('email') || '')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [verified, setVerified] = useState(false)

  const isForgotPassword = location.pathname === '/forgot-password'
  const isResetPassword = location.pathname === '/reset-password'
  const isVerifyEmail = location.pathname === '/verify-email'
  const title = isForgotPassword
    ? 'Reset your password'
    : isResetPassword
      ? 'Choose a new password'
      : 'Verify your email'

  useEffect(() => {
    if (!isVerifyEmail || !token) return
    let active = true
    setLoading(true)
    api.post('/auth/verify-email', { token })
      .then((response) => {
        if (!active) return
        setMessage(response.data.message)
        setVerified(true)
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Email verification failed.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [isVerifyEmail, token])

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setMessage('')
    if (isResetPassword && password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }
    setLoading(true)
    try {
      let response
      if (isResetPassword) {
        response = await api.post('/auth/password-reset', { token, password })
      } else if (isForgotPassword) {
        response = await api.post('/auth/password-reset/request', { email })
      } else {
        response = await api.post('/auth/verify-email/request', { email })
      }
      setMessage(response.data.message)
      if (isResetPassword) setVerified(true)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to complete this request.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-primary-100 flex items-center justify-center p-4">
      <div className="fixed right-4 top-4 z-20"><ThemeToggle /></div>
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-xl">
        <Link
          to="/"
          className="mb-6 inline-flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-primary-700"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to public site
        </Link>
        <div className="mb-8 text-center">
          <Link to="/" className="mb-2 inline-flex items-center gap-2 text-xl font-bold text-primary-600">
            <Briefcase className="h-6 w-6" /> Liberia Job Portal
          </Link>
          <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
          <p className="mt-1 text-sm text-gray-500">
            {isForgotPassword
              ? 'Enter your email and we will send a reset link if an account exists.'
              : isResetPassword
                ? 'Your reset link is secure and expires after one hour.'
                : 'Verify your email to activate your account.'}
          </p>
        </div>

        {error && <div role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}
        {message && <div role="status" className="mb-4 rounded-lg bg-green-50 p-3 text-sm text-green-700">{message}</div>}

        {loading && isVerifyEmail && token ? (
          <p className="text-center text-sm text-gray-600">Verifying your email...</p>
        ) : verified ? (
          <Link to="/login" className="btn-primary block w-full py-2.5 text-center">Continue to sign in</Link>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {isResetPassword ? (
              <>
                {!token && <p className="text-sm text-red-700">This reset link is missing or invalid. Request a new one.</p>}
                <div>
                  <label htmlFor="password" className="mb-1 block text-sm font-medium text-gray-700">New password</label>
                  <input id="password" type="password" autoComplete="new-password" minLength={8} required
                    value={password} onChange={(event) => setPassword(event.target.value)} className="input-field" />
                </div>
                <div>
                  <label htmlFor="confirmPassword" className="mb-1 block text-sm font-medium text-gray-700">Confirm new password</label>
                  <input id="confirmPassword" type="password" autoComplete="new-password" minLength={8} required
                    value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className="input-field" />
                </div>
              </>
            ) : (
              <div>
                <label htmlFor="email" className="mb-1 block text-sm font-medium text-gray-700">Email</label>
                <input id="email" type="email" autoComplete="email" required
                  value={email} onChange={(event) => setEmail(event.target.value)} className="input-field" />
              </div>
            )}
            <button type="submit" disabled={loading || (isResetPassword && !token)} className="btn-primary w-full py-2.5">
              {loading ? 'Please wait...' : isForgotPassword ? 'Send reset link' : isResetPassword ? 'Update password' : 'Resend verification email'}
            </button>
          </form>
        )}

        <p className="mt-6 text-center text-sm text-gray-500">
          <Link to="/login" className="font-medium text-primary-600 hover:underline">Back to sign in</Link>
        </p>
      </div>
    </div>
  )
}
