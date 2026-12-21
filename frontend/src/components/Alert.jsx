import Icon from './Icon'

export default function Alert({ tone = 'error', children, onClose, className = '' }) {
  if (!children) return null
  const tones = {
    error: 'border-error/30 bg-error-container/35 text-error',
    success: 'border-primary/30 bg-primary-container/20 text-primary',
    info: 'border-outline-variant bg-surface-container text-on-surface-variant',
    warning: 'border-warning/30 bg-warning/10 text-warning',
  }
  const icons = {
    error: 'error',
    success: 'check_circle',
    info: 'info',
    warning: 'warning',
  }
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`flex items-start justify-between gap-3 rounded-md border px-gutter-md py-3 font-body text-body-md ${tones[tone] || tones.error} ${className}`}
    >
      <div className="flex min-w-0 items-start gap-gutter-sm">
        <Icon name={icons[tone] || 'info'} className="mt-0.5 text-body-lg" />
        <div className="min-w-0 whitespace-pre-line break-words">{children}</div>
      </div>
      {onClose ? (
        <button
          type="button"
          onClick={onClose}
          aria-label="Dismiss"
          className="shrink-0 rounded-md p-0.5 opacity-70 transition hover:opacity-100"
        >
          <Icon name="close" className="text-body-lg" />
        </button>
      ) : null}
    </div>
  )
}
