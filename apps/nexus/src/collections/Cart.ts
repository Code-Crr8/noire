import type { CollectionConfig, PayloadRequest, Where } from 'payload'
import type { User as _User } from '../payload-types'

/**
 * The Cart collection holds items that a user intends to purchase.
 * Carts can be associated with a logged-in user or a guest user.
 * Carts are temporary and are typically deleted after a successful checkout or a period of inactivity.
 */
export const Cart: CollectionConfig = {
  slug: 'cart',
  admin: {
    group: 'Store Management',
    description: 'Carts hold items that users intend to purchase.',
  },
  access: {
    /**
     * Anyone can create a cart. This is necessary for guest checkouts.
     */
    create: () => true,
    /**
     * Read access control for carts.
     * Admins can read any cart.
     * Authenticated users can only read their own cart.
     * Guest carts are not readable through this access control, they are managed by session.
     */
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
    /**
     * Update access control for carts.
     * Admins can update any cart.
     * Authenticated users can only update their own cart.
     * Guest carts are not updatable through this access control, they are managed by session.
     */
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
    /**
     * Carts should not be deletable by users.
     * They are deleted by the system after a successful checkout or after a set expiry period.
     */
    delete: () => false, // System Only: Carts are automatically deleted after a successful checkout or after a set expiry period.
  },
  fields: [
    {
      name: 'user',
      type: 'relationship',
      relationTo: 'users',
      hasMany: false,
      required: false, // Optional for guest carts
      unique: true,
      index: true, // Index for faster queries
      label: 'User',
      admin: {
        description: 'The user who owns this cart. Can be empty for guest carts.',
      },
    },
    {
      name: 'company',
      type: 'relationship',
      relationTo: 'companies',
      hasMany: false,
      required: true,
      index: true, // Index for faster queries
      label: 'Company',
      admin: {
        description: 'The company this cart belongs to.',
      },
    },
    {
      name: 'items',
      type: 'array',
      label: 'Cart Items',
      fields: [
        {
          name: 'product',
          type: 'relationship',
          relationTo: 'products',
          required: true,
          label: 'Product',
        },
        {
          name: 'variantId',
          type: 'text',
          label: 'Variant ID',
          admin: {
            description: 'The ID of the product variant, if any.',
          },
        },
        {
          name: 'quantity',
          type: 'number',
          required: true,
          validate: (value: any) => {
            if (typeof value === 'number' && value <= 0) {
              return 'Quantity must be a positive number.';
            }
            return true;
          },
          label: 'Quantity',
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
      label: 'Last Updated',
      admin: {
        description: 'This field is automatically updated when the cart is modified.',
        readOnly: true,
      },
    },
  ],
}