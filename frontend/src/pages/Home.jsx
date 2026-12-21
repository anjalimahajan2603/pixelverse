import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { getErrorMessage } from '../api/client'
import { fetchFeed } from '../api/photos'
import Alert from '../components/Alert'
import CategoryPills from '../components/CategoryPills'
import EmptyState from '../components/EmptyState'
import Icon from '../components/Icon'
import MasonryGrid from '../components/MasonryGrid'
import SearchBar from '../components/SearchBar'
import { PhotoGridSkeleton } from '../components/Skeleton'

const CATEGORIES = ['Nature', 'Street', 'Minimal', 'Portraits', 'Architecture', 'Travel', 'Other']
const SORT_OPTIONS = [
  { value: 'latest', label: 'Latest' },
  { value: 'most_appreciated', label: 'Most appreciated' },
]
const PAGE_SIZE = 12

export default function Home() {
  const [searchParams, setSearchParams] = useSearchParams()
  const queryParam = searchParams.get('q') || ''
  const sortParam =
    searchParams.get('sort') === 'most_appreciated' ? 'most_appreciated' : 'latest'

  const [category, setCategory] = useState('')
  const [searchInput, setSearchInput] = useState(queryParam)
  const [search, setSearch] = useState(queryParam.trim())
  const [photos, setPhotos] = useState([])
  const [page, setPage] = useState(0)
  const [meta, setMeta] = useState({ totalElements: 0, totalPages: 0, last: true })
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const lastQueryRef = useRef(queryParam)

  useEffect(() => {
    if (lastQueryRef.current === queryParam) return
    lastQueryRef.current = queryParam
    if (queryParam === searchInput) return
    setSearchInput(queryParam)
    setSearch(queryParam.trim())
    setPage(0)
    setPhotos([])
  }, [queryParam, searchInput])

  useEffect(() => {
    const timer = setTimeout(() => {
      const next = searchInput.trim()
      if (next === search) return
      setSearch(next)
      setPage(0)
      setPhotos([])
      setSearchParams(
        (previous) => {
          const params = new URLSearchParams(previous)
          if (next) params.set('q', next)
          else params.delete('q')
          return params
        },
        { replace: true },
      )
    }, 400)
    return () => clearTimeout(timer)
  }, [searchInput, search, setSearchParams])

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
    fetchFeed({ page, size: PAGE_SIZE, category, search, sort: sortParam })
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
  }, [category, search, page, reloadKey, sortParam])

  function handleCategoryChange(next) {
    if (next === category) return
    setCategory(next)
    setPage(0)
    setPhotos([])
  }

  function handleSortChange(next) {
    if (next === sortParam) return
    setPage(0)
    setPhotos([])
    setSearchParams(
      (previous) => {
        const params = new URLSearchParams(previous)
        if (next === 'latest') params.delete('sort')
        else params.set('sort', next)
        return params
      },
      { replace: true },
    )
  }

  function clearFilters() {
    setSearchInput('')
    setSearch('')
    setCategory('')
    setPage(0)
    setPhotos([])
    setSearchParams({}, { replace: true })
  }

  const photoList = Array.isArray(photos) ? photos : []
  const hasFilters = Boolean(search || category)
  const activeSortLabel = useMemo(
    () => SORT_OPTIONS.find((option) => option.value === sortParam)?.label || 'Latest',
    [sortParam],
  )

  return (
    <div className="page-container">
      <section className="relative overflow-hidden rounded-xl border border-outline-variant bg-surface-container-low px-gutter-lg py-10 sm:px-gutter-xl sm:py-14">
        <div
          className="pointer-events-none absolute -right-24 -top-28 h-80 w-80 rounded-full bg-primary-container/20 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-40 left-1/4 h-72 w-72 rounded-full bg-secondary/5 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative max-w-3xl">
          <span className="chip border-primary/25 bg-primary-container/15 text-primary">
            <Icon name="auto_awesome" className="text-body-md" />
            Curated photography, fair prices
          </span>
          <h1 className="mt-5 max-w-2xl font-display text-display-md-mobile text-on-surface sm:text-display-md">
            Find the frame that makes your story{' '}
            <span className="text-primary">unforgettable.</span>
          </h1>
          <p className="mt-3 max-w-xl font-body text-body-md text-on-surface-variant sm:text-body-lg">
            Explore original work from independent photographers. Every upload is optimized for
            the web, and every paid license unlocks a full-resolution original.
          </p>
          <div className="mt-6 flex max-w-2xl flex-col gap-gutter-sm sm:flex-row">
            <SearchBar
              value={searchInput}
              onChange={setSearchInput}
              placeholder="Search photos, creators, tags..."
              ariaLabel="Search discovery feed"
              className="flex-1 border-outline-variant bg-surface-container py-2.5"
            />
            <Link to="/upload" className="btn btn-primary shrink-0 py-2.5">
              <Icon name="cloud_upload" />
              Share your work
            </Link>
          </div>
        </div>
      </section>

      <section id="discover" className="mt-10">
        <div className="flex flex-wrap items-end justify-between gap-gutter-md">
          <div>
            <p className="font-label text-label-md uppercase tracking-[0.18em] text-outline">
              Discovery feed
            </p>
            <h2 className="mt-1 font-headline text-headline-md text-on-surface">
              {loading
                ? 'Finding fresh frames…'
                : `${meta.totalElements} curated work${meta.totalElements === 1 ? '' : 's'}`}
            </h2>
          </div>
          <div
            className="flex shrink-0 items-center gap-1 rounded-full border border-outline-variant bg-surface-container p-1"
            role="group"
            aria-label="Sort discovery feed"
          >
            {SORT_OPTIONS.map((option) => {
              const active = sortParam === option.value
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => handleSortChange(option.value)}
                  aria-pressed={active}
                  className={`rounded-full px-3 py-1.5 font-label text-label-md transition duration-state-change ease-state-change ${
                    active
                      ? 'bg-primary-container text-on-primary-container'
                      : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'
                  }`}
                >
                  {option.label}
                </button>
              )
            })}
          </div>
        </div>

        <div className="mt-5">
          <CategoryPills categories={CATEGORIES} active={category} onChange={handleCategoryChange} />
        </div>

        <div className="mt-6">
          {loading ? (
            <PhotoGridSkeleton count={8} />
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
                icon={hasFilters ? 'search_off' : 'photo_camera'}
                title={hasFilters ? 'No matching photos' : 'No photos yet'}
                description={
                  hasFilters
                    ? 'Try another search, category, or sort order to discover more work.'
                    : 'Be the first creator to share a frame on PixelVerse.'
                }
                action={
                  hasFilters ? (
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
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-body text-body-sm text-on-surface-variant">
                  Showing {photoList.length} of {meta.totalElements}
                  {category ? ` in ${category}` : ''}
                  {search ? ` matching “${search}”` : ''}
                </p>
                <p className="inline-flex items-center gap-gutter-xs font-mono text-mono-sm text-outline">
                  <Icon name="sort" className="text-body-md" />
                  {activeSortLabel}
                </p>
              </div>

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
                    {!loadingMore ? <Icon name="expand_more" /> : null}
                  </button>
                </div>
              ) : (
                <p className="pt-2 text-center font-body text-body-sm text-outline">
                  You&apos;ve reached the end of the feed.
                </p>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
