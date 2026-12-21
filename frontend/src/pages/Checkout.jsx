import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { getErrorMessage } from '../api/client'
import { confirmOrder, checkoutPhoto } from '../api/orders'
import { fetchPhoto, getDownloadUrl } from '../api/photos'
import Alert from '../components/Alert'
import Avatar from '../components/Avatar'
import Icon from '../components/Icon'
import Spinner from '../components/Spinner'
import { triggerDownload } from '../utils/download'
import { formatINR } from '../utils/format'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function Checkout() {
  const { photoId } = useParams()
  const navigate = useNavigate()
  const [photo, setPhoto] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  const [email, setEmail] = useState('')
  const [stage, setStage] = useState('idle')
  const [error, setError] = useState('')
  const [completedOrder, setCompletedOrder] = useState(null)
  const [downloading, setDownloading] = useState(false)
  const [downloadError, setDownloadError] = useState('')

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setLoadError('')
    fetchPhoto(photoId)
      .then((data) => {
        if (!cancelled) setPhoto(data)
      })
      .catch((err) => {
        if (!cancelled) setLoadError(getErrorMessage(err, 'Could not load this photo.'))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [photoId, reloadKey])

  async function handlePay(event) {
    event.preventDefault()
    if (stage === 'paying' || !photo) return
    setError('')
    if (!EMAIL_PATTERN.test(email.trim())) {
      setError('Enter a valid email address for your receipt reference.')
      return
    }
    setStage('paying')
    try {
      const pending = await checkoutPhoto(photo.id)
      const confirmed = await confirmOrder(pending.id)
      if (confirmed.status !== 'COMPLETED') {
        throw new Error('Payment was not completed. Please try again.')
      }
      setCompletedOrder(confirmed)
      setStage('done')
    } catch (err) {
      setError(getErrorMessage(err, 'Checkout failed. Please try again.'))
      setStage('error')
    }
  }

  async function handleDownload() {
    if (!photo) return
    setDownloading(true)
    setDownloadError('')
    try {
      const url = await getDownloadUrl(photo.id)
      triggerDownload(url)
    } catch (err) {
      setDownloadError(getErrorMessage(err, 'Download failed. Please try again.'))
    } finally {
      setDownloading(false)
    }
  }

  if (loading) {
    return (
      <div className="page-container">
        <Spinner label="Loading checkout…" />
      </div>
    )
  }

  if (loadError || !photo) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="space-y-4">
          <Alert tone="error">{loadError || 'Photo not found.'}</Alert>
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

  const ownerName = photo.owner?.username || 'creator'
  const paid = photo.licenseType === 'PAID'
  const price = Number(photo.price || 0)

  if (!paid || photo.canDownload) {
    return (
      <div className="page-container">
        <div className="mx-auto max-w-2xl">
          <Link to={`/photos/${photo.id}`} className="btn btn-ghost -ml-2 mb-4 py-1.5">
            <Icon name="arrow_back" />
            Back to photo details
          </Link>
          <div className="card p-gutter-lg sm:p-gutter-xl">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-container/20 text-primary">
              <Icon
                name={paid ? 'verified' : 'download_for_offline'}
                className="text-title-lg"
              />
            </span>
            <h1 className="mt-4 font-display text-headline-lg text-on-surface">
              {paid ? 'This license is already unlocked' : 'This photo is free to download'}
            </h1>
            <p className="mt-2 font-body text-body-md text-on-surface-variant">
              {paid
                ? 'You already own this photo. Download the full-resolution original from the photo page or your downloads library.'
                : 'No checkout is needed. Sign in and download the full-resolution file directly from the photo page.'}
            </p>
            <div className="mt-6 flex flex-wrap gap-gutter-sm">
              <Link to={`/photos/${photo.id}`} className="btn btn-primary">
                <Icon name="open_in_new" />
                Go to photo
              </Link>
              {paid ? (
                <Link to="/purchases" className="btn btn-secondary">
                  <Icon name="download" />
                  My downloads
                </Link>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    )
  }

  const disabledPayment = stage === 'paying' || stage === 'done'

  return (
    <div className="page-container">
      <Link to={`/photos/${photo.id}`} className="btn btn-ghost -ml-2 mb-4 py-1.5">
        <Icon name="arrow_back" />
        Back to photo details
      </Link>

      <div className="max-w-2xl">
        <p className="font-label text-label-md uppercase tracking-[0.18em] text-primary">
          License checkout
        </p>
        <h1 className="mt-1 font-display text-display-md-mobile text-on-surface sm:text-headline-lg">
          Complete your license
        </h1>
        <p className="mt-2 font-body text-body-md text-on-surface-variant">
          Unlock the full-resolution, unwatermarked file with instant access in My Downloads.
        </p>
      </div>

      <div className="mt-6 grid gap-gutter-lg lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
        <div className="space-y-gutter-md">
          {stage === 'done' ? (
            <section className="card p-gutter-lg sm:p-gutter-xl">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-primary-container/25 text-primary">
                <Icon name="check_circle" filled className="text-display-md-mobile" />
              </span>
              <h2 className="mt-4 font-display text-headline-md text-on-surface">
                Payment confirmed
              </h2>
              <p className="mt-2 font-body text-body-md text-on-surface-variant">
                Your license for “{photo.title}” is unlocked. The full-resolution file is ready
                to download.
                {completedOrder?.id ? (
                  <span className="mt-1 block font-mono text-mono-sm text-outline">
                    Order #{completedOrder.id}
                  </span>
                ) : null}
              </p>
              {downloadError ? (
                <Alert tone="error" className="mt-4" onClose={() => setDownloadError('')}>
                  {downloadError}
                </Alert>
              ) : null}
              <div className="mt-6 flex flex-wrap gap-gutter-sm">
                <button
                  type="button"
                  onClick={handleDownload}
                  disabled={downloading}
                  className="btn btn-primary"
                >
                  <Icon name="download" />
                  {downloading ? 'Preparing download…' : 'Download full resolution'}
                </button>
                <Link to="/purchases" className="btn btn-secondary">
                  <Icon name="folder_open" />
                  View My Downloads
                </Link>
              </div>
            </section>
          ) : (
            <form onSubmit={handlePay} className="space-y-gutter-md">
              <section className="card p-gutter-lg">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary-container/20 font-mono text-mono-sm text-primary">
                    1
                  </span>
                  <h2 className="font-headline text-title-lg text-on-surface">
                    Receipt &amp; download contact
                  </h2>
                </div>
                <div className="mt-4">
                  <label htmlFor="checkout-email" className="label">
                    Email address *
                  </label>
                  <input
                    id="checkout-email"
                    type="email"
                    className="input"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@example.com"
                    autoComplete="email"
                    disabled={disabledPayment}
                    required
                  />
                  <p className="mt-1.5 font-body text-body-sm text-outline">
                    Used as your checkout reference only. No receipt email is sent in sandbox
                    mode.
                  </p>
                </div>
              </section>

              <section className="card p-gutter-lg">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary-container/20 font-mono text-mono-sm text-primary">
                    2
                  </span>
                  <h2 className="font-headline text-title-lg text-on-surface">Payment</h2>
                </div>

                <div className="mt-4 flex items-start gap-gutter-sm rounded-md border border-primary/30 bg-primary-container/15 px-gutter-md py-3">
                  <Icon name="lock" className="mt-0.5 text-body-lg text-primary" />
                  <div>
                    <p className="font-title text-label-lg text-primary">
                      Sandbox test payment — no real money charged
                    </p>
                    <p className="mt-0.5 font-body text-body-sm text-on-surface-variant">
                      Confirming creates a simulated completed order and unlocks the original
                      file immediately. No card details are collected or stored.
                    </p>
                  </div>
                </div>

                <div className="mt-4 grid gap-gutter-md sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label htmlFor="card-name" className="label">
                      Name on card
                    </label>
                    <input
                      id="card-name"
                      className="input"
                      placeholder="Disabled in sandbox mode"
                      disabled
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label htmlFor="card-number" className="label">
                      Card number
                    </label>
                    <div className="relative">
                      <input
                        id="card-number"
                        className="input pr-10"
                        placeholder="Disabled in sandbox mode"
                        disabled
                      />
                      <Icon
                        name="credit_card"
                        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-body-lg text-outline"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="card-expiry" className="label">
                      Expiration
                    </label>
                    <input
                      id="card-expiry"
                      className="input"
                      placeholder="MM / YY"
                      disabled
                    />
                  </div>
                  <div>
                    <label htmlFor="card-cvc" className="label">
                      CVC
                    </label>
                    <input id="card-cvc" className="input" placeholder="•••" disabled />
                  </div>
                </div>
                <p className="mt-3 flex items-center gap-1.5 font-body text-body-sm text-outline">
                  <Icon name="shield" className="text-body-md" />
                  Payment fields are intentionally disabled — this sandbox never asks for card
                  details.
                </p>
              </section>

              {error ? (
                <Alert tone="error" onClose={() => setError('')}>
                  {error}
                </Alert>
              ) : null}
            </form>
          )}
        </div>

        <aside className="lg:sticky lg:top-28 lg:self-start">
          <section className="card overflow-hidden">
            <div className="border-b border-outline-variant px-gutter-lg py-gutter-md">
              <h2 className="font-headline text-title-lg text-on-surface">Order summary</h2>
            </div>
            <div className="p-gutter-lg">
              <div className="flex gap-gutter-sm">
                <img
                  src={photo.thumbnailUrl || photo.imageUrl}
                  alt={photo.title}
                  className="h-20 w-24 shrink-0 rounded-md bg-surface-container-lowest object-cover"
                />
                <div className="min-w-0">
                  <Link
                    to={`/photos/${photo.id}`}
                    className="block font-title text-title-md text-on-surface transition hover:text-primary"
                  >
                    {photo.title}
                  </Link>
                  <div className="mt-1.5 flex items-center gap-gutter-xs">
                    <Avatar
                      user={photo.owner}
                      className="h-5 w-5"
                      textClassName="text-[9px]"
                    />
                    <span className="truncate font-body text-body-sm text-on-surface-variant">
                      by @{ownerName}
                    </span>
                  </div>
                  <p className="mt-1 font-body text-body-sm text-outline">Standard License</p>
                </div>
              </div>

              <dl className="mt-5 space-y-2.5 border-t border-outline-variant pt-4 font-body text-body-md">
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-on-surface-variant">License</dt>
                  <dd className="font-mono text-mono-md text-on-surface">
                    {formatINR(price)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-on-surface-variant">Subtotal</dt>
                  <dd className="font-mono text-mono-md text-on-surface">
                    {formatINR(price)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-on-surface-variant">Platform fee</dt>
                  <dd className="font-mono text-mono-md text-primary">{formatINR(0)}</dd>
                </div>
                <div className="flex items-center justify-between gap-2 border-t border-outline-variant pt-3">
                  <dt className="font-title text-title-md text-on-surface">Total</dt>
                  <dd className="font-display text-headline-md text-primary">
                    {formatINR(price)}
                  </dd>
                </div>
              </dl>

              {stage !== 'done' ? (
                <>
                  <button
                    type="button"
                    onClick={handlePay}
                    disabled={stage === 'paying'}
                    className="btn btn-primary mt-5 w-full py-3"
                  >
                    <Icon name={stage === 'paying' ? 'hourglass_top' : 'verified_user'} />
                    {stage === 'paying'
                      ? 'Processing test payment…'
                      : stage === 'error'
                        ? `Retry payment — ${formatINR(price)}`
                        : `Pay ${formatINR(price)}`}
                  </button>
                  <p className="mt-3 text-center font-body text-body-sm text-outline">
                    Instant download after confirmation.
                  </p>
                </>
              ) : (
                <div className="mt-5 flex items-center justify-center gap-2 rounded-md border border-primary/30 bg-primary-container/15 px-3 py-2.5 font-label text-label-md text-primary">
                  <Icon name="verified" className="text-body-lg" />
                  License active
                </div>
              )}

              <button
                type="button"
                onClick={() => navigate(`/photos/${photo.id}`)}
                className="btn btn-ghost mt-2 w-full"
              >
                Cancel and return
              </button>
            </div>
          </section>
        </aside>
      </div>
    </div>
  )
}
