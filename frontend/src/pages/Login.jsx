import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { getErrorMessage } from '../api/client'
import Alert from '../components/Alert'
import { useAuth } from '../context/AuthContext'

export default function Login() {
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const params = new URLSearchParams(location.search)
  const redirect = params.get('redirect') || '/'

  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  if (user) {
    return <Navigate to={redirect} replace />
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    if (!identifier.trim() || !password) {
      setError('Enter your email or username and password.')
      return
    }
    setSubmitting(true)
    try {
      await login(identifier.trim(), password)
      navigate(redirect, { replace: true })
    } catch (err) {
      setError(getErrorMessage(err, 'Could not log in. Check your credentials and try again.'))
    } finally {
      setSubmitting(false)
    }
  }

  const registerLink =
    redirect && redirect !== '/'
      ? `/register?redirect=${encodeURIComponent(redirect)}`
      : '/register'

  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-12 sm:px-6">
      <div className="card p-6 sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Welcome back</p>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-ink">Log in to PixelVerse</h1>
        <p className="mt-1 text-sm text-muted">
          Like photos, join the conversation and manage your collection.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="identifier" className="label">
              Email or username
            </label>
            <input
              id="identifier"
              className="input"
              autoComplete="username"
              value={identifier}
              onChange={(event) => setIdentifier(event.target.value)}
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
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="••••••••"
            />
          </div>
          {error ? (
            <Alert tone="error" onClose={() => setError('')}>
              {error}
            </Alert>
          ) : null}
          <button type="submit" className="btn btn-primary w-full" disabled={submitting}>
            {submitting ? 'Logging in…' : 'Log in'}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-muted">
          New to PixelVerse?{' '}
          <Link to={registerLink} className="font-semibold text-accent transition hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  )
}
