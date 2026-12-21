import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { getErrorMessage } from '../api/client'
import {
  fetchConversations,
  fetchMessages,
  markConversationRead as markConversationReadRequest,
  sendMessage,
  startConversation,
} from '../api/messages'
import Alert from '../components/Alert'
import Avatar from '../components/Avatar'
import EmptyState from '../components/EmptyState'
import Icon from '../components/Icon'
import Spinner from '../components/Spinner'
import { useAuth } from '../context/AuthContext'
import {
  formatUnreadCount,
  useUnreadMessages,
} from '../context/UnreadMessagesContext'
import {
  formatConversationTime,
  formatDate,
  formatTime,
} from '../utils/format'

function messageTimestamp(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const now = new Date()
  if (date.toDateString() === now.toDateString()) return formatTime(date)
  return `${formatDate(date)}, ${formatTime(date)}`
}

function sortConversations(list) {
  return [...list].sort((a, b) => {
    const aTime = a.lastMessageAt ? new Date(a.lastMessageAt).getTime() : 0
    const bTime = b.lastMessageAt ? new Date(b.lastMessageAt).getTime() : 0
    return bTime - aTime
  })
}

export default function Messages() {
  const { user } = useAuth()
  const { refreshUnread, setUnreadCount } = useUnreadMessages()
  const [searchParams, setSearchParams] = useSearchParams()
  const targetUsername = searchParams.get('to')

  const [conversations, setConversations] = useState([])
  const [loadingConversations, setLoadingConversations] = useState(true)
  const [conversationsError, setConversationsError] = useState('')
  const [actionError, setActionError] = useState('')
  const [conversationsReloadKey, setConversationsReloadKey] = useState(0)

  const [selectedId, setSelectedId] = useState(null)
  const [messages, setMessages] = useState([])
  const [loadingMessages, setLoadingMessages] = useState(false)
  const [threadError, setThreadError] = useState('')
  const [threadReloadKey, setThreadReloadKey] = useState(0)
  const [mobileView, setMobileView] = useState('list')
  const [desktopLayout, setDesktopLayout] = useState(() =>
    window.matchMedia('(min-width: 1024px)').matches,
  )

  const [search, setSearch] = useState('')
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [composerError, setComposerError] = useState('')

  const scrollRef = useRef(null)
  const startingRef = useRef('')
  const seenIncomingIdsRef = useRef(new Set())

  useEffect(() => {
    const mediaQuery = window.matchMedia('(min-width: 1024px)')
    function handleChange(event) {
      setDesktopLayout(event.matches)
    }
    setDesktopLayout(mediaQuery.matches)
    mediaQuery.addEventListener('change', handleChange)
    return () => mediaQuery.removeEventListener('change', handleChange)
  }, [])

  const loadConversations = useCallback(async (showSpinner = false) => {
    if (showSpinner) setLoadingConversations(true)
    try {
      const data = await fetchConversations()
      const list = Array.isArray(data) ? data : []
      setConversations(sortConversations(list))
      setConversationsError('')
      setSelectedId((previous) => {
        if (previous && list.some((item) => item.id === previous)) return previous
        return list.length > 0 ? list[0].id : null
      })
    } catch (err) {
      if (showSpinner) {
        setConversationsError(
          getErrorMessage(err, 'Could not load your conversations. Please try again.'),
        )
      }
    } finally {
      if (showSpinner) setLoadingConversations(false)
    }
  }, [])

  const markThreadRead = useCallback(
    async (conversationId) => {
      try {
        const data = await markConversationReadRequest(conversationId)
        setUnreadCount(Math.max(0, Number(data?.unreadCount) || 0))
        setConversations((previous) =>
          previous.map((item) =>
            item.id === conversationId ? { ...item, unreadCount: 0 } : item,
          ),
        )
      } catch {
        // Loading messages already marks this thread read on the server.
      }
    },
    [setUnreadCount],
  )

  useEffect(() => {
    loadConversations(true)
  }, [loadConversations, conversationsReloadKey])

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadConversations(false)
      }
    }, 15000)
    return () => window.clearInterval(timer)
  }, [loadConversations])

  useEffect(() => {
    if (!targetUsername || !user) return undefined
    const key = `${targetUsername}:${user.id}`
    if (startingRef.current === key) return undefined
    startingRef.current = key
    let cancelled = false
    setActionError('')
    startConversation(targetUsername)
      .then((conversation) => {
        if (cancelled) return
        setConversations((previous) => {
          const without = previous.filter((item) => item.id !== conversation.id)
          return sortConversations([conversation, ...without])
        })
        setSelectedId(conversation.id)
        setMobileView('thread')
        setSearch('')
        setSearchParams(
          (previous) => {
            const next = new URLSearchParams(previous)
            next.delete('to')
            return next
          },
          { replace: true },
        )
      })
      .catch((err) => {
        if (!cancelled) {
          setActionError(getErrorMessage(err, 'Could not start that conversation.'))
        }
      })
      .finally(() => {
        if (!cancelled && startingRef.current === key) {
          // Allow a future explicit retry from the same profile link.
          startingRef.current = ''
        }
      })
    return () => {
      cancelled = true
    }
  }, [targetUsername, user, setSearchParams])

  const threadVisible = desktopLayout || mobileView === 'thread'

  useEffect(() => {
    if (!selectedId) {
      setMessages([])
      setLoadingMessages(false)
      setThreadError('')
      return undefined
    }
    if (!threadVisible) {
      setLoadingMessages(false)
      return undefined
    }
    let cancelled = false
    let firstLoad = true
    seenIncomingIdsRef.current = new Set()
    setMessages([])
    setDraft('')
    setComposerError('')
    setThreadError('')
    setLoadingMessages(true)

    async function loadMessages() {
      try {
        const data = await fetchMessages(selectedId)
        if (cancelled) return
        const list = Array.isArray(data) ? data : []
        setMessages(list)
        const incoming = list.filter((message) => message.sender?.id !== user?.id)
        const seen = seenIncomingIdsRef.current
        const hasNewIncoming = incoming.some((message) => !seen.has(message.id))
        incoming.forEach((message) => seen.add(message.id))
        setThreadError('')
        setConversations((previous) =>
          previous.map((item) =>
            item.id === selectedId ? { ...item, unreadCount: 0 } : item,
          ),
        )
        if (firstLoad || hasNewIncoming) {
          markThreadRead(selectedId)
        }
      } catch (err) {
        if (cancelled || !firstLoad) return
        setThreadError(getErrorMessage(err, 'Could not load this conversation.'))
      } finally {
        if (!cancelled && firstLoad) {
          setLoadingMessages(false)
          firstLoad = false
        }
      }
    }

    loadMessages()
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadMessages()
      }
    }, 5000)
    return () => {
      cancelled = true
      window.clearInterval(timer)
    }
  }, [selectedId, user?.id, threadReloadKey, threadVisible, markThreadRead])

  useEffect(() => {
    if (!scrollRef.current) return
    scrollRef.current.scrollTop = scrollRef.current.scrollHeight
  }, [messages, loadingMessages])

  const selectedConversation = useMemo(
    () => conversations.find((item) => item.id === selectedId) || null,
    [conversations, selectedId],
  )

  const totalUnread = useMemo(
    () => conversations.reduce((sum, item) => sum + Number(item.unreadCount || 0), 0),
    [conversations],
  )

  const visibleConversations = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return conversations
    return conversations.filter((item) => {
      const username = String(item.otherUser?.username || '').toLowerCase()
      const last = String(item.lastMessage || '').toLowerCase()
      return username.includes(query) || last.includes(query)
    })
  }, [conversations, search])

  function openConversation(id) {
    setSelectedId(id)
    setMobileView('thread')
  }

  async function handleSend(event) {
    event?.preventDefault()
    const content = draft.trim()
    if (!content || !selectedId || sending) return
    setSending(true)
    setComposerError('')
    try {
      const created = await sendMessage(selectedId, content)
      setMessages((previous) =>
        previous.some((message) => message.id === created.id)
          ? previous
          : [...previous, created],
      )
      setDraft('')
      setConversations((previous) =>
        sortConversations(
          previous.map((item) =>
            item.id === selectedId
              ? {
                  ...item,
                  lastMessage: created.content,
                  lastMessageAt: created.createdAt,
                  unreadCount: 0,
                }
              : item,
          ),
        ),
      )
      refreshUnread()
    } catch (err) {
      setComposerError(getErrorMessage(err, 'Could not send your message. Please try again.'))
    } finally {
      setSending(false)
    }
  }

  function handleComposerKeyDown(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      handleSend(event)
    }
  }

  return (
    <div className="page-container">
      <div className="flex flex-wrap items-end justify-between gap-gutter-md">
        <div>
          <p className="font-label text-label-md uppercase tracking-[0.18em] text-outline">
            Inbox
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-gutter-sm">
            <h1 className="font-display text-display-md-mobile text-on-surface sm:text-headline-lg">
              Messages
            </h1>
            {totalUnread > 0 ? (
              <span className="chip border-primary/30 bg-primary-container/20 text-primary">
                {totalUnread} unread
              </span>
            ) : null}
          </div>
          <p className="mt-2 font-body text-body-md text-on-surface-variant">
            Private conversations with photographers and buyers.
          </p>
        </div>
        <Link to="/" className="btn btn-secondary">
          <Icon name="explore" />
          Find creators
        </Link>
      </div>

      {actionError ? (
        <Alert tone="error" className="mt-5" onClose={() => setActionError('')}>
          {actionError}
        </Alert>
      ) : null}

      <div className="mt-6 overflow-hidden rounded-xl border border-outline-variant bg-surface-container-low">
        <div className="grid h-[calc(100vh-15rem)] min-h-[32rem] max-h-[50rem] lg:grid-cols-[22rem_minmax(0,1fr)]">
          <aside
            className={`${
              mobileView === 'thread' ? 'hidden lg:flex' : 'flex'
            } min-h-0 flex-col border-b border-outline-variant lg:border-b-0 lg:border-r`}
            aria-label="Conversations"
          >
            <div className="shrink-0 border-b border-outline-variant p-gutter-md">
              <div className="flex items-center rounded-full border border-outline-variant bg-surface-container px-gutter-md py-2 focus-within:border-primary">
                <Icon name="search" className="mr-gutter-sm text-body-lg text-outline" />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  aria-label="Search conversations"
                  placeholder="Search conversations..."
                  className="w-full border-0 bg-transparent p-0 font-body text-body-md text-on-surface placeholder:text-outline focus:outline-none focus:ring-0"
                />
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto">
              {loadingConversations ? (
                <Spinner label="Loading conversations…" className="py-8" />
              ) : conversationsError ? (
                <div className="space-y-3 p-gutter-md">
                  <Alert tone="error">{conversationsError}</Alert>
                  <button
                    type="button"
                    className="btn btn-secondary w-full"
                    onClick={() => setConversationsReloadKey((key) => key + 1)}
                  >
                    Try again
                  </button>
                </div>
              ) : visibleConversations.length === 0 ? (
                <div className="p-gutter-md">
                  <p className="text-center font-body text-body-sm text-on-surface-variant">
                    {conversations.length === 0
                      ? 'No conversations yet. Open a creator profile and select Message to start one.'
                      : 'No conversations match your search.'}
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-outline-variant/60">
                  {visibleConversations.map((conversation) => {
                    const other = conversation.otherUser || {}
                    const active = conversation.id === selectedId
                    const unread = Number(conversation.unreadCount || 0)
                    return (
                      <li key={conversation.id}>
                        <button
                          type="button"
                          onClick={() => openConversation(conversation.id)}
                          aria-current={active ? 'true' : undefined}
                          className={`flex w-full items-start gap-3 px-gutter-md py-3.5 text-left transition duration-state-change ease-state-change ${
                            active
                              ? 'bg-surface-container-high'
                              : 'hover:bg-surface-container-high/60'
                          }`}
                        >
                          <Avatar user={other} className="h-11 w-11" />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-baseline justify-between gap-2">
                              <span
                                className={`truncate font-title text-title-md ${
                                  unread > 0
                                    ? 'font-bold text-on-surface'
                                    : 'text-on-surface'
                                }`}
                              >
                                {other.username || 'Creator'}
                              </span>
                              <span className="shrink-0 font-body text-body-sm text-outline">
                                {formatConversationTime(
                                  conversation.lastMessageAt || conversation.updatedAt,
                                )}
                              </span>
                            </div>
                            <div className="mt-1 flex items-center justify-between gap-2">
                              <span
                                className={`truncate font-body text-body-sm ${
                                  unread > 0
                                    ? 'font-medium text-on-surface'
                                    : 'text-on-surface-variant'
                                }`}
                              >
                                {conversation.lastMessage || 'Start the conversation'}
                              </span>
                              {unread > 0 ? (
                                <span
                                  aria-label={`${unread} unread ${unread === 1 ? 'message' : 'messages'}`}
                                  className="inline-flex h-[1.25rem] min-w-[1.25rem] shrink-0 items-center justify-center rounded-full bg-red-500 px-1 font-mono text-[10px] font-bold leading-none text-white"
                                >
                                  {formatUnreadCount(unread)}
                                </span>
                              ) : null}
                            </div>
                          </div>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          </aside>

          <section
            className={`${
              mobileView === 'thread' ? 'flex' : 'hidden lg:flex'
            } min-h-0 min-w-0 flex-col`}
            aria-label="Conversation"
          >
            {!selectedConversation ? (
              <div className="flex flex-1 items-center justify-center p-gutter-lg">
                <EmptyState
                  icon="forum"
                  title="Select a conversation"
                  description="Choose a conversation from your inbox, or message a creator from their profile to get started."
                  action={
                    <Link to="/" className="btn btn-secondary">
                      Browse creators
                    </Link>
                  }
                />
              </div>
            ) : (
              <>
                <header className="flex shrink-0 items-center justify-between gap-gutter-sm border-b border-outline-variant px-gutter-md py-3">
                  <div className="flex min-w-0 items-center gap-gutter-sm">
                    <button
                      type="button"
                      onClick={() => setMobileView('list')}
                      aria-label="Back to conversations"
                      className="btn btn-ghost h-9 w-9 shrink-0 p-0 lg:hidden"
                    >
                      <Icon name="arrow_back" className="text-body-lg" />
                    </button>
                    <Avatar
                      user={selectedConversation.otherUser}
                      className="h-10 w-10"
                    />
                    <div className="min-w-0">
                      <p className="truncate font-title text-title-md text-on-surface">
                        {selectedConversation.otherUser?.username || 'Creator'}
                      </p>
                      <p className="truncate font-body text-body-sm text-outline">
                        @{selectedConversation.otherUser?.username || 'creator'} · Private
                        conversation
                      </p>
                    </div>
                  </div>
                  <Link
                    to={`/u/${selectedConversation.otherUser?.username || ''}`}
                    className="btn btn-secondary shrink-0 py-2"
                  >
                    <Icon name="person" />
                    <span className="hidden sm:inline">View profile</span>
                  </Link>
                </header>

                <div
                  ref={scrollRef}
                  className="min-h-0 flex-1 space-y-4 overflow-y-auto bg-surface-container-lowest/40 px-gutter-md py-gutter-lg"
                  aria-live="polite"
                >
                  {loadingMessages ? (
                    <Spinner label="Loading messages…" className="py-8" />
                  ) : threadError ? (
                    <div className="space-y-3">
                      <Alert tone="error">{threadError}</Alert>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => setThreadReloadKey((key) => key + 1)}
                      >
                        Reload
                      </button>
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="flex h-full flex-col items-center justify-center text-center">
                      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-surface-container-high text-primary">
                        <Icon name="waving_hand" className="text-title-lg" />
                      </span>
                      <p className="mt-3 font-title text-title-md text-on-surface">
                        Say hello to {selectedConversation.otherUser?.username || 'this creator'}
                      </p>
                      <p className="mt-1 max-w-sm font-body text-body-sm text-on-surface-variant">
                        Ask about a photo, discuss a license, or share feedback on their work.
                      </p>
                    </div>
                  ) : (
                    messages.map((message) => {
                      const own = message.sender?.id === user?.id
                      const senderName = message.sender?.username || 'User'
                      return (
                        <div
                          key={message.id}
                          className={`flex items-end gap-2 ${own ? 'justify-end' : 'justify-start'}`}
                        >
                          {!own ? (
                            <Avatar
                              user={message.sender}
                              className="mb-5 h-7 w-7"
                              textClassName="text-[10px]"
                            />
                          ) : null}
                          <div
                            className={`flex max-w-[85%] flex-col sm:max-w-[70%] ${
                              own ? 'items-end' : 'items-start'
                            }`}
                          >
                            <div
                              className={`rounded-lg px-3.5 py-2.5 font-body text-body-md leading-relaxed ${
                                own
                                  ? 'rounded-br-sm bg-primary-container text-white'
                                  : 'rounded-bl-sm border border-outline-variant bg-surface-container text-on-surface'
                              }`}
                            >
                              <p className="whitespace-pre-line break-words">{message.content}</p>
                            </div>
                            <span className="mt-1 px-1 font-mono text-mono-sm text-outline">
                              {own ? 'You' : `@${senderName}`} ·{' '}
                              {messageTimestamp(message.createdAt)}
                            </span>
                          </div>
                        </div>
                      )
                    })
                  )}
                </div>

                <form
                  onSubmit={handleSend}
                  className="shrink-0 border-t border-outline-variant bg-surface-container-low p-gutter-md"
                >
                  {composerError ? (
                    <Alert tone="error" className="mb-3" onClose={() => setComposerError('')}>
                      {composerError}
                    </Alert>
                  ) : null}
                  <label htmlFor="message-composer" className="sr-only">
                    Write a message
                  </label>
                  <div className="flex items-end gap-gutter-sm">
                    <textarea
                      id="message-composer"
                      rows={1}
                      maxLength={2000}
                      value={draft}
                      onChange={(event) => setDraft(event.target.value)}
                      onKeyDown={handleComposerKeyDown}
                      placeholder={`Message ${selectedConversation.otherUser?.username || 'creator'}…`}
                      className="input max-h-32 min-h-[2.75rem] flex-1 resize-none py-2.5"
                    />
                    <button
                      type="submit"
                      disabled={sending || !draft.trim()}
                      className="btn btn-primary h-11 shrink-0 px-4"
                    >
                      <Icon name={sending ? 'hourglass_top' : 'send'} />
                      <span className="hidden sm:inline">{sending ? 'Sending…' : 'Send'}</span>
                    </button>
                  </div>
                  <p className="mt-1.5 text-right font-mono text-mono-sm text-outline">
                    {draft.length}/2000 · Enter to send · Shift+Enter for a new line
                  </p>
                </form>
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}
