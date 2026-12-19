import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getErrorMessage } from '../api/client'
import { reactToPhoto, toggleBookmark } from '../api/photos'
import { useAuth } from '../context/AuthContext'
import Alert from './Alert'

const REACTIONS = [
  { type: 'LIKE', emoji: '❤️', label: 'Like' },
  { type: 'FIRE', emoji: '🔥', label: 'Fire' },
  { type: 'CLAP', emoji: '👏', label: 'Clap' },
  { type: 'LOVE', emoji: '😍', label: 'Love' },
]

export default function PhotoInteractionBar({ photo, loginUrl, onPhotoUpdate }) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [reactionPending, setReactionPending] = useState(null)
  const [bookmarkPending, setBookmarkPending] = useState(false)
  const [error, setError] = useState('')
  const [shareStatus, setShareStatus] = useState('')

  const counts = photo.reactionCounts || {}
  const total = photo.appreciationCount || 0
  const activeReaction = photo.userReaction || null

  async function handleReact(type) {
    if (!user) {
      navigate(loginUrl)
      return
    }
    if (reactionPending) return
    setReactionPending(type)
    setError('')
    try {
      const result = await reactToPhoto(photo.id, type)
      onPhotoUpdate?.({
        reactionCounts: result.counts,
        appreciationCount: result.total,
        userReaction: result.userReaction,
      })
    } catch (err) {
      setError(getErrorMessage(err, 'Could not update reaction. Please try again.'))
    } finally {
      setReactionPending(null)
    }
  }

  async function handleBookmark() {
    if (!user) {
      navigate(loginUrl)
      return
    }
    if (bookmarkPending) return
    setBookmarkPending(true)
    setError('')
    try {
      const result = await toggleBookmark(photo.id)
      onPhotoUpdate?.({ bookmarked: result.bookmarked })
    } catch (err) {
      setError(getErrorMessage(err, 'Could not update bookmark. Please try again.'))
    } finally {
      setBookmarkPending(false)
    }
  }

  async function handleShare() {
    const url = window.location.href
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url)
      } else {
        const input = document.createElement('textarea')
        input.value = url
        input.setAttribute('readonly', '')
        input.style.position = 'fixed'
        input.style.opacity = '0'
        document.body.appendChild(input)
        input.select()
        const copied = document.execCommand('copy')
        input.remove()
        if (!copied) throw new Error('copy failed')
      }
      setShareStatus('Link copied!')
      window.setTimeout(() => setShareStatus(''), 2500)
    } catch {
      setShareStatus('Could not copy link')
      window.setTimeout(() => setShareStatus(''), 3000)
    }
  }

  function scrollToComments() {
    document.getElementById('comments')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div className="card mt-4 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div
            className="flex items-center gap-1 rounded-2xl border border-line bg-surface-2 p-1.5"
            role="group"
            aria-label="Appreciate this photo"
          >
            {REACTIONS.map((reaction) => {
              const count = counts[reaction.type] || 0
              const selected = activeReaction === reaction.type
              return (
                <button
                  key={reaction.type}
                  type="button"
                  onClick={() => handleReact(reaction.type)}
                  disabled={reactionPending !== null}
                  aria-pressed={selected}
                  aria-label={`${reaction.label} (${count})`}
                  title={`${reaction.label} · ${count}`}
                  className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-sm transition focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 disabled:opacity-60 ${
                    selected
                      ? 'bg-accent/20 text-accent ring-1 ring-accent/50'
                      : 'text-muted hover:bg-surface hover:text-ink'
                  }`}
                >
                  <span className="text-base leading-none" aria-hidden="true">
                    {reaction.emoji}
                  </span>
                  {count > 0 ? (
                    <span className="text-xs font-semibold tabular-nums">{count}</span>
                  ) : null}
                </button>
              )
            })}
          </div>
          <span className="text-xs font-semibold text-muted">
            {total} appreciation{total === 1 ? '' : 's'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={scrollToComments} className="btn btn-secondary py-2 text-xs">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4">
              <path d="M21 12a8.5 8.5 0 0 1-12.2 7.6L3 21l1.4-5.8A8.5 8.5 0 1 1 21 12Z" />
            </svg>
            {photo.commentCount} {photo.commentCount === 1 ? 'Comment' : 'Comments'}
          </button>

          <button
            type="button"
            onClick={handleBookmark}
            disabled={bookmarkPending}
            aria-pressed={photo.bookmarked}
            className={`btn py-2 text-xs ${
              photo.bookmarked
                ? 'border border-accent/40 bg-accent/10 text-accent'
                : 'btn-secondary'
            }`}
          >
            <svg
              viewBox="0 0 24 24"
              fill={photo.bookmarked ? 'currentColor' : 'none'}
              stroke="currentColor"
              strokeWidth="1.8"
              className="h-4 w-4"
            >
              <path d="M6 4.5A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5V21l-6-3.5L6 21V4.5Z" />
            </svg>
            {bookmarkPending ? 'Saving…' : photo.bookmarked ? 'Saved' : 'Bookmark'}
          </button>

          <button type="button" onClick={handleShare} className="btn btn-secondary py-2 text-xs">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4">
              <circle cx="18" cy="5" r="2.5" />
              <circle cx="6" cy="12" r="2.5" />
              <circle cx="18" cy="19" r="2.5" />
              <path d="M8.2 10.8 15.8 6.5M8.2 13.2l7.6 4.3" />
            </svg>
            {shareStatus || 'Share'}
          </button>
        </div>
      </div>

      {error ? (
        <Alert tone="error" className="mt-3" onClose={() => setError('')}>
          {error}
        </Alert>
      ) : null}
    </div>
  )
}
