import type { CollectionBeforeChangeHook, CollectionConfig, Access, Where } from 'payload'
import { getPayload } from 'payload'
import configPromise from '@payload-config'

import { Archive } from '../../blocks/ArchiveBlock/config'
import { CallToAction } from '../../blocks/CallToAction/config'
import { Content } from '../../blocks/Content/config'
import { FormBlock } from '../../blocks/Form/config'
import { MediaBlock } from '../../blocks/MediaBlock/config'

import { slugField } from '@/fields/slug'
import { populatePublishedAt } from '../../hooks/populatePublishedAt'
import { generatePreviewPath } from '../../utilities/generatePreviewPath'
import { revalidateDelete, revalidatePage } from './hooks/revalidatePage'

// Import new blocks
import { SectionBlock } from '../../blocks/SectionBlock/config'
import { HeroBlock } from '../../blocks/HeroBlock/config'
import { ImageBlock } from '../../blocks/ImageBlock/config'
import { FeaturedProductsBlock } from '../../blocks/FeaturedProductsBlock/config'
import { ProductCategoriesBlock } from '../../blocks/ProductCategoriesBlock/config'
import { CTABlock } from '../../blocks/CTABlock/config'
import { SpacerBlock } from '../../blocks/SpacerBlock/config'
import { NavigationBlock } from '../../blocks/NavigationBlock/config'
import { ProductGrid } from '../../blocks/ProductGridBlock'
import { BreadCrumbBlock } from '../../blocks/BreadCrumbBlock/config'
import { CategoryPillsBlock } from '../../blocks/CategoryPillsBlock/config'
import { FooterBlock } from '../../blocks/FooterBlock/config'
import {
  MetaDescriptionField,
  MetaImageField,
  MetaTitleField,
  OverviewField,
  PreviewField,
} from '@payloadcms/plugin-seo/fields'

const companyAndPublished: Access = async ({ req }) => {
  const { user } = req

  if (user) {
    if (user.role === 'admin') {
      return true
    }

    const userCompanyIds = Array.isArray(user.company) ? user.company.map(c => (typeof c === 'object' ? c.id : c)) : []

    if (userCompanyIds.length > 0) {
      return {
        company: {
          in: userCompanyIds,
        },
      } as Where
    }
    
    return false

  } else {
    const payload = await getPayload({ config: configPromise })
    const host = req.headers.get('host') || req.headers.get('x-forwarded-host')
    const apiKey = req.headers.get('API_KEY')

    if (host && apiKey) {
        const companies = await payload.find({
          collection: 'companies',
          where: {
            domain: {
              equals: host,
            },
            apiKey: {
              equals: apiKey,
            },
          },
          limit: 1,
          pagination: false,
        })

        const company = companies.docs[0]

        if (company) {
          return {
            company: {
              equals: company.id,
            },
            _status: {
              equals: 'published',
            },
          }
        }
    }
    
    return false
  }
}

const companyScopedAccess: Access = ({ req }) => {
  if (req.user?.role === 'admin') {
    return true
  }

  const userCompanyIds = Array.isArray(req.user?.company)
    ? req.user.company.map(company => (typeof company === 'object' ? company.id : company))
    : []

  if (userCompanyIds.length === 0) {
    return false
  }

  return {
    company: {
      in: userCompanyIds,
    },
  }
}

const assignPageCompany: CollectionBeforeChangeHook = async ({ data, req, operation }) => {
  if (operation === 'create' && req.user && req.user.role !== 'admin' && !data.company) {
    const company = Array.isArray(req.user.company) ? req.user.company[0] : req.user.company
    const companyId = typeof company === 'object' && company !== null ? company.id : company

    if (companyId) {
      data.company = companyId
    }
  }

  return data
}

export const Pages: CollectionConfig<'pages'> = {
  slug: 'pages',
  access: {
    create: companyScopedAccess,
    delete: companyScopedAccess,
    read: companyAndPublished,
    update: companyScopedAccess,
  },
  defaultPopulate: {
    title: true,
    slug: true,
    company: true,
  },
  admin: {
    defaultColumns: ['title', 'slug', 'company', 'updatedAt'],
    livePreview: {
      url: ({ data, req }) => {
        const path = generatePreviewPath({
          slug: typeof data?.slug === 'string' ? data.slug : '',
          collection: 'pages',
          req,
        })
        return path
      },
    },
    preview: (data, { req }) =>
      generatePreviewPath({
        slug: typeof data?.slug === 'string' ? data.slug : '',
        collection: 'pages',
        req,
      }),
    useAsTitle: 'title',
    group: 'Site Content', // Added group
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      required: true,
      localized: true,
      admin: {
        description: 'The page title (e.g., "Homepage", "About Us")',
      },
    },
  
    {
      name: 'company',
      type: 'relationship',
      relationTo: 'companies',
      hasMany: false,
      required: true,
      index: true, // Added index
      admin: {
        description: 'The company this page belongs to',
        position: 'sidebar',
      },
    },
    {
      type: 'tabs',
      tabs: [
        {
          fields: [
            {
              name: 'layout',
              type: 'blocks',
              blocks: [
                SectionBlock,
                HeroBlock,
                Content,
                ImageBlock,
                FeaturedProductsBlock,
                ProductCategoriesBlock,
                CTABlock,
                SpacerBlock,
                NavigationBlock,
                CallToAction,
                MediaBlock,
                Archive,
                FormBlock,
                ProductGrid,
                BreadCrumbBlock,
                CategoryPillsBlock,
                FooterBlock,
              ],
              required: true,
              localized: true,
              admin: {
                initCollapsed: true,
                description: 'Page builder - add sections and content blocks to build your page',
              },
            },
          ],
          label: 'Content',
        },
        {
          name: 'meta',
          label: 'SEO',
          fields: [
            OverviewField({
              titlePath: 'meta.title',
              descriptionPath: 'meta.description',
              imagePath: 'meta.image',
            }),
            MetaTitleField({
              hasGenerateFn: true,
            }),
            MetaImageField({
              relationTo: 'media',
            }),
            MetaDescriptionField({}),
            PreviewField({
              hasGenerateFn: true,
              titlePath: 'meta.title',
              descriptionPath: 'meta.description',
            }),
          ],
        },
      ],
    },
    {
      name: 'publishedAt',
      type: 'date',
      admin: {
        position: 'sidebar',
      },
    },
    ...slugField(),
  ],
  hooks: {
    afterChange: [revalidatePage],
    beforeChange: [assignPageCompany, populatePublishedAt],
    afterDelete: [revalidateDelete],
  },
  versions: {
    drafts: {
      autosave: {
        interval: 100,
      },
      schedulePublish: true,
    },
    maxPerDoc: 50,
  },
}