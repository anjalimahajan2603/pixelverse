import { Link } from 'react-router-dom'
import Icon from './Icon'
import { formatINR, formatCompact } from '../utils/format'

export default function PhotoCard({ photo }) {
  const paid = photo?.licenseType === 'PAID' || Boolean(photo?.isForSale)
  const locked = paid && !photo?.canDownload
  const ratingCount = Number(photo?.ratingSummary?.count || 0)
  const rating = ratingCount > 0 ? Number(photo.ratingSummary?.overall || 0).toFixed(1) : null
  const actionHref = paid && !photo?.canDownload ? `/checkout/${photo.id}` : `/photos/${photo.id}`

  return (
    <article className="group relative break-inside-avoid overflow-hidden rounded-lg border border-outline-variant bg-surface-container-low transition-colors duration-state-change ease-state-change hover:border-primary">
      <Link to={`/photos/${photo.id}`} className="relative block overflow-hidden bg-surface-container-lowest">
        <img
          src={photo.thumbnailUrl || photo.imageUrl}
          alt={photo.title || 'Photograph'}
          loading="lazy"
          decoding="async"
          className="block h-auto w-full object-cover transition-transform duration-surface-enter ease-surface-enter group-hover:scale-[1.02]"
        />
        {locked ? (
          <div
            className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-55"
            aria-hidden="true"
          >
            <span className="-rotate-12 rounded-full border border-on-surface/20 bg-scrim/30 px-gutter-md py-1 font-display text-label-md tracking-widest text-on-surface/70 backdrop-blur-[1px]">
              PIXELVERSE PREVIEW
            </span>
          </div>
        ) : null}
        <span
          className={`absolute right-3 top-3 rounded-full border border-outline-variant bg-surface-container-lowest/90 px-2.5 py-1 font-mono text-mono-sm tabular-nums ${
            paid ? 'text-on-surface' : 'text-primary'
          }`}
        >
          {paid ? formatINR(photo.price) : 'Free'}
        </span>
      </Link>

      {paid && !photo?.canDownload ? (
        <Link
          to={actionHref}
          className="absolute bottom-[4.6rem] right-3 inline-flex translate-y-1 items-center gap-1 rounded-full bg-primary-container px-gutter-md py-1.5 font-label text-label-md text-on-primary-container opacity-0 shadow-surface transition duration-state-change ease-state-change hover:opacity-90 focus-visible:translate-y-0 focus-visible:opacity-100 group-hover:translate-y-0 group-hover:opacity-100"
        >
          Buy License
        </Link>
      ) : (
        <Link
          to={`/photos/${photo.id}`}
          aria-label={`View ${photo.title || 'photo'}`}
          className="absolute bottom-[4.6rem] right-3 inline-flex h-9 w-9 translate-y-1 items-center justify-center rounded-full border border-outline-variant bg-surface-container-lowest/90 text-on-surface opacity-0 transition duration-state-change ease-state-change hover:border-primary hover:text-primary focus-visible:translate-y-0 focus-visible:opacity-100 group-hover:translate-y-0 group-hover:opacity-100"
        >
          <Icon name={paid ? 'shopping_bag' : 'download'} className="text-body-lg" />
        </Link>
      )}

      <div className="flex items-center justify-between gap-gutter-sm p-gutter-md">
        <div className="min-w-0">
          <Link
            to={`/photos/${photo.id}`}
            className="block truncate font-title text-label-lg text-on-surface transition hover:text-primary"
          >
            {photo.title}
          </Link>
          <Link
            to={photo.owner?.username ? `/u/${photo.owner.username}` : '#'}
            className="mt-0.5 block truncate font-body text-body-sm text-outline transition hover:text-on-surface-variant"
          >
            @{photo.owner?.username || 'creator'}
          </Link>
        </div>
        <div className="flex shrink-0 items-center gap-gutter-md">
          <span className="inline-flex items-center gap-gutter-xs font-mono text-mono-sm tabular-nums text-on-surface-variant">
            <Icon name="favorite" filled className="text-body-md text-primary" />
            {formatCompact(photo.appreciationCount || photo.likeCount || 0)}
          </span>
          <span className="inline-flex items-center gap-gutter-xs font-mono text-mono-sm tabular-nums text-on-surface-variant">
            <Icon name="star" filled className="text-body-md text-warning" />
            {rating ?? '—'}
          </span>
        </div>
      </div>
    </article>
  )
}
