import type { Metadata } from 'next'
import { headers } from 'next/headers'

import { PayloadRedirects } from '@/components/PayloadRedirects'
import PageClient from './page.client'
import { RenderBlocks } from '@/blocks/RenderBlocks' // Import RenderBlocks
import { generateMeta } from '@/utilities/generateMeta' // Import generateMeta

async function getPageData(slug: string) {
  const heads = await headers() // Await headers()
  const host = heads.get('host')
  const url = `http://${host}/api/pagedata/${slug}`
  
  try {
    const req = await fetch(url)
    const json = await req.json()
    return json
  } catch (error) {
    console.error(error)
    return null
  }
}

type Args = {
  params: Promise<{ // params is a Promise
    slug?: string
  }>
}

export default async function Page({ params: paramsPromise }: Args) { // Await params
  const { slug = 'home' } = await paramsPromise // Await params
  const pageData = await getPageData(slug)

  console.log('pageData:', pageData); // Log pageData

  if (!pageData || pageData.error || !pageData.layout) { // Check for pageData.error and layout existence
    return <PayloadRedirects url={`/${slug}`} />
  }

  const { layout, lazyLoadSectionsUrl } = pageData

  return (
    <article className="pt-16 pb-24">
      <RenderBlocks blocks={layout.slice(0, 1)} /> {/* Render initial layout directly */}
      <PageClient initialSections={layout.slice(1)} lazyLoadSectionsUrl={lazyLoadSectionsUrl} /> {/* Pass raw sections */}
    </article>
  )
}

export async function generateMetadata({ params: paramsPromise }: Args): Promise<Metadata> { // Await params
  const { slug = 'home' } = await paramsPromise // Await params
  const pageData = await getPageData(slug)
  
  return generateMeta({ doc: pageData?.page })
}