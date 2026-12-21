import { useEffect, useState } from 'react'
import { getErrorMessage } from '../api/client'
import { ratePhoto } from '../api/photos'
import Alert from './Alert'
import Icon from './Icon'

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
      className="fixed inset-0 z-50 flex items-center justify-center bg-scrim/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rating-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !submitting) {
          onClose()
        }
      }}
    >
      <div className="max-h-[90vh] w-full max-w-lg animate-fade-up overflow-y-auto rounded-xl border border-outline-variant bg-surface-container p-gutter-lg shadow-glow sm:p-gutter-xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="rating-title" className="font-headline text-headline-md text-on-surface">
              {photo.myRating ? 'Update your rating' : 'Rate this photo'}
            </h2>
            <p className="mt-1 font-body text-body-sm text-on-surface-variant">
              Score each criterion from 1 to 5 stars. One review per photographer per photo.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close rating form"
            className="btn btn-ghost h-9 w-9 shrink-0 p-0"
          >
            <Icon name="close" className="text-body-lg" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-gutter-md">
          <div className="space-y-2.5">
            {CRITERIA.map(({ key, label }) => (
              <div
                key={key}
                className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-outline-variant bg-surface-container-low px-3.5 py-3"
              >
                <span className="font-title text-title-md text-on-surface">{label}</span>
                <div className="flex items-center gap-0.5" role="group" aria-label={`${label} rating`}>
                  {[1, 2, 3, 4, 5].map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setScore(key, value)}
                      aria-label={`${label} ${value} star${value === 1 ? '' : 's'}`}
                      aria-pressed={scores[key] === value}
                      className={`rounded-md p-1 transition duration-state-change ease-state-change focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 ${
                        value <= scores[key]
                          ? 'text-warning'
                          : 'text-outline-variant hover:text-warning/70'
                      }`}
                    >
                      <Icon name="star" filled={value <= scores[key]} className="text-title-lg" />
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
            <p className="mt-1 text-right font-mono text-mono-sm text-outline">
              {feedbackNote.length}/1000
            </p>
          </div>

          {error ? (
            <Alert tone="error" onClose={() => setError('')}>
              {error}
            </Alert>
          ) : null}

          <div className="flex flex-wrap justify-end gap-gutter-sm">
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
