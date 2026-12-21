import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { getErrorMessage } from '../api/client'
import Alert from '../components/Alert'
import Icon from '../components/Icon'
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
              Share your vision. Keep your originals light.
            </h2>
            <p className="mt-3 font-body text-body-md text-on-surface-variant">
              Create a free account to publish photos, build a following and sell licenses with
              instant delivery.
            </p>
          </div>
          <div className="relative mt-10 rounded-lg border border-outline-variant bg-surface-container-low p-gutter-md">
            <div className="flex items-center gap-2 text-primary">
              <Icon name="bolt" className="text-body-lg" />
              <span className="font-title text-label-lg">Built-in compression</span>
            </div>
            <p className="mt-1.5 font-body text-body-sm text-on-surface-variant">
              Upload faster and save storage without leaving your browser.
            </p>
          </div>
        </aside>

        <div className="p-gutter-lg sm:p-gutter-xl">
          <p className="font-label text-label-md uppercase tracking-[0.18em] text-primary">
            Join PixelVerse
          </p>
          <h1 className="mt-2 font-display text-headline-lg text-on-surface">
            Create your account
          </h1>
          <p className="mt-2 font-body text-body-md text-on-surface-variant">
            It only takes a minute to start sharing and selling your photography.
          </p>

          <form onSubmit={handleSubmit} className="mt-7 space-y-gutter-md">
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
              <p className="mt-1.5 font-body text-body-sm text-outline">
                Letters, numbers, underscores and dots. 3–30 characters.
              </p>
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
            <div className="grid gap-gutter-md sm:grid-cols-2">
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
                  placeholder="Repeat password"
                />
              </div>
            </div>
            {error ? (
              <Alert tone="error" onClose={() => setError('')}>
                {error}
              </Alert>
            ) : null}
            <button type="submit" className="btn btn-primary w-full py-3" disabled={submitting}>
              {submitting ? 'Creating account…' : 'Create account'}
              {!submitting ? <Icon name="arrow_forward" /> : null}
            </button>
          </form>

          <p className="mt-6 text-center font-body text-body-sm text-on-surface-variant">
            Already have an account?{' '}
            <Link to={loginLink} className="font-medium text-primary transition hover:underline">
              Log in
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
