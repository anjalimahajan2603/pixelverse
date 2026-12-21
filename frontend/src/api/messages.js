import api from './client'

export async function fetchConversations() {
  const { data } = await api.get('/api/messages/conversations')
  return data
}

export async function fetchUnreadCount() {
  const { data } = await api.get('/api/messages/unread-count')
  return data
}

export async function markConversationRead(conversationId) {
  const { data } = await api.patch(`/api/messages/conversations/${conversationId}/read`)
  return data
}

export async function startConversation(username) {
  const { data } = await api.post('/api/messages/conversations', { username })
  return data
}

export async function fetchMessages(conversationId) {
  const { data } = await api.get(`/api/messages/conversations/${conversationId}/messages`)
  return data
}

export async function sendMessage(conversationId, content) {
  const { data } = await api.post(`/api/messages/conversations/${conversationId}/messages`, {
    content,
  })
  return data
}
