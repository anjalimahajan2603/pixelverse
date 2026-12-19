import { useEffect, useState } from 'react'
import { getErrorMessage } from '../api/client'
import { confirmOrder, checkoutPhoto } from '../api/orders'
import { getDownloadUrl } from '../api/photos'
import { triggerDownload } from '../utils/download'
import { formatINR } from '../utils/format'
import Alert from './Alert'
import Spinner from './Spinner'

export default function PurchaseModal({ photo, open, onClose, onPurchased }) {
  const [stage, setStage] = useState('idle')
  const [error, setError] = useState('')
  const [downloading, setDownloading] = useState(false)

  useEffect(() => {
    if (!open) return undefined
    setStage('idle')
    setError('')
    setDownloading(false)
    return undefined
  }, [open, photo?.id])

  useEffect(() => {
    if (!open) return undefined
    function onKey(event) {
      if (event.key === 'Escape' && stage !== 'paying') {
        onClose()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, stage, onClose])

  if (!open || !photo) return null

  async function handlePay() {
    setStage('paying')
    setError('')
    try {
      const pending = await checkoutPhoto(photo.id)
      const confirmed = await confirmOrder(pending.id)
      if (confirmed.status !== 'COMPLETED') {
        throw new Error('Payment was not completed. Please try again.')
      }
      setStage('done')
      onPurchased?.(confirmed)
    } catch (err) {
      setError(getErrorMessage(err, 'Checkout failed. Please try again.'))
      setStage('error')
    }
  }

  async function handleDownloadClick() {
    setDownloading(true)
    setError('')
    try {
      const url = await getDownloadUrl(photo.id)
      triggerDownload(url)
    } catch (err) {
      setError(getErrorMessage(err, 'Download failed. Please try again.'))
    } finally {
      setDownloading(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="purchase-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && stage !== 'paying') {
          onClose()
        }
      }}
    >
      <div className="w-full max-w-md animate-fade-up rounded-2xl border border-line bg-surface p-5 shadow-glow sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="purchase-title" className="text-lg font-bold text-ink">
              Complete your purchase
            </h2>
            <p className="mt-0.5 text-xs text-muted">Secure checkout · Instant download</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={stage === 'paying'}
            aria-label="Close checkout"
            className="btn btn-ghost h-8 w-8 p-0"
          >
            ×
          </button>
        </div>

        <div className="mt-5 flex items-center gap-3 rounded-xl border border-line bg-surface-2 p-3">
          <img
            src={photo.thumbnailUrl || photo.imageUrl}
            alt={photo.title}
            className="h-16 w-20 shrink-0 rounded-lg object-cover"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-ink">{photo.title}</p>
            <p className="truncate text-xs text-muted">@{photo.owner.username}</p>
          </div>
          <p className="shrink-0 text-base font-bold text-accent">{formatINR(photo.price)}</p>
        </div>

        <div className="mt-4 rounded-xl border border-accent/30 bg-accent/10 px-4 py-3 text-sm text-accent">
          <p className="font-semibold">Test Mode — No Real Money Charged</p>
          <p className="mt-1 text-xs leading-relaxed text-accent/80">
            This uses a simulated payment provider. Confirming creates a completed test order and
            unlocks the full-resolution download immediately.
          </p>
        </div>

        {error ? (
          <Alert tone="error" className="mt-4" onClose={() => setError('')}>
            {error}
          </Alert>
        ) : null}

        {stage === 'idle' || stage === 'error' ? (
          <div className="mt-5 space-y-2.5">
            <button type="button" onClick={handlePay} className="btn btn-primary w-full">
              {stage === 'error' ? 'Retry Test Payment' : `Confirm Test Payment · ${formatINR(photo.price)}`}
            </button>
            <button type="button" onClick={onClose} className="btn btn-secondary w-full">
              Cancel
            </button>
          </div>
        ) : null}

        {stage === 'paying' ? (
          <div className="mt-5">
            <Spinner className="py-4" label="Processing simulated payment…" />
          </div>
        ) : null}

        {stage === 'done' ? (
          <div className="mt-5 space-y-3">
            <Alert tone="success">
              Payment confirmed. Full-resolution download is unlocked for this photo.
            </Alert>
            <button
              type="button"
              onClick={handleDownloadClick}
              disabled={downloading}
              className="btn btn-primary w-full"
            >
              {downloading ? 'Preparing download…' : 'Download full resolution'}
            </button>
            <button type="button" onClick={onClose} className="btn btn-secondary w-full">
              Done
            </button>
          </div>
        ) : null}
      </div>
    </div>
  )
}
