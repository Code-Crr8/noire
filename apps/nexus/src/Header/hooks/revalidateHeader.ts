import type { CollectionAfterChangeHook } from 'payload'

export const revalidateHeader: CollectionAfterChangeHook = ({ doc, req: { payload, context } }) => {
  if (!context.disableRevalidate) {
    payload.logger.info(`Revalidating header`)

    const revalidate = async () => {
      try {
        const res = await fetch(`${process.env.PAYLOAD_PUBLIC_SERVER_URL}/api/revalidate?tag=global_header`)
        if (res.ok) {
          payload.logger.info(`Revalidated header`)
        } else {
          payload.logger.error(`Error revalidating header: ${res.statusText}`)
        }
      } catch (err: unknown) {
        payload.logger.error(`Error revalidating header: ${err}`)
      }
    }

    revalidate()
  }

  return doc
}