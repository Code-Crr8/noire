import { getClientSideURL } from '@/utilities/getURL'

import type { Media as MediaType } from '@/payload-types'

/**
 * Processes media resource URL to ensure proper formatting
 * @param url The original URL from the resource (can be a string URL or a Media object)
 * @param cacheTag Optional cache tag to append to the URL
 * @returns Properly formatted URL with cache tag if provided
 */
export const getMediaUrl = (
  resource: string | MediaType | null | undefined,
  cacheTag?: string | null,
): string => {
  let url: string | null | undefined

  if (typeof resource === 'string') {
    url = resource
  } else if (resource && typeof resource === 'object' && 'url' in resource) {
    url = resource.url
  }

  if (!url) return ''

  // Check if URL already has http/https protocol
  if (url.startsWith('http://') || url.startsWith('https://')) {
    return cacheTag ? `${url}?${cacheTag}` : url
  }

  // Otherwise prepend client-side URL
  const baseUrl = getClientSideURL()
  return cacheTag ? `${baseUrl}${url}?${cacheTag}` : `${baseUrl}${url}`
}
