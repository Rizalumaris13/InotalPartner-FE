import {
  DEFAULT_HOMEPAGE_CTA, HOMEPAGE_CTA_FIELDS, HOMEPAGE_CTA_LABELS, HOMEPAGE_CTA_RULES,
  HOMEPAGE_CTA_TARGETS, HOMEPAGE_CTA_TEXT_FIELDS,
} from '../data/homepageCta'
import { isSafeImageUrl, normalizeImageUrl } from './imageUrl'

const textPatterns = Object.fromEntries(
  HOMEPAGE_CTA_TEXT_FIELDS.map((key) => [key, new RegExp(HOMEPAGE_CTA_RULES[key].pattern, 'u')]),
)

const targetValues = HOMEPAGE_CTA_TARGETS.map((target) => target.value)

const textFieldError = (key, value) => {
  const label = HOMEPAGE_CTA_LABELS[key]
  if (typeof value !== 'string') return `${label} harus berupa teks.`
  if (textPatterns[key].exec(value)?.[0] !== value) return `${label} tidak boleh memuat karakter kontrol atau baris baru.`
  const rule = HOMEPAGE_CTA_RULES[key]
  const length = Array.from(value.trim()).length
  if (length < rule.minLength) return length === 0 ? `${label} wajib diisi.` : `${label} minimal ${rule.minLength} karakter.`
  if (length > rule.maxLength) return `${label} maksimal ${rule.maxLength} karakter.`
  return ''
}

const logoFieldError = (value) => {
  const label = HOMEPAGE_CTA_LABELS.logo_url
  if (typeof value !== 'string') return `${label} harus berupa teks.`
  const trimmed = value.trim()
  if (!trimmed) return ''
  return isSafeImageUrl(trimmed)
    ? ''
    : `${label} harus berupa URL http(s) atau path /uploads/ yang aman.`
}

const targetFieldError = (value) => {
  if (typeof value !== 'string' || !targetValues.includes(value)) {
    return `${HOMEPAGE_CTA_LABELS.button_target} harus salah satu pilihan yang tersedia.`
  }
  return ''
}

export const validateHomepageCta = (record) => Object.fromEntries(
  HOMEPAGE_CTA_FIELDS
    .map((key) => {
      const value = record?.[key]
      if (key === 'logo_url') return [key, logoFieldError(value)]
      if (key === 'button_target') return [key, targetFieldError(value)]
      return [key, textFieldError(key, value)]
    })
    .filter(([, error]) => error),
)

export const isHomepageCtaRecord = (record) => {
  if (!record || typeof record !== 'object' || Array.isArray(record)) return false
  return Object.keys(validateHomepageCta(record)).length === 0
}

export const toHomepageCtaPayload = (record) => Object.fromEntries(
  HOMEPAGE_CTA_FIELDS.map((key) => {
    const value = typeof record?.[key] === 'string' ? record[key].trim() : ''
    return [key, key === 'logo_url' ? normalizeImageUrl(value) : value]
  }),
)

// Bentuk aman untuk renderer publik: selalu berisi kelima field, apa pun input-nya.
export const resolveHomepageCta = (record) => {
  if (!isHomepageCtaRecord(record)) return { ...DEFAULT_HOMEPAGE_CTA }
  return toHomepageCtaPayload(record)
}
