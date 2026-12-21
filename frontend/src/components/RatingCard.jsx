import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import Icon from './Icon'
import RatingModal from './RatingModal'

const CRITERIA = [
  { key: 'creativity', label: 'Creativity' },
  { key: 'composition', label: 'Composition' },
  { key: 'lighting', label: 'Lighting' },
  { key: 'visualQuality', label: 'Visual Quality' },
  { key: 'overall', label: 'Overall' },
]

export default function RatingCard({ photo, onRated }) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [open, setOpen] = useState(false)

  const summary = photo.ratingSummary || {
    count: 0,
    creativity: 0,
    composition: 0,
    lighting: 0,
    visualQuality: 0,
    overall: 0,
  }
  const count = Number(summary.count || 0)
  const overall = Number(summary.overall || 0)

  function handleRateClick() {
    if (!user) {
      navigate(`/login?redirect=${encodeURIComponent(location.pathname)}`)
      return
    }
    setOpen(true)
  }

  return (
    <>
      <section className="card mt-gutter-md p-gutter-md" aria-label="Community rating">
        <div className="flex flex-wrap items-start justify-between gap-gutter-md">
          <div>
            <h2 className="font-label text-label-md uppercase tracking-[0.18em] text-outline">
              Community ratings
            </h2>
            <div className="mt-1.5 flex flex-wrap items-baseline gap-2">
              {count > 0 ? (
                <>
                  <span className="font-display text-display-md-mobile tabular-nums text-on-surface">
                    {overall.toFixed(1)}
                  </span>
                  <Icon name="star" filled className="text-title-lg text-warning" />
                  <span className="font-body text-body-sm text-on-surface-variant">
                    {count} review{count === 1 ? '' : 's'}
                  </span>
                </>
              ) : (
                <span className="font-title text-title-md text-on-surface-variant">
                  No ratings yet
                </span>
              )}
            </div>
          </div>

          {photo.isOwner ? (
            <span className="chip">Own photo · ratings disabled</span>
          ) : (
            <button type="button" onClick={handleRateClick} className="btn btn-secondary py-2">
              <Icon name="star" className="text-body-lg" />
              {photo.myRating ? 'Update your rating' : 'Rate this photo'}
            </button>
          )}
        </div>

        <div className="mt-5 space-y-2.5">
          {CRITERIA.map(({ key, label }) => {
            const value = Number(summary[key] || 0)
            const width = count > 0 ? Math.max(0, Math.min(100, (value / 5) * 100)) : 0
            return (
              <div
                key={key}
                className="grid grid-cols-[6.5rem_minmax(0,1fr)_2.4rem] items-center gap-2.5 font-body text-body-sm sm:grid-cols-[8rem_minmax(0,1fr)_2.8rem]"
              >
                <span className="truncate text-on-surface-variant">{label}</span>
                <div className="h-1.5 overflow-hidden rounded-full bg-surface-container-highest">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      key === 'overall' ? 'bg-primary' : 'bg-primary-container'
                    }`}
                    style={{ width: `${width}%` }}
                  />
                </div>
                <span className="text-right font-mono text-mono-sm tabular-nums text-on-surface">
                  {count > 0 ? value.toFixed(1) : '—'}
                </span>
              </div>
            )
          })}
        </div>

        {count === 0 ? (
          <p className="mt-4 font-body text-body-sm text-outline">
            Be the first to rate the creativity, composition, lighting and overall impact of this
            shot.
          </p>
        ) : null}
        {photo.myRating && !photo.isOwner ? (
          <p className="mt-3 font-body text-body-sm text-outline">
            You rated this photo {photo.myRating.overall}/5. You can update your scores any time.
          </p>
        ) : null}
      </section>

      <RatingModal
        photo={photo}
        open={open}
        onClose={() => setOpen(false)}
        onRated={(response) => {
          onRated?.(response)
          setOpen(false)
        }}
      />
    </>
  )
}
