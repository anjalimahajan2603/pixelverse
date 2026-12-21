import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { getErrorMessage } from '../api/client'
import { fetchPurchases } from '../api/orders'
import { getDownloadUrl } from '../api/photos'
import Alert from '../components/Alert'
import EmptyState from '../components/EmptyState'
import Icon from '../components/Icon'
import Spinner from '../components/Spinner'
import { triggerDownload } from '../utils/download'
import { formatDate, formatINR } from '../utils/format'

const FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'purchased', label: 'Purchased' },
  { value: 'free', label: 'Free' },
]

export default function Purchases() {
  const [purchases, setPurchases] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [downloadingId, setDownloadingId] = useState(null)
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')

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

  const enriched = useMemo(
    () =>
      purchaseList.map((purchase) => {
        const paid =
          Number(purchase.amount) > 0 && purchase.photo?.licenseType !== 'FREE'
        return { ...purchase, _paid: paid }
      }),
    [purchaseList],
  )

  const counts = useMemo(
    () => ({
      all: enriched.length,
      purchased: enriched.filter((item) => item._paid).length,
      free: enriched.filter((item) => !item._paid).length,
    }),
    [enriched],
  )

  const visible = useMemo(() => {
    const query = search.trim().toLowerCase()
    return enriched.filter((purchase) => {
      if (filter === 'purchased' && !purchase._paid) return false
      if (filter === 'free' && purchase._paid) return false
      if (!query) return true
      const title = String(purchase.photo?.title || '').toLowerCase()
      const owner = String(purchase.photo?.owner?.username || '').toLowerCase()
      return title.includes(query) || owner.includes(query)
    })
  }, [enriched, filter, search])

  return (
    <div className="page-container">
      <div className="flex flex-wrap items-end justify-between gap-gutter-md">
        <div>
          <p className="font-label text-label-md uppercase tracking-[0.18em] text-outline">
            Library
          </p>
          <h1 className="mt-1 font-display text-display-md-mobile text-on-surface sm:text-headline-lg">
            My downloads
          </h1>
          <p className="mt-2 max-w-xl font-body text-body-md text-on-surface-variant">
            Access your purchased licenses and full-resolution files anytime.
          </p>
        </div>
        <Link to="/" className="btn btn-secondary">
          <Icon name="explore" />
          Explore gallery
        </Link>
      </div>

      <div className="mt-6 flex flex-col gap-gutter-md sm:flex-row sm:items-center sm:justify-between">
        <div
          className="flex w-fit items-center gap-1 rounded-full border border-outline-variant bg-surface-container p-1"
          role="tablist"
          aria-label="Filter downloads"
        >
          {FILTERS.map((item) => {
            const active = filter === item.value
            return (
              <button
                key={item.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(item.value)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-label text-label-lg transition duration-state-change ease-state-change ${
                  active
                    ? 'bg-primary-container text-on-primary-container'
                    : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'
                }`}
              >
                {item.label}
                <span
                  className={`font-mono text-mono-sm tabular-nums ${
                    active ? 'text-on-primary-container/80' : 'text-outline'
                  }`}
                >
                  {counts[item.value]}
                </span>
              </button>
            )
          })}
        </div>

        <div className="relative flex w-full items-center rounded-full border border-outline-variant bg-surface-container px-gutter-md py-2 transition-colors focus-within:border-primary sm:max-w-xs">
          <Icon name="search" className="mr-gutter-sm text-body-lg text-outline" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search your downloads"
            placeholder="Search downloads..."
            className="w-full border-0 bg-transparent p-0 font-body text-body-md text-on-surface placeholder:text-outline focus:outline-none focus:ring-0"
          />
        </div>
      </div>

      <div className="mt-6">
        {loading ? (
          <Spinner label="Loading your downloads…" />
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
            icon="download_for_offline"
            title="No downloads yet"
            description="Paid photos you unlock will appear here with one-click full-resolution downloads."
            action={
              <Link to="/" className="btn btn-primary">
                Discover photos
              </Link>
            }
          />
        ) : (
          <div className="space-y-gutter-md">
            {error ? (
              <Alert tone="error" onClose={() => setError('')}>
                {error}
              </Alert>
            ) : null}

            {visible.length === 0 ? (
              <EmptyState
                icon="filter_alt_off"
                title="Nothing matches those filters"
                description={
                  filter === 'free' && counts.free === 0
                    ? 'Free community downloads are not stored in purchase history. Explore the feed to download free photos.'
                    : 'Try a different search term or switch tabs to see your downloads.'
                }
                action={
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => {
                      setFilter('all')
                      setSearch('')
                    }}
                  >
                    Clear filters
                  </button>
                }
              />
            ) : (
              <ul className="space-y-gutter-md">
                {visible.map((purchase) => {
                  const photo = purchase.photo || {}
                  const owner = photo.owner?.username || 'creator'
                  return (
                    <li
                      key={purchase.orderId}
                      className="card flex flex-col gap-gutter-md p-gutter-md transition-colors duration-state-change ease-state-change hover:border-primary/50 sm:flex-row sm:items-center"
                    >
                      <Link
                        to={`/photos/${photo.id}`}
                        className="block shrink-0 overflow-hidden rounded-md bg-surface-container-lowest"
                      >
                        <img
                          src={photo.thumbnailUrl || photo.imageUrl}
                          alt={photo.title || 'Purchased photo'}
                          loading="lazy"
                          className="h-40 w-full object-cover sm:h-28 sm:w-40"
                        />
                      </Link>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`chip ${
                              purchase._paid
                                ? 'border-primary/30 bg-primary-container/15 text-primary'
                                : 'text-primary'
                            }`}
                          >
                            {purchase._paid ? 'Standard License' : 'Free'}
                          </span>
                          {photo.category ? <span className="chip">{photo.category}</span> : null}
                        </div>
                        <Link
                          to={`/photos/${photo.id}`}
                          className="mt-2 block truncate font-headline text-title-lg text-on-surface transition hover:text-primary"
                        >
                          {photo.title || 'Untitled photograph'}
                        </Link>
                        <p className="mt-1 font-body text-body-sm text-on-surface-variant">
                          by{' '}
                          <Link to={`/u/${owner}`} className="text-on-surface transition hover:text-primary">
                            @{owner}
                          </Link>
                        </p>
                        <p className="mt-2 font-body text-body-sm text-outline">
                          {purchase._paid ? 'Purchased' : 'Downloaded'}{' '}
                          {formatDate(purchase.purchasedAt)}
                          {purchase._paid ? ` · ${formatINR(purchase.amount)}` : ' · Free'}
                        </p>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-gutter-sm sm:flex-col sm:items-stretch">
                        <button
                          type="button"
                          onClick={() => handleDownload(purchase)}
                          disabled={downloadingId === purchase.orderId}
                          className="btn btn-primary py-2"
                        >
                          <Icon name="download" />
                          {downloadingId === purchase.orderId ? 'Preparing…' : 'Download again'}
                        </button>
                        <Link to={`/photos/${photo.id}`} className="btn btn-secondary py-2">
                          View
                        </Link>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
