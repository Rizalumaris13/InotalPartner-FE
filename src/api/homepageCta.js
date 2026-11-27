import api from './axios'
import { requireContentAcknowledgement } from './contentResponse'
import schema from '../contracts/homepageCta.schema.json'
import { isHomepageCtaRecord, toHomepageCtaPayload } from '../utils/homepageCta'
import { positiveResourceId } from '../utils/resourceId'

export const HOMEPAGE_CTA_PATH = schema['x-http'].admin_path
export const PUBLIC_HOMEPAGE_CTA_PATH = schema['x-http'].public_path

// Normalisasi item backend HomeCTA { id, section_label, title, button_text, button_url, logo_url, is_active }
// ke bentuk form homepageCta { id, title, description, button_label, button_target, logo_url, is_active, section_label }
export const normalizeBackendCta = (item) => {
  if (!item || typeof item !== 'object') return null
  return {
    id: item.id,
    section_label: item.section_label || '',
    title: item.title || '',
    description: item.description || '',
    button_label: item.button_text || item.button_label || '',
    button_target: item.button_url || item.button_target || '',
    logo_url: item.logo_url || '',
    is_active: item.is_active !== false,
  }
}

// Konversi form homepageCta ke payload backend HomeCTA
export const toBackendCtaPayload = (record) => {
  const payload = toHomepageCtaPayload(record)
  return {
    section_label: record.section_label?.trim() || 'SIAP BERKOLABORASI?',
    title: payload.title,
    button_text: payload.button_label,
    button_url: payload.button_target,
    logo_url: payload.logo_url,
    is_active: record.is_active !== false,
  }
}

export const getPublicHomepageCtaApi = async (options = {}) => {
  const { data: body } = await api.get(PUBLIC_HOMEPAGE_CTA_PATH, options)
  if (body?.success === false && typeof body.message === 'string' && body.message.trim()) {
    throw new Error(body.message)
  }
  const item = body?.data
  if (!item) return null
  const normalized = normalizeBackendCta(item)
  return isHomepageCtaRecord(normalized) ? toHomepageCtaPayload(normalized) : null
}

export const getHomepageCtaApi = async (options = {}) => {
  const { data: body } = await api.get(HOMEPAGE_CTA_PATH, options)
  if (body?.success === false && typeof body.message === 'string' && body.message.trim()) {
    throw new Error(body.message)
  }
  const list = Array.isArray(body?.data) ? body.data : body?.data ? [body.data] : []
  // Aturan backend aktivasi tunggal: cari record yang is_active === true, atau ambil record pertama jika ada
  const activeRecord = list.find((item) => item.is_active) || list[0]
  if (!activeRecord) return null

  const normalized = normalizeBackendCta(activeRecord)
  if (!isHomepageCtaRecord(normalized)) {
    throw new Error('Format pengaturan CTA beranda tidak sesuai kontrak.')
  }
  return normalized
}

export const createHomepageCtaApi = async (record, options = {}) => {
  if (!isHomepageCtaRecord(record)) throw new Error('Isian CTA beranda belum valid.')
  const payload = toBackendCtaPayload(record)
  const { data: body } = await api.post(HOMEPAGE_CTA_PATH, payload, options)
  requireContentAcknowledgement(body, 'Backend belum mengonfirmasi penerimaan pengaturan CTA.')
  return body?.data ? normalizeBackendCta(body.data) : body
}

export const updateHomepageCtaApi = async (id, record, options = {}) => {
  if (!isHomepageCtaRecord(record)) throw new Error('Isian CTA beranda belum valid.')
  const validId = positiveResourceId(id)
  const payload = toBackendCtaPayload(record)
  const { data: body } = await api.put(`${HOMEPAGE_CTA_PATH}/${validId}`, payload, options)
  requireContentAcknowledgement(body, 'Backend belum mengonfirmasi penerimaan pengaturan CTA.')
  return body?.data ? normalizeBackendCta(body.data) : body
}

export const deleteHomepageCtaApi = async (id, options = {}) => {
  const validId = positiveResourceId(id)
  const response = await api.delete(`${HOMEPAGE_CTA_PATH}/${validId}`, options)
  if (response.status !== 204) {
    requireContentAcknowledgement(response.data, 'Backend belum mengonfirmasi penghapusan pengaturan CTA.')
  }
}
