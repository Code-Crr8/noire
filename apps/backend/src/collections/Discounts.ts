import type { CollectionConfig, PayloadRequest, Where } from 'payload'
import type { User } from '../payload-types'

// Helper function for company-specific access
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

export const Discounts: CollectionConfig = {
  slug: 'discounts',
  admin: {
    group: 'Store Management',
  },
  access: {
    read: () => true, // Public: Anyone can read discount information
    create: ({ req }: { req: PayloadRequest }): boolean | Where => {
      if (req.user?.role === 'admin') {
        return true
      }
      if (req.user?.role === 'companyModerator') {
        const companyIds = normalizeCompanyIds(req.user.company)
        if (companyIds.length === 0) {
          return false
        }
        return {
          company: {
            in: companyIds,
          },
        }
      }
      return false
    },
    update: ({ req }: { req: PayloadRequest }): boolean | Where => {
      if (req.user?.role === 'admin') {
        return true
      }
      if (req.user?.role === 'companyModerator') {
        const companyIds = normalizeCompanyIds(req.user.company)
        if (companyIds.length === 0) {
          return false
        }
        return {
          company: {
            in: companyIds,
          },
        }
      }
      return false
    },
    delete: ({ req }: { req: PayloadRequest }): boolean | Where => {
      if (req.user?.role === 'admin') {
        return true
      }
      if (req.user?.role === 'companyModerator') {
        const companyIds = normalizeCompanyIds(req.user.company)
        if (companyIds.length === 0) {
          return false
        }
        return {
          company: {
            in: companyIds,
          },
        }
      }
      return false
    },
  },
  fields: [
    {
      name: 'company',
      type: 'relationship',
      relationTo: 'companies',
      required: true,
      index: true, // Added index
    },
    {
      name: 'code',
      type: 'text',
      unique: true,
      required: true,
    },
    {
      name: 'type',
      type: 'select',
      options: ['percentage', 'fixed', 'freeShipping'],
      required: true,
    },
    {
      name: 'value',
      type: 'number',
      required: true,
    },
    {
      name: 'minOrderTotal',
      type: 'number',
    },
    {
      name: 'startDate',
      type: 'date',
    },
    {
      name: 'endDate',
      type: 'date',
    },
    {
      name: 'usageLimit',
      type: 'number',
    },
    {
      name: 'appliesTo',
      type: 'relationship',
      relationTo: ['products', 'categories'],
      hasMany: true,
    },
  ],
}
