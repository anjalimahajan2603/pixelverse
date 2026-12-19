import axios from 'axios'

const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME
const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET

export function isCloudinaryConfigured() {
  return Boolean(
    cloudName &&
      uploadPreset &&
      !cloudName.startsWith('your_') &&
      !uploadPreset.startsWith('your_'),
  )
}

export async function uploadImageToCloudinary(file, onProgress) {
  if (!isCloudinaryConfigured()) {
    throw new Error(
      'Cloudinary is not configured. Add VITE_CLOUDINARY_CLOUD_NAME and VITE_CLOUDINARY_UPLOAD_PRESET to frontend/.env.',
    )
  }
  const form = new FormData()
  form.append('file', file)
  form.append('upload_preset', uploadPreset)
  const { data } = await axios.post(
    `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
    form,
    {
      timeout: 120000,
      onUploadProgress: (event) => {
        if (onProgress && event.total) {
          onProgress(Math.min(100, Math.round((event.loaded * 100) / event.total)))
        }
      },
    },
  )
  return data
}
