import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getErrorMessage } from '../api/client'
import { fetchPurchases } from '../api/orders'
import { getDownloadUrl } from '../api/photos'
import Alert from '../components/Alert'
import EmptyState from '../components/EmptyState'
import Spinner from '../components/Spinner'
import { triggerDownload } from '../utils/download'
import { formatDate, formatINR } from '../utils/format'

export default function Purchases() {
  const [purchases, setPurchases] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [downloadingId, setDownloadingId] = useState(null)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    fetchPurchases()
      .then((data) => {
        if (!cancelled) setPurchases(Array.isArray(data) ? data : [])
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err, 'Could not load your purchases.'))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [reloadKey])

  async function handleDownload(purchase) {
    setDownloadingId(purchase.orderId)
    setError('')
    try {
      let url = purchase.downloadUrl
      if (!url) {
        url = await getDownloadUrl(purchase.photo.id)
      }
      triggerDownload(url)
    } catch (err) {
      setError(getErrorMessage(err, 'Download failed. Please try again.'))
    } finally {
      setDownloadingId(null)
    }
  }

  const purchaseList = Array.isArray(purchases) ? purchases : []

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Library</p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
            My purchases
          </h1>
          <p className="mt-1 text-sm text-muted">
            Full-resolution downloads for every photo you have unlocked.
          </p>
        </div>
        <Link to="/" className="btn btn-secondary">
          Explore gallery
        </Link>
      </div>

      <div className="mt-6">
        {loading ? (
          <Spinner label="Loading your purchases…" />
        ) : error && purchaseList.length === 0 ? (
          <div className="space-y-4">
            <Alert tone="error">{error}</Alert>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setReloadKey((key) => key + 1)}
            >
              Try again
            </button>
          </div>
        ) : purchaseList.length === 0 ? (
          <EmptyState
            title="No purchases yet"
            description="Paid photos you unlock will appear here with one-click full-resolution downloads."
            action={
              <Link to="/" className="btn btn-primary">
                Discover photos
              </Link>
            }
          />
        ) : (
          <div className="space-y-5">
            {error ? (
              <Alert tone="error" onClose={() => setError('')}>
                {error}
              </Alert>
            ) : null}
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {purchaseList.map((purchase) => (
                <article
                  key={purchase.orderId}
                  className="card overflow-hidden transition hover:border-accent/40"
                >
                  <Link
                    to={`/photos/${purchase.photo.id}`}
                    className="block overflow-hidden bg-surface-2"
                  >
                    <img
                      src={purchase.photo.thumbnailUrl || purchase.photo.imageUrl}
                      alt={purchase.photo.title}
                      loading="lazy"
                      className="h-48 w-full object-cover transition duration-500 hover:scale-[1.03]"
                    />
                  </Link>
                  <div className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <Link
                          to={`/photos/${purchase.photo.id}`}
                          className="block truncate font-semibold text-ink transition hover:text-accent"
                        >
                          {purchase.photo.title}
                        </Link>
                        <Link
                          to={`/u/${purchase.photo.owner.username}`}
                          className="block truncate text-xs text-muted transition hover:text-ink"
                        >
                          @{purchase.photo.owner.username}
                        </Link>
                      </div>
                      <span className="shrink-0 text-sm font-bold text-accent">
                        {formatINR(purchase.amount)}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                      <span className="chip border-accent-2/30 bg-accent-2/10 text-accent-2">
                        Purchased {formatDate(purchase.purchasedAt)}
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleDownload(purchase)}
                        disabled={downloadingId === purchase.orderId}
                        className="btn btn-primary flex-1 py-2 text-xs"
                      >
                        {downloadingId === purchase.orderId
                          ? 'Preparing…'
                          : 'Download full resolution'}
                      </button>
                      <Link
                        to={`/photos/${purchase.photo.id}`}
                        className="btn btn-secondary py-2 text-xs"
                      >
                        View
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
