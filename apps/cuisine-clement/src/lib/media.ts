export function getMediaUrl(rawUrl?: string | null): string {
  if (!rawUrl) return '/placeholder.png'

  try {
    if (rawUrl.startsWith('http')) {
      const url = new URL(rawUrl)
      const hostname = url.hostname
      const localHostnames = new Set(['localhost', '127.0.0.1', '::1'])
      const apiOrigin = (process.env.NEXT_PUBLIC_SERVER_URL || '').replace(/\/$/, '')

      if (localHostnames.has(hostname) || (apiOrigin && url.origin === apiOrigin)) {
        return `${url.pathname}${url.search}`
      }

      return rawUrl
    }

    return rawUrl
  } catch (e) {
    return rawUrl
  }
}
