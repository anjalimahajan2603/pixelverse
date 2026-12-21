import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { fetchUnreadCount } from '../api/messages'
import { useAuth } from './AuthContext'

const UnreadMessagesContext = createContext(null)
const BASE_TITLE = 'PixelVerse'
const POLL_INTERVAL_MS = 25000

export function formatUnreadCount(value) {
  const count = Math.max(0, Number(value) || 0)
  return count > 99 ? '99+' : String(count)
}

export function unreadMessagesAriaLabel(count) {
  const total = Math.max(0, Number(count) || 0)
  return `Messages, ${total} unread ${total === 1 ? 'message' : 'messages'}`
}

export function UnreadMessagesProvider({ children }) {
  const { isAuthenticated, ready, user } = useAuth()
  const [unreadCount, setUnreadCount] = useState(0)
  const inFlightRef = useRef(false)
  const authenticatedRef = useRef(isAuthenticated)

  useEffect(() => {
    authenticatedRef.current = isAuthenticated
  }, [isAuthenticated])

  const refreshUnread = useCallback(async () => {
    if (!isAuthenticated) {
      setUnreadCount(0)
      return 0
    }
    if (inFlightRef.current) return null
    inFlightRef.current = true
    try {
      const data = await fetchUnreadCount()
      if (!authenticatedRef.current) return null
      const next = Math.max(0, Number(data?.unreadCount) || 0)
      setUnreadCount(next)
      return next
    } catch {
      return null
    } finally {
      inFlightRef.current = false
    }
  }, [isAuthenticated])

  useEffect(() => {
    if (!ready) return undefined
    if (!isAuthenticated) {
      setUnreadCount(0)
      return undefined
    }

    let disposed = false
    function refreshIfVisible() {
      if (!disposed && document.visibilityState === 'visible') {
        refreshUnread()
      }
    }
    function handleFocus() {
      if (!disposed) refreshUnread()
    }

    refreshIfVisible()
    const timer = window.setInterval(refreshIfVisible, POLL_INTERVAL_MS)
    window.addEventListener('focus', handleFocus)
    document.addEventListener('visibilitychange', refreshIfVisible)

    return () => {
      disposed = true
      window.clearInterval(timer)
      window.removeEventListener('focus', handleFocus)
      document.removeEventListener('visibilitychange', refreshIfVisible)
    }
  }, [ready, isAuthenticated, user?.id, refreshUnread])

  useEffect(() => {
    document.title = unreadCount > 0 ? `(${unreadCount}) ${BASE_TITLE}` : BASE_TITLE
  }, [unreadCount])

  const value = useMemo(
    () => ({ unreadCount, refreshUnread, setUnreadCount }),
    [unreadCount, refreshUnread],
  )

  return (
    <UnreadMessagesContext.Provider value={value}>
      {children}
    </UnreadMessagesContext.Provider>
  )
}

export function useUnreadMessages() {
  const context = useContext(UnreadMessagesContext)
  if (!context) {
    throw new Error('useUnreadMessages must be used within an UnreadMessagesProvider')
  }
  return context
}
