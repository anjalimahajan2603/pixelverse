import api from './client'

export async function fetchFeed({ page = 0, size = 12, category = '', search = '' } = {}) {
  const params = { page, size }
  if (category) params.category = category
  if (search) params.search = search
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

export async function fetchComments(id) {
  const { data } = await api.get(`/api/photos/${id}/comments`)
  return data
}

export async function addComment(id, text) {
  const { data } = await api.post(`/api/photos/${id}/comments`, { text })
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
