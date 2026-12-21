import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { getErrorMessage } from '../api/client'
import { fetchProfile, toggleFollow } from '../api/photos'
import Alert from '../components/Alert'
import EmptyState from '../components/EmptyState'
import MasonryGrid from '../components/MasonryGrid'
import Spinner from '../components/Spinner'
import { useAuth } from '../context/AuthContext'
import { formatDate, initials } from '../utils/format'

export default function Profile() {
  const { username } = useParams()
  const { user, ready } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [followPending, setFollowPending] = useState(false)
  const [actionError, setActionError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    if (!ready) return undefined
    let cancelled = false
    setLoading(true)
    setError('')
    fetchProfile(username)
      .then((data) => {
        if (!cancelled) setProfile(data)
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err, 'Could not load this creator.'))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [username, ready, user?.id, reloadKey])

  if (!ready || (loading && !profile)) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
        <Spinner label="Loading creator profile…" />
      </div>
    )
  }

  if (error || !profile) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="space-y-4">
          <Alert tone="error">{error || 'Creator not found.'}</Alert>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setReloadKey((key) => key + 1)}
            >
              Try again
            </button>
            <Link to="/" className="btn btn-ghost">
              Back to discovery
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const isOwn = user?.username === profile.user.username
  const profilePhotos = Array.isArray(profile.photos) ? profile.photos : []

  async function handleFollow() {
    if (!user) {
      navigate(`/login?redirect=${encodeURIComponent(location.pathname)}`)
      return
    }
    if (followPending) return
    setFollowPending(true)
    setActionError('')
    try {
      const result = await toggleFollow(profile.user.username)
      setProfile((previous) =>
        previous
          ? {
              ...previous,
              isFollowing: result.following,
              followersCount: result.followersCount,
              followingCount: result.followingCount,
            }
          : previous,
      )
    } catch (err) {
      setActionError(getErrorMessage(err, 'Could not update follow. Please try again.'))
    } finally {
      setFollowPending(false)
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="card overflow-hidden">
        <div className="h-28 bg-gradient-to-r from-accent/30 via-accent-2/20 to-transparent" />
        <div className="px-6 pb-6">
          <div className="-mt-10 flex flex-wrap items-end justify-between gap-4">
            <span className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl border-4 border-surface bg-surface-2 text-xl font-bold text-accent shadow-glow">
              {profile.user.avatarUrl ? (
                <img
                  src={profile.user.avatarUrl}
                  alt={profile.user.username}
                  className="h-full w-full object-cover"
                />
              ) : (
                initials(profile.user.username)
              )}
            </span>
            {isOwn ? (
              <Link to="/dashboard" className="btn btn-secondary py-2">
                Creator dashboard
              </Link>
            ) : (
              <button
                type="button"
                onClick={handleFollow}
                disabled={followPending}
                aria-pressed={Boolean(profile.isFollowing)}
                className={`btn py-2 ${
                  profile.isFollowing
                    ? 'border border-accent/40 bg-accent/10 text-accent'
                    : 'btn-primary'
                }`}
              >
                {followPending
                  ? 'Saving…'
                  : profile.isFollowing
                    ? 'Following'
                    : 'Follow creator'}
              </button>
            )}
          </div>
          <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-ink">
            @{profile.user.username}
          </h1>
          {profile.user.bio ? (
            <p className="mt-2 max-w-2xl whitespace-pre-line text-sm leading-relaxed text-muted">
              {profile.user.bio}
            </p>
          ) : (
            <p className="mt-2 text-sm text-muted">Photographer on PixelVerse.</p>
          )}
          <div className="mt-4 flex flex-wrap gap-2 text-xs text-muted">
            <span className="chip">
              {profile.followersCount || 0} follower
              {profile.followersCount === 1 ? '' : 's'}
            </span>
            <span className="chip">
              {profile.followingCount || 0} following
            </span>
            <span className="chip">
              {profile.photoCount} photo{profile.photoCount === 1 ? '' : 's'}
            </span>
            <span className="chip">
              {profile.totalLikes} like{profile.totalLikes === 1 ? '' : 's'}
            </span>
            {profile.user.createdAt ? (
              <span className="chip">Joined {formatDate(profile.user.createdAt)}</span>
            ) : null}
          </div>
          {actionError ? (
            <Alert tone="error" className="mt-4" onClose={() => setActionError('')}>
              {actionError}
            </Alert>
          ) : null}
        </div>
      </div>

      <section className="mt-8">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-ink">Uploaded photos</h2>
          {isOwn ? (
            <Link to="/upload" className="btn btn-primary py-2 text-xs">
              Upload new
            </Link>
          ) : null}
        </div>
        <div className="mt-4">
          {profilePhotos.length === 0 ? (
            <EmptyState
              title="No photos yet"
              description={
                isOwn
                  ? 'Share your first frame with the community.'
                  : `${profile.user.username} has not uploaded any photos yet.`
              }
              action={
                isOwn ? (
                  <Link to="/upload" className="btn btn-primary">
                    Upload a photo
                  </Link>
                ) : null
              }
            />
          ) : (
            <MasonryGrid photos={profilePhotos} />
          )}
        </div>
      </section>
    </div>
  )
}
