import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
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
      <section className="card mt-4 p-4" aria-label="Community rating">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-xs font-bold uppercase tracking-[0.18em] text-muted">
              Community Rating
            </h2>
            <div className="mt-1 flex flex-wrap items-baseline gap-2">
              {count > 0 ? (
                <>
                  <span className="text-3xl font-extrabold tracking-tight text-ink">
                    {overall.toFixed(1)}
                  </span>
                  <span className="text-lg leading-none text-accent" aria-hidden="true">
                    ★
                  </span>
                  <span className="text-xs text-muted">
                    {count} rating{count === 1 ? '' : 's'}
                  </span>
                </>
              ) : (
                <span className="text-sm font-medium text-muted">No ratings yet</span>
              )}
            </div>
          </div>

          {photo.isOwner ? (
            <span className="chip">Own photo · ratings disabled</span>
          ) : (
            <button type="button" onClick={handleRateClick} className="btn btn-secondary py-2 text-xs">
              {photo.myRating ? 'Update your rating' : 'Rate this Photo'}
            </button>
          )}
        </div>

        <div className="mt-4 space-y-2.5">
          {CRITERIA.map(({ key, label }) => {
            const value = Number(summary[key] || 0)
            const width = count > 0 ? Math.max(0, Math.min(100, (value / 5) * 100)) : 0
            return (
              <div
                key={key}
                className="grid grid-cols-[6.5rem_minmax(0,1fr)_2.4rem] items-center gap-2.5 text-xs sm:grid-cols-[7.5rem_minmax(0,1fr)_2.4rem]"
              >
                <span className="truncate font-medium text-muted">{label}</span>
                <div className="h-2 overflow-hidden rounded-full bg-surface-2">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      key === 'overall' ? 'bg-accent-2' : 'bg-accent'
                    }`}
                    style={{ width: `${width}%` }}
                  />
                </div>
                <span className="text-right font-semibold tabular-nums text-ink">
                  {count > 0 ? value.toFixed(1) : '—'}
                </span>
              </div>
            )
          })}
        </div>

        {count === 0 ? (
          <p className="mt-3 text-xs text-muted">
            Be the first to rate the creativity, composition, lighting and overall impact of this
            shot.
          </p>
        ) : null}
        {photo.myRating && !photo.isOwner ? (
          <p className="mt-3 text-xs text-muted">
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
