import axios from 'axios'

const baseURL = (import.meta.env.VITE_API_URL || 'http://localhost:8080').replace(/\/+$/, '')

const api = axios.create({
  baseURL,
  timeout: 30000,
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('pv_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error?.config?.url || ''
    const isAuthAttempt =
      url.includes('/api/auth/login') || url.includes('/api/auth/register')
    if (error?.response?.status === 401 && localStorage.getItem('pv_token') && !isAuthAttempt) {
      localStorage.removeItem('pv_token')
      window.dispatchEvent(new Event('pv:unauthorized'))
    }
    return Promise.reject(error)
  },
)

export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (error?.code === 'ECONNABORTED') {
    return 'The server took too long to respond. It may be waking up — please try again.'
  }
  const data = error?.response?.data
  if (typeof data === 'string' && data.trim()) {
    return data
  }
  if (data?.message) {
    return data.message
  }
  if (data?.error?.message) {
    return data.error.message
  }
  if (error?.message === 'Network Error') {
    return 'Cannot reach the server. Check your connection or try again in a moment.'
  }
  return error?.message || fallback
}

export default api
