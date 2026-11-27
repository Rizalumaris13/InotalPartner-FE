import api from './axios'

/**
 * Mapping draft frontend ke payload request backend
 */
export const toProjectPayload = (draft) => ({
  title: String(draft.title || '').trim(),
  company: String(draft.company || '').trim(),
  location: String(draft.location || '').trim(),
  contact_email: String(draft.contact_email || '').trim(),
  category: String(draft.category || '').trim(),
  budget: draft.budget !== '' && draft.budget !== undefined && draft.budget !== null
    ? Number(draft.budget)
    : 0,
  payment: String(draft.payment || '').trim(),
  work_mode: String(draft.work_mode || '').trim(),
  start_date: String(draft.start_date || '').trim(),
  end_date: String(draft.end_date || '').trim(),
  description: String(draft.description || '').trim(),
  requirements: String(draft.requirements || '').trim(),
})

/**
 * Mapping record backend ke draft frontend
 */
export const fromProjectRecord = (record) => ({
  title: record.title || '',
  company: record.company || '',
  location: record.location || '',
  contact_email: record.contact_email || '',
  category: record.category || '',
  budget: record.budget != null ? String(record.budget) : '',
  payment: record.payment || '',
  work_mode: record.work_mode || '',
  start_date: record.start_date || '',
  end_date: record.end_date || '',
  description: record.description || '',
  requirements: record.requirements || '',
})

// GET /api/company/projects — Mengambil daftar draf proyek milik akun company
export const getCompanyProjectsApi = async () => {
  const res = await api.get('/company/projects')
  return res.data?.data || []
}

// GET /api/company/projects/:id — Mengambil detail draf proyek
export const getCompanyProjectByIdApi = async (id) => {
  const res = await api.get(`/company/projects/${id}`)
  return res.data?.data || res.data
}

// POST /api/company/projects — Membuat draf proyek baru
export const createCompanyProjectApi = async (draft) => {
  const payload = toProjectPayload(draft)
  const res = await api.post('/company/projects', payload)
  return res.data?.data || res.data
}

// PUT /api/company/projects/:id — Memperbarui draf proyek
export const updateCompanyProjectApi = async (id, draft) => {
  const payload = toProjectPayload(draft)
  const res = await api.put(`/company/projects/${id}`, payload)
  return res.data?.data || res.data
}

// DELETE /api/company/projects/:id — Menghapus draf proyek
export const deleteCompanyProjectApi = async (id) => {
  const res = await api.delete(`/company/projects/${id}`)
  return res.data
}

// PATCH /api/company/projects/:id/submit — Mengirim pengajuan proyek ke Admin
export const submitCompanyProjectApi = async (id) => {
  const res = await api.patch(`/company/projects/${id}/submit`)
  return res.data?.data || res.data
}
