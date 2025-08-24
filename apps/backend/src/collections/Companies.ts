import type { CollectionConfig } from 'payload'

import { authenticated as _authenticated } from '../access/authenticated'

/**
 * Normalizes the `company` field from the user object into an array of valid numeric IDs.
 * This function handles cases where the input is a single value or an array,
 * and extracts the 'id' property if the input contains objects.
 * It ensures that the output is always an array of numbers.
 * @param input - The value to normalize, which can be a single ID, an object with an ID, or an array of these.
 * @returns An array of numeric company IDs.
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

const hexColorValidator = (value: string) => {
  if (!value) {
    return true; // Allow empty value
  }
  // Regular expression for hex color validation
  const hexColorRegex = /^#(?:[0-9a-fA-F]{3}){1,2}$/;
  if (!hexColorRegex.test(value)) {
    return 'Invalid hex color format. Please use #RRGGBB or #RGB format.';
  }
  return true;
}

export const Companies: CollectionConfig = {
  slug: 'companies',
  labels: {
    singular: 'Company',
    plural: 'Companies',
  },
  access: {
    // Only admins can create, update, or delete companies.
    create: ({ req }) => req.user?.role === 'admin',
    update: ({ req }) => req.user?.role === 'admin',
    delete: ({ req }) => req.user?.role === 'admin',
    // Read access is more complex:
    read: ({ req }) => {
      const { user } = req

      // Deny access if no user is logged in.
      if (!user) {
        return false
      }

      // Admins can see all companies.
      if (user.role === 'admin') {
        return true
      }

      // Company moderators can only see the companies they are associated with.
      if (user.role === 'companyModerator') {
        const companyIds = normalizeCompanyIds(user.company)

        // If the moderator is not associated with any company, they see nothing.
        if (companyIds.length === 0) {
          return false
        }

        // Return a query constraint to filter companies by their ID.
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
    // Hide this collection from the admin panel for regular users.
    hidden: ({ user }) => user?.role === 'user',
    group: 'System Administration', // Group this collection under 'System Administration' in the admin panel.
  },

  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
      unique: true,
      label: 'Company Name',
    },
    {
      name: 'logo',
      type: 'relationship',
      relationTo: 'media',
      hasMany: false,
      label: 'Company Logo',
    },
    {
      name: 'stripeCustomerId',
      type: 'text',
      unique: true,
      index: true,
      label: 'Stripe Customer ID',
      admin: {
        description: 'The ID of the customer in Stripe.',
      },
    },
    {
      name: 'stripeSubscriptionId',
      type: 'text',
      unique: true,
      index: true,
      label: 'Stripe Subscription ID',
      admin: {
        description: 'The ID of the subscription in Stripe.',
      },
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
      label: 'Subscription Status',
    },
    {
      name: 'domain',
      type: 'text',
      unique: true,
      index: true, // Index this field for faster queries.
      validate: (value: any) => {
        if (!value) {
          return true; // Allow empty value
        }
        // Regular expression for domain validation
        const domainRegex = /^(?!-)[A-Za-z0-9-]+([\-\.] {1}[a-z0-9]+)*\.[A-Za-z]{2,6}$/;
        if (!domainRegex.test(value)) {
          return 'Invalid domain format.';
        }
        return true;
      },
      label: 'Domain',
      admin: {
        description: 'The custom domain for the company. This is used for multi-tenancy.',
      },
    },
    // The following fields are for custom branding of the company's instance.
    {
      name: 'font',
      type: 'text',
    },
    {
      name: 'primaryColor',
      type: 'text',
      validate: (value: any) => {
        if (typeof value === 'string' && value.length > 0) {
          return /^#(?:[0-9a-fA-F]{3}){1,2}$/.test(value) || 'Invalid hex color format. Please use #RRGGBB or #RGB format.';
        }
        return true;
      },
    },
    {
      name: 'onPrimaryColor',
      type: 'text',
      validate: (value: any) => {
        if (typeof value === 'string' && value.length > 0) {
          return /^#(?:[0-9a-fA-F]{3}){1,2}$/.test(value) || 'Invalid hex color format. Please use #RRGGBB or #RGB format.';
        }
        return true;
      },
    },
    {
      name: 'secondaryColor',
      type: 'text',
      validate: (value: any) => {
        if (typeof value === 'string' && value.length > 0) {
          return /^#(?:[0-9a-fA-F]{3}){1,2}$/.test(value) || 'Invalid hex color format. Please use #RRGGBB or #RGB format.';
        }
        return true;
      },
    },
    {
      name: 'onSecondaryColor',
      type: 'text',
      validate: (value: any) => {
        if (typeof value === 'string' && value.length > 0) {
          return /^#(?:[0-9a-fA-F]{3}){1,2}$/.test(value) || 'Invalid hex color format. Please use #RRGGBB or #RGB format.';
        }
        return true;
      },
    },
    {
      name: 'accentColor',
      type: 'text',
      validate: (value: any) => {
        if (typeof value === 'string' && value.length > 0) {
          return /^#(?:[0-9a-fA-F]{3}){1,2}$/.test(value) || 'Invalid hex color format. Please use #RRGGBB or #RGB format.';
        }
        return true;
      },
    },
    {
      name: 'onAccentColor',
      type: 'text',
      validate: (value: any) => {
        if (typeof value === 'string' && value.length > 0) {
          return /^#(?:[0-9a-fA-F]{3}){1,2}$/.test(value) || 'Invalid hex color format. Please use #RRGGBB or #RGB format.';
        }
        return true;
      },
    },
    {
      name: 'tertiaryColor',
      type: 'text',
      validate: (value: any) => {
        if (typeof value === 'string' && value.length > 0) {
          return /^#(?:[0-9a-fA-F]{3}){1,2}$/.test(value) || 'Invalid hex color format. Please use #RRGGBB or #RGB format.';
        }
        return true;
      },
    },
    {
      name: 'onTertiaryColor',
      type: 'text',
      validate: (value: any) => {
        if (typeof value === 'string' && value.length > 0) {
          return /^#(?:[0-9a-fA-F]{3}){1,2}$/.test(value) || 'Invalid hex color format. Please use #RRGGBB or #RGB format.';
        }
        return true;
      },
    },
    {
      name: 'backgroundColor',
      type: 'text',
      validate: (value: any) => {
        if (typeof value === 'string' && value.length > 0) {
          return /^#(?:[0-9a-fA-F]{3}){1,2}$/.test(value) || 'Invalid hex color format. Please use #RRGGBB or #RGB format.';
        }
        return true;
      },
    },
    {
      name: 'textColor',
      type: 'text',
      validate: (value: any) => {
        if (typeof value === 'string' && value.length > 0) {
          return /^#(?:[0-9a-fA-F]{3}){1,2}$/.test(value) || 'Invalid hex color format. Please use #RRGGBB or #RGB format.';
        }
        return true;
      },
    },
    {
      name: 'apiKey',
      type: 'text',
      unique: true,
      access: {
        // Only admins can read the API key.
        read: ({ req }) => req.user?.role === 'admin',
      },
      admin: {
        hidden: true, // Hide the API key from the admin panel by default.
        components: {
          // Use a custom component to generate the API key.
          Field: '@/admin/components/GenerateApiKeyButton#default',
        },
      },
    },
  ],
}