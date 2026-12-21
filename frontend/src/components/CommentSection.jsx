import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { getErrorMessage } from '../api/client'
import {
  addComment,
  fetchComments,
  pinComment,
  reportComment,
  toggleCommentLike,
} from '../api/photos'
import { useAuth } from '../context/AuthContext'
import { formatDateTime, initials } from '../utils/format'
import Alert from './Alert'
import Spinner from './Spinner'

function RichText({ content }) {
  const parts = String(content || '').split(/(@[A-Za-z0-9_.]+)/g)
  return (
    <>
      {parts.map((part, index) =>
        /^@[A-Za-z0-9_.]+$/.test(part) ? (
          <Link
            key={`${part}-${index}`}
            to={`/u/${part.slice(1)}`}
            className="font-semibold text-accent transition hover:underline"
          >
            {part}
          </Link>
        ) : (
          <span key={`text-${index}`}>{part}</span>
        ),
      )}
    </>
  )
}

function CommentMeta({ comment, compact = false }) {
  const author = comment.author
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <Link
          to={`/u/${author.username}`}
          className="flex items-center gap-2 text-sm font-semibold text-ink transition hover:text-accent"
        >
          <span
            className={`flex ${
              compact ? 'h-6 w-6 text-[9px]' : 'h-7 w-7 text-[10px]'
            } shrink-0 items-center justify-center overflow-hidden rounded-full bg-accent/15 font-bold text-accent`}
          >
            {author.avatarUrl ? (
              <img
                src={author.avatarUrl}
                alt={author.username}
                className="h-full w-full object-cover"
              />
            ) : (
              initials(author.username)
            )}
          </span>
          @{author.username}
        </Link>
        {comment.isPinned ? (
          <span className="chip border-accent/40 bg-accent/10 text-accent">Creator Pin</span>
        ) : null}
        {comment.isReported ? (
          <span className="chip border-danger/30 bg-danger/10 text-danger">Reported</span>
        ) : null}
      </div>
      <span className="text-xs text-muted">{formatDateTime(comment.createdAt)}</span>
    </div>
  )
}

function sortTopLevel(list) {
  const safeList = Array.isArray(list) ? list : []
  return [...safeList].sort((a, b) => {
    const pinDiff = Number(Boolean(b.isPinned)) - Number(Boolean(a.isPinned))
    if (pinDiff !== 0) return pinDiff
    return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  })
}

function patchTree(list, commentId, patch) {
  if (!Array.isArray(list)) return []
  return list.map((comment) => {
    if (comment.id === commentId) return { ...comment, ...patch }
    if (comment.replies?.length) {
      return { ...comment, replies: patchTree(comment.replies, commentId, patch) }
    }
    return comment
  })
}

export default function CommentSection({ photoId, isPhotoOwner, loginUrl, onCountChange }) {
  const { user, ready } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [comments, setComments] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  const [commentText, setCommentText] = useState('')
  const [commentPending, setCommentPending] = useState(false)
  const [commentError, setCommentError] = useState('')

  const [replyingTo, setReplyingTo] = useState(null)
  const [replyText, setReplyText] = useState('')
  const [replyPending, setReplyPending] = useState(false)
  const [replyError, setReplyError] = useState('')

  const [likePending, setLikePending] = useState(null)
  const [pinPending, setPinPending] = useState(null)
  const [reportPending, setReportPending] = useState(null)
  const [actionError, setActionError] = useState('')

  const lastReportedCount = useRef(null)

  const resolvedLoginUrl =
    loginUrl || `/login?redirect=${encodeURIComponent(location.pathname)}`

  useEffect(() => {
    if (!ready) return undefined
    let cancelled = false
    setLoading(true)
    setLoadError('')
    fetchComments(photoId)
      .then((data) => {
        if (cancelled) return
        setComments(Array.isArray(data) ? data : [])
        setReplyingTo(null)
        setReplyText('')
        setReplyError('')
        setActionError('')
      })
      .catch((err) => {
        if (cancelled) return
        setLoadError(getErrorMessage(err, 'Could not load comments. Please try again.'))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [photoId, ready, user?.id, reloadKey])

  const totalCount = useMemo(
    () => comments.reduce((sum, comment) => sum + 1 + (comment.replies?.length || 0), 0),
    [comments],
  )

  useEffect(() => {
    if (loading || loadError) return
    if (lastReportedCount.current === totalCount) return
    lastReportedCount.current = totalCount
    onCountChange?.(totalCount)
  }, [totalCount, loading, loadError, onCountChange])

  function requireAuth() {
    if (!user) {
      navigate(resolvedLoginUrl)
      return false
    }
    return true
  }

  async function handleSubmitComment(event) {
    event.preventDefault()
    if (!requireAuth()) return
    const content = commentText.trim()
    if (!content || commentPending) return
    setCommentPending(true)
    setCommentError('')
    try {
      const created = await addComment(photoId, content)
      setComments((previous) => sortTopLevel([...previous, created]))
      setCommentText('')
    } catch (err) {
      setCommentError(getErrorMessage(err, 'Could not post comment. Please try again.'))
    } finally {
      setCommentPending(false)
    }
  }

  async function handleReplySubmit(event, parentId) {
    event.preventDefault()
    if (!requireAuth()) return
    const content = replyText.trim()
    if (!content || replyPending) return
    setReplyPending(true)
    setReplyError('')
    try {
      const created = await addComment(photoId, content, parentId)
      setComments((previous) =>
        previous.map((comment) =>
          comment.id === parentId
            ? { ...comment, replies: [...(comment.replies || []), created] }
            : comment,
        ),
      )
      setReplyingTo(null)
      setReplyText('')
    } catch (err) {
      setReplyError(getErrorMessage(err, 'Could not post reply. Please try again.'))
    } finally {
      setReplyPending(false)
    }
  }

  async function handleCommentLike(comment) {
    if (!requireAuth()) return
    if (likePending === comment.id) return
    setLikePending(comment.id)
    setActionError('')
    try {
      const result = await toggleCommentLike(photoId, comment.id)
      setComments((previous) =>
        patchTree(previous, comment.id, {
          likesCount: result.likesCount,
          likedByMe: result.liked,
        }),
      )
    } catch (err) {
      setActionError(getErrorMessage(err, 'Could not update comment like. Please try again.'))
    } finally {
      setLikePending(null)
    }
  }

  async function handlePin(comment) {
    if (pinPending === comment.id) return
    setPinPending(comment.id)
    setActionError('')
    try {
      const result = await pinComment(photoId, comment.id)
      setComments((previous) =>
        sortTopLevel(patchTree(previous, comment.id, { isPinned: result.pinned })),
      )
    } catch (err) {
      setActionError(getErrorMessage(err, 'Could not update pin. Please try again.'))
    } finally {
      setPinPending(null)
    }
  }

  async function handleReport(comment) {
    if (!requireAuth()) return
    if (reportPending === comment.id) return
    setReportPending(comment.id)
    setActionError('')
    try {
      const result = await reportComment(photoId, comment.id)
      setComments((previous) =>
        patchTree(previous, comment.id, { isReported: result.reported }),
      )
    } catch (err) {
      setActionError(getErrorMessage(err, 'Could not report comment. Please try again.'))
    } finally {
      setReportPending(null)
    }
  }

  function openReply(comment) {
    if (!requireAuth()) return
    if (replyingTo === comment.id) {
      setReplyingTo(null)
      setReplyError('')
      return
    }
    setReplyingTo(comment.id)
    setReplyText('')
    setReplyError('')
  }

  function renderCommentActions(comment, isTopLevel) {
    return (
      <>
        <button
          type="button"
          onClick={() => handleCommentLike(comment)}
          disabled={likePending === comment.id}
          aria-pressed={Boolean(comment.likedByMe)}
          className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium transition disabled:opacity-60 ${
            comment.likedByMe
              ? 'bg-danger/10 text-danger'
              : 'text-muted hover:bg-surface-2 hover:text-ink'
          }`}
        >
          <svg
            viewBox="0 0 24 24"
            fill={comment.likedByMe ? 'currentColor' : 'none'}
            stroke="currentColor"
            strokeWidth="1.8"
            className="h-3.5 w-3.5"
          >
            <path d="M12 20.5s-7.5-4.6-8.9-9.1C2.2 8 4.4 5 7.8 5c2 0 3.3 1.1 4.2 2.4C12.9 6.1 14.2 5 16.2 5c3.4 0 5.6 3 4.7 6.4-1.4 4.5-8.9 9.1-8.9 9.1Z" />
          </svg>
          {comment.likedByMe ? 'Liked' : 'Like'} · {comment.likesCount}
        </button>

        {isTopLevel ? (
          <button
            type="button"
            onClick={() => openReply(comment)}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-muted transition hover:bg-surface-2 hover:text-ink"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-3.5 w-3.5">
              <path d="M9 14 4 9l5-5" />
              <path d="M20 20v-7a4 4 0 0 0-4-4H4" />
            </svg>
            Reply
          </button>
        ) : null}

        {isPhotoOwner && isTopLevel ? (
          <button
            type="button"
            onClick={() => handlePin(comment)}
            disabled={pinPending === comment.id}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-muted transition hover:bg-surface-2 hover:text-ink disabled:opacity-60"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-3.5 w-3.5">
              <path d="M12 17v5M9 3h6l-1 8 4 3H6l4-3-1-8Z" />
            </svg>
            {comment.isPinned ? 'Unpin' : 'Pin'}
          </button>
        ) : null}

        {!comment.isReported ? (
          <button
            type="button"
            onClick={() => handleReport(comment)}
            disabled={reportPending === comment.id}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-muted transition hover:bg-danger/10 hover:text-danger disabled:opacity-60"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-3.5 w-3.5">
              <path d="M5 21V4m0 0h10l-1.5 4L15 12H5" />
            </svg>
            Report
          </button>
        ) : null}
      </>
    )
  }

  function renderReplyForm(comment) {
    return (
      <form
        onSubmit={(event) => handleReplySubmit(event, comment.id)}
        className="mt-3 rounded-xl border border-line bg-surface-2 p-3"
      >
        <label htmlFor={`reply-${comment.id}`} className="label">
          Reply to @{comment.author.username}
        </label>
        <textarea
          id={`reply-${comment.id}`}
          className="input min-h-[64px] resize-y"
          maxLength={1000}
          value={replyText}
          onChange={(event) => setReplyText(event.target.value)}
          placeholder="Write a reply…"
          autoFocus
        />
        {replyError ? (
          <Alert tone="error" className="mt-2" onClose={() => setReplyError('')}>
            {replyError}
          </Alert>
        ) : null}
        <div className="mt-2 flex items-center justify-between gap-2">
          <span className="text-xs text-muted">{replyText.length}/1000</span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setReplyingTo(null)
                setReplyText('')
                setReplyError('')
              }}
              disabled={replyPending}
              className="btn btn-ghost py-1.5 text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={replyPending || !replyText.trim()}
              className="btn btn-primary py-1.5 text-xs"
            >
              {replyPending ? 'Replying…' : 'Post reply'}
            </button>
          </div>
        </div>
      </form>
    )
  }

  return (
    <section id="comments" className="mt-10 scroll-mt-24">
      <h2 className="text-lg font-bold text-ink">
        Comments{' '}
        {!loading && !loadError ? (
          <span className="text-muted">({totalCount})</span>
        ) : null}
      </h2>

      {loading ? (
        <div className="mt-4">
          <Spinner className="py-4" label="Loading comments…" />
        </div>
      ) : loadError ? (
        <div className="mt-4 space-y-3">
          <Alert tone="error">{loadError}</Alert>
          <button
            type="button"
            onClick={() => setReloadKey((key) => key + 1)}
            className="btn btn-secondary py-2 text-xs"
          >
            Try again
          </button>
        </div>
      ) : (
        <>
          <div className="mt-4 space-y-4">
            {comments.length === 0 ? (
              <p className="text-sm text-muted">No comments yet. Start the conversation.</p>
            ) : (
              comments.map((comment) => (
                <article key={comment.id} className="rounded-xl border border-line bg-surface p-4">
                  <CommentMeta comment={comment} />
                  <p className="mt-2 whitespace-pre-line break-words text-sm text-muted">
                    <RichText content={comment.content} />
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    {renderCommentActions(comment, true)}
                  </div>

                  {replyingTo === comment.id ? renderReplyForm(comment) : null}

                  {comment.replies?.length ? (
                    <div className="mt-4 space-y-3 border-l-2 border-line pl-3 sm:pl-4">
                      {comment.replies.map((reply) => (
                        <div key={reply.id} className="rounded-xl bg-surface-2 p-3">
                          <CommentMeta comment={reply} compact />
                          <p className="mt-2 whitespace-pre-line break-words text-sm text-muted">
                            <RichText content={reply.content} />
                          </p>
                          <div className="mt-2 flex flex-wrap items-center gap-1.5">
                            {renderCommentActions(reply, false)}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </article>
              ))
            )}
          </div>

          {actionError ? (
            <Alert tone="error" className="mt-4" onClose={() => setActionError('')}>
              {actionError}
            </Alert>
          ) : null}

          <div className="mt-4">
            {user ? (
              <form onSubmit={handleSubmitComment} className="card p-4">
                <label htmlFor="comment" className="label">
                  Add a comment
                </label>
                <textarea
                  id="comment"
                  className="input min-h-[80px] resize-y"
                  maxLength={1000}
                  value={commentText}
                  onChange={(event) => setCommentText(event.target.value)}
                  placeholder="Share what you love about this shot…"
                />
                {commentError ? (
                  <Alert tone="error" className="mt-3" onClose={() => setCommentError('')}>
                    {commentError}
                  </Alert>
                ) : null}
                <div className="mt-3 flex items-center justify-between gap-3">
                  <span className="text-xs text-muted">{commentText.length}/1000</span>
                  <button
                    type="submit"
                    className="btn btn-primary py-2"
                    disabled={commentPending || !commentText.trim()}
                  >
                    {commentPending ? 'Posting…' : 'Post comment'}
                  </button>
                </div>
              </form>
            ) : (
              <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
                <p className="text-sm text-muted">
                  Sign in to join the conversation, rate photos and follow creators.
                </p>
                <Link to={resolvedLoginUrl} className="btn btn-primary py-2">
                  Log in
                </Link>
              </div>
            )}
          </div>
        </>
      )}
    </section>
  )
}
