import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getErrorMessage } from '../api/client'
import { reactToPhoto, toggleBookmark } from '../api/photos'
import { useAuth } from '../context/AuthContext'
import Alert from './Alert'
import Icon from './Icon'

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
    <div className="card mt-gutter-md p-gutter-md">
      <div className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <div
            className="flex items-center gap-1 rounded-full border border-outline-variant bg-surface-container-low p-1"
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
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 font-body text-body-sm transition duration-state-change ease-state-change focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 disabled:opacity-60 ${
                    selected
                      ? 'bg-primary-container/25 text-primary ring-1 ring-primary/50'
                      : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'
                  }`}
                >
                  <span className="text-base leading-none" aria-hidden="true">
                    {reaction.emoji}
                  </span>
                  {count > 0 ? (
                    <span className="font-mono text-mono-sm tabular-nums">{count}</span>
                  ) : null}
                </button>
              )
            })}
          </div>
          <span className="font-label text-label-md text-on-surface-variant">
            {total} appreciation{total === 1 ? '' : 's'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm">
          <button type="button" onClick={scrollToComments} className="btn btn-secondary py-2">
            <Icon name="chat_bubble_outline" className="text-body-lg" />
            {photo.commentCount} {photo.commentCount === 1 ? 'Comment' : 'Comments'}
          </button>

          <button
            type="button"
            onClick={handleBookmark}
            disabled={bookmarkPending}
            aria-pressed={photo.bookmarked}
            className={`btn py-2 ${
              photo.bookmarked
                ? 'border border-primary/40 bg-primary-container/15 text-primary'
                : 'btn-secondary'
            }`}
          >
            <Icon name="bookmark" filled={Boolean(photo.bookmarked)} className="text-body-lg" />
            {bookmarkPending ? 'Saving…' : photo.bookmarked ? 'Saved' : 'Bookmark'}
          </button>

          <button type="button" onClick={handleShare} className="btn btn-secondary py-2">
            <Icon name="share" className="text-body-lg" />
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
