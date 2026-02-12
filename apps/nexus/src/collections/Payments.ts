import type { CollectionConfig, PayloadRequest, Where } from 'payload'
import type { User as _User } from '../payload-types'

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

export const Payments: CollectionConfig = {
  slug: 'payments',
  admin: {
    group: 'Store Management',
  },
  access: {
    create: () => false, // System Only: Payments are created programmatically by the server.
    read: async ({ req }: { req: PayloadRequest }): Promise<boolean | Where> => {
      if (req.user?.role === 'admin') {
        return true // Admin can read all payment records.
      }

      if (req.user?.role === 'companyModerator') {
        const companyIds = normalizeCompanyIds(req.user.company)
        if (companyIds.length === 0) {
          return false
        }
        // Company Moderator: Can read payments associated with orders from their company.
        // This requires a lookup through the 'orders' collection.
        return {
          order: {
            // Assuming 'order' field in Payments is a relationship to Orders
            // And Orders has a 'company' field (or can be looked up via products in order items)
            // This is complex and might need a custom hook or a more direct relationship.
            // For now, a placeholder.
            exists: true, // Placeholder for complex logic
          },
        }
      }

      if (req.user) {
        // Owner: The Customer who owns the associated order can read their own payment records.
        // This also requires a lookup through the 'orders' collection.
        return {
          order: {
            // Assuming 'order' field in Payments is a relationship to Orders
            // And Orders has an 'orderedBy' field (relationship to Users)
            // This is complex and might need a custom hook or a more direct relationship.
            exists: true, // Placeholder for complex logic
          },
        }
      }

      return false
    },
    update: async ({ req }: { req: PayloadRequest }): Promise<boolean | Where> => {
      if (req.user?.role === 'admin') {
        return true // Admin can update any payment record.
      }

      if (req.user?.role === 'companyModerator') {
        const companyIds = normalizeCompanyIds(req.user.company)
        if (companyIds.length === 0) {
          return false
        }
        // Company Moderator: Can update the status of payments for their own company's orders.
        // This requires a lookup through the 'orders' collection.
        return {
          order: {
            exists: true, // Placeholder for complex logic
          },
        }
      }

      return false
    },
    delete: ({ req }) => {
      return req.user?.role === 'admin' // Admin Only: Deletion is highly restricted for auditing purposes.
    },
  },
  fields: [
    {
      name: 'order',
      type: 'relationship',
      relationTo: 'orders',
      required: true,
      hasMany: false,
      index: true, // Added index
    },
    {
      name: 'amount',
      type: 'number',
      required: true,
    },
    {
      name: 'currency',
      type: 'text',
      defaultValue: 'USD',
    },
    {
      name: 'provider',
      type: 'select',
      options: ['Stripe', 'PayPal'], // Example providers
      required: true,
    },
    {
      name: 'transactionId',
      type: 'text',
      unique: true,
      required: true,
      index: true,
    },
    {
      name: 'status',
      type: 'select',
      options: ['pending', 'authorized', 'captured', 'refunded', 'failed'],
      defaultValue: 'pending',
      required: true,
    },
    {
      name: 'rawResponse',
      type: 'json',
    },
  ],
}
