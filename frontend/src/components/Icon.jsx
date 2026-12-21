export default function Icon({ name, className = 'text-body-lg', filled = false, label }) {
  return (
    <span
      className={`material-symbols-outlined shrink-0 ${className}`}
      style={filled ? { fontVariationSettings: "'FILL' 1, 'wght' 400, 'GRAD' 0, 'opsz' 24" } : undefined}
      aria-hidden={label ? undefined : 'true'}
      aria-label={label}
      role={label ? 'img' : undefined}
    >
      {name}
    </span>
  )
}
