export const COMPANY_REQUESTS_NAV = {
  key: 'companyRequests',
  label: 'Pengajuan Masuk',
  roles: ['admin', 'super_admin'],
}

export const COMPANY_REQUEST_TYPES = [
  { notificationType: 'company_project_submitted', label: 'Proyek' },
  { notificationType: 'company_collaboration_submitted', label: 'Kolaborasi' },
]

export function getIncomingCompanyRequestType(notification) {
  // Notifikasi konfirmasi untuk pengirim memakai tipe yang sama, tanpa actor_id.
  if (!Number.isSafeInteger(notification?.actor_id) || notification.actor_id < 1) return null
  return COMPANY_REQUEST_TYPES.find(({ notificationType }) => notificationType === notification.type) ?? null
}
