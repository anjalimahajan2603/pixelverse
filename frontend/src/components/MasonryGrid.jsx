import PhotoCard from './PhotoCard'

export default function MasonryGrid({ photos }) {
  const items = Array.isArray(photos) ? photos : []
  return (
    <div className="masonry-columns">
      {items.map((photo) => (
        <PhotoCard key={photo.id} photo={photo} />
      ))}
    </div>
  )
}
