import api from './axios'

/**
 * Mapping draft frontend ke payload request backend
 */
export const toCollaborationPayload = (draft) => ({
  title: String(draft.title || '').trim(),
  company: String(draft.company || '').trim(),
  location: String(draft.location || '').trim(),
  contact_email: String(draft.contact_email || '').trim(),
  category: String(draft.category || '').trim(),
  partner: String(draft.partner || '').trim(),
  budget: draft.budget !== '' && draft.budget !== undefined && draft.budget !== null
    ? Number(draft.budget)
    : 0,
  benefit: String(draft.benefit || '').trim(),
  start_date: String(draft.start_date || '').trim(),
  end_date: String(draft.end_date || '').trim(),
  description: String(draft.description || '').trim(),
  requirements: String(draft.requirements || '').trim(),
})

/**
 * Mapping record backend ke draft frontend
 */
export const fromCollaborationRecord = (record) => ({
  title: record.title || '',
  company: record.company || '',
  location: record.location || '',
  contact_email: record.contact_email || '',
  category: record.category || '',
  partner: record.partner || '',
  budget: record.budget != null ? String(record.budget) : '',
  benefit: record.benefit || '',
  start_date: record.start_date || '',
  end_date: record.end_date || '',
  description: record.description || '',
  requirements: record.requirements || '',
})

// GET /api/company/collaborations — Mengambil daftar draf kolaborasi milik akun company
export const getCompanyCollaborationsApi = async () => {
  const res = await api.get('/company/collaborations')
  return res.data?.data || []
}

// GET /api/company/collaborations/:id — Mengambil detail draf kolaborasi
export const getCompanyCollaborationByIdApi = async (id) => {
  const res = await api.get(`/company/collaborations/${id}`)
  return res.data?.data || res.data
}

// POST /api/company/collaborations — Membuat draf kolaborasi baru
export const createCompanyCollaborationApi = async (draft) => {
  const payload = toCollaborationPayload(draft)
  const res = await api.post('/company/collaborations', payload)
  return res.data?.data || res.data
}

// PUT /api/company/collaborations/:id — Memperbarui draf kolaborasi
export const updateCompanyCollaborationApi = async (id, draft) => {
  const payload = toCollaborationPayload(draft)
  const res = await api.put(`/company/collaborations/${id}`, payload)
  return res.data?.data || res.data
}

// DELETE /api/company/collaborations/:id — Menghapus draf kolaborasi
export const deleteCompanyCollaborationApi = async (id) => {
  const res = await api.delete(`/company/collaborations/${id}`)
  return res.data
}

// PATCH /api/company/collaborations/:id/submit — Mengirim pengajuan kolaborasi ke Admin
export const submitCompanyCollaborationApi = async (id) => {
  const res = await api.patch(`/company/collaborations/${id}/submit`)
  return res.data?.data || res.data
}
