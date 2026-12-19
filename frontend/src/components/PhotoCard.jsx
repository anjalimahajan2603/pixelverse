import { Link } from 'react-router-dom'
import { formatINR } from '../utils/format'

export default function PhotoCard({ photo }) {
  const paid = photo.licenseType === 'PAID'
  return (
    <article className="group overflow-hidden rounded-2xl border border-line bg-surface shadow-glow transition duration-300 hover:-translate-y-0.5 hover:border-accent/40">
      <Link to={`/photos/${photo.id}`} className="relative block overflow-hidden bg-surface-2">
        <img
          src={photo.thumbnailUrl || photo.imageUrl}
          alt={photo.title}
          loading="lazy"
          decoding="async"
          className="h-auto w-full object-cover transition duration-500 group-hover:scale-[1.03]"
        />
        <span className="absolute left-3 top-3 rounded-full border border-white/10 bg-black/55 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-white backdrop-blur">
          {photo.category}
        </span>
        {paid && !photo.canDownload ? (
          <span className="absolute right-3 top-3 rounded-full border border-white/10 bg-black/55 px-2 py-1 text-[10px] font-medium text-white/90 backdrop-blur">
            Preview
          </span>
        ) : null}
      </Link>
      <div className="space-y-3 p-3.5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Link
              to={`/photos/${photo.id}`}
              className="block truncate text-sm font-semibold text-ink transition hover:text-accent"
            >
              {photo.title}
            </Link>
            <Link
              to={`/u/${photo.owner.username}`}
              className="mt-0.5 block truncate text-xs text-muted transition hover:text-ink"
            >
              @{photo.owner.username}
            </Link>
          </div>
          {paid ? (
            <span className="shrink-0 rounded-full bg-accent/15 px-2.5 py-1 text-xs font-bold text-accent">
              {formatINR(photo.price)}
            </span>
          ) : (
            <span className="shrink-0 rounded-full bg-accent-2/15 px-2.5 py-1 text-xs font-bold text-accent-2">
              FREE
            </span>
          )}
        </div>
        <div className="flex items-center gap-3 text-xs text-muted">
          <span className="inline-flex items-center gap-1">
            <svg
              viewBox="0 0 24 24"
              fill={photo.liked ? 'currentColor' : 'none'}
              stroke="currentColor"
              strokeWidth="1.8"
              className={`h-3.5 w-3.5 ${photo.liked ? 'text-danger' : ''}`}
            >
              <path d="M12 20.5s-7.5-4.6-8.9-9.1C2.2 8 4.4 5 7.8 5c2 0 3.3 1.1 4.2 2.4C12.9 6.1 14.2 5 16.2 5c3.4 0 5.6 3 4.7 6.4-1.4 4.5-8.9 9.1-8.9 9.1Z" />
            </svg>
            {photo.likeCount}
          </span>
          <span className="inline-flex items-center gap-1">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-3.5 w-3.5">
              <path d="M21 12a8.5 8.5 0 0 1-12.2 7.6L3 21l1.4-5.8A8.5 8.5 0 1 1 21 12Z" />
            </svg>
            {photo.commentCount}
          </span>
        </div>
      </div>
    </article>
  )
}
