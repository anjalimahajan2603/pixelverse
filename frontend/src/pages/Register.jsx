import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { getErrorMessage } from '../api/client'
import Alert from '../components/Alert'
import { useAuth } from '../context/AuthContext'

const USERNAME_PATTERN = /^[a-zA-Z0-9_.]+$/
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function Register() {
  const { user, register } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const params = new URLSearchParams(location.search)
  const redirect = params.get('redirect') || '/'

  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  if (user) {
    return <Navigate to={redirect} replace />
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    const cleanUsername = username.trim()
    const cleanEmail = email.trim()
    if (cleanUsername.length < 3 || cleanUsername.length > 30) {
      setError('Username must be between 3 and 30 characters.')
      return
    }
    if (!USERNAME_PATTERN.test(cleanUsername)) {
      setError('Username may only contain letters, numbers, underscores and dots.')
      return
    }
    if (!EMAIL_PATTERN.test(cleanEmail)) {
      setError('Enter a valid email address.')
      return
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.')
      return
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }
    setSubmitting(true)
    try {
      await register(cleanUsername, cleanEmail, password)
      navigate(redirect, { replace: true })
    } catch (err) {
      setError(getErrorMessage(err, 'Could not create your account. Please try again.'))
    } finally {
      setSubmitting(false)
    }
  }

  const loginLink =
    redirect && redirect !== '/'
      ? `/login?redirect=${encodeURIComponent(redirect)}`
      : '/login'

  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-12 sm:px-6">
      <div className="card p-6 sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Join PixelVerse</p>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-ink">Create your account</h1>
        <p className="mt-1 text-sm text-muted">
          Offload storage bloat, share your photography and start selling.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="username" className="label">
              Username
            </label>
            <input
              id="username"
              className="input"
              autoComplete="username"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              maxLength={30}
              placeholder="anjali_shoots"
            />
            <p className="mt-1.5 text-xs text-muted">Letters, numbers, underscores and dots.</p>
          </div>
          <div>
            <label htmlFor="email" className="label">
              Email
            </label>
            <input
              id="email"
              type="email"
              className="input"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
            />
          </div>
          <div>
            <label htmlFor="password" className="label">
              Password
            </label>
            <input
              id="password"
              type="password"
              className="input"
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="At least 6 characters"
            />
          </div>
          <div>
            <label htmlFor="confirmPassword" className="label">
              Confirm password
            </label>
            <input
              id="confirmPassword"
              type="password"
              className="input"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              placeholder="Repeat your password"
            />
          </div>
          {error ? (
            <Alert tone="error" onClose={() => setError('')}>
              {error}
            </Alert>
          ) : null}
          <button type="submit" className="btn btn-primary w-full" disabled={submitting}>
            {submitting ? 'Creating account…' : 'Create account'}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-muted">
          Already have an account?{' '}
          <Link to={loginLink} className="font-semibold text-accent transition hover:underline">
            Log in
          </Link>
        </p>
      </div>
    </div>
  )
}
