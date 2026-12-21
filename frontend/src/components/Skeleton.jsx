export function Skeleton({ className = '' }) {
  return <div className={`skeleton ${className}`} aria-hidden="true" />
}

export function PhotoCardSkeleton() {
  return (
    <div className="break-inside-avoid overflow-hidden rounded-lg border border-outline-variant bg-surface-container-low">
      <Skeleton className="h-56 w-full rounded-none" />
      <div className="flex items-center justify-between gap-3 p-gutter-md">
        <Skeleton className="h-4 w-32" />
        <div className="flex gap-2">
          <Skeleton className="h-4 w-10" />
          <Skeleton className="h-4 w-10" />
        </div>
      </div>
    </div>
  )
}

export function PhotoGridSkeleton({ count = 8 }) {
  return (
    <div className="masonry-columns" aria-label="Loading photos" role="status">
      {Array.from({ length: count }).map((_, index) => (
        <PhotoCardSkeleton key={index} />
      ))}
    </div>
  )
}
