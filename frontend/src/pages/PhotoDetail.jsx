import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { getErrorMessage } from '../api/client'
import { fetchPhoto, getDownloadUrl } from '../api/photos'
import Alert from '../components/Alert'
import Avatar from '../components/Avatar'
import CommentSection from '../components/CommentSection'
import Icon from '../components/Icon'
import PhotoInteractionBar from '../components/PhotoInteractionBar'
import RatingCard from '../components/RatingCard'
import Spinner from '../components/Spinner'
import { useAuth } from '../context/AuthContext'
import { triggerDownload } from '../utils/download'
import { formatBytes, formatDateTime, formatINR, savingsPercent } from '../utils/format'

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
      <div className="page-container">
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
              Back to discovery
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const paid = photo.licenseType === 'PAID'
  const locked = paid && !photo.canDownload
  const ownerName = photo.owner?.username || 'creator'
  const tagList = Array.isArray(photo.tags)
    ? photo.tags.map((tag) => String(tag).trim()).filter(Boolean)
    : typeof photo.tags === 'string' && photo.tags
      ? photo.tags
          .split(',')
          .map((tag) => tag.trim())
          .filter(Boolean)
      : []
  const compressionSaved = savingsPercent(photo.originalSizeKB, photo.compressedSizeKB)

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
    navigate(`/checkout/${photo.id}`)
  }

  function handleMessageCreator() {
    const target = `/messages?to=${encodeURIComponent(ownerName)}`
    if (!user) {
      navigate(`/login?redirect=${encodeURIComponent(target)}`)
      return
    }
    navigate(target)
  }

  return (
    <div className="page-container">
      <Link to="/" className="btn btn-ghost -ml-2 mb-4 py-1.5">
        <Icon name="arrow_back" />
        Back to discovery
      </Link>

      <div className="grid gap-gutter-lg lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] lg:gap-gutter-xl">
        <div className="min-w-0">
          <div className="relative overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest">
            <img
              src={photo.imageUrl}
              alt={photo.title}
              className="max-h-[76vh] w-full bg-surface-container-lowest object-contain"
            />
            {locked ? (
              <>
                <div
                  className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden opacity-[0.16]"
                  aria-hidden="true"
                >
                  <span className="-rotate-[24deg] whitespace-nowrap font-display text-4xl font-bold uppercase tracking-[0.3em] text-on-surface sm:text-5xl">
                    PixelVerse Preview
                  </span>
                </div>
                <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full border border-on-surface/20 bg-scrim/60 px-gutter-sm py-1.5 font-label text-label-md text-on-surface backdrop-blur">
                  <Icon name="lock" className="text-body-md" />
                  Watermarked preview
                </span>
              </>
            ) : null}
            <div className="surface-scrim pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-gutter-md">
              <div className="no-scrollbar flex flex-wrap gap-1.5">
                <span className="rounded-full border border-on-surface/20 bg-scrim/45 px-2.5 py-1 font-label text-label-sm text-on-surface backdrop-blur">
                  {photo.category}
                </span>
                {paid ? (
                  <span className="rounded-full border border-primary/30 bg-primary-container/70 px-2.5 py-1 font-label text-label-sm text-white backdrop-blur">
                    {formatINR(photo.price)}
                  </span>
                ) : (
                  <span className="rounded-full border border-primary/30 bg-scrim/45 px-2.5 py-1 font-label text-label-sm text-primary backdrop-blur">
                    Free license
                  </span>
                )}
              </div>
              {photo.originalSizeKB > 0 ? (
                <span className="hidden shrink-0 rounded-full bg-scrim/45 px-2.5 py-1 font-mono text-mono-sm text-on-surface backdrop-blur sm:inline-flex">
                  {formatBytes(photo.originalSizeKB * 1024)}
                </span>
              ) : null}
            </div>
          </div>

          <PhotoInteractionBar photo={photo} loginUrl={loginUrl} onPhotoUpdate={patchPhoto} />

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

        <aside className="min-w-0 space-y-gutter-md">
          <div className="card p-gutter-lg">
            <div className="flex items-start justify-between gap-gutter-md">
              <div className="min-w-0">
                <p className="font-label text-label-md uppercase tracking-[0.18em] text-outline">
                  {locked ? 'Preview' : paid ? 'Licensed work' : 'Free to download'}
                </p>
                <h1 className="mt-1 font-display text-headline-lg text-on-surface">
                  {photo.title}
                </h1>
                <p className="mt-1.5 font-body text-body-sm text-outline">
                  Published {formatDateTime(photo.createdAt)}
                </p>
              </div>
              <span
                className={`chip shrink-0 ${
                  paid
                    ? 'border-primary/30 bg-primary-container/20 text-primary'
                    : 'border-primary/20 text-primary'
                }`}
              >
                {paid ? formatINR(photo.price) : 'Free'}
              </span>
            </div>

            {photo.description ? (
              <p className="mt-4 whitespace-pre-line font-body text-body-md leading-relaxed text-on-surface-variant">
                {photo.description}
              </p>
            ) : null}

            {tagList.length ? (
              <div className="mt-4 flex flex-wrap gap-1.5">
                {tagList.map((tag) => (
                  <Link key={tag} to={`/?q=${encodeURIComponent(tag)}`} className="chip transition hover:border-primary hover:text-primary">
                    #{tag}
                  </Link>
                ))}
              </div>
            ) : null}

            <dl className="mt-5 grid grid-cols-2 gap-gutter-sm border-t border-outline-variant pt-4">
              <div>
                <dt className="font-label text-label-sm uppercase tracking-wider text-outline">
                  Appreciations
                </dt>
                <dd className="mt-1 font-display text-title-md text-on-surface">
                  {photo.appreciationCount || 0}
                </dd>
              </div>
              <div>
                <dt className="font-label text-label-sm uppercase tracking-wider text-outline">
                  Comments
                </dt>
                <dd className="mt-1 font-display text-title-md text-on-surface">
                  {photo.commentCount || 0}
                </dd>
              </div>
            </dl>

            {compressionSaved > 0 ? (
              <div className="mt-4 flex items-start gap-gutter-sm rounded-md border border-outline-variant bg-surface-container-low px-3.5 py-3">
                <Icon name="bolt" className="mt-0.5 text-body-lg text-primary" />
                <p className="font-body text-body-sm leading-relaxed text-on-surface-variant">
                  Optimized before upload:{' '}
                  <span className="font-mono text-mono-sm text-on-surface">
                    {formatBytes(photo.originalSizeKB * 1024)}
                  </span>{' '}
                  →{' '}
                  <span className="font-mono text-mono-sm text-primary">
                    {formatBytes(photo.compressedSizeKB * 1024)}
                  </span>{' '}
                  ({compressionSaved}% saved)
                </p>
              </div>
            ) : null}
          </div>

          <div className="card p-gutter-lg">
            {photo.canDownload ? (
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Icon
                    name={paid ? 'verified' : 'download_for_offline'}
                    className="text-title-lg text-primary"
                  />
                  <h2 className="font-headline text-title-lg text-on-surface">
                    {paid ? 'License unlocked' : 'Free download'}
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {photo.purchased ? (
                    <span className="chip border-primary/30 bg-primary-container/15 text-primary">
                      Purchased
                    </span>
                  ) : null}
                  {photo.isOwner ? (
                    <span className="chip border-primary/30 text-primary">Your photo</span>
                  ) : null}
                  {!paid ? <span className="chip text-primary">Community license</span> : null}
                </div>
                <button
                  type="button"
                  onClick={handleDownload}
                  disabled={downloadPending}
                  className="btn btn-primary w-full"
                >
                  <Icon name="download" />
                  {downloadPending
                    ? 'Preparing download…'
                    : paid
                      ? 'Download full resolution'
                      : 'Download free'}
                </button>
                {photo.purchased && !photo.isOwner ? (
                  <Link to="/purchases" className="btn btn-secondary w-full">
                    <Icon name="folder_open" />
                    View in My Downloads
                  </Link>
                ) : null}
                {photo.isOwner ? (
                  <Link to="/dashboard" className="btn btn-secondary w-full">
                    <Icon name="dashboard" />
                    Manage in dashboard
                  </Link>
                ) : null}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-headline text-title-lg text-on-surface">Standard license</h2>
                  <span className="font-display text-headline-md text-primary">
                    {formatINR(photo.price)}
                  </span>
                </div>
                <p className="font-body text-body-sm leading-relaxed text-on-surface-variant">
                  One-time purchase for this photograph. Unlocks the full-resolution,
                  unwatermarked file with an instant download.
                </p>
                <ul className="space-y-2 font-body text-body-sm text-on-surface-variant">
                  {[
                    'Full-resolution original file',
                    'No watermark after purchase',
                    'Instant download in My Downloads',
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <Icon name="check_circle" className="mt-0.5 text-body-md text-primary" />
                      {item}
                    </li>
                  ))}
                </ul>
                <button type="button" onClick={handlePurchaseClick} className="btn btn-primary w-full">
                  <Icon name="shopping_bag" />
                  Buy license — {formatINR(photo.price)}
                </button>
                <p className="flex items-start gap-1.5 font-body text-body-sm text-outline">
                  <Icon name="lock" className="mt-0.5 text-body-md" />
                  Checkout runs in sandbox test mode. No real money is charged.
                </p>
              </div>
            )}

            {downloadError ? (
              <Alert tone="error" className="mt-3" onClose={() => setDownloadError('')}>
                {downloadError}
              </Alert>
            ) : null}
          </div>

          <div className="card p-gutter-lg">
            <p className="font-label text-label-sm uppercase tracking-[0.18em] text-outline">
              Photographer
            </p>
            <div className="mt-3 flex items-center gap-gutter-sm">
              <Avatar user={photo.owner} className="h-12 w-12" textClassName="text-title-md" />
              <div className="min-w-0">
                <Link
                  to={`/u/${ownerName}`}
                  className="block truncate font-title text-title-md text-on-surface transition hover:text-primary"
                >
                  @{ownerName}
                </Link>
                <p className="font-body text-body-sm text-outline">PixelVerse creator</p>
              </div>
            </div>
            {photo.owner?.bio ? (
              <p className="mt-3 whitespace-pre-line font-body text-body-sm leading-relaxed text-on-surface-variant">
                {photo.owner.bio}
              </p>
            ) : null}
            <div className="mt-4 flex flex-wrap gap-gutter-sm">
              <Link to={`/u/${ownerName}`} className="btn btn-secondary flex-1">
                View profile
              </Link>
              {!photo.isOwner ? (
                <button
                  type="button"
                  onClick={handleMessageCreator}
                  className="btn btn-secondary flex-1"
                >
                  <Icon name="chat_bubble_outline" />
                  Message
                </button>
              ) : null}
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
