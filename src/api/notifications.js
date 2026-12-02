import api from './axios'

/**
 * Mengambil daftar notifikasi milik user yang sedang login
 * @param {Object} params
 * @param {number} params.page
 * @param {number} params.limit
 * @param {boolean} params.unread_only
 */
export const getMyNotificationsApi = async (params = {}, { signal } = {}) => {
  const response = await api.get('/notifications', { params, signal })
  return response.data
}

/**
 * Mengambil jumlah notifikasi yang belum dibaca
 */
export const getMyUnreadCountApi = async () => {
  const response = await api.get('/notifications/unread-count')
  return response.data
}

/**
 * Menandai satu notifikasi sebagai sudah dibaca
 * @param {number|string} id
 */
export const markNotificationAsReadApi = async (id) => {
  const response = await api.patch(`/notifications/${id}/read`)
  return response.data
}

/**
 * Menandai seluruh notifikasi sebagai sudah dibaca
 */
export const markAllNotificationsAsReadApi = async () => {
  const response = await api.patch('/notifications/read-all')
  return response.data
}
