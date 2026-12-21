import { initials } from '../utils/format'

export default function Avatar({
  user,
  name,
  src,
  rounded = 'rounded-full',
  className = 'h-10 w-10',
  textClassName = 'text-body-sm',
  ringClassName = 'border border-outline-variant',
}) {
  const displayName = name || user?.displayName || user?.username || '?'
  const imageUrl = src || user?.avatarUrl
  return (
    <span
      className={`flex shrink-0 items-center justify-center overflow-hidden bg-surface-container-high font-title font-semibold text-primary ${rounded} ${ringClassName} ${className} ${textClassName}`}
    >
      {imageUrl ? (
        <img src={imageUrl} alt={displayName} className="h-full w-full object-cover" loading="lazy" />
      ) : (
        initials(displayName)
      )}
    </span>
  )
}
