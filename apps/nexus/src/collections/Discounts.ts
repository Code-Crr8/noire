import type { CollectionConfig, PayloadRequest, Where } from 'payload'
import type { User as _User, Discount } from '../payload-types'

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
      validate: (value: any, { siblingData }: any) => {
        if (typeof value === 'number') {
          if (siblingData?.type === 'percentage' && (value < 0 || value > 100)) {
            return 'Percentage value must be between 0 and 100.';
          }
          if (value < 0) {
            return 'Value must be a positive number.';
          }
        }
        return true;
      },
    },
    {
      name: 'minOrderTotal',
      type: 'number',
      validate: (value: any) => {
        if (typeof value === 'number' && value < 0) {
          return 'Minimum order total must be a positive number.';
        }
        return true;
      },
    },
    {
      name: 'startDate',
      type: 'date',
    },
    {
      name: 'endDate',
      type: 'date',
      validate: (value: any, { siblingData }: any) => {
        if (typeof value === 'string' && siblingData?.startDate && new Date(value) < new Date(siblingData.startDate)) {
          return 'End date must be after start date.';
        }
        return true;
      },
    },
    {
      name: 'usageLimit',
      type: 'number',
      validate: (value: any) => {
        if (typeof value === 'number' && value < 0) {
          return 'Usage limit must be a positive number.';
        }
        return true;
      },
    },
    {
      name: 'appliesTo',
      type: 'relationship',
      relationTo: ['products', 'categories'],
      hasMany: true,
    },
  ],
}