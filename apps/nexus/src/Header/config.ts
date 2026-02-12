import type { CollectionConfig } from 'payload'

import { link } from '../fields/link'
import { revalidateHeader } from './hooks/revalidateHeader'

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

export const Header: CollectionConfig = {
  slug: 'headers', // Changed slug to plural to reflect it's a collection
  admin: {
    useAsTitle: 'company',
    description: 'Each header is uniquely associated with a company.',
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
        return true // Admins see all headers
      }

      if (user.role === 'companyModerator' || user.role === 'user') {
        const companyIds = normalizeCompanyIds(user.company)
        if (companyIds.length > 0) {
          return {
            company: {
              in: companyIds,
            },
          }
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
      name: 'logo',
      type: 'relationship',
      relationTo: 'media',
      label: 'Logo',
    },
    {
      name: 'navItems',
      type: 'blocks',
      blocks: [
        {
          slug: 'link',
          labels: {
            singular: 'Link',
            plural: 'Links',
          },
          fields: [
            link({
              appearances: false,
            }),
          ],
        },
        {
          slug: 'cartIcon',
          labels: {
            singular: 'Cart Icon',
            plural: 'Cart Icons',
          },
          fields: [
            {
              name: 'label',
              label: 'Label',
              type: 'text',
              required: true,
            },
            {
              name: 'href',
              label: 'URL to Cart Page',
              type: 'text',
              required: true,
            },
          ],
        },
        {
          slug: 'loginButton',
          labels: {
            singular: 'Login Button',
            plural: 'Login Buttons',
          },
          fields: [
            {
              name: 'label',
              label: 'Button Label',
              type: 'text',
              required: true,
            },
            {
              name: 'href',
              label: 'URL to Login Page',
              type: 'text',
              required: true,
            },
          ],
        },
      ],
      maxRows: 8,
      admin: {
        initCollapsed: true,
      },
    },
  ],
  hooks: {
    afterChange: [revalidateHeader],
  },
}