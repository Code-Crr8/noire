import type { CollectionConfig } from 'payload'

import { authenticated } from '../access/authenticated'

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

export const Companies: CollectionConfig = {
  slug: 'companies',
  labels: {
    singular: 'Company',
    plural: 'Companies',
  },
  access: {
    // Only admins can create, update, or delete companies
    create: ({ req }) => req.user?.role === 'admin',
    update: ({ req }) => req.user?.role === 'admin',
    delete: ({ req }) => req.user?.role === 'admin',
    read: ({ req }) => {
      const { user } = req

      // Deny access if no user is logged in
      if (!user) {
        return false
      }

      // Admins can see all companies
      if (user.role === 'admin') {
        return true
      }

      // Company moderators can only see the companies they are part of
      if (user.role === 'companyModerator') {
        const companyIds = normalizeCompanyIds(user.company)

        // If the moderator is not associated with any company, they see nothing.
        if (companyIds.length === 0) {
          return false
        }

        return {
          id: {
            in: companyIds,
          },
        }
      }

      // Regular users should not see any companies.
      return false
    },
  },
  admin: {
    useAsTitle: 'name',
    description: 'Represents the SaaS tenants - the companies using the platform. It holds their branding and core SaaS subscription info.',
    // Hide this collection from the admin panel for regular users
    hidden: ({ user }) => user?.role === 'user',
    group: 'System Administration', // Added group
  },

  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
      unique: true,
    },
    {
      name: 'logo',
      type: 'relationship',
      relationTo: 'media',
      hasMany: false,
    },
    {
      name: 'stripeCustomerId',
      type: 'text',
      unique: true,
      index: true,
    },
    {
      name: 'stripeSubscriptionId',
      type: 'text',
      unique: true,
      index: true,
    },
    {
      name: 'subscriptionStatus',
      type: 'select',
      options: [
        'trialing',
        'active',
        'past_due',
        'cancelled',
      ],
    },
    {
      name: 'domain',
      type: 'text',
      unique: true,
      index: true, // Added index
    },
    {
      name: 'font',
      type: 'text',
    },
    {
      name: 'primaryColor',
      type: 'text',
    },
    {
      name: 'onPrimaryColor',
      type: 'text',
    },
    {
      name: 'secondaryColor',
      type: 'text',
    },
    {
      name: 'onSecondaryColor',
      type: 'text',
    },
    {
      name: 'accentColor',
      type: 'text',
    },
    {
      name: 'onAccentColor',
      type: 'text',
    },
    {
      name: 'tertiaryColor',
      type: 'text',
    },
    {
      name: 'onTertiaryColor',
      type: 'text',
    },
    {
      name: 'backgroundColor',
      type: 'text',
    },
    {
      name: 'textColor',
      type: 'text',
    },
    {
      name: 'apiKey',
      type: 'text',
      unique: true,
      access: {
        read: ({ req }) => req.user?.role === 'admin',
      },
      admin: {
        hidden: true,
        components: {
          Field: '@/admin/components/GenerateApiKeyButton#default',
        },
      },
    },
  ],
}