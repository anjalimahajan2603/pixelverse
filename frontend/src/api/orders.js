import api from './client'

export async function checkoutPhoto(photoId) {
  const { data } = await api.post('/api/orders/checkout', { photoId })
  return data
}

export async function confirmOrder(orderId) {
  const { data } = await api.post(`/api/orders/${orderId}/confirm`)
  return data
}

export async function fetchPurchases() {
  const { data } = await api.get('/api/orders/my-purchases')
  return data
}

export async function fetchCreatorDashboard() {
  const { data } = await api.get('/api/dashboard/creator')
  return data
}
