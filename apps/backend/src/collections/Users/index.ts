import type { Access, CollectionConfig, Where } from 'payload'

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
    read: ({ req }): boolean | Where => {
      // If no user is authenticated, deny access
      if (!req.user) return false;

      // If admin, allow all
      if (req.user.role === 'admin') return true

      // If company moderator, allow users from their company
      if (req.user.role === 'companyModerator') {
        const userCompanyIds = normalizeCompanyIds(req.user.company)
        if (userCompanyIds.length > 0) {
          return {
            company: {
              in: userCompanyIds,
            },
          }
        }
        return false // If no company IDs, deny access
      }

      // If normal user, only allow their own user
      return {
        id: {
          equals: req.user.id,
        },
      }
    },
    update: authenticated,
  },
  admin: {
    defaultColumns: ['name', 'email'],
    useAsTitle: 'name',
    group: 'System Administration',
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
      index: true, // Added index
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
          label: 'Klant',
          value: 'customer',
        },
        {
          label: 'Manager',
          value: 'companyModerator',
        },
        {
          label: 'Shop bediende',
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
