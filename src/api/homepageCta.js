import api from './axios'
import { readNullableContent, requireContentAcknowledgement } from './contentResponse'
import schema from '../contracts/homepageCta.schema.json'
import { isHomepageCtaRecord, toHomepageCtaPayload } from '../utils/homepageCta'

export const HOMEPAGE_CTA_PATH = schema['x-http'].admin_path

const readResponse = ({ data: body }) => {
  const record = readNullableContent(body, isHomepageCtaRecord, 'Format pengaturan CTA beranda tidak sesuai kontrak.')
  return record === null ? null : toHomepageCtaPayload(record)
}

export const getPublicHomepageCtaApi = (options = {}) =>
  api.get(schema['x-http'].public_path, options).then(readResponse)

export const getHomepageCtaApi = (options = {}) =>
  api.get(HOMEPAGE_CTA_PATH, options).then(readResponse)

export const createHomepageCtaApi = (record, options = {}) => {
  if (!isHomepageCtaRecord(record)) throw new Error('Isian CTA beranda belum valid.')
  return api.post(HOMEPAGE_CTA_PATH, toHomepageCtaPayload(record), options)
    .then(({ data: body }) => requireContentAcknowledgement(body, 'Backend belum mengonfirmasi penerimaan pengaturan CTA.'))
}

export const updateHomepageCtaApi = (record, options = {}) => {
  if (!isHomepageCtaRecord(record)) throw new Error('Isian CTA beranda belum valid.')
  return api.put(HOMEPAGE_CTA_PATH, toHomepageCtaPayload(record), options)
    .then(({ data: body }) => requireContentAcknowledgement(body, 'Backend belum mengonfirmasi penerimaan pengaturan CTA.'))
}

export const deleteHomepageCtaApi = (options = {}) =>
  api.delete(HOMEPAGE_CTA_PATH, options).then((response) => {
    if (response.status !== 204) {
      requireContentAcknowledgement(response.data, 'Backend belum mengonfirmasi penghapusan pengaturan CTA.')
    }
  })
