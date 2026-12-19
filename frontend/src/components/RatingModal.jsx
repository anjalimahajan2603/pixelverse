import { useEffect, useState } from 'react'
import { getErrorMessage } from '../api/client'
import { ratePhoto } from '../api/photos'
import Alert from './Alert'

const CRITERIA = [
  { key: 'creativity', label: 'Creativity' },
  { key: 'composition', label: 'Composition' },
  { key: 'lighting', label: 'Lighting' },
  { key: 'visualQuality', label: 'Visual Quality' },
  { key: 'overall', label: 'Overall' },
]

export default function RatingModal({ photo, open, onClose, onRated }) {
  const [scores, setScores] = useState({
    creativity: 0,
    composition: 0,
    lighting: 0,
    visualQuality: 0,
    overall: 0,
  })
  const [feedbackNote, setFeedbackNote] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    const existing = photo?.myRating
    setScores({
      creativity: existing?.creativity || 0,
      composition: existing?.composition || 0,
      lighting: existing?.lighting || 0,
      visualQuality: existing?.visualQuality || 0,
      overall: existing?.overall || 0,
    })
    setFeedbackNote(existing?.feedbackNote || '')
    setError('')
    setSubmitting(false)
  }, [open, photo?.id, photo?.myRating])

  useEffect(() => {
    if (!open) return undefined
    function onKey(event) {
      if (event.key === 'Escape' && !submitting) {
        onClose()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, submitting, onClose])

  if (!open || !photo) return null

  const complete = CRITERIA.every(({ key }) => scores[key] >= 1 && scores[key] <= 5)

  function setScore(key, value) {
    setScores((previous) => ({ ...previous, [key]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!complete || submitting) return
    setSubmitting(true)
    setError('')
    try {
      const response = await ratePhoto(photo.id, {
        ...scores,
        feedbackNote: feedbackNote.trim() || null,
      })
      onRated?.(response)
    } catch (err) {
      setError(getErrorMessage(err, 'Could not save your rating. Please try again.'))
      setSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rating-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !submitting) {
          onClose()
        }
      }}
    >
      <div className="max-h-[90vh] w-full max-w-lg animate-fade-up overflow-y-auto rounded-2xl border border-line bg-surface p-5 shadow-glow sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="rating-title" className="text-lg font-bold text-ink">
              {photo.myRating ? 'Update your rating' : 'Rate this Photo'}
            </h2>
            <p className="mt-0.5 text-xs text-muted">
              Score each criterion from 1 to 5 stars. One review per photographer per photo.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close rating form"
            className="btn btn-ghost h-8 w-8 p-0"
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="space-y-3">
            {CRITERIA.map(({ key, label }) => (
              <div
                key={key}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface-2 px-3.5 py-3"
              >
                <span className="text-sm font-semibold text-ink">{label}</span>
                <div className="flex items-center gap-1" role="group" aria-label={`${label} rating`}>
                  {[1, 2, 3, 4, 5].map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setScore(key, value)}
                      aria-label={`${label} ${value} star${value === 1 ? '' : 's'}`}
                      aria-pressed={scores[key] === value}
                      className={`rounded-lg px-1.5 py-0.5 text-2xl leading-none transition focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 ${
                        value <= scores[key] ? 'text-accent' : 'text-line hover:text-muted'
                      }`}
                    >
                      ★
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div>
            <label htmlFor="rating-feedback" className="label">
              Feedback note (optional)
            </label>
            <textarea
              id="rating-feedback"
              className="input min-h-[90px] resize-y"
              maxLength={1000}
              value={feedbackNote}
              onChange={(event) => setFeedbackNote(event.target.value)}
              placeholder="Share what stood out or what could be improved…"
            />
            <p className="mt-1 text-right text-xs text-muted">{feedbackNote.length}/1000</p>
          </div>

          {error ? (
            <Alert tone="error" onClose={() => setError('')}>
              {error}
            </Alert>
          ) : null}

          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" onClick={onClose} disabled={submitting} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={!complete || submitting} className="btn btn-primary">
              {submitting
                ? 'Saving rating…'
                : photo.myRating
                  ? 'Update rating'
                  : 'Submit rating'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
