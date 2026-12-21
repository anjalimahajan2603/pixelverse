import { Link } from 'react-router-dom'
import Icon from '../components/Icon'

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-2xl border border-outline-variant bg-surface-container text-primary">
        <Icon name="hide_image" className="text-display-md-mobile" />
      </span>
      <p className="mt-6 font-mono text-mono-md uppercase tracking-[0.3em] text-primary">404</p>
      <h1 className="mt-3 font-display text-display-md-mobile text-on-surface sm:text-display-md">
        Frame not found
      </h1>
      <p className="mt-3 font-body text-body-md text-on-surface-variant">
        The page you were looking for has moved or never existed.
      </p>
      <Link to="/" className="btn btn-primary mt-7">
        <Icon name="explore" />
        Back to discovery
      </Link>
    </div>
  )
}
