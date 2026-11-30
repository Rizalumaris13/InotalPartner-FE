import api from './axios'

/**
 * GET /api/dashboard/company/registration-trends?year=YYYY
 * Mengambil tren registrasi perusahaan per bulan untuk tahun tertentu
 */
export const getCompanyRegistrationTrendsApi = async (year) => {
  const params = year ? { year } : {}
  const res = await api.get('/dashboard/company/registration-trends', { params })
  return res.data?.data || res.data
}

/**
 * GET /api/dashboard/company/service-distribution
 * Mengambil distribusi bidang industri/layanan perusahaan dari database
 */
export const getCompanyServiceDistributionApi = async () => {
  const res = await api.get('/dashboard/company/service-distribution')
  return res.data?.data || res.data
}
