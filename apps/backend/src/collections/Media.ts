import type { CollectionConfig, PayloadRequest as _PayloadRequest, Where as _Where } from 'payload'

import path from 'path'
import { fileURLToPath } from 'url'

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
  admin: {
    group: 'Site Content',
  },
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
    read: () => true, // All can read
    update: ({ req }) => {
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
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
      required: true,
    },
    {
      name: 'hashblur',
      type: 'text',
      admin: {
        readOnly: true,
      },
    },
    {
      name: 'thumbhash',
      type: 'text',
      admin: {
        readOnly: true,
      },
    },
    {
      name: 'company',
      type: 'relationship',
      relationTo: 'companies',
      hasMany: true,
    },
  ],
  upload: {
    staticDir: path.resolve(dirname, '../../public/media'),
    adminThumbnail: 'thumbnail',
    focalPoint: true,
    imageSizes: [
      { name: 'thumbnail', width: 300, formatOptions: { format: 'webp', options: { quality: 80 } } },
      { name: 'thumbnail_avif', width: 300, formatOptions: { format: 'avif', options: { quality: 50 } } },
      { name: 'square', width: 500, height: 500, formatOptions: { format: 'webp', options: { quality: 80 } } },
      { name: 'square_avif', width: 500, height: 500, formatOptions: { format: 'avif', options: { quality: 80 } } },
      { name: 'small', width: 600, formatOptions: { format: 'webp', options: { quality: 80 } } },
      { name: 'small_avif', width: 600, formatOptions: { format: 'avif', options: { quality: 80 } } },
      { name: 'medium', width: 900, formatOptions: { format: 'webp', options: { quality: 80 } } },
      { name: 'medium_avif', width: 900, formatOptions: { format: 'avif', options: { quality: 80 } } },
      { name: 'large', width: 1400, formatOptions: { format: 'webp', options: { quality: 80 } } },
      { name: 'large_avif', width: 1400, formatOptions: { format: 'avif', options: { quality: 80 } } },
      { name: 'xlarge', width: 1920, formatOptions: { format: 'webp', options: { quality: 80 } } },
      { name: 'xlarge_avif', width: 1920, formatOptions: { format: 'avif', options: { quality: 80 } } },
      { name: 'og', width: 1200, height: 630, crop: 'center', formatOptions: { format: 'webp', options: { quality: 80 } } },
      { name: 'og_avif', width: 1200, height: 630, crop: 'center', formatOptions: { format: 'avif', options: { quality: 80 } } },
    ],
  },
  hooks: {
    beforeChange: [
      generateMediaPlaceholders,
      ({ req, data, operation }) => {
        // Automatically assign the user's company to the media if they are a regular user and it's a new document
        if (req.user && (req.user.role === 'user' || req.user.role === 'companyModerator') && operation === 'create') {
          if (!data.company) {
            data.company = req.user.company
          }
        }
        return data
      },
    ],
  },
}
