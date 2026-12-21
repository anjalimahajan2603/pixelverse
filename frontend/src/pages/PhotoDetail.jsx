import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { getErrorMessage } from '../api/client'
import { fetchPhoto, getDownloadUrl } from '../api/photos'
import Alert from '../components/Alert'
import CommentSection from '../components/CommentSection'
import PhotoInteractionBar from '../components/PhotoInteractionBar'
import PurchaseModal from '../components/PurchaseModal'
import RatingCard from '../components/RatingCard'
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
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [downloadPending, setDownloadPending] = useState(false)
  const [downloadError, setDownloadError] = useState('')
  const [purchaseOpen, setPurchaseOpen] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    if (!ready) return undefined
    let cancelled = false
    setLoading(true)
    setError('')
    fetchPhoto(id)
      .then((photoData) => {
        if (!cancelled) setPhoto(photoData)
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

  const patchPhoto = useCallback((patch) => {
    setPhoto((previous) => (previous ? { ...previous, ...patch } : previous))
  }, [])

  const handleCommentCountChange = useCallback(
    (count) => {
      patchPhoto({ commentCount: count })
    },
    [patchPhoto],
  )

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
  const tagList = Array.isArray(photo.tags)
    ? photo.tags.map((tag) => String(tag).trim()).filter(Boolean)
    : typeof photo.tags === 'string' && photo.tags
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
      const photoData = await fetchPhoto(id)
      setPhoto(photoData)
    } catch (err) {
      setDownloadError(getErrorMessage(err, 'Could not refresh photo details. Please reload.'))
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
            <span className="chip">{photo.appreciationCount || 0} appreciations</span>
            <span className="chip">{photo.commentCount} comments</span>
            {photo.createdAt ? <span>Published {formatDateTime(photo.createdAt)}</span> : null}
          </div>

          {compressionSaved > 0 ? (
            <div className="mt-4 rounded-xl border border-line bg-surface-2 px-3.5 py-2.5 text-xs text-muted">
              Client-side compression: {formatKB(photo.originalSizeKB)} →{' '}
              {formatKB(photo.compressedSizeKB)} ({compressionSaved}% saved)
            </div>
          ) : null}

          <PhotoInteractionBar
            photo={photo}
            loginUrl={loginUrl}
            onPhotoUpdate={patchPhoto}
          />

          <RatingCard
            photo={photo}
            onRated={(result) => {
              patchPhoto({ ratingSummary: result.summary, myRating: result.myRating })
            }}
          />

          <CommentSection
            photoId={photo.id}
            isPhotoOwner={photo.isOwner}
            loginUrl={loginUrl}
            onCountChange={handleCommentCountChange}
          />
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

            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-muted">
              <span className="chip">
                {photo.appreciationCount || 0} appreciation
                {photo.appreciationCount === 1 ? '' : 's'}
              </span>
              <span className="chip">
                {photo.commentCount} comment{photo.commentCount === 1 ? '' : 's'}
              </span>
            </div>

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
