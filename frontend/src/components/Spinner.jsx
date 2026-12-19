export default function Spinner({ label = 'Loading…', className = '' }) {
  return (
    <div className={`flex flex-col items-center justify-center gap-3 py-12 text-muted ${className}`} role="status">
      <span className="h-9 w-9 animate-spin rounded-full border-2 border-line border-t-accent" aria-hidden="true" />
      {label ? <p className="text-sm">{label}</p> : null}
    </div>
  )
}
