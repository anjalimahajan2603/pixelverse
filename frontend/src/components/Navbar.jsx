import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import { initials } from '../utils/format'

const linkClass = ({ isActive }) =>
  `rounded-lg px-3 py-2 text-sm font-medium transition ${
    isActive ? 'bg-surface-2 text-ink' : 'text-muted hover:bg-surface-2 hover:text-ink'
  }`

function ThemeButton() {
  const { isDark, toggleTheme } = useTheme()
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      className="btn btn-ghost h-9 w-9 p-0"
    >
      {isDark ? (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
          <path d="M21 12.8A8.5 8.5 0 1 1 11.2 3a6.8 6.8 0 0 0 9.8 9.8Z" />
        </svg>
      )}
    </button>
  )
}

export default function Navbar() {
  const { user, ready, isAuthenticated, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()

  const links = [
    { to: '/', label: 'Discover', end: true },
    { to: '/upload', label: 'Upload' },
    ...(isAuthenticated
      ? [
          { to: '/dashboard', label: 'Dashboard' },
          { to: '/purchases', label: 'Purchases' },
        ]
      : []),
  ]

  function handleLogout() {
    logout()
    setOpen(false)
    navigate('/')
  }

  function renderAuthControls(mobile = false) {
    if (!ready) {
      return (
        <span
          className="h-8 w-8 animate-spin rounded-full border-2 border-line border-t-accent"
          aria-label="Checking session"
        />
      )
    }
    if (user) {
      return (
        <>
          <Link
            to={`/u/${user.username}`}
            onClick={() => setOpen(false)}
            className={`flex items-center gap-2 rounded-xl px-2 py-1.5 transition hover:bg-surface-2 ${
              mobile ? 'justify-start' : ''
            }`}
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-accent/20 text-xs font-bold text-accent">
              {user.avatarUrl ? (
                <img src={user.avatarUrl} alt={user.username} className="h-full w-full object-cover" />
              ) : (
                initials(user.username)
              )}
            </span>
            <span className="max-w-[9rem] truncate text-sm font-medium text-ink">
              @{user.username}
            </span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className={`btn btn-ghost py-2 text-xs ${mobile ? 'w-full' : 'px-3'}`}
          >
            Log out
          </button>
        </>
      )
    }
    return (
      <>
        <Link
          to="/login"
          onClick={() => setOpen(false)}
          className={`btn btn-ghost py-2 ${mobile ? 'w-full' : 'px-3'}`}
        >
          Log in
        </Link>
        <Link
          to="/register"
          onClick={() => setOpen(false)}
          className={`btn btn-primary py-2 ${mobile ? 'w-full' : 'px-4'}`}
        >
          Join free
        </Link>
      </>
    )
  }

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6">
          <Link to="/" onClick={() => setOpen(false)} className="flex shrink-0 items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-neutral-950">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5">
                <circle cx="12" cy="12" r="9" />
                <circle cx="12" cy="12" r="3" />
                <path d="M12 3v6M4.2 7.5l5.2 3M19.8 7.5l-5.2 3M4.2 16.5l5.2-3M19.8 16.5l-5.2-3M12 21v-6" />
              </svg>
            </span>
            <span className="text-lg font-bold tracking-tight text-ink">
              Pixel<span className="text-accent">Verse</span>
            </span>
          </Link>
          <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
            {links.map((link) => (
              <NavLink key={link.to} to={link.to} end={link.end} className={linkClass}>
                {link.label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-1.5">
          <ThemeButton />
          <div className="hidden items-center gap-2 md:flex">{renderAuthControls()}</div>
          <button
            type="button"
            className="btn btn-ghost h-9 w-9 p-0 md:hidden"
            aria-label="Toggle navigation"
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5">
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5">
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {open ? (
        <div className="border-t border-line bg-surface px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobile">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                onClick={() => setOpen(false)}
                className={linkClass}
              >
                {link.label}
              </NavLink>
            ))}
          </nav>
          <div className="mt-4 flex flex-col gap-2 border-t border-line pt-4">
            {renderAuthControls(true)}
          </div>
        </div>
      ) : null}
    </header>
  )
}
