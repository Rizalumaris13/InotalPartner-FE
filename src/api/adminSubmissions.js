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
