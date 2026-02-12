import type { CollectionAfterChangeHook, CollectionAfterDeleteHook } from 'payload'
import type { Page } from '../../../payload-types'

const revalidate = async (path: string, tag: string) => {
  try {
    const res = await fetch(`${process.env.PAYLOAD_PUBLIC_SERVER_URL}/api/revalidate?path=${path}&tag=${tag}`)
    if (!res.ok) {
      console.error(`Error revalidating path ${path} and tag ${tag}: ${res.statusText}`)
    }
  } catch (err: unknown) {
    console.error(`Error revalidating path ${path} and tag ${tag}: ${err}`)
  }
}

export const revalidatePage: CollectionAfterChangeHook<Page> = ({
  doc,
  previousDoc,
  req: { payload, context },
}) => {
  if (!context.disableRevalidate) {
    if (doc._status === 'published') {
      const path = doc.slug === 'home' ? '/' : `/${doc.slug}`
      payload.logger.info(`Revalidating page at path: ${path}`)
      revalidate(path, 'pages-sitemap')
    }

    if (previousDoc?._status === 'published' && doc._status !== 'published') {
      const oldPath = previousDoc.slug === 'home' ? '/' : `/${previousDoc.slug}`
      payload.logger.info(`Revalidating old page at path: ${oldPath}`)
      revalidate(oldPath, 'pages-sitemap')
    }
  }
  return doc
}

export const revalidateDelete: CollectionAfterDeleteHook<Page> = ({ doc, req: { context } }) => {
  if (!context.disableRevalidate) {
    const path = doc?.slug === 'home' ? '/' : `/${doc?.slug}`
    revalidate(path, 'pages-sitemap')
  }

  return doc
}