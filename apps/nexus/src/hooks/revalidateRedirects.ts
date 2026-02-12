import type { CollectionAfterChangeHook } from 'payload'

export const revalidateRedirects: CollectionAfterChangeHook = ({ doc, req: { payload } }) => {
  payload.logger.info(`Revalidating redirects`)

  const revalidate = async () => {
    try {
      const res = await fetch(`${process.env.PAYLOAD_PUBLIC_SERVER_URL}/api/revalidate?tag=redirects`)
      if (res.ok) {
        payload.logger.info(`Revalidated redirects`)
      } else {
        payload.logger.error(`Error revalidating redirects: ${res.statusText}`)
      }
    } catch (err: unknown) {
      payload.logger.error(`Error revalidating redirects: ${err}`)
    }
  }

  revalidate()

  return doc
}