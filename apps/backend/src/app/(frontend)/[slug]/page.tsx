

import type { Metadata } from 'next'
import { headers } from 'next/headers'

import { PayloadRedirects } from '@/components/PayloadRedirects'
import configPromise from '@payload-config'
import { getPayload, type RequiredDataFromCollectionSlug } from 'payload'
import { draftMode } from 'next/headers'
import React, { cache } from 'react'
import { homeStatic } from '@/endpoints/seed/home-static'

import { RenderBlocks } from '@/blocks/RenderBlocks'

import { generateMeta } from '@/utilities/generateMeta'
import PageClient from './page.client'
import { LivePreviewListener } from '@/components/LivePreviewListener'

export async function generateStaticParams() {
  const payload = await getPayload({ config: configPromise })
  const pages = await payload.find({
    collection: 'pages',
    draft: false,
    limit: 1000,
    overrideAccess: false,
    pagination: false,
    select: {
      slug: true,
    },
  })

  const params = pages.docs
    ?.filter((doc) => {
      return doc.slug !== 'home' && doc.slug !== 'sw.js'
    })
    .map(({ slug }) => {
      return { slug: String(slug) }
    })

  return params
}







type Args = {
  params: Promise<{
    slug?: string
  }>
}

export default async function Page({ params: paramsPromise }: Args) {
  const draft = false // Temporarily disable draft mode
  const { slug = 'home' } = await paramsPromise
  const url = '/' + slug

  const heads = await headers()
  const host = heads.get('host')

  const payload = await getPayload({ config: configPromise })

  const companies = await payload.find({
    collection: 'companies',
    where: {
      domain: {
        equals: host,
      },
    },
    limit: 1,
    pagination: false,
  })

  const company = companies.docs[0]

  let page: RequiredDataFromCollectionSlug<'pages'> | null

  page = await queryPageBySlug({
    slug,
    companyId: company?.id,
  })

  // Remove this code once your website is seeded
  if (!page && slug === 'home') {
    if (company) {
      page = homeStatic({ company })
    }
  }

  if (!page) {
    return <PayloadRedirects url={url} />
  }

  const { layout } = page

  return (
    <article className="pt-16 pb-24">
      <PageClient />
      {/* Allows redirects for valid pages too */}
      <PayloadRedirects disableNotFound url={url} />

      {draft && <LivePreviewListener />}

      <RenderBlocks blocks={layout} />
    </article>
  )
}

export async function generateMetadata({ params: paramsPromise }: Args): Promise<Metadata> {
  const { slug = 'home' } = await paramsPromise

  const heads = await headers()
  const host = heads.get('host')

  const payload = await getPayload({ config: configPromise })

  const companies = await payload.find({
    collection: 'companies',
    where: {
      domain: {
        equals: host,
      },
    },
    limit: 1,
    pagination: false,
  })

  const company = companies.docs[0]

  const page = await queryPageBySlug({
    slug,
    companyId: company?.id,
  })

  return generateMeta({ doc: page })
}

const queryPageBySlug = cache(async ({ slug, companyId }: { slug: string, companyId: string | number }) => {
  const { isEnabled: draft } = await draftMode()

  const payload = await getPayload({ config: configPromise })

  console.log('Querying page with slug:', slug, 'and companyId:', companyId);

  const result = await payload.find({
    collection: 'pages',
    draft,
    limit: 1,
    pagination: false,
    overrideAccess: draft,
    where: {
      and: [
        {
          slug: {
            equals: slug,
          },
        },
        {
          company: {
            equals: companyId,
          },
        },
      ]
    },
  })

  return result.docs?.[0] || null
})


