import api from './axios'

/**
 * Mengambil data detail pengajuan company mana pun khusus untuk review oleh Admin/Super Admin
 * @param {string} module - misal 'companyCollaborations', 'companyProjects', dll.
 * @param {string|number} id - ID pengajuan
 */
export const getAdminSubmissionDetailApi = async (module, id) => {
  const res = await api.get(`/admin/submissions/${module}/${id}`)
  return res.data?.data || null
}

export const getAdminSubmissionsApi = async (params = {}) => {
  const res = await api.get('/admin/submissions', { params })
  return res.data?.data || { items: [], summary: { pending: 0, approved: 0, rejected: 0 }, pagination: { page: 1, limit: 10, total: 0, total_pages: 0 } }
}

export const approveAdminSubmissionApi = async (module, id) => {
  const res = await api.patch(`/admin/submissions/${module}/${id}/approve`)
  return res.data?.data || null
}

export const rejectAdminSubmissionApi = async (module, id, rejectionReason) => {
  const res = await api.patch(`/admin/submissions/${module}/${id}/reject`, {
    rejection_reason: rejectionReason,
  })
  return res.data?.data || null
}
