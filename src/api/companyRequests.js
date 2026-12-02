import { getMyNotificationsApi } from './notifications'
import { getIncomingCompanyRequestType } from '../data/companyRequests'

const NOTIFICATION_PAGE_SIZE = 50

function text(value) {
  return typeof value === 'string' ? value.trim() : ''
}

export async function listIncomingCompanyRequestsApi({ signal } = {}) {
  const requests = []
  const seen = new Set()
  let total
  let lastPage = 1

  for (let page = 1; page <= lastPage; page += 1) {
    const response = await getMyNotificationsApi({ page, limit: NOTIFICATION_PAGE_SIZE }, { signal })
    const meta = response?.meta
    const items = response?.data === null && meta?.total === 0 ? [] : response?.data

    if (response?.success !== true || !Array.isArray(items) ||
        meta?.page !== page || meta.limit !== NOTIFICATION_PAGE_SIZE ||
        !Number.isSafeInteger(meta.total) || meta.total < 0 ||
        meta.total_pages !== Math.ceil(meta.total / meta.limit)) {
      throw new Error('Format daftar notifikasi tidak valid')
    }

    total ??= meta.total
    lastPage = meta.total_pages
    const expectedCount = Math.min(meta.limit, Math.max(total - (page - 1) * meta.limit, 0))
    if (meta.total !== total || items.length !== expectedCount) {
      throw new Error('Daftar notifikasi berubah saat dimuat')
    }

    for (const item of items) {
      if (!Number.isSafeInteger(item?.id) || item.id < 1 || seen.has(item.id)) {
        throw new Error('Identitas notifikasi tidak valid atau berulang')
      }
      seen.add(item.id)
      const type = getIncomingCompanyRequestType(item)
      if (!type) continue

      requests.push({
        id: item.id,
        title: text(item.data?.title) || text(item.title),
        company: text(item.data?.company),
        message: text(item.message),
        createdAt: text(item.created_at),
        type: type.label,
      })
    }
  }

  return requests
}
