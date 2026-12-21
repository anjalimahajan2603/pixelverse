import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import imageCompression from 'browser-image-compression'
import { getErrorMessage } from '../api/client'
import { createPhoto } from '../api/photos'
import Alert from '../components/Alert'
import Icon from '../components/Icon'
import { isCloudinaryConfigured, uploadImageToCloudinary } from '../utils/cloudinary'
import { formatBytes, savingsPercent } from '../utils/format'

const CATEGORIES = ['Nature', 'Street', 'Minimal', 'Portraits', 'Architecture', 'Travel', 'Other']

const COMPRESSION_OPTIONS = {
  maxSizeMB: 0.8,
  maxWidthOrHeight: 1920,
  useWebWorker: true,
  initialQuality: 0.85,
  alwaysKeepResolution: false,
}

export default function Upload() {
  const navigate = useNavigate()
  const [rawFile, setRawFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [processed, setProcessed] = useState(null)
  const [compressing, setCompressing] = useState(false)
  const [optimizeNote, setOptimizeNote] = useState('')
  const [autoOptimize, setAutoOptimize] = useState(true)
  const [dragActive, setDragActive] = useState(false)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('Nature')
  const [tags, setTags] = useState('')
  const [isForSale, setIsForSale] = useState(false)
  const [price, setPrice] = useState('')
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [error, setError] = useState('')

  const cloudReady = isCloudinaryConfigured()

  useEffect(() => {
    if (!rawFile) {
      setPreviewUrl('')
      return undefined
    }
    const url = URL.createObjectURL(rawFile)
    setPreviewUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [rawFile])

  useEffect(() => {
    if (!rawFile) {
      setProcessed(null)
      setCompressing(false)
      setOptimizeNote('')
      return undefined
    }
    let cancelled = false
    async function optimize() {
      const originalBytes = rawFile.size
      if (!autoOptimize) {
        setCompressing(false)
        setOptimizeNote('')
        setProcessed({ file: rawFile, bytes: originalBytes, originalBytes, compressed: false })
        return
      }
      setCompressing(true)
      setOptimizeNote('')
      try {
        const compressed = await imageCompression(rawFile, COMPRESSION_OPTIONS)
        if (cancelled) return
        const chosen = compressed.size < originalBytes ? compressed : rawFile
        setProcessed({
          file: chosen,
          bytes: chosen.size,
          originalBytes,
          compressed: chosen !== rawFile,
        })
        if (chosen === rawFile) {
          setOptimizeNote('This image is already small, so the original will be uploaded.')
        }
      } catch (err) {
        if (cancelled) return
        setProcessed({ file: rawFile, bytes: originalBytes, originalBytes, compressed: false })
        setOptimizeNote('Auto-optimization is unavailable for this image — uploading the original.')
      } finally {
        if (!cancelled) setCompressing(false)
      }
    }
    optimize()
    return () => {
      cancelled = true
    }
  }, [rawFile, autoOptimize])

  function acceptFile(selected) {
    if (!selected) return
    if (!selected.type.startsWith('image/')) {
      setError('Please choose an image file (JPG, PNG, WebP, etc.).')
      return
    }
    setError('')
    setProcessed(null)
    setRawFile(selected)
  }

  function handleFileChange(event) {
    const selected = event.target.files?.[0]
    event.target.value = ''
    acceptFile(selected)
  }

  function handleDrop(event) {
    event.preventDefault()
    setDragActive(false)
    acceptFile(event.dataTransfer?.files?.[0])
  }

  function handleRemove() {
    setRawFile(null)
    setProcessed(null)
    setOptimizeNote('')
    setError('')
  }

  function toggleSelling() {
    if (isForSale) {
      setIsForSale(false)
      setPrice('')
    } else {
      setIsForSale(true)
    }
  }

  const savings = processed ? savingsPercent(processed.originalBytes, processed.bytes) : 0
  const tagList = useMemo(
    () =>
      Array.from(
        new Set(
          tags
            .split(',')
            .map((tag) => tag.trim())
            .filter(Boolean),
        ),
      ),
    [tags],
  )

  function removeTag(tag) {
    setTags(tagList.filter((item) => item !== tag).join(', '))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (uploading || compressing) return
    setError('')
    if (!rawFile || !processed) {
      setError('Choose a photo to upload.')
      return
    }
    if (!title.trim()) {
      setError('Add a title for your photo.')
      return
    }
    if (isForSale && (!price || Number.isNaN(Number(price)) || Number(price) <= 0)) {
      setError('Enter a price greater than 0 for paid photos.')
      return
    }
    if (!cloudReady) {
      setError(
        'Cloudinary is not configured. Add VITE_CLOUDINARY_CLOUD_NAME and VITE_CLOUDINARY_UPLOAD_PRESET to frontend/.env.',
      )
      return
    }

    setUploading(true)
    setUploadProgress(0)
    try {
      const uploaded = await uploadImageToCloudinary(processed.file, setUploadProgress)
      const originalSizeKB = Math.max(1, Math.round(processed.originalBytes / 1024))
      const compressedSizeKB = Math.max(1, Math.round(processed.bytes / 1024))
      const created = await createPhoto({
        title: title.trim(),
        description: description.trim() || null,
        category,
        tags: tagList.join(', ') || null,
        imageUrl: uploaded.secure_url,
        originalSizeKB,
        compressedSizeKB,
        isForSale,
        price: isForSale ? Number(price) : 0,
        licenseType: isForSale ? 'PAID' : 'FREE',
      })
      navigate(`/photos/${created.id}`)
    } catch (err) {
      setError(getErrorMessage(err, 'Upload failed. Please try again.'))
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="page-container">
      <div className="flex flex-wrap items-end justify-between gap-gutter-md">
        <div>
          <p className="font-label text-label-md uppercase tracking-[0.18em] text-outline">
            Creator studio
          </p>
          <h1 className="mt-1 font-display text-display-md-mobile text-on-surface sm:text-headline-lg">
            Upload new work
          </h1>
          <p className="mt-2 max-w-2xl font-body text-body-md text-on-surface-variant">
            Your photo is compressed in your browser before it ever leaves your device. Paid work
            is shown as a watermarked preview until a buyer unlocks the original.
          </p>
        </div>
        <Link to="/" className="btn btn-ghost">
          <Icon name="arrow_back" />
          Back to discovery
        </Link>
      </div>

      {!cloudReady ? (
        <Alert tone="warning" className="mt-5">
          Cloudinary is not configured. Copy frontend/.env.example to frontend/.env and set
          VITE_CLOUDINARY_CLOUD_NAME and VITE_CLOUDINARY_UPLOAD_PRESET to enable uploads.
        </Alert>
      ) : null}

      <form onSubmit={handleSubmit} className="mt-6 grid gap-gutter-lg lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
        <div className="space-y-gutter-md">
          <section className="card p-gutter-lg">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-headline text-title-lg text-on-surface">
                1 · Choose your photo
              </h2>
              {rawFile ? (
                <span className="font-mono text-mono-sm text-outline">
                  {formatBytes(rawFile.size)}
                </span>
              ) : null}
            </div>

            <label
              htmlFor="photo-file"
              onDragOver={(event) => {
                event.preventDefault()
                setDragActive(true)
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              className={`mt-4 flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed px-gutter-lg py-12 text-center transition duration-state-change ease-state-change ${
                dragActive
                  ? 'border-primary bg-primary-container/10'
                  : 'border-outline-variant bg-surface-container-low hover:border-primary/60'
              }`}
            >
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-primary-container/20 text-primary">
                <Icon name={rawFile ? 'image' : 'cloud_upload'} className="text-headline-md" />
              </span>
              <span className="mt-3 font-title text-title-md text-on-surface">
                {rawFile ? rawFile.name : 'Drag and drop your photo here'}
              </span>
              <span className="mt-1 font-body text-body-sm text-on-surface-variant">
                {rawFile
                  ? 'Click to choose a different image'
                  : 'or click to browse · JPG, PNG or WebP'}
              </span>
              <input
                id="photo-file"
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>

            {rawFile && previewUrl ? (
              <div className="mt-4 overflow-hidden rounded-lg border border-outline-variant bg-surface-container-lowest">
                <img
                  src={previewUrl}
                  alt="Selected preview"
                  className="max-h-[26rem] w-full object-contain"
                />
              </div>
            ) : null}

            {rawFile ? (
              <div className="mt-3 flex flex-wrap items-center gap-gutter-sm">
                <button
                  type="button"
                  onClick={handleRemove}
                  disabled={uploading}
                  className="btn btn-ghost py-2"
                >
                  <Icon name="delete" />
                  Remove image
                </button>
                {processed && !compressing ? (
                  <span className="ml-auto font-body text-body-sm text-on-surface-variant">
                    {formatBytes(processed.bytes)} will be uploaded
                  </span>
                ) : null}
              </div>
            ) : null}
          </section>

          <section className="card p-gutter-lg">
            <div className="flex items-start justify-between gap-gutter-md">
              <div>
                <h2 className="font-headline text-title-lg text-on-surface">
                  2 · Optimize &amp; compress
                </h2>
                <p className="mt-1 font-body text-body-sm text-on-surface-variant">
                  Targets ~800 KB and resizes the longest edge to 1920 px before uploading.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={autoOptimize}
                aria-label="Auto-optimize before upload"
                onClick={() => setAutoOptimize((value) => !value)}
                className={`relative h-6 w-11 shrink-0 rounded-full transition duration-state-change ease-state-change ${
                  autoOptimize ? 'bg-primary-container' : 'bg-surface-container-highest'
                }`}
              >
                <span
                  className={`absolute top-0.5 h-5 w-5 rounded-full bg-on-surface transition-all ${
                    autoOptimize ? 'left-[1.375rem]' : 'left-0.5'
                  }`}
                />
              </button>
            </div>

            <div className="mt-4 rounded-lg border border-outline-variant bg-surface-container-low p-gutter-md">
              {!rawFile ? (
                <p className="flex items-center gap-gutter-sm font-body text-body-sm text-outline">
                  <Icon name="info" className="text-body-lg" />
                  Choose an image to see live compression savings.
                </p>
              ) : compressing ? (
                <div className="space-y-3" role="status">
                  <div className="flex items-center gap-gutter-sm text-primary">
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-primary/30 border-t-primary" />
                    <span className="font-label text-label-lg">Optimizing your image…</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-surface-container-highest">
                    <div className="h-full w-1/2 animate-pulse rounded-full bg-primary-container" />
                  </div>
                </div>
              ) : processed?.compressed ? (
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-mono-md text-on-surface-variant">
                      {formatBytes(processed.originalBytes)} → {formatBytes(processed.bytes)}
                    </span>
                    <span className="chip border-primary/30 bg-primary-container/15 text-primary">
                      {savings}% smaller
                    </span>
                  </div>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-surface-container-highest">
                    <div
                      className="h-full rounded-full bg-primary-container transition-all"
                      style={{ width: `${Math.max(4, 100 - savings)}%` }}
                      aria-hidden="true"
                    />
                  </div>
                  <p className="mt-2 font-body text-body-sm text-on-surface-variant">
                    Auto-optimization runs before upload and the compressed file is what gets
                    stored and delivered.
                  </p>
                  {optimizeNote ? (
                    <p className="mt-1 font-body text-body-sm text-outline">{optimizeNote}</p>
                  ) : null}
                </div>
              ) : processed ? (
                <div>
                  <span className="chip">Original: {formatBytes(processed.bytes)}</span>
                  {optimizeNote ? (
                    <p className="mt-2 font-body text-body-sm text-outline">{optimizeNote}</p>
                  ) : null}
                </div>
              ) : null}
            </div>
          </section>
        </div>

        <section className="card p-gutter-lg">
          <h2 className="font-headline text-title-lg text-on-surface">3 · Photo details</h2>

          <div className="mt-4 space-y-gutter-md">
            <div>
              <label htmlFor="title" className="label">
                Title *
              </label>
              <input
                id="title"
                className="input"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                maxLength={150}
                placeholder="Golden hour over the ridge"
              />
            </div>

            <div>
              <label htmlFor="description" className="label">
                Description
              </label>
              <textarea
                id="description"
                className="input min-h-[96px] resize-y"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                maxLength={2000}
                placeholder="Tell the story behind this frame…"
              />
            </div>

            <div>
              <span className="label">Category</span>
              <div className="flex flex-wrap gap-gutter-sm" role="group" aria-label="Photo category">
                {CATEGORIES.map((item) => {
                  const active = category === item
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setCategory(item)}
                      aria-pressed={active}
                      className={`rounded-full border px-3 py-1.5 font-label text-label-md transition duration-state-change ease-state-change ${
                        active
                          ? 'border-primary bg-primary-container text-on-primary-container'
                          : 'border-outline-variant bg-surface-container text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'
                      }`}
                    >
                      {item}
                    </button>
                  )
                })}
              </div>
            </div>

            <div>
              <label htmlFor="tags" className="label">
                Tags
              </label>
              <input
                id="tags"
                className="input"
                value={tags}
                onChange={(event) => setTags(event.target.value)}
                maxLength={500}
                placeholder="mountain, sunrise, iceland (comma separated)"
              />
              {tagList.length ? (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {tagList.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => removeTag(tag)}
                      className="chip transition hover:border-error/50 hover:text-error"
                      aria-label={`Remove tag ${tag}`}
                    >
                      {tag}
                      <Icon name="close" className="text-body-sm" />
                    </button>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="rounded-lg border border-outline-variant bg-surface-container-low p-gutter-md">
              <div className="flex items-start justify-between gap-gutter-md">
                <div>
                  <p className="font-title text-title-md text-on-surface">Offer for sale</p>
                  <p className="mt-0.5 font-body text-body-sm text-on-surface-variant">
                    Paid photos show a watermarked preview until purchased. Free photos can be
                    downloaded by any signed-in user.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={isForSale}
                  aria-label="Offer this photo for sale"
                  onClick={toggleSelling}
                  className={`relative h-6 w-11 shrink-0 rounded-full transition duration-state-change ease-state-change ${
                    isForSale ? 'bg-primary-container' : 'bg-surface-container-highest'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 h-5 w-5 rounded-full bg-on-surface transition-all ${
                      isForSale ? 'left-[1.375rem]' : 'left-0.5'
                    }`}
                  />
                </button>
              </div>

              {isForSale ? (
                <div className="mt-4">
                  <label htmlFor="price" className="label">
                    License price (INR) *
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-body text-body-md text-outline">
                      ₹
                    </span>
                    <input
                      id="price"
                      type="number"
                      min="1"
                      step="1"
                      className="input pl-8"
                      value={price}
                      onChange={(event) => setPrice(event.target.value)}
                      placeholder="49"
                    />
                  </div>
                  <p className="mt-1.5 font-body text-body-sm text-outline">
                    Buyers unlock the full-resolution file after checkout (sandbox test mode).
                  </p>
                </div>
              ) : (
                <p className="mt-3 font-body text-body-sm text-outline">
                  This photo will be published under a free community license.
                </p>
              )}
            </div>

            {error ? (
              <Alert tone="error" onClose={() => setError('')}>
                {error}
              </Alert>
            ) : null}

            {uploading ? (
              <div role="status">
                <div className="flex items-center justify-between font-body text-body-sm text-on-surface-variant">
                  <span>Uploading to Cloudinary…</span>
                  <span className="font-mono text-mono-sm">{uploadProgress}%</span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface-container-highest">
                  <div
                    className="h-full rounded-full bg-primary-container transition-all"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            ) : null}

            <button
              type="submit"
              className="btn btn-primary w-full py-3"
              disabled={uploading || compressing || !rawFile || !cloudReady}
            >
              <Icon name={uploading ? 'hourglass_top' : 'publish'} />
              {uploading
                ? `Publishing… ${uploadProgress}%`
                : compressing
                  ? 'Optimizing image…'
                  : 'Publish to PixelVerse'}
            </button>
          </div>
        </section>
      </form>
    </div>
  )
}
