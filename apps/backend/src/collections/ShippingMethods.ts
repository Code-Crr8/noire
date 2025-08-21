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

export const ShippingMethods: CollectionConfig = {
  slug: 'shippingMethods',
  admin: {
    group: 'Store Management',
  },
  access: {
    read: () => true, // Public: Anyone can read shipping methods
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
      name: 'name',
      type: 'text',
      required: true,
    },
    {
      name: 'price',
      type: 'number',
      required: true,
    },
    {
      name: 'estimatedDelivery',
      type: 'text',
    },
    {
      name: 'isDefault',
      type: 'checkbox',
      defaultValue: false,
    },
  ],
}
