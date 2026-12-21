import api from './client'

export async function fetchFeed({
  page = 0,
  size = 12,
  category = '',
  search = '',
  sort = 'latest',
} = {}) {
  const params = { page, size }
  if (category) params.category = category
  if (search) params.search = search
  if (sort) params.sort = sort
  const { data } = await api.get('/api/photos', { params })
  return data
}

export async function fetchPhoto(id) {
  const { data } = await api.get(`/api/photos/${id}`)
  return data
}

export async function createPhoto(payload) {
  const { data } = await api.post('/api/photos', payload)
  return data
}

export async function updatePhoto(id, payload) {
  const { data } = await api.patch(`/api/photos/${id}`, payload)
  return data
}

export async function deletePhoto(id) {
  await api.delete(`/api/photos/${id}`)
}

export async function toggleLike(id) {
  const { data } = await api.post(`/api/photos/${id}/like`)
  return data
}

export async function reactToPhoto(id, type) {
  const { data } = await api.post(`/api/photos/${id}/reaction`, { type })
  return data
}

export async function toggleBookmark(id) {
  const { data } = await api.post(`/api/photos/${id}/bookmark`)
  return data
}

export async function fetchComments(id) {
  const { data } = await api.get(`/api/photos/${id}/comments`)
  return data
}

export async function addComment(id, content, parentCommentId = null) {
  const payload = { content }
  if (parentCommentId != null) payload.parentCommentId = parentCommentId
  const { data } = await api.post(`/api/photos/${id}/comments`, payload)
  return data
}

export async function toggleCommentLike(photoId, commentId) {
  const { data } = await api.post(`/api/photos/${photoId}/comments/${commentId}/like`)
  return data
}

export async function pinComment(photoId, commentId) {
  const { data } = await api.post(`/api/photos/${photoId}/comments/${commentId}/pin`)
  return data
}

export async function reportComment(photoId, commentId) {
  const { data } = await api.post(`/api/photos/${photoId}/comments/${commentId}/report`)
  return data
}

export async function fetchRatings(id) {
  const { data } = await api.get(`/api/photos/${id}/ratings`)
  return data
}

export async function ratePhoto(id, payload) {
  const { data } = await api.post(`/api/photos/${id}/ratings`, payload)
  return data
}

export async function getDownloadUrl(id) {
  const { data } = await api.get(`/api/photos/${id}/download`)
  return data.url
}

export async function fetchProfile(username) {
  const { data } = await api.get(`/api/users/${encodeURIComponent(username)}`)
  return data
}

export async function toggleFollow(username) {
  const { data } = await api.post(`/api/users/${encodeURIComponent(username)}/follow`)
  return data
}

export async function fetchBookmarks() {
  const { data } = await api.get('/api/users/me/bookmarks')
  return data
}

export async function updateProfile(payload) {
  const { data } = await api.put('/api/users/me/profile', payload)
  return data
}

export async function uploadProfileImage(kind, file) {
  const formData = new FormData()
  formData.append('file', file)
  const { data } = await api.post(`/api/users/me/${kind}`, formData)
  return data
}
