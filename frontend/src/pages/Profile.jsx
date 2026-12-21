import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { getErrorMessage } from '../api/client'
import { fetchProfile, toggleFollow } from '../api/photos'
import Alert from '../components/Alert'
import Avatar from '../components/Avatar'
import EmptyState from '../components/EmptyState'
import Icon from '../components/Icon'
import MasonryGrid from '../components/MasonryGrid'
import Spinner from '../components/Spinner'
import { useAuth } from '../context/AuthContext'
import { formatCompact, formatDate } from '../utils/format'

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
      <div className="page-container">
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
  const displayName = profile.user.username

  function handleMessage() {
    const target = `/messages?to=${encodeURIComponent(displayName)}`
    if (!user) {
      navigate(`/login?redirect=${encodeURIComponent(target)}`)
      return
    }
    navigate(target)
  }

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

  const stats = [
    { label: 'followers', value: profile.followersCount || 0 },
    { label: 'following', value: profile.followingCount || 0 },
    { label: 'works', value: profile.photoCount || 0 },
    { label: 'likes', value: profile.totalLikes || 0 },
  ]

  return (
    <div className="page-container">
      <div className="mb-5 flex items-center gap-2">
        <Link to="/" className="btn btn-ghost -ml-2 py-1.5">
          <Icon name="arrow_back" />
          Back to discovery
        </Link>
      </div>

      <section className="overflow-hidden rounded-xl border border-outline-variant bg-surface-container-low">
        <div className="relative h-36 bg-gradient-to-r from-primary-container/50 via-surface-container-high to-surface-container-low sm:h-48">
          <div
            className="absolute inset-0 opacity-40"
            style={{
              backgroundImage:
                'radial-gradient(circle at 20% 40%, rgb(210 187 255 / 0.28), transparent 40%), radial-gradient(circle at 80% 20%, rgb(124 58 237 / 0.35), transparent 45%)',
            }}
            aria-hidden="true"
          />
        </div>
        <div className="px-gutter-lg pb-gutter-lg sm:px-gutter-xl">
          <div className="-mt-12 flex flex-wrap items-end justify-between gap-gutter-md">
            <Avatar
              user={profile.user}
              rounded="rounded-xl"
              ringClassName="border-4 border-surface-container-low"
              className="h-24 w-24"
              textClassName="font-display text-display-md-mobile"
            />
            <div className="flex flex-wrap items-center gap-gutter-sm pb-1">
              {isOwn ? (
                <>
                  <Link to="/dashboard" className="btn btn-secondary">
                    <Icon name="dashboard" />
                    Creator dashboard
                  </Link>
                  <Link to="/upload" className="btn btn-primary">
                    <Icon name="cloud_upload" />
                    Upload work
                  </Link>
                </>
              ) : (
                <>
                  <button type="button" onClick={handleMessage} className="btn btn-secondary">
                    <Icon name="chat_bubble_outline" />
                    Message
                  </button>
                  <button
                    type="button"
                    onClick={handleFollow}
                    disabled={followPending}
                    aria-pressed={Boolean(profile.isFollowing)}
                    className={`btn ${profile.isFollowing ? 'btn-secondary border-primary/40 text-primary' : 'btn-primary'}`}
                  >
                    <Icon name={profile.isFollowing ? 'check' : 'person_add'} />
                    {followPending
                      ? 'Saving…'
                      : profile.isFollowing
                        ? 'Following'
                        : 'Follow creator'}
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-start justify-between gap-gutter-lg">
            <div className="min-w-0 max-w-2xl">
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <h1 className="font-display text-headline-lg text-on-surface">{displayName}</h1>
                <span className="chip border-primary/25 bg-primary-container/15 text-primary">
                  <Icon name="photo_camera" className="text-body-md" />
                  Creator
                </span>
              </div>
              <p className="mt-1 font-mono text-mono-sm text-outline">@{displayName}</p>
              {profile.user.bio ? (
                <p className="mt-3 whitespace-pre-line font-body text-body-md text-on-surface-variant">
                  {profile.user.bio}
                </p>
              ) : (
                <p className="mt-3 font-body text-body-md text-on-surface-variant">
                  Photographer sharing original work on PixelVerse.
                </p>
              )}
              {profile.user.createdAt ? (
                <p className="mt-3 inline-flex items-center gap-1.5 font-body text-body-sm text-outline">
                  <Icon name="calendar_month" className="text-body-md" />
                  Joined {formatDate(profile.user.createdAt)}
                </p>
              ) : null}
            </div>

            <div className="grid w-full grid-cols-2 gap-gutter-sm sm:w-auto sm:grid-cols-4">
              {stats.map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-lg border border-outline-variant bg-surface-container px-gutter-md py-3 text-center sm:min-w-[6.5rem]"
                >
                  <p className="font-display text-title-lg tabular-nums text-on-surface">
                    {formatCompact(stat.value)}
                  </p>
                  <p className="mt-0.5 font-label text-label-sm uppercase tracking-wider text-outline">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {actionError ? (
            <Alert tone="error" className="mt-4" onClose={() => setActionError('')}>
              {actionError}
            </Alert>
          ) : null}
        </div>
      </section>

      <section className="mt-8">
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div>
            <p className="font-label text-label-md uppercase tracking-[0.18em] text-outline">
              Portfolio
            </p>
            <h2 className="mt-1 font-headline text-headline-md text-on-surface">
              {profilePhotos.length} published work{profilePhotos.length === 1 ? '' : 's'}
            </h2>
          </div>
          {isOwn ? (
            <Link to="/upload" className="btn btn-primary">
              <Icon name="add" />
              New upload
            </Link>
          ) : null}
        </div>

        <div className="mt-5">
          {profilePhotos.length === 0 ? (
            <EmptyState
              icon="photo_camera"
              title="No photos yet"
              description={
                isOwn
                  ? 'Share your first frame with the community.'
                  : `${displayName} has not uploaded any photos yet.`
              }
              action={
                isOwn ? (
                  <Link to="/upload" className="btn btn-primary">
                    Upload a photo
                  </Link>
                ) : (
                  <button type="button" onClick={handleMessage} className="btn btn-secondary">
                    Send a message
                  </button>
                )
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
