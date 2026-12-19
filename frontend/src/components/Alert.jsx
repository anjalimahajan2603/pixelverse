export default function Alert({ tone = 'error', children, onClose, className = '' }) {
  if (!children) return null
  const tones = {
    error: 'border-danger/30 bg-danger/10 text-danger',
    success: 'border-accent-2/30 bg-accent-2/10 text-accent-2',
    info: 'border-line bg-surface-2 text-muted',
    warning: 'border-accent/30 bg-accent/10 text-accent',
  }
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${tones[tone] || tones.error} ${className}`}
    >
      <div className="min-w-0 whitespace-pre-line break-words">{children}</div>
      {onClose ? (
        <button
          type="button"
          onClick={onClose}
          aria-label="Dismiss"
          className="shrink-0 rounded-md px-1 leading-none opacity-70 transition hover:opacity-100"
        >
          ×
        </button>
      ) : null}
    </div>
  )
}
