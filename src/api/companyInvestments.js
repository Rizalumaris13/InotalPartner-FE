import api from './axios'

/**
 * Mapping draft frontend ke payload request backend
 */
export const toInvestmentPayload = (draft) => ({
  title: String(draft.title || '').trim(),
  company: String(draft.company || '').trim(),
  location: String(draft.location || '').trim(),
  contact_email: String(draft.contact_email || '').trim(),
  target: String(draft.target || '').trim(),
  scheme: String(draft.scheme || '').trim(),
  amount: draft.amount !== '' && draft.amount !== undefined && draft.amount !== null
    ? Number(draft.amount)
    : 0,
  duration: draft.duration !== '' && draft.duration !== undefined && draft.duration !== null
    ? Number(draft.duration)
    : 0,
  stage: String(draft.stage || '').trim(),
  deadline: String(draft.deadline || '').trim(),
  description: String(draft.description || '').trim(),
  requirements: String(draft.requirements || '').trim(),
})

/**
 * Mapping record backend ke draft frontend
 */
export const fromInvestmentRecord = (record) => ({
  title: record.title || '',
  company: record.company || '',
  location: record.location || '',
  contact_email: record.contact_email || '',
  target: record.target || '',
  scheme: record.scheme || '',
  amount: record.amount != null ? String(record.amount) : '',
  duration: record.duration != null ? String(record.duration) : '',
  stage: record.stage || '',
  deadline: record.deadline || '',
  description: record.description || '',
  requirements: record.requirements || '',
})

// GET /api/company/investments — Mengambil daftar draf investasi milik akun company
export const getCompanyInvestmentsApi = async () => {
  const res = await api.get('/company/investments')
  return res.data?.data || []
}

// GET /api/company/investments/:id — Mengambil detail draf investasi
export const getCompanyInvestmentByIdApi = async (id) => {
  const res = await api.get(`/company/investments/${id}`)
  return res.data?.data || res.data
}

// POST /api/company/investments — Membuat draf investasi baru
export const createCompanyInvestmentApi = async (draft) => {
  const payload = toInvestmentPayload(draft)
  const res = await api.post('/company/investments', payload)
  return res.data?.data || res.data
}

// PUT /api/company/investments/:id — Memperbarui draf investasi
export const updateCompanyInvestmentApi = async (id, draft) => {
  const payload = toInvestmentPayload(draft)
  const res = await api.put(`/company/investments/${id}`, payload)
  return res.data?.data || res.data
}

// DELETE /api/company/investments/:id — Menghapus draf investasi
export const deleteCompanyInvestmentApi = async (id) => {
  const res = await api.delete(`/company/investments/${id}`)
  return res.data
}

// PATCH /api/company/investments/:id/submit — Mengirim pengajuan investasi ke Admin
export const submitCompanyInvestmentApi = async (id) => {
  const res = await api.patch(`/company/investments/${id}/submit`)
  return res.data?.data || res.data
}
