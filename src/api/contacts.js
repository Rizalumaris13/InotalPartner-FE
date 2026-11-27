import api from './axios'

// Kirim pesan dari form Hubungi Kami (publik, tanpa token)
// POST /api/public/contacts
// Payload: { name, email, profession, subject, message }
export const submitContactApi = async ({ name, email, profession, subject, message }) => {
  const res = await api.post('/public/contacts', {
    name,
    email,
    profession,
    subject,
    message,
  })
  return res.data
}

// ── Dashboard: kotak masuk pesan (butuh login) ────────────────────────
// Kontrak BE:
//   GET    /api/contacts?page=&limit=&search=&status= → { success: true, data: Contact[], stats: { total, unread, read }, meta: { page, limit, total } }
//   GET    /api/contacts/:id
//   PATCH  /api/contacts/:id/read   → body { is_read: true|false }
//   PATCH  /api/contacts/:id/unread
//   DELETE /api/contacts/:id
// Bentuk Contact: { id, name, full_name, email, profession, topic, subject, message, status: 'unread'|'read', read_at, created_at, updated_at }

export const listContactsApi = async ({ page = 1, limit = 10, search = '', status = 'all' } = {}) => {
  const params = { page, limit }
  if (search && search.trim()) {
    params.search = search.trim()
  }
  if (status && status !== 'all') {
    params.status = status
  }
  const res = await api.get('/contacts', { params })
  return {
    data: res.data?.data || [],
    stats: res.data?.stats || { total: 0, unread: 0, read: 0 },
    meta: res.data?.meta || { page, limit, total: 0 },
  }
}

export const getContactByIdApi = async (id) => {
  const res = await api.get(`/contacts/${id}`)
  return res.data?.data || res.data
}

export const markContactReadApi = async (id, isRead = true) => {
  const res = await api.patch(`/contacts/${id}/read`, { is_read: isRead })
  return res.data?.data || res.data
}

export const markContactUnreadApi = async (id) => {
  const res = await api.patch(`/contacts/${id}/unread`)
  return res.data?.data || res.data
}

export const deleteContactApi = async (id) => {
  const res = await api.delete(`/contacts/${id}`)
  return res.data?.data || res.data
}

