import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.25em] text-accent">404</p>
      <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-ink">Frame not found</h1>
      <p className="mt-2 text-sm text-muted">
        The page you were looking for has moved or never existed.
      </p>
      <Link to="/" className="btn btn-primary mt-6">
        Back to discovery
      </Link>
    </div>
  )
}
