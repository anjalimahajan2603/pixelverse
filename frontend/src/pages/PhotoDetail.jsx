import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { getErrorMessage } from '../api/client'
import {
  addComment,
  fetchComments,
  fetchPhoto,
  getDownloadUrl,
  toggleLike,
} from '../api/photos'
import Alert from '../components/Alert'
import PurchaseModal from '../components/PurchaseModal'
import Spinner from '../components/Spinner'
import { useAuth } from '../context/AuthContext'
import { triggerDownload } from '../utils/download'
import { formatDateTime, formatINR, formatKB, initials } from '../utils/format'

export default function PhotoDetail() {
  const { id } = useParams()
  const { user, ready } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [photo, setPhoto] = useState(null)
  const [comments, setComments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')
  const [likePending, setLikePending] = useState(false)
  const [commentText, setCommentText] = useState('')
  const [commentPending, setCommentPending] = useState(false)
  const [commentError, setCommentError] = useState('')
  const [downloadPending, setDownloadPending] = useState(false)
  const [downloadError, setDownloadError] = useState('')
  const [purchaseOpen, setPurchaseOpen] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    if (!ready) return undefined
    let cancelled = false
    setLoading(true)
    setError('')
    Promise.all([fetchPhoto(id), fetchComments(id)])
      .then(([photoData, commentData]) => {
        if (cancelled) return
        setPhoto(photoData)
        setComments(commentData)
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err, 'Could not load this photo.'))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [id, reloadKey, ready, user?.id])

  const loginUrl = `/login?redirect=${encodeURIComponent(location.pathname)}`

  if (!ready || loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
        <Spinner label="Loading photo…" />
      </div>
    )
  }

  if (error || !photo) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="space-y-4">
          <Alert tone="error">{error || 'Photo not found.'}</Alert>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setReloadKey((key) => key + 1)}
            >
              Try again
            </button>
            <Link to="/" className="btn btn-ghost">
              Back to feed
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const paid = photo.licenseType === 'PAID'
  const locked = paid && !photo.canDownload
  const tagList = photo.tags
    ? photo.tags
        .split(',')
        .map((tag) => tag.trim())
        .filter(Boolean)
    : []
  const compressionSaved =
    photo.originalSizeKB > 0 && photo.compressedSizeKB > 0
      ? Math.max(
          0,
          Math.round(
            ((photo.originalSizeKB - photo.compressedSizeKB) / photo.originalSizeKB) * 100,
          ),
        )
      : 0

  async function handleLike() {
    if (!user) {
      navigate(loginUrl)
      return
    }
    if (likePending) return
    setLikePending(true)
    setActionError('')
    try {
      const result = await toggleLike(photo.id)
      setPhoto((previous) =>
        previous
          ? { ...previous, likeCount: result.likeCount, liked: result.liked }
          : previous,
      )
    } catch (err) {
      setActionError(getErrorMessage(err, 'Could not update like. Please try again.'))
    } finally {
      setLikePending(false)
    }
  }

  async function handleDownload() {
    if (!user) {
      navigate(loginUrl)
      return
    }
    setDownloadPending(true)
    setDownloadError('')
    try {
      const url = await getDownloadUrl(photo.id)
      triggerDownload(url)
    } catch (err) {
      setDownloadError(getErrorMessage(err, 'Download failed. Please try again.'))
    } finally {
      setDownloadPending(false)
    }
  }

  function handlePurchaseClick() {
    if (!user) {
      navigate(loginUrl)
      return
    }
    setPurchaseOpen(true)
  }

  async function refreshPhoto() {
    try {
      const [photoData, commentData] = await Promise.all([fetchPhoto(id), fetchComments(id)])
      setPhoto(photoData)
      setComments(commentData)
    } catch (err) {
      setDownloadError(getErrorMessage(err, 'Could not refresh photo details. Please reload.'))
    }
  }

  async function handleComment(event) {
    event.preventDefault()
    if (!user) {
      navigate(loginUrl)
      return
    }
    const text = commentText.trim()
    if (!text || commentPending) return
    setCommentPending(true)
    setCommentError('')
    try {
      const created = await addComment(photo.id, text)
      setComments((previous) => [...previous, created])
      setPhoto((previous) =>
        previous ? { ...previous, commentCount: previous.commentCount + 1 } : previous,
      )
      setCommentText('')
    } catch (err) {
      setCommentError(getErrorMessage(err, 'Could not post comment. Please try again.'))
    } finally {
      setCommentPending(false)
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <Link to="/" className="btn btn-ghost -ml-2 mb-4 py-2 text-xs">
        Back to discovery
      </Link>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <div>
          <div className="relative overflow-hidden rounded-2xl border border-line bg-surface">
            <img
              src={photo.imageUrl}
              alt={photo.title}
              className="max-h-[75vh] w-full bg-surface-2 object-contain"
            />
            {locked ? (
              <span className="absolute left-4 top-4 rounded-full border border-accent/40 bg-black/70 px-3 py-1.5 text-xs font-semibold text-accent backdrop-blur">
                Watermarked preview
              </span>
            ) : null}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-muted">
            <span className="chip">{photo.category}</span>
            <span className="chip">{paid ? `Paid · ${formatINR(photo.price)}` : 'Free license'}</span>
            <span className="chip">{photo.likeCount} likes</span>
            <span className="chip">{photo.commentCount} comments</span>
            {photo.createdAt ? <span>Published {formatDateTime(photo.createdAt)}</span> : null}
          </div>

          {compressionSaved > 0 ? (
            <div className="mt-4 rounded-xl border border-line bg-surface-2 px-3.5 py-2.5 text-xs text-muted">
              Client-side compression: {formatKB(photo.originalSizeKB)} →{' '}
              {formatKB(photo.compressedSizeKB)} ({compressionSaved}% saved)
            </div>
          ) : null}

          <section className="mt-10">
            <h2 className="text-lg font-bold text-ink">
              Comments <span className="text-muted">({photo.commentCount})</span>
            </h2>

            <div className="mt-4 space-y-3">
              {comments.length === 0 ? (
                <p className="text-sm text-muted">No comments yet. Start the conversation.</p>
              ) : (
                comments.map((comment) => (
                  <div key={comment.id} className="rounded-xl border border-line bg-surface p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Link
                        to={`/u/${comment.author.username}`}
                        className="flex items-center gap-2 text-sm font-semibold text-ink transition hover:text-accent"
                      >
                        <span className="flex h-7 w-7 items-center justify-center overflow-hidden rounded-full bg-accent/15 text-[10px] font-bold text-accent">
                          {comment.author.avatarUrl ? (
                            <img
                              src={comment.author.avatarUrl}
                              alt={comment.author.username}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            initials(comment.author.username)
                          )}
                        </span>
                        @{comment.author.username}
                      </Link>
                      <span className="text-xs text-muted">
                        {formatDateTime(comment.createdAt)}
                      </span>
                    </div>
                    <p className="mt-2 whitespace-pre-line break-words text-sm text-muted">
                      {comment.text}
                    </p>
                  </div>
                ))
              )}
            </div>

            <div className="mt-4">
              {user ? (
                <form onSubmit={handleComment} className="card p-4">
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
                  {commentError ? (
                    <Alert tone="error" className="mt-3" onClose={() => setCommentError('')}>
                      {commentError}
                    </Alert>
                  ) : null}
                </form>
              ) : (
                <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
                  <p className="text-sm text-muted">
                    Sign in to like this photo and join the conversation.
                  </p>
                  <Link to={loginUrl} className="btn btn-primary py-2">
                    Log in
                  </Link>
                </div>
              )}
            </div>
          </section>
        </div>

        <aside className="space-y-5">
          <div className="card p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h1 className="text-xl font-bold text-ink sm:text-2xl">{photo.title}</h1>
                <p className="mt-1 text-xs text-muted">
                  Published {formatDateTime(photo.createdAt)}
                </p>
              </div>
              {paid ? (
                <span className="shrink-0 rounded-full bg-accent/15 px-3 py-1 text-sm font-bold text-accent">
                  {formatINR(photo.price)}
                </span>
              ) : (
                <span className="shrink-0 rounded-full bg-accent-2/15 px-3 py-1 text-sm font-bold text-accent-2">
                  FREE
                </span>
              )}
            </div>

            {photo.description ? (
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-muted">
                {photo.description}
              </p>
            ) : null}

            {tagList.length ? (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {tagList.map((tag) => (
                  <span key={tag} className="chip">
                    #{tag}
                  </span>
                ))}
              </div>
            ) : null}

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleLike}
                disabled={likePending}
                aria-pressed={photo.liked}
                className={`btn py-2 ${
                  photo.liked
                    ? 'border border-danger/40 bg-danger/10 text-danger'
                    : 'btn-secondary'
                }`}
              >
                <svg
                  viewBox="0 0 24 24"
                  fill={photo.liked ? 'currentColor' : 'none'}
                  stroke="currentColor"
                  strokeWidth="1.8"
                  className="h-4 w-4"
                >
                  <path d="M12 20.5s-7.5-4.6-8.9-9.1C2.2 8 4.4 5 7.8 5c2 0 3.3 1.1 4.2 2.4C12.9 6.1 14.2 5 16.2 5c3.4 0 5.6 3 4.7 6.4-1.4 4.5-8.9 9.1-8.9 9.1Z" />
                </svg>
                {photo.liked ? 'Liked' : 'Like'} · {photo.likeCount}
              </button>
              <span className="text-xs text-muted">{photo.commentCount} comments</span>
            </div>

            {actionError ? (
              <Alert tone="error" className="mt-3" onClose={() => setActionError('')}>
                {actionError}
              </Alert>
            ) : null}

            <div className="mt-5 border-t border-line pt-5">
              {photo.canDownload ? (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    {photo.purchased ? (
                      <span className="chip border-accent/30 bg-accent/10 text-accent">
                        Purchased
                      </span>
                    ) : null}
                    {photo.isOwner ? <span className="chip">Your photo</span> : null}
                    {!paid ? (
                      <span className="chip border-accent-2/30 bg-accent-2/10 text-accent-2">
                        Free download
                      </span>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    onClick={handleDownload}
                    disabled={downloadPending}
                    className="btn btn-primary w-full"
                  >
                    {downloadPending
                      ? 'Preparing download…'
                      : paid
                        ? 'Download full resolution'
                        : 'Download Free'}
                  </button>
                  {photo.purchased && !photo.isOwner ? (
                    <Link to="/purchases" className="btn btn-secondary w-full py-2 text-xs">
                      View in My Purchases
                    </Link>
                  ) : null}
                  {photo.isOwner ? (
                    <Link to="/dashboard" className="btn btn-secondary w-full py-2 text-xs">
                      Manage in dashboard
                    </Link>
                  ) : null}
                </div>
              ) : (
                <div className="space-y-3">
                  <span className="chip border-accent/30 bg-accent/10 text-accent">
                    Preview Only (Watermarked)
                  </span>
                  <button
                    type="button"
                    onClick={handlePurchaseClick}
                    className="btn btn-primary w-full"
                  >
                    Purchase to Download · {formatINR(photo.price)}
                  </button>
                  <p className="text-xs leading-relaxed text-muted">
                    This is a watermarked preview. Buy once to unlock the full-resolution file
                    with an instant download.
                  </p>
                </div>
              )}

              {downloadError ? (
                <Alert tone="error" className="mt-3" onClose={() => setDownloadError('')}>
                  {downloadError}
                </Alert>
              ) : null}

              {locked ? (
                <p className="mt-3 text-xs text-muted">
                  Payments run in test mode — no real money is charged.
                </p>
              ) : null}
            </div>
          </div>

          <div className="card p-5">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full bg-accent/15 text-sm font-bold text-accent">
                {photo.owner.avatarUrl ? (
                  <img
                    src={photo.owner.avatarUrl}
                    alt={photo.owner.username}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  initials(photo.owner.username)
                )}
              </span>
              <div className="min-w-0">
                <Link
                  to={`/u/${photo.owner.username}`}
                  className="block truncate text-sm font-semibold text-ink transition hover:text-accent"
                >
                  @{photo.owner.username}
                </Link>
                <p className="text-xs text-muted">Creator</p>
              </div>
            </div>
            {photo.owner.bio ? (
              <p className="mt-3 whitespace-pre-line text-sm text-muted">{photo.owner.bio}</p>
            ) : null}
            <Link
              to={`/u/${photo.owner.username}`}
              className="btn btn-secondary mt-4 w-full py-2 text-xs"
            >
              View creator profile
            </Link>
          </div>
        </aside>
      </div>

      <PurchaseModal
        photo={photo}
        open={purchaseOpen}
        onClose={() => setPurchaseOpen(false)}
        onPurchased={refreshPhoto}
      />
    </div>
  )
}
