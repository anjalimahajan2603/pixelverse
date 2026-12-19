import PhotoCard from './PhotoCard'

export default function MasonryGrid({ photos }) {
  return (
    <div className="masonry">
      {photos.map((photo) => (
        <PhotoCard key={photo.id} photo={photo} />
      ))}
    </div>
  )
}
