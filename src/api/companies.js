import api from './axios'
import { getCompanyCollaborationsApi } from './companyCollaborations'
import { getCompanyProjectsApi } from './companyProjects'

// Daftar perusahaan terdaftar untuk kartu "Collaborating Companies" di dashboard.
// GET /api/companies (operator, admin & super_admin)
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

const countSubmitted = (rows) =>
  Array.isArray(rows) ? rows.filter((row) => row && row.status && row.status !== 'draft').length : 0

// Ringkasan perusahaan milik akun company yang sedang login.
// Akun company tidak boleh melihat daftar perusahaan lain, jadi kartu dashboard
// menampilkan profilnya sendiri: nama, tanggal daftar, dan jumlah pengajuan
// yang sudah disubmit (status selain draft).
export const getMyCompanyActivityApi = async () => {
  const [meRes, projects, collaborations] = await Promise.all([
    api.get('/companies/me'),
    getCompanyProjectsApi(),
    getCompanyCollaborationsApi(),
  ])

  if (meRes.data?.success === false) {
    const message = meRes.data?.message
    throw new Error(
      typeof message === 'string' && message.trim()
        ? message
        : 'Gagal memuat profil perusahaan.',
    )
  }

  const company = meRes.data?.data
  if (!company) return null

  const projectCount = countSubmitted(projects)
  const collaborationCount = countSubmitted(collaborations)

  return {
    id: company.id,
    company_name: company.company_name || 'Perusahaan Anda',
    created_at: company.created_at,
    project_count: projectCount,
    collaboration_count: collaborationCount,
    status: projectCount + collaborationCount > 0 ? 'active' : 'on-hold',
  }
}
