export default function Spinner({ label = 'Loading…', className = '' }) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-3 py-12 text-on-surface-variant ${className}`}
      role="status"
    >
      <span
        className="h-9 w-9 animate-spin rounded-full border-2 border-outline-variant border-t-primary"
        aria-hidden="true"
      />
      {label ? <p className="font-body text-body-sm">{label}</p> : null}
    </div>
  )
}
