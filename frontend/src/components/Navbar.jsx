import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import {
  formatUnreadCount,
  unreadMessagesAriaLabel,
  useUnreadMessages,
} from '../context/UnreadMessagesContext'
import Avatar from './Avatar'
import Icon from './Icon'

const linkBase =
  'py-1 font-label text-label-lg transition-colors duration-state-change ease-state-change'

export default function Navbar() {
  const { user, ready, isAuthenticated, logout } = useAuth()
  const { unreadCount } = useUnreadMessages()
  const navigate = useNavigate()
  const location = useLocation()
  const [open, setOpen] = useState(false)
  const [navSearch, setNavSearch] = useState('')
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const noticesRef = useRef(null)

  const params = new URLSearchParams(location.search)
  const marketplaceActive = location.pathname === '/' && params.get('sort') === 'most_appreciated'

  useEffect(() => {
    setOpen(false)
    setNotificationsOpen(false)
  }, [location.pathname, location.search])

  useEffect(() => {
    if (!notificationsOpen) return undefined
    function handleClick(event) {
      if (noticesRef.current && !noticesRef.current.contains(event.target)) {
        setNotificationsOpen(false)
      }
    }
    function handleKey(event) {
      if (event.key === 'Escape') setNotificationsOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleClick)
      document.removeEventListener('keydown', handleKey)
    }
  }, [notificationsOpen])

  function handleSearch(event) {
    event.preventDefault()
    const query = navSearch.trim()
    navigate(query ? `/?q=${encodeURIComponent(query)}` : '/')
    setOpen(false)
  }

  function handleLogout() {
    logout()
    setOpen(false)
    navigate('/')
  }

  function navClass({ isActive }) {
    return `${linkBase} ${
      isActive
        ? 'border-b-2 border-primary text-primary'
        : 'text-on-surface-variant hover:text-on-surface'
    }`
  }

  function renderAuthControls(mobile = false) {
    if (!ready) {
      return (
        <span
          className="h-8 w-8 animate-spin rounded-full border-2 border-outline-variant border-t-primary"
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
            className={`flex items-center gap-2 rounded-full p-0.5 transition hover:bg-surface-container ${
              mobile ? 'justify-start' : ''
            }`}
            aria-label="Your profile"
          >
            <Avatar user={user} className="h-10 w-10" />
            {mobile ? (
              <span className="min-w-0 max-w-[10rem]">
                <span className="block truncate font-title text-title-md text-on-surface">
                  {user.displayName || `@${user.username}`}
                </span>
                {user.displayName ? (
                  <span className="block truncate font-mono text-mono-sm text-outline">
                    @{user.username}
                  </span>
                ) : null}
              </span>
            ) : null}
          </Link>
          {mobile ? (
            <div className="mt-3 grid gap-2">
              <Link to="/dashboard" onClick={() => setOpen(false)} className="btn btn-secondary w-full">
                <Icon name="dashboard" /> Dashboard
              </Link>
              <Link to="/purchases" onClick={() => setOpen(false)} className="btn btn-secondary w-full">
                <Icon name="download" /> My Downloads
              </Link>
              <button type="button" onClick={handleLogout} className="btn btn-ghost w-full">
                <Icon name="logout" /> Log out
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Log out"
              title="Log out"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-surface-container text-on-surface-variant transition hover:bg-surface-container-high hover:text-on-surface"
            >
              <Icon name="logout" className="text-title-lg" />
            </button>
          )}
        </>
      )
    }
    return (
      <div className={mobile ? 'mt-3 grid gap-2' : 'flex items-center gap-2'}>
        <Link
          to="/login"
          onClick={() => setOpen(false)}
          className={`btn btn-ghost ${mobile ? 'w-full' : 'py-2'}`}
        >
          Log in
        </Link>
        <Link
          to="/register"
          onClick={() => setOpen(false)}
          className={`btn btn-primary ${mobile ? 'w-full' : 'py-2'}`}
        >
          Join free
        </Link>
      </div>
    )
  }

  function utilityLink(to, icon, label, active = false, count = 0) {
    const badgeCount = Math.max(0, Number(count) || 0)
    const accessibleLabel = badgeCount > 0 ? unreadMessagesAriaLabel(badgeCount) : label
    return (
      <Link
        to={to}
        aria-label={accessibleLabel}
        title={accessibleLabel}
        className={`inline-flex h-10 w-10 items-center justify-center rounded-full bg-surface-container transition duration-state-change ease-state-change hover:bg-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
          active ? 'text-primary' : 'text-on-surface-variant hover:text-on-surface'
        }`}
      >
        <span className="relative inline-flex">
          <Icon name={icon} filled={active} className="text-title-lg" />
          {badgeCount > 0 ? (
            <span
              key={badgeCount}
              className="absolute -right-2 -top-2 inline-flex h-[1.125rem] min-w-[1.125rem] animate-unread-pop items-center justify-center rounded-full border-2 border-surface-container-lowest bg-red-500 px-1 font-mono text-[10px] font-bold leading-none text-white motion-reduce:animate-none"
            >
              {formatUnreadCount(badgeCount)}
            </span>
          ) : null}
        </span>
      </Link>
    )
  }

  return (
    <header className="sticky top-0 z-30 border-b border-outline-variant bg-surface-container-lowest/95 backdrop-blur-xl">
      <div className="mx-auto flex h-20 max-w-[1440px] items-center justify-between gap-gutter-md px-gutter-md sm:px-gutter-lg lg:px-gutter-xl">
        <div className="flex min-w-0 flex-1 items-center gap-gutter-lg lg:gap-gutter-xl">
          <Link
            to="/"
            className="flex shrink-0 items-center gap-gutter-sm rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            aria-label="PixelVerse home"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-md bg-primary-container text-on-primary-container">
              <Icon name="camera" className="text-title-lg" />
            </span>
            <span className="font-display text-headline-md tracking-tight text-on-surface">
              PixelVerse
            </span>
          </Link>

          <form
            role="search"
            onSubmit={handleSearch}
            className="relative hidden w-full max-w-md items-center rounded-full border border-outline-variant bg-surface-container px-gutter-md py-2 transition-colors duration-state-change ease-state-change focus-within:border-primary md:flex"
          >
            <Icon name="search" className="mr-gutter-sm text-body-lg text-outline" />
            <input
              type="search"
              value={navSearch}
              onChange={(event) => setNavSearch(event.target.value)}
              aria-label="Search photos, creators, or tags"
              placeholder="Search photos, creators, tags..."
              className="w-full border-0 bg-transparent p-0 font-body text-body-md text-on-surface placeholder:text-outline focus:outline-none focus:ring-0"
            />
          </form>
        </div>

        <nav aria-label="Primary navigation" className="hidden shrink-0 items-center gap-gutter-lg lg:flex">
          <NavLink to="/" end className={() => `${linkBase} ${!marketplaceActive ? 'border-b-2 border-primary text-primary' : 'text-on-surface-variant hover:text-on-surface'}`}>
            Explore
          </NavLink>
          <Link
            to="/?sort=most_appreciated"
            className={`${linkBase} ${
              marketplaceActive
                ? 'border-b-2 border-primary text-primary'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            Marketplace
          </Link>
        </nav>

        <div className="flex shrink-0 items-center gap-gutter-sm sm:gap-gutter-md">
          <Link
            to="/upload"
            className="hidden items-center justify-center gap-gutter-sm rounded-md bg-primary-container px-gutter-md py-2 font-label text-label-lg text-on-primary-container transition duration-state-change ease-state-change hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:inline-flex"
          >
            <Icon name="cloud_upload" className="text-body-lg" />
            <span>Upload</span>
          </Link>

          <div className="hidden items-center gap-gutter-sm sm:flex">
            {utilityLink(
              isAuthenticated ? '/messages' : '/login?redirect=%2Fmessages',
              'chat_bubble',
              'Messages',
              location.pathname.startsWith('/messages'),
              unreadCount,
            )}

            <div className="relative" ref={noticesRef}>
              <button
                type="button"
                onClick={() => setNotificationsOpen((value) => !value)}
                aria-label="Notifications"
                aria-expanded={notificationsOpen}
                className="relative inline-flex h-10 w-10 items-center justify-center rounded-full bg-surface-container text-on-surface-variant transition hover:bg-surface-container-high hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <Icon name="notifications" className="text-title-lg" />
              </button>
              {notificationsOpen ? (
                <div className="absolute right-0 top-12 w-64 rounded-lg border border-outline-variant bg-surface-container p-gutter-md shadow-surface">
                  <div className="flex items-center gap-2">
                    <Icon name="notifications_none" className="text-primary" />
                    <p className="font-title text-title-md text-on-surface">Notifications</p>
                  </div>
                  <p className="mt-2 font-body text-body-sm text-on-surface-variant">
                    You&apos;re all caught up. New activity on your photos will appear here.
                  </p>
                </div>
              ) : null}
            </div>
          </div>

          <div className="hidden items-center gap-gutter-sm md:flex">{renderAuthControls()}</div>

          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-surface-container text-on-surface-variant transition hover:bg-surface-container-high hover:text-on-surface md:hidden"
            aria-label="Toggle navigation"
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
          >
            <Icon name={open ? 'close' : 'menu'} className="text-title-lg" />
          </button>
        </div>
      </div>

      {open ? (
        <div className="border-t border-outline-variant bg-surface-container-low px-gutter-md py-gutter-md md:hidden">
          <form
            role="search"
            onSubmit={handleSearch}
            className="mb-3 flex items-center rounded-full border border-outline-variant bg-surface-container px-gutter-md py-2 focus-within:border-primary"
          >
            <Icon name="search" className="mr-gutter-sm text-body-lg text-outline" />
            <input
              type="search"
              value={navSearch}
              onChange={(event) => setNavSearch(event.target.value)}
              aria-label="Search photos"
              placeholder="Search photos, creators, tags..."
              className="w-full border-0 bg-transparent p-0 font-body text-body-md text-on-surface placeholder:text-outline focus:outline-none focus:ring-0"
            />
          </form>
          <nav className="grid gap-1" aria-label="Mobile navigation">
            <NavLink to="/" end onClick={() => setOpen(false)} className={navClass}>
              Explore
            </NavLink>
            <Link
              to="/?sort=most_appreciated"
              onClick={() => setOpen(false)}
              className={`${linkBase} text-on-surface-variant hover:text-on-surface`}
            >
              Marketplace
            </Link>
            <Link
              to="/upload"
              onClick={() => setOpen(false)}
              className={`${linkBase} text-on-surface-variant hover:text-on-surface`}
            >
              Upload Photo
            </Link>
            <Link
              to={isAuthenticated ? '/messages' : '/login?redirect=%2Fmessages'}
              onClick={() => setOpen(false)}
              aria-label={unreadCount > 0 ? unreadMessagesAriaLabel(unreadCount) : 'Messages'}
              className={`${linkBase} flex items-center justify-between text-on-surface-variant hover:text-on-surface`}
            >
              <span>Messages</span>
              {unreadCount > 0 ? (
                <span
                  key={unreadCount}
                  className="inline-flex h-[1.125rem] min-w-[1.125rem] animate-unread-pop items-center justify-center rounded-full border-2 border-surface-container-low bg-red-500 px-1 font-mono text-[10px] font-bold leading-none text-white motion-reduce:animate-none"
                >
                  {formatUnreadCount(unreadCount)}
                </span>
              ) : null}
            </Link>
          </nav>
          {renderAuthControls(true)}
        </div>
      ) : null}
    </header>
  )
}
