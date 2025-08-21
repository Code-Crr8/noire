import type { CollectionConfig, PayloadRequest, Where } from 'payload'
import type { User } from '../payload-types'

export const Cart: CollectionConfig = {
  slug: 'cart',
  admin: {
    group: 'Store Management',
  },
  access: {
    create: () => true, // Public: Any user or guest can create a cart.
    read: ({ req }: { req: PayloadRequest }): boolean | Where => {
      if (req.user?.role === 'admin') {
        return true // Admin can read any cart
      }
      // Owner can read their own cart
      if (req.user) {
        return {
          user: {
            equals: req.user.id,
          },
        }
      }
      // For guest carts, access would typically be managed by session/cookie, not directly via this access function.
      // This access function primarily handles authenticated users.
      return false
    },
    update: ({ req }: { req: PayloadRequest }): boolean | Where => {
      if (req.user?.role === 'admin') {
        return true // Admin can update any cart
      }
      // Owner can update their own cart
      if (req.user) {
        return {
          user: {
            equals: req.user.id,
          },
        }
      }
      // For guest carts, access would typically be managed by session/cookie, not directly via this access function.
      return false
    },
    delete: () => false, // System Only: Carts are automatically deleted after a successful checkout or after a set expiry period.
  },
  fields: [
    {
      name: 'user',
      type: 'relationship',
      relationTo: 'users',
      hasMany: false,
      required: false, // Optional for guest carts
      index: true, // Added index
    },
    {
      name: 'company',
      type: 'relationship',
      relationTo: 'companies',
      hasMany: false,
      required: true,
      index: true, // Added index
    },
    {
      name: 'items',
      type: 'array',
      fields: [
        {
          name: 'product',
          type: 'relationship',
          relationTo: 'products',
          required: true,
        },
        {
          name: 'variantId',
          type: 'text',
        },
        {
          name: 'quantity',
          type: 'number',
          required: true,
        },
      ],
    },
    {
      name: 'lastUpdated',
      type: 'date',
      required: true,
      defaultValue: () => new Date(),
      hooks: {
        beforeChange: [() => new Date()], // Update on every change
      },
    },
  ],
}
