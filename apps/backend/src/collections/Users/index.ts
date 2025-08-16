import type { CollectionConfig } from 'payload'

import { authenticated } from '../../access/authenticated'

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

export const Users: CollectionConfig = {
  slug: 'users',
  access: {
    // Any authenticated user can access the admin panel
    admin: authenticated,
    create: authenticated,
    delete: authenticated,
    read: ({ req }) => {
      const { user } = req

      if (!user) {
        return false
      }

      // Admins can see all users
      if (user.role === 'admin') {
        return true
      }

      // Company moderators can see users from their own company
      if (user.role === 'companyModerator') {
        const companyIds = normalizeCompanyIds(user.company)

        // If the moderator has no companies, they can only see themselves as a fallback.
        if (companyIds.length === 0) {
          return {
            id: {
              equals: user.id,
            },
          }
        }

        return {
          company: {
            in: companyIds,
          },
        }
      }

      // Normal users can only see their own profile
      return {
        id: {
          equals: user.id,
        },
      }
    },
    update: authenticated,
  },
  admin: {
    defaultColumns: ['name', 'email'],
    useAsTitle: 'name',
  },
  auth: true,
  fields: [
    {
      name: 'name',
      type: 'text',
    },
    {
      name: 'company',
      type: 'relationship',
      relationTo: 'companies',
      hasMany: true,
      access: {
        // Only admins can create or update this field
        create: ({ req }) => req.user?.role === 'admin',
        update: ({ req }) => req.user?.role === 'admin',
      },
    },
    {
      name: 'role',
      type: 'select',
      defaultValue: 'user',
      options: [
        {
          label: 'Admin',
          value: 'admin',
        },
        {
          label: 'Company Moderator',
          value: 'companyModerator',
        },
        {
          label: 'User',
          value: 'user',
        },
      ],
      access: {
        // Any authenticated user can read the role.
        read: authenticated,
        // Only admins can create or update the role. This is the security gate.
        create: ({ req }) => req.user?.role === 'admin',
        update: ({ req }) => req.user?.role === 'admin',
      },
      // We remove the `admin.readOnly` function as it causes a crash with Next.js/RSC.
      // The `access.update` control above provides the necessary security.
    },
  ],
  timestamps: true,
}
