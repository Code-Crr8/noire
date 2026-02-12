import type { CollectionConfig } from 'payload'

import { link } from '@/fields/link'
import { revalidateFooter } from './hooks/revalidateFooter'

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

export const Footer: CollectionConfig = {
  slug: 'footers', // Changed slug to plural
  admin: {
    useAsTitle: 'company',
    description: 'Each footer is uniquely associated with a company.',
    group: 'Site Content', // Added group
  },
  access: {
    // Only admins can create, update or delete
    create: ({ req }) => req.user?.role === 'admin',
    update: ({ req }) => req.user?.role === 'admin',
    delete: ({ req }) => req.user?.role === 'admin',
    read: ({ req }) => {
      const { user } = req
      if (!user) return false

      if (user.role === 'admin') {
        return true // Admins see all footers
      }

      // Other roles can only see the footer of their own company
      const companyIds = normalizeCompanyIds(user.company)
      if (companyIds.length > 0) {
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
      unique: true, // Enforce one-to-one relationship
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'navItems',
      type: 'array',
      fields: [
        link({
          appearances: false,
        }),
      ],
      maxRows: 6,
      admin: {
        initCollapsed: true,
        components: {
          RowLabel: '@/Footer/RowLabel#RowLabel',
        },
      },
    },
  ],
  hooks: {
    afterChange: [revalidateFooter],
  },
}
