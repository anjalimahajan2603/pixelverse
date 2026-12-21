import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getErrorMessage } from '../api/client'
import { fetchCreatorDashboard } from '../api/orders'
import { deletePhoto, updatePhoto } from '../api/photos'
import Alert from '../components/Alert'
import EmptyState from '../components/EmptyState'
import Icon from '../components/Icon'
import Spinner from '../components/Spinner'
import { formatDate, formatINR, formatKB } from '../utils/format'

const STATUS_STYLES = {
  COMPLETED: 'border-primary/30 bg-primary-container/20 text-primary',
  PENDING: 'border-warning/30 bg-warning/10 text-warning',
  FAILED: 'border-error/30 bg-error-container/35 text-error',
}

export default function Dashboard() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')
  const [actionMessage, setActionMessage] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [editing, setEditing] = useState(null)
  const [savingId, setSavingId] = useState(null)
  const [deletingId, setDeletingId] = useState(null)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    fetchCreatorDashboard()
      .then((fresh) => {
        if (!cancelled) setData(fresh)
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err, 'Could not load your creator dashboard.'))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [reloadKey])

  async function reloadDashboard() {
    try {
      const fresh = await fetchCreatorDashboard()
      setData(fresh)
    } catch (err) {
      setActionError(getErrorMessage(err, 'Could not refresh the dashboard.'))
    }
  }

  async function savePrice(photo) {
    const raw = editing?.price
    const value = Number(raw)
    if (!raw || Number.isNaN(value) || value <= 0) {
      setActionError('Enter a price greater than 0.')
      return
    }
    setSavingId(photo.id)
    setActionError('')
    setActionMessage('')
    try {
      await updatePhoto(photo.id, { price: value, isForSale: true, licenseType: 'PAID' })
      setEditing(null)
      setActionMessage(`Updated "${photo.title}" to ${formatINR(value)}.`)
      await reloadDashboard()
    } catch (err) {
      setActionError(getErrorMessage(err, 'Could not update the price. Please try again.'))
    } finally {
      setSavingId(null)
    }
  }

  async function makeFree(photo) {
    if (!window.confirm(`Make "${photo.title}" free to download?`)) return
    setSavingId(photo.id)
    setActionError('')
    setActionMessage('')
    try {
      await updatePhoto(photo.id, { isForSale: false, licenseType: 'FREE', price: 0 })
      setActionMessage(`"${photo.title}" is now free to download.`)
      await reloadDashboard()
    } catch (err) {
      setActionError(getErrorMessage(err, 'Could not update this photo. Please try again.'))
    } finally {
      setSavingId(null)
    }
  }

  async function handleDelete(photo) {
    if (!window.confirm(`Delete "${photo.title}"? This cannot be undone.`)) return
    setDeletingId(photo.id)
    setActionError('')
    setActionMessage('')
    try {
      await deletePhoto(photo.id)
      setEditing(null)
      setActionMessage(`Deleted "${photo.title}".`)
      await reloadDashboard()
    } catch (err) {
      setActionError(getErrorMessage(err, 'Could not delete this photo. Please try again.'))
    } finally {
      setDeletingId(null)
    }
  }

  if (loading && !data) {
    return (
      <div className="page-container">
        <Spinner label="Loading your creator dashboard…" />
      </div>
    )
  }

  if (error && !data) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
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
      </div>
    )
  }

  if (!data) return null

  const recentSales = Array.isArray(data.recentSales) ? data.recentSales : []
  const photos = Array.isArray(data.photos) ? data.photos : []

  const kpis = [
    { label: 'Total uploads', value: data.totalUploads, hint: 'Photos published', icon: 'photo_library' },
    {
      label: 'Storage saved',
      value: formatKB(data.storageSavedKB),
      hint: 'Via auto-compression',
      icon: 'bolt',
    },
    { label: 'Total likes', value: data.totalLikes, hint: 'Across your photos', icon: 'favorite' },
    { label: 'Total sales', value: data.totalSales, hint: 'Completed purchases', icon: 'shopping_bag' },
    { label: 'Earnings', value: formatINR(data.totalEarnings), hint: 'Test-mode revenue', icon: 'payments' },
  ]

  return (
    <div className="page-container">
      <div className="flex flex-wrap items-end justify-between gap-gutter-md">
        <div>
          <p className="font-label text-label-md uppercase tracking-[0.18em] text-outline">
            Creator studio
          </p>
          <h1 className="mt-1 font-display text-display-md-mobile text-on-surface sm:text-headline-lg">
            Dashboard
          </h1>
          <p className="mt-2 font-body text-body-md text-on-surface-variant">
            Track your reach, storage savings and marketplace sales.
          </p>
        </div>
        <Link to="/upload" className="btn btn-primary">
          <Icon name="cloud_upload" />
          Upload a photo
        </Link>
      </div>

      {error ? (
        <Alert tone="error" className="mt-4" onClose={() => setError('')}>
          {error}
        </Alert>
      ) : null}

      <div className="mt-6 grid gap-gutter-md sm:grid-cols-2 lg:grid-cols-5">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="card p-gutter-md">
            <div className="flex items-center justify-between gap-2">
              <p className="font-label text-label-sm uppercase tracking-wider text-outline">
                {kpi.label}
              </p>
              <Icon name={kpi.icon} className="text-body-lg text-primary" />
            </div>
            <p className="mt-3 font-display text-headline-md tabular-nums text-on-surface">
              {kpi.value}
            </p>
            <p className="mt-1 font-body text-body-sm text-on-surface-variant">{kpi.hint}</p>
          </div>
        ))}
      </div>

      {actionError ? (
        <Alert tone="error" className="mt-5" onClose={() => setActionError('')}>
          {actionError}
        </Alert>
      ) : null}
      {actionMessage ? (
        <Alert tone="success" className="mt-5" onClose={() => setActionMessage('')}>
          {actionMessage}
        </Alert>
      ) : null}

      <div className="mt-8 grid gap-gutter-lg xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-outline-variant px-gutter-lg py-gutter-md">
            <div>
              <h2 className="font-headline text-title-lg text-on-surface">Recent sales</h2>
              <p className="mt-0.5 font-body text-body-sm text-on-surface-variant">
                Latest orders across your photos.
              </p>
            </div>
            <Icon name="receipt_long" className="text-title-lg text-outline" />
          </div>
          {recentSales.length === 0 ? (
            <div className="px-gutter-lg py-10 text-center">
              <Icon name="sell" className="text-headline-lg text-outline" />
              <p className="mt-2 font-body text-body-md text-on-surface-variant">
                No sales yet. Mark a photo as paid to start selling.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-left">
                <thead className="border-b border-outline-variant font-label text-label-sm uppercase tracking-wider text-outline">
                  <tr>
                    <th className="px-gutter-lg py-3 font-medium">Photo</th>
                    <th className="px-3 py-3 font-medium">Buyer</th>
                    <th className="px-3 py-3 font-medium">Amount</th>
                    <th className="px-3 py-3 font-medium">Status</th>
                    <th className="px-gutter-lg py-3 font-medium">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/60">
                  {recentSales.map((sale) => (
                    <tr key={sale.orderId} className="transition hover:bg-surface-container-high/40">
                      <td className="px-gutter-lg py-3">
                        <div className="flex items-center gap-3">
                          <img
                            src={sale.thumbnailUrl}
                            alt=""
                            className="h-10 w-12 shrink-0 rounded-md object-cover"
                          />
                          <span className="max-w-[11rem] truncate font-title text-label-lg text-on-surface">
                            {sale.photoTitle}
                          </span>
                        </div>
                      </td>
                      <td className="px-3 py-3 font-body text-body-sm text-on-surface-variant">
                        @{sale.buyer}
                      </td>
                      <td className="px-3 py-3 font-mono text-mono-md text-on-surface">
                        {formatINR(sale.amount)}
                      </td>
                      <td className="px-3 py-3">
                        <span
                          className={`inline-flex rounded-full border px-2 py-0.5 font-label text-label-sm ${
                            STATUS_STYLES[sale.status] ||
                            'border-outline-variant bg-surface-container-high text-on-surface-variant'
                          }`}
                        >
                          {sale.status}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-gutter-lg py-3 font-body text-body-sm text-outline">
                        {formatDate(sale.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="card overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-outline-variant px-gutter-lg py-gutter-md">
            <div>
              <h2 className="font-headline text-title-lg text-on-surface">Your photos</h2>
              <p className="mt-0.5 font-body text-body-sm text-on-surface-variant">
                Edit pricing or remove photos from the feed.
              </p>
            </div>
            <span className="chip">{photos.length} works</span>
          </div>
          {photos.length === 0 ? (
            <div className="p-gutter-lg">
              <EmptyState
                icon="add_photo_alternate"
                title="No uploads yet"
                description="Upload your first photo to see it here."
                action={
                  <Link to="/upload" className="btn btn-primary">
                    Upload a photo
                  </Link>
                }
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left">
                <thead className="border-b border-outline-variant font-label text-label-sm uppercase tracking-wider text-outline">
                  <tr>
                    <th className="px-gutter-lg py-3 font-medium">Photo</th>
                    <th className="px-3 py-3 font-medium">Category</th>
                    <th className="px-3 py-3 font-medium">Price</th>
                    <th className="px-3 py-3 font-medium">Likes</th>
                    <th className="px-gutter-lg py-3 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/60">
                  {photos.map((photo) => {
                    const isEditing = editing?.id === photo.id
                    const busy = savingId === photo.id || deletingId === photo.id
                    const paid = photo.licenseType === 'PAID'
                    return (
                      <tr key={photo.id} className="transition hover:bg-surface-container-high/40">
                        <td className="px-gutter-lg py-3">
                          <div className="flex items-center gap-3">
                            <img
                              src={photo.thumbnailUrl || photo.imageUrl}
                              alt=""
                              className="h-11 w-14 shrink-0 rounded-md object-cover"
                            />
                            <div className="min-w-0">
                              <Link
                                to={`/photos/${photo.id}`}
                                className="block max-w-[12rem] truncate font-title text-label-lg text-on-surface transition hover:text-primary"
                              >
                                {photo.title}
                              </Link>
                              <span className="font-body text-body-sm text-outline">
                                {formatDate(photo.createdAt)}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3">
                          <span className="chip">{photo.category}</span>
                        </td>
                        <td className="px-3 py-3">
                          {isEditing ? (
                            <div className="flex flex-wrap items-center gap-1.5">
                              <div className="relative">
                                <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 font-body text-body-sm text-outline">
                                  ₹
                                </span>
                                <input
                                  type="number"
                                  min="1"
                                  step="1"
                                  value={editing.price}
                                  onChange={(event) =>
                                    setEditing({ ...editing, price: event.target.value })
                                  }
                                  aria-label={`New price for ${photo.title}`}
                                  className="input w-24 py-1.5 pl-6 font-mono text-mono-sm"
                                  autoFocus
                                />
                              </div>
                              <button
                                type="button"
                                onClick={() => savePrice(photo)}
                                disabled={busy}
                                className="btn btn-primary px-2.5 py-1.5"
                              >
                                {savingId === photo.id ? 'Saving…' : 'Save'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditing(null)}
                                disabled={busy}
                                className="btn btn-ghost px-2 py-1.5"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : paid ? (
                            <span className="font-mono text-mono-md text-primary">
                              {formatINR(photo.price)}
                            </span>
                          ) : (
                            <span className="font-mono text-mono-md text-on-surface-variant">
                              FREE
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-3 font-mono text-mono-sm tabular-nums text-on-surface-variant">
                          {photo.likeCount}
                        </td>
                        <td className="px-gutter-lg py-3">
                          <div className="flex flex-wrap items-center justify-end gap-1.5">
                            {paid ? (
                              <button
                                type="button"
                                onClick={() => makeFree(photo)}
                                disabled={busy}
                                className="btn btn-ghost px-2 py-1.5"
                              >
                                Make free
                              </button>
                            ) : null}
                            <button
                              type="button"
                              onClick={() =>
                                setEditing({ id: photo.id, price: paid ? String(photo.price) : '' })
                              }
                              disabled={busy || isEditing}
                              className="btn btn-secondary px-2.5 py-1.5"
                            >
                              {paid ? 'Edit price' : 'Set price'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(photo)}
                              disabled={busy}
                              className="btn btn-danger px-2.5 py-1.5"
                            >
                              {deletingId === photo.id ? 'Deleting…' : 'Delete'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
