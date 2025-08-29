import type { CollectionAfterChangeHook } from 'payload'

export const revalidateFooter: CollectionAfterChangeHook = ({ doc, req: { payload, context } }) => {
  if (!context.disableRevalidate) {
    payload.logger.info(`Revalidating footer`)

    const revalidate = async () => {
      try {
        const res = await fetch(`${process.env.PAYLOAD_PUBLIC_SERVER_URL}/api/revalidate?tag=global_footer`)
        if (res.ok) {
          payload.logger.info(`Revalidated footer`)
        } else {
          payload.logger.error(`Error revalidating footer: ${res.statusText}`)
        }
      } catch (err: unknown) {
        payload.logger.error(`Error revalidating footer: ${err}`)
      }
    }

    revalidate()
  }

  return doc
}