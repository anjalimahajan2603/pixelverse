import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { getErrorMessage } from '../api/client'
import Alert from '../components/Alert'
import Icon from '../components/Icon'
import { useAuth } from '../context/AuthContext'

const HIGHLIGHTS = [
  { icon: 'bolt', title: 'Smart compression', text: 'Images are optimized in your browser before upload.' },
  { icon: 'storefront', title: 'Simple marketplace', text: 'Share free work or license photos at your price.' },
  { icon: 'forum', title: 'Real community', text: 'Rate, comment and message photographers directly.' },
]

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
    <div className="page-container flex justify-center">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-xl border border-outline-variant bg-surface-container-low lg:grid-cols-[0.95fr_1.05fr]">
        <aside className="relative hidden flex-col justify-between overflow-hidden bg-surface-container p-gutter-xl lg:flex">
          <div
            className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-primary-container/30 blur-3xl"
            aria-hidden="true"
          />
          <div className="relative">
            <Link to="/" className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-md bg-primary-container text-on-primary-container">
                <Icon name="camera" className="text-title-lg" />
              </span>
              <span className="font-display text-headline-md text-on-surface">PixelVerse</span>
            </Link>
            <h2 className="mt-10 font-display text-display-md-mobile text-on-surface">
              Your next favorite frame is waiting.
            </h2>
            <p className="mt-3 font-body text-body-md text-on-surface-variant">
              Sign in to appreciate photos, follow creators, unlock licenses and manage your
              portfolio.
            </p>
          </div>
          <ul className="relative mt-10 space-y-4">
            {HIGHLIGHTS.map((item) => (
              <li key={item.title} className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary-container/20 text-primary">
                  <Icon name={item.icon} className="text-body-lg" />
                </span>
                <div>
                  <p className="font-title text-label-lg text-on-surface">{item.title}</p>
                  <p className="mt-0.5 font-body text-body-sm text-on-surface-variant">
                    {item.text}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </aside>

        <div className="p-gutter-lg sm:p-gutter-xl">
          <p className="font-label text-label-md uppercase tracking-[0.18em] text-primary">
            Welcome back
          </p>
          <h1 className="mt-2 font-display text-headline-lg text-on-surface">
            Log in to PixelVerse
          </h1>
          <p className="mt-2 font-body text-body-md text-on-surface-variant">
            Like photos, join the conversation and manage your collection.
          </p>

          <form onSubmit={handleSubmit} className="mt-7 space-y-gutter-md">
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
            <button type="submit" className="btn btn-primary w-full py-3" disabled={submitting}>
              {submitting ? 'Logging in…' : 'Log in'}
              {!submitting ? <Icon name="arrow_forward" /> : null}
            </button>
          </form>

          <p className="mt-6 text-center font-body text-body-sm text-on-surface-variant">
            New to PixelVerse?{' '}
            <Link to={registerLink} className="font-medium text-primary transition hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
