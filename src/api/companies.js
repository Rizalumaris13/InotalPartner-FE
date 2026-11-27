import api from './axios'

// Daftar perusahaan terdaftar untuk kartu "Collaborating Companies" di dashboard.
// GET /api/companies (admin & super_admin)
// Isi: profil perusahaan nyata + jumlah proyek/kolaborasi yang sudah disubmit.
const isCompanyRow = (row) =>
  row !== null &&
  typeof row === 'object' &&
  Number.isSafeInteger(row.id) &&
  typeof row.company_name === 'string' &&
  typeof row.email === 'string' &&
  typeof row.created_at === 'string' &&
  Number.isSafeInteger(row.project_count) &&
  row.project_count >= 0 &&
  Number.isSafeInteger(row.collaboration_count) &&
  row.collaboration_count >= 0 &&
  (row.status === 'active' || row.status === 'on-hold')

export const listCompaniesApi = async () => {
  const res = await api.get('/companies')

  if (res.data?.success !== true) {
    const message = res.data?.message
    throw new Error(
      typeof message === 'string' && message.trim()
        ? message
        : 'Backend tidak mengonfirmasi daftar perusahaan.',
    )
  }

  const rows = res.data.data
  if (!Array.isArray(rows) || !rows.every(isCompanyRow)) {
    throw new Error('Format daftar perusahaan dari backend tidak sesuai kontrak.')
  }

  return rows
}
