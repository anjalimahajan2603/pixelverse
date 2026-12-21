import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getErrorMessage } from '../api/client'
import { fetchFeed } from '../api/photos'
import Alert from '../components/Alert'
import CategoryPills from '../components/CategoryPills'
import EmptyState from '../components/EmptyState'
import MasonryGrid from '../components/MasonryGrid'
import SearchBar from '../components/SearchBar'
import Spinner from '../components/Spinner'

const CATEGORIES = ['Nature', 'Street', 'Minimal', 'Portraits', 'Architecture', 'Travel', 'Other']
const SORT_OPTIONS = [
  { value: 'latest', label: 'Latest' },
  { value: 'most_appreciated', label: 'Most appreciated' },
]
const PAGE_SIZE = 12

export default function Home() {
  const [category, setCategory] = useState('')
  const [sort, setSort] = useState('latest')
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [photos, setPhotos] = useState([])
  const [page, setPage] = useState(0)
  const [meta, setMeta] = useState({ totalElements: 0, totalPages: 0, last: true })
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    const timer = setTimeout(() => {
      const next = searchInput.trim()
      if (next !== search) {
        setSearch(next)
        setPage(0)
        setPhotos([])
      }
    }, 400)
    return () => clearTimeout(timer)
  }, [searchInput, search])

  useEffect(() => {
    let cancelled = false
    const firstPage = page === 0
    if (firstPage) {
      setLoading(true)
      setPhotos([])
    } else {
      setLoadingMore(true)
    }
    setError('')
    fetchFeed({ page, size: PAGE_SIZE, category, search, sort })
      .then((data) => {
        if (cancelled) return
        const incoming = Array.isArray(data?.content)
          ? data.content
          : Array.isArray(data)
            ? data
            : []
        setPhotos((previous) => {
          const existing = Array.isArray(previous) ? previous : []
          return firstPage ? incoming : [...existing, ...incoming]
        })
        setMeta({
          totalElements: Number(data?.totalElements ?? incoming.length),
          totalPages: Number(data?.totalPages ?? 0),
          last: data?.last ?? true,
        })
      })
      .catch((err) => {
        if (cancelled) return
        setError(getErrorMessage(err, 'Could not load photos. Please try again.'))
      })
      .finally(() => {
        if (cancelled) return
        setLoading(false)
        setLoadingMore(false)
      })
    return () => {
      cancelled = true
    }
  }, [category, search, page, reloadKey, sort])

  function handleCategoryChange(next) {
    if (next === category) return
    setCategory(next)
    setPage(0)
    setPhotos([])
  }

  function handleSortChange(next) {
    if (next === sort) return
    setSort(next)
    setPage(0)
    setPhotos([])
  }

  function clearFilters() {
    setSearchInput('')
    setSearch('')
    setCategory('')
    setPage(0)
    setPhotos([])
  }

  const photoList = Array.isArray(photos) ? photos : []

  return (
    <>
      <section className="relative overflow-hidden border-b border-line">
        <div className="pointer-events-none absolute -top-32 left-1/2 h-72 w-[42rem] -translate-x-1/2 rounded-full bg-accent/10 blur-3xl" />
        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="max-w-2xl">
            <span className="chip border-accent/30 bg-accent/10 text-accent">
              Client-side compression · Cloudinary delivery
            </span>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-ink sm:text-5xl">
              Discover photography worth <span className="text-accent">keeping.</span>
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted sm:text-base">
              PixelVerse helps photographers offload storage bloat, showcase their work, and sell
              affordable stock photos — with automatic compression before every upload.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link to="/upload" className="btn btn-primary">
                Upload a photo
              </Link>
              <a href="#discover" className="btn btn-secondary">
                Browse gallery
              </a>
            </div>
          </div>
        </div>
      </section>

      <section id="discover" className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-bold text-ink">Discovery feed</h2>
            <p className="mt-0.5 text-sm text-muted">
              {loading
                ? 'Finding fresh frames…'
                : `${meta.totalElements} photo${meta.totalElements === 1 ? '' : 's'} ${
                    category ? `in ${category}` : 'across all categories'
                  }`}
            </p>
          </div>
          <div className="w-full sm:max-w-sm">
            <SearchBar value={searchInput} onChange={setSearchInput} />
          </div>
        </div>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CategoryPills categories={CATEGORIES} active={category} onChange={handleCategoryChange} />
          <div
            className="flex shrink-0 items-center gap-1 rounded-full border border-line bg-surface p-1"
            role="group"
            aria-label="Sort discovery feed"
          >
            {SORT_OPTIONS.map((option) => {
              const active = sort === option.value
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => handleSortChange(option.value)}
                  aria-pressed={active}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-accent/15 text-accent'
                      : 'text-muted hover:bg-surface-2 hover:text-ink'
                  }`}
                >
                  {option.label}
                </button>
              )
            })}
          </div>
        </div>

        <div className="mt-6">
          {loading ? (
            <Spinner label="Loading photos… the first request may wake the server." />
          ) : photoList.length === 0 ? (
            error ? (
              <div className="space-y-4">
                <Alert tone="error">{error}</Alert>
                <button
                  type="button"
                  onClick={() => setReloadKey((key) => key + 1)}
                  className="btn btn-secondary"
                >
                  Try again
                </button>
              </div>
            ) : (
              <EmptyState
                title={search || category ? 'No matching photos' : 'No photos yet'}
                description={
                  search || category
                    ? 'Try another search or category to discover more work.'
                    : 'Be the first creator to share a frame on PixelVerse.'
                }
                action={
                  search || category ? (
                    <button type="button" className="btn btn-secondary" onClick={clearFilters}>
                      Clear filters
                    </button>
                  ) : (
                    <Link to="/upload" className="btn btn-primary">
                      Upload the first photo
                    </Link>
                  )
                }
              />
            )
          ) : (
            <div className="space-y-5">
              {error ? (
                <Alert tone="error" onClose={() => setError('')}>
                  {error}
                </Alert>
              ) : null}
              <MasonryGrid photos={photoList} />
              {!meta.last ? (
                <div className="flex justify-center pt-2">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    disabled={loadingMore}
                    onClick={() => setPage((current) => current + 1)}
                  >
                    {loadingMore ? 'Loading more…' : 'Load more photos'}
                  </button>
                </div>
              ) : (
                <p className="pt-2 text-center text-xs text-muted">
                  You have reached the end of the feed.
                </p>
              )}
            </div>
          )}
        </div>
      </section>
    </>
  )
}
