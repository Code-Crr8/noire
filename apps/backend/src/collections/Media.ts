import type { CollectionConfig } from 'payload'

import {
  FixedToolbarFeature,
  InlineToolbarFeature,
  lexicalEditor,
} from '@payloadcms/richtext-lexical'
import path from 'path'
import { fileURLToPath } from 'url'

import { authenticated } from '../access/authenticated'
import { generateMediaPlaceholders } from '../hooks/generateMediaPlaceholders'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

/**
 * Normalizes the `company` field from the user object into an array of valid numeric IDs.
 */
function normalizeCompanyIds(input: unknown): number[] {
  const arr = Array.isArray(input) ? input : [input]

  return arr
    .map(item => {
      if (!item) return null // null or undefined
      if (typeof item === 'object' && 'id' in item) {
        return Number((item as { id: unknown }).id)
      }
      return Number(item)
    })
    .filter((id): id is number => Number.isFinite(id)) // Keep only finite numbers
}

export const Media: CollectionConfig = {
  slug: 'media',
  access: {
    create: ({ req }) => {
      return req.user?.role === 'admin' || req.user?.role === 'companyModerator'
    },
    delete: ({ req }) => {
      if (req.user?.role === 'admin') {
        return true
      }

      const companyIds = normalizeCompanyIds(req.user?.company)
      if (companyIds.length === 0) {
        return false
      }

      return {
        company: {
          in: companyIds,
        },
      }
    },
    read: ({ req }) => {
      // Admins can see all media
      if (req.user?.role === 'admin') {
        return true
      }

      const companyIds = normalizeCompanyIds(req.user?.company)

      if (companyIds.length === 0) {
        return false
      }

      // Users and company moderators can only see media from their own company
      return {
        company: {
          in: companyIds,
        },
      }
    },
    update: ({ req }) => {
      // Admins can update all media
      if (req.user?.role === 'admin') {
        return true
      }

      const companyIds = normalizeCompanyIds(req.user?.company)

      if (companyIds.length === 0) {
        return false
      }

      // Company moderators can update media from their own company
      return {
        company: {
          in: companyIds,
        },
      }
    },
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
    },
    {
      name: 'caption',
      type: 'richText',
      editor: lexicalEditor({
        features: ({ rootFeatures }) => {
          return [...rootFeatures, FixedToolbarFeature(), InlineToolbarFeature()]
        },
      }),
    },
    {
      name: 'lqip',
      type: 'textarea',
      admin: {
        readOnly: true,
      },
    },
    {
      name: 'company',
      type: 'relationship',
      relationTo: 'companies',
      hasMany: true,
      admin: {
        condition: (_, { user }) => user?.role === 'admin', // Only visible to admins
      },
    },
  ],
  upload: {
    staticDir: path.resolve(dirname, '../../public/media'),
    adminThumbnail: 'thumbnail',
    focalPoint: true,
    imageSizes: [
      { name: 'thumbnail', width: 300 },
      { name: 'square', width: 500, height: 500 },
      { name: 'small', width: 600 },
      { name: 'medium', width: 900 },
      { name: 'large', width: 1400 },
      { name: 'xlarge', width: 1920 },
      { name: 'og', width: 1200, height: 630, crop: 'center' },
    ],
  },
  hooks: {
    beforeChange: [
      generateMediaPlaceholders,
      ({ req, data, operation }) => {
        // Automatically assign the user's company to the media if they are a regular user and it's a new document
        if (req.user && req.user.role === 'user' && operation === 'create') {
          data.company = req.user.company
        }
        return data
      },
    ],
  },
}
