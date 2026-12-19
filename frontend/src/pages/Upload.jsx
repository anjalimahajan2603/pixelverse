import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import imageCompression from 'browser-image-compression'
import { getErrorMessage } from '../api/client'
import { createPhoto } from '../api/photos'
import Alert from '../components/Alert'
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

  function handleFileChange(event) {
    const selected = event.target.files?.[0]
    event.target.value = ''
    if (!selected) return
    if (!selected.type.startsWith('image/')) {
      setError('Please choose an image file (JPG, PNG, WebP, etc.).')
      return
    }
    setError('')
    setProcessed(null)
    setRawFile(selected)
  }

  function handleRemove() {
    setRawFile(null)
    setProcessed(null)
    setOptimizeNote('')
    setError('')
  }

  const savings = processed ? savingsPercent(processed.originalBytes, processed.bytes) : 0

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
        tags: tags.trim() || null,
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
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">Create</p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
            Upload a photo
          </h1>
          <p className="mt-1 text-sm text-muted">
            Your image is compressed in your browser before it ever leaves your device.
          </p>
        </div>
        <Link to="/" className="btn btn-ghost">
          Back to feed
        </Link>
      </div>

      {!cloudReady ? (
        <Alert tone="warning" className="mt-5">
          Cloudinary is not configured. Copy frontend/.env.example to frontend/.env and set
          VITE_CLOUDINARY_CLOUD_NAME and VITE_CLOUDINARY_UPLOAD_PRESET to enable uploads.
        </Alert>
      ) : null}

      <form onSubmit={handleSubmit} className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="card p-5">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-muted">
            1 · Choose &amp; optimize
          </h2>

          {previewUrl ? (
            <div className="mt-4 overflow-hidden rounded-xl border border-line bg-surface-2">
              <img
                src={previewUrl}
                alt="Selected preview"
                className="max-h-[26rem] w-full object-contain"
              />
            </div>
          ) : (
            <label
              htmlFor="photo-file"
              className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-line bg-surface-2 px-6 py-14 text-center transition hover:border-accent/50"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-line bg-surface text-accent">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  className="h-6 w-6"
                >
                  <path d="M12 16V4M7 9l5-5 5 5" />
                  <path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />
                </svg>
              </span>
              <span className="mt-3 text-sm font-semibold text-ink">
                Click to choose an image
              </span>
              <span className="mt-1 text-xs text-muted">JPG, PNG or WebP · compressed locally first</span>
              <input
                id="photo-file"
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>
          )}

          {previewUrl ? (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <label
                htmlFor="photo-file-replace"
                className="btn btn-secondary cursor-pointer py-2 text-xs"
              >
                Choose another image
                <input
                  id="photo-file-replace"
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </label>
              <button
                type="button"
                className="btn btn-ghost py-2 text-xs"
                onClick={handleRemove}
              >
                Remove
              </button>
            </div>
          ) : null}

          <div className="mt-4 rounded-xl border border-line bg-surface-2 p-4">
            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                checked={autoOptimize}
                onChange={(event) => setAutoOptimize(event.target.checked)}
                className="mt-0.5 h-4 w-4 accent-amber-500"
              />
              <span>
                <span className="block text-sm font-medium text-ink">
                  Auto-optimize for fast upload (Recommended)
                </span>
                <span className="mt-0.5 block text-xs text-muted">
                  Targets ~800 KB and resizes to max 1920px before uploading.
                </span>
              </span>
            </label>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              {rawFile && compressing ? (
                <span className="chip border-accent/30 bg-accent/10 text-accent">
                  Optimizing image…
                </span>
              ) : null}
              {rawFile && !compressing && processed?.compressed ? (
                <span className="chip border-accent-2/30 bg-accent-2/10 text-accent-2">
                  Optimized: {formatBytes(processed.originalBytes)} → {formatBytes(processed.bytes)} (
                  {savings}% saved)
                </span>
              ) : null}
              {rawFile && !compressing && processed && !processed.compressed ? (
                <span className="chip">Original: {formatBytes(processed.bytes)}</span>
              ) : null}
            </div>
            {optimizeNote ? <p className="mt-2 text-xs text-muted">{optimizeNote}</p> : null}
          </div>

          {uploading ? (
            <div className="mt-4">
              <div className="flex items-center justify-between text-xs text-muted">
                <span>Uploading to Cloudinary…</span>
                <span>{uploadProgress}%</span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface-2">
                <div
                  className="h-full rounded-full bg-accent transition-all"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          ) : null}
        </div>

        <div className="card p-5">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-muted">
            2 · Photo details
          </h2>
          <div className="mt-4 space-y-4">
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
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="category" className="label">
                  Category
                </label>
                <select
                  id="category"
                  className="input"
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                >
                  {CATEGORIES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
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
                  placeholder="mountain, sunrise"
                />
              </div>
            </div>

            <div className="rounded-xl border border-line bg-surface-2 p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-ink">Sell this photo</p>
                  <p className="mt-0.5 text-xs text-muted">
                    Paid photos show a watermarked preview until purchased.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={isForSale}
                  aria-label="Sell this photo"
                  onClick={() => {
                    setIsForSale((value) => !value)
                    if (isForSale) setPrice('')
                  }}
                  className={`relative h-6 w-11 shrink-0 rounded-full transition ${
                    isForSale ? 'bg-accent' : 'bg-line'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition ${
                      isForSale ? 'left-[1.375rem]' : 'left-0.5'
                    }`}
                  />
                </button>
              </div>
              {isForSale ? (
                <div className="mt-4">
                  <label htmlFor="price" className="label">
                    Price (INR) *
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm text-muted">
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
                  <p className="mt-1.5 text-xs text-muted">
                    Buyers unlock the full-resolution file after checkout (test mode).
                  </p>
                </div>
              ) : (
                <p className="mt-3 text-xs text-muted">
                  Free photos can be downloaded by any signed-in user.
                </p>
              )}
            </div>

            {error ? (
              <Alert tone="error" onClose={() => setError('')}>
                {error}
              </Alert>
            ) : null}

            <button
              type="submit"
              className="btn btn-primary w-full"
              disabled={uploading || compressing || !rawFile || !cloudReady}
            >
              {uploading
                ? `Publishing… ${uploadProgress}%`
                : compressing
                  ? 'Optimizing image…'
                  : 'Publish to PixelVerse'}
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}
