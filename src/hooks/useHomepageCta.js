import { getPublicHomepageCtaApi } from '../api/homepageCta'
import { DEFAULT_HOMEPAGE_CTA } from '../data/homepageCta'
import usePublicContent from './usePublicContent'

export default function useHomepageCta() {
  return usePublicContent(getPublicHomepageCtaApi, DEFAULT_HOMEPAGE_CTA)
}
