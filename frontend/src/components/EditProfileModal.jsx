import { useEffect, useRef, useState } from 'react'
import imageCompression from 'browser-image-compression'
import { getErrorMessage } from '../api/client'
import { updateProfile, uploadProfileImage } from '../api/photos'
import { formatBytes } from '../utils/format'
import Alert from './Alert'
import Avatar from './Avatar'
import Icon from './Icon'

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024
const MAX_SOURCE_BYTES = 25 * 1024 * 1024

const AVATAR_COMPRESSION = {
  maxSizeMB: 0.8,
  maxWidthOrHeight: 1024,
  useWebWorker: true,
  initialQuality: 0.85,
  alwaysKeepResolution: false,
}

const COVER_COMPRESSION = {
  maxSizeMB: 1.8,
  maxWidthOrHeight: 1920,
  useWebWorker: true,
  initialQuality: 0.85,
  alwaysKeepResolution: false,
}

function normalizeImageType(type) {
  const value = String(type || '').toLowerCase()
  return value === 'image/jpg' || value === 'image/pjpeg' ? 'image/jpeg' : value
}

function extensionForType(type) {
  if (type === 'image/png') return 'png'
  if (type === 'image/webp') return 'webp'
  return 'jpg'
}

function fileBaseName(name) {
  return String(name || 'profile-image').replace(/\.[^.]+$/, '') || 'profile-image'
}

export default function EditProfileModal({ open, user, onClose, onSaved }) {
  const [form, setForm] = useState({
    displayName: '',
    bio: '',
    location: '',
    specialty: '',
    websiteUrl: '',
    instagramHandle: '',
  })
  const [avatarFile, setAvatarFile] = useState(null)
  const [coverFile, setCoverFile] = useState(null)
  const [avatarPreview, setAvatarPreview] = useState('')
  const [coverPreview, setCoverPreview] = useState('')
  const [preparing, setPreparing] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const avatarInputRef = useRef(null)
  const coverInputRef = useRef(null)

  useEffect(() => {
    if (!open) return
    setForm({
      displayName: user?.displayName || user?.username || '',
      bio: user?.bio || '',
      location: user?.location || '',
      specialty: user?.specialty || '',
      websiteUrl: user?.websiteUrl || '',
      instagramHandle: user?.instagramHandle || '',
    })
    setAvatarFile(null)
    setCoverFile(null)
    setPreparing('')
    setSaving(false)
    setError('')
  }, [open, user?.id])

  useEffect(() => {
    if (!avatarFile) {
      setAvatarPreview('')
      return undefined
    }
    const url = URL.createObjectURL(avatarFile)
    setAvatarPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [avatarFile])

  useEffect(() => {
    if (!coverFile) {
      setCoverPreview('')
      return undefined
    }
    const url = URL.createObjectURL(coverFile)
    setCoverPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [coverFile])

  useEffect(() => {
    if (!open) return undefined
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    function handleKey(event) {
      if (event.key === 'Escape' && !saving && !preparing) {
        onClose?.()
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKey)
    }
  }, [open, saving, preparing, onClose])

  if (!open || !user) return null

  const avatarImage = avatarPreview || user.avatarUrl || ''
  const coverImage = coverPreview || user.coverUrl || ''

  function updateField(field, value) {
    setForm((previous) => ({ ...previous, [field]: value }))
  }

  async function prepareImage(kind, selected) {
    if (!selected || saving || preparing) return
    const contentType = normalizeImageType(selected.type)
    if (!ALLOWED_IMAGE_TYPES.includes(contentType)) {
      setError('Choose a JPG, PNG, or WebP image.')
      return
    }
    if (selected.size > MAX_SOURCE_BYTES) {
      setError('Choose an image 25 MB or smaller.')
      return
    }
    setError('')
    setPreparing(kind)
    try {
      let chosen = selected
      try {
        const compressed = await imageCompression(
          selected,
          kind === 'avatar' ? AVATAR_COMPRESSION : COVER_COMPRESSION,
        )
        if (compressed && compressed.size < selected.size) {
          chosen = compressed
        }
      } catch {
        chosen = selected
      }
      if (chosen.size > MAX_UPLOAD_BYTES) {
        setError('This image is still larger than 5 MB after optimization. Try a smaller file.')
        return
      }
      const finalType = normalizeImageType(chosen.type || contentType)
      if (!ALLOWED_IMAGE_TYPES.includes(finalType)) {
        setError('Choose a JPG, PNG, or WebP image.')
        return
      }
      const uploadFile = new File(
        [chosen],
        `${fileBaseName(selected.name)}.${extensionForType(finalType)}`,
        { type: finalType },
      )
      if (kind === 'avatar') {
        setAvatarFile(uploadFile)
      } else {
        setCoverFile(uploadFile)
      }
    } catch {
      setError('Could not prepare that image. Try another file.')
    } finally {
      setPreparing('')
    }
  }

  function handleFileChange(kind, event) {
    const selected = event.target.files?.[0]
    event.target.value = ''
    prepareImage(kind, selected)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (saving || preparing) return
    const displayName = form.displayName.trim()
    if (!displayName) {
      setError('Add a display name for your profile.')
      return
    }
    setSaving(true)
    setError('')
    try {
      let updated = await updateProfile({
        displayName,
        bio: form.bio.trim() || null,
        location: form.location.trim() || null,
        specialty: form.specialty.trim() || null,
        websiteUrl: form.websiteUrl.trim() || null,
        instagramHandle: form.instagramHandle.trim() || null,
      })
      if (avatarFile) {
        updated = await uploadProfileImage('avatar', avatarFile)
      }
      if (coverFile) {
        updated = await uploadProfileImage('cover', coverFile)
      }
      onSaved?.(updated)
    } catch (err) {
      setError(getErrorMessage(err, 'Could not save your profile. Please try again.'))
    } finally {
      setSaving(false)
    }
  }

  const busy = saving || Boolean(preparing)

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-scrim/75 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-profile-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) {
          onClose?.()
        }
      }}
    >
      <div className="flex max-h-[92vh] w-full max-w-2xl animate-fade-up flex-col overflow-hidden rounded-t-xl border border-outline-variant bg-surface-container shadow-glow sm:rounded-xl">
        <div className="flex items-start justify-between gap-3 border-b border-outline-variant px-gutter-lg py-gutter-md sm:px-gutter-xl">
          <div>
            <p className="font-label text-label-md uppercase tracking-[0.18em] text-outline">
              Creator profile
            </p>
            <h2 id="edit-profile-title" className="mt-1 font-headline text-headline-md text-on-surface">
              Edit profile
            </h2>
            <p className="mt-1 font-body text-body-sm text-on-surface-variant">
              Update how collectors see you. Your @{user.username} username stays the same.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Close edit profile"
            className="btn btn-ghost h-9 w-9 shrink-0 p-0"
          >
            <Icon name="close" className="text-body-lg" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 space-y-gutter-lg overflow-y-auto px-gutter-lg py-gutter-lg sm:px-gutter-xl">
            <div>
              <p className="font-title text-title-md text-on-surface">Cover image</p>
              <p className="mt-0.5 font-body text-body-sm text-on-surface-variant">
                Wide banner shown at the top of your profile.
              </p>
              <div className="relative mt-3 h-32 overflow-hidden rounded-lg border border-outline-variant bg-gradient-to-r from-primary-container/50 via-surface-container-high to-surface-container-low sm:h-40">
                {coverImage ? (
                  <img src={coverImage} alt="Profile cover preview" className="h-full w-full object-cover" />
                ) : (
                  <div
                    className="absolute inset-0 opacity-40"
                    style={{
                      backgroundImage:
                        'radial-gradient(circle at 20% 40%, rgb(210 187 255 / 0.28), transparent 40%), radial-gradient(circle at 80% 20%, rgb(124 58 237 / 0.35), transparent 45%)',
                    }}
                    aria-hidden="true"
                  />
                )}
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 bg-gradient-to-t from-black/70 via-black/25 to-transparent p-3">
                  <div className="min-w-0">
                    {coverFile ? (
                      <p className="truncate font-mono text-mono-sm text-white/90">
                        {coverFile.name} · {formatBytes(coverFile.size)}
                      </p>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    onClick={() => coverInputRef.current?.click()}
                    disabled={busy}
                    className="btn btn-secondary shrink-0 py-2"
                  >
                    <Icon
                      name={preparing === 'cover' ? 'progress_activity' : 'add_photo_alternate'}
                      className={`text-body-lg ${preparing === 'cover' ? 'animate-spin' : ''}`}
                    />
                    {preparing === 'cover' ? 'Optimizing…' : coverImage ? 'Change cover' : 'Add cover'}
                  </button>
                </div>
              </div>
              <input
                ref={coverInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(event) => handleFileChange('cover', event)}
              />
            </div>

            <div className="flex flex-wrap items-center gap-gutter-md rounded-lg border border-outline-variant bg-surface-container-low p-gutter-md">
              <Avatar
                name={form.displayName || user.username}
                src={avatarImage}
                rounded="rounded-xl"
                className="h-20 w-20"
                textClassName="font-display text-headline-md"
              />
              <div className="min-w-0 flex-1">
                <p className="font-title text-title-md text-on-surface">Profile photo</p>
                <p className="mt-0.5 font-body text-body-sm text-on-surface-variant">
                  JPG, PNG or WebP. Optimized in your browser before upload.
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => avatarInputRef.current?.click()}
                    disabled={busy}
                    className="btn btn-secondary py-2"
                  >
                    <Icon
                      name={preparing === 'avatar' ? 'progress_activity' : 'add_photo_alternate'}
                      className={`text-body-lg ${preparing === 'avatar' ? 'animate-spin' : ''}`}
                    />
                    {preparing === 'avatar'
                      ? 'Optimizing…'
                      : avatarFile
                        ? 'Choose another photo'
                        : 'Upload photo'}
                  </button>
                  {avatarFile ? (
                    <span className="font-mono text-mono-sm text-outline">
                      {formatBytes(avatarFile.size)}
                    </span>
                  ) : null}
                </div>
              </div>
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(event) => handleFileChange('avatar', event)}
              />
            </div>

            <div className="space-y-gutter-md">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="profile-display-name" className="label mb-0">
                    Display name
                  </label>
                  <span className="font-mono text-mono-sm text-outline">
                    {form.displayName.length}/100
                  </span>
                </div>
                <input
                  id="profile-display-name"
                  type="text"
                  required
                  autoFocus
                  autoComplete="name"
                  maxLength={100}
                  value={form.displayName}
                  onChange={(event) => updateField('displayName', event.target.value)}
                  className="input mt-1.5"
                  placeholder="Your name or studio name"
                />
                <p className="mt-1 font-body text-body-sm text-outline">
                  Shown on your profile and next to your work.
                </p>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="profile-bio" className="label mb-0">
                    Bio
                  </label>
                  <span className="font-mono text-mono-sm text-outline">{form.bio.length}/500</span>
                </div>
                <textarea
                  id="profile-bio"
                  maxLength={500}
                  rows={4}
                  value={form.bio}
                  onChange={(event) => updateField('bio', event.target.value)}
                  className="input mt-1.5 min-h-[110px] resize-y"
                  placeholder="Tell collectors about your work, approach, and favorite subjects…"
                />
              </div>

              <div className="grid gap-gutter-md sm:grid-cols-2">
                <div>
                  <label htmlFor="profile-location" className="label">
                    Location
                  </label>
                  <input
                    id="profile-location"
                    type="text"
                    maxLength={120}
                    value={form.location}
                    onChange={(event) => updateField('location', event.target.value)}
                    className="input"
                    placeholder="Pune, India"
                  />
                </div>
                <div>
                  <label htmlFor="profile-specialty" className="label">
                    Specialty
                  </label>
                  <input
                    id="profile-specialty"
                    type="text"
                    maxLength={120}
                    value={form.specialty}
                    onChange={(event) => updateField('specialty', event.target.value)}
                    className="input"
                    placeholder="Street & documentary"
                  />
                </div>
              </div>

              <div className="grid gap-gutter-md sm:grid-cols-2">
                <div>
                  <label htmlFor="profile-website" className="label">
                    Website
                  </label>
                  <input
                    id="profile-website"
                    type="text"
                    inputMode="url"
                    maxLength={500}
                    value={form.websiteUrl}
                    onChange={(event) => updateField('websiteUrl', event.target.value)}
                    className="input"
                    placeholder="yourportfolio.com"
                  />
                  <p className="mt-1 font-body text-body-sm text-outline">
                    We&apos;ll add https:// if you leave it off.
                  </p>
                </div>
                <div>
                  <label htmlFor="profile-instagram" className="label">
                    Instagram
                  </label>
                  <input
                    id="profile-instagram"
                    type="text"
                    maxLength={100}
                    value={form.instagramHandle}
                    onChange={(event) => updateField('instagramHandle', event.target.value)}
                    className="input"
                    placeholder="@yourhandle"
                  />
                  <p className="mt-1 font-body text-body-sm text-outline">
                    Paste a handle or profile URL.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-outline-variant bg-surface-container-low px-gutter-lg py-gutter-md sm:px-gutter-xl">
            {error ? (
              <Alert tone="error" className="mb-3" onClose={() => setError('')}>
                {error}
              </Alert>
            ) : null}
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <p className="font-body text-body-sm text-outline">
                Changes go live as soon as you save.
              </p>
              <div className="flex flex-wrap justify-end gap-gutter-sm">
                <button type="button" onClick={onClose} disabled={busy} className="btn btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={busy} className="btn btn-primary">
                  {saving ? 'Saving changes…' : 'Save changes'}
                </button>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
