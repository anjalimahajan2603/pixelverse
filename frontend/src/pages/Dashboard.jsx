import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getErrorMessage } from '../api/client'
import { fetchCreatorDashboard } from '../api/orders'
import { deletePhoto, updatePhoto } from '../api/photos'
import Alert from '../components/Alert'
import EmptyState from '../components/EmptyState'
import Spinner from '../components/Spinner'
import { formatDate, formatINR, formatKB } from '../utils/format'

const STATUS_STYLES = {
  COMPLETED: 'border-accent-2/30 bg-accent-2/10 text-accent-2',
  PENDING: 'border-accent/30 bg-accent/10 text-accent',
  FAILED: 'border-danger/30 bg-danger/10 text-danger',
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
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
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
    { label: 'Total Uploads', value: data.totalUploads, hint: 'Photos published' },
    { label: 'Storage Saved', value: formatKB(data.storageSavedKB), hint: 'Via auto-compression' },
    { label: 'Total Likes', value: data.totalLikes, hint: 'Across your photos' },
    { label: 'Total Sales', value: data.totalSales, hint: 'Completed purchases' },
    { label: 'Earnings', value: formatINR(data.totalEarnings), hint: 'Test-mode revenue' },
  ]

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">
            Creator studio
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-muted">
            Track your reach, storage savings and marketplace sales.
          </p>
        </div>
        <Link to="/upload" className="btn btn-primary">
          Upload a photo
        </Link>
      </div>

      {error ? (
        <Alert tone="error" className="mt-4" onClose={() => setError('')}>
          {error}
        </Alert>
      ) : null}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="card p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
              {kpi.label}
            </p>
            <p className="mt-2 text-2xl font-extrabold tracking-tight text-ink">{kpi.value}</p>
            <p className="mt-1 text-xs text-muted">{kpi.hint}</p>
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

      <div className="mt-8 grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <section className="card overflow-hidden">
          <div className="border-b border-line px-5 py-4">
            <h2 className="text-base font-bold text-ink">Recent sales</h2>
            <p className="mt-0.5 text-xs text-muted">Latest orders across your photos.</p>
          </div>
          {recentSales.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-muted">
              No sales yet. Mark a photo as paid to start selling.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-left text-sm">
                <thead className="border-b border-line text-xs uppercase tracking-wider text-muted">
                  <tr>
                    <th className="px-5 py-3 font-medium">Photo</th>
                    <th className="px-3 py-3 font-medium">Buyer</th>
                    <th className="px-3 py-3 font-medium">Amount</th>
                    <th className="px-3 py-3 font-medium">Status</th>
                    <th className="px-5 py-3 font-medium">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {recentSales.map((sale) => (
                    <tr key={sale.orderId}>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <img
                            src={sale.thumbnailUrl}
                            alt=""
                            className="h-10 w-12 shrink-0 rounded-lg object-cover"
                          />
                          <span className="max-w-[11rem] truncate font-medium text-ink">
                            {sale.photoTitle}
                          </span>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-muted">@{sale.buyer}</td>
                      <td className="px-3 py-3 font-semibold text-ink">
                        {formatINR(sale.amount)}
                      </td>
                      <td className="px-3 py-3">
                        <span
                          className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                            STATUS_STYLES[sale.status] ||
                            'border-line bg-surface-2 text-muted'
                          }`}
                        >
                          {sale.status}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 text-xs text-muted">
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
          <div className="border-b border-line px-5 py-4">
            <h2 className="text-base font-bold text-ink">Your photos</h2>
            <p className="mt-0.5 text-xs text-muted">
              Edit pricing or remove photos from the feed.
            </p>
          </div>
          {photos.length === 0 ? (
            <div className="p-5">
              <EmptyState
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
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead className="border-b border-line text-xs uppercase tracking-wider text-muted">
                  <tr>
                    <th className="px-5 py-3 font-medium">Photo</th>
                    <th className="px-3 py-3 font-medium">Category</th>
                    <th className="px-3 py-3 font-medium">Price</th>
                    <th className="px-3 py-3 font-medium">Likes</th>
                    <th className="px-5 py-3 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {photos.map((photo) => {
                    const isEditing = editing?.id === photo.id
                    const busy = savingId === photo.id || deletingId === photo.id
                    const paid = photo.licenseType === 'PAID'
                    return (
                      <tr key={photo.id}>
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-3">
                            <img
                              src={photo.thumbnailUrl || photo.imageUrl}
                              alt=""
                              className="h-11 w-14 shrink-0 rounded-lg object-cover"
                            />
                            <div className="min-w-0">
                              <Link
                                to={`/photos/${photo.id}`}
                                className="block max-w-[12rem] truncate font-medium text-ink transition hover:text-accent"
                              >
                                {photo.title}
                              </Link>
                              <span className="text-xs text-muted">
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
                                <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-muted">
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
                                  className="input w-24 py-1.5 pl-6 text-xs"
                                  autoFocus
                                />
                              </div>
                              <button
                                type="button"
                                onClick={() => savePrice(photo)}
                                disabled={busy}
                                className="btn btn-primary px-2.5 py-1.5 text-xs"
                              >
                                {savingId === photo.id ? 'Saving…' : 'Save'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditing(null)}
                                disabled={busy}
                                className="btn btn-ghost px-2 py-1.5 text-xs"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : paid ? (
                            <span className="font-semibold text-accent">
                              {formatINR(photo.price)}
                            </span>
                          ) : (
                            <span className="font-semibold text-accent-2">FREE</span>
                          )}
                        </td>
                        <td className="px-3 py-3 text-muted">{photo.likeCount}</td>
                        <td className="px-5 py-3">
                          <div className="flex flex-wrap items-center justify-end gap-1.5">
                            {paid ? (
                              <button
                                type="button"
                                onClick={() => makeFree(photo)}
                                disabled={busy}
                                className="btn btn-ghost px-2 py-1.5 text-xs"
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
                              className="btn btn-secondary px-2.5 py-1.5 text-xs"
                            >
                              {paid ? 'Edit price' : 'Set price'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(photo)}
                              disabled={busy}
                              className="btn btn-danger px-2.5 py-1.5 text-xs"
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
