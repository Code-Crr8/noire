import type { CollectionConfig, PayloadRequest, Where } from 'payload'
import type { User as _User } from '../payload-types'

export const Orders: CollectionConfig = {
  slug: 'orders',
  admin: {
    useAsTitle: 'orderNumber',
    group: 'Store Management',
  },
  access: {
    read: ({ req }: { req: PayloadRequest }): boolean | Where => {
      if (req.user?.role === 'admin') {
        return true
      }

      if (req.user?.role === 'companyModerator') {
        // This will require a lookup of products associated with the company
        // For now, a placeholder. This will be complex and might need a custom query.
        return false // Placeholder for complex logic
      }

      if (req.user?.role === 'customer') {
        return {
          user: {
            equals: req.user.id,
          },
        }
      }

      return false
    },
    create: ({ req }) => {
      return req.user?.role === 'customer'
    },
    update: ({ req }) => {
      return req.user?.role === 'admin'
    },
    delete: ({ req }) => {
      return req.user?.role === 'admin'
    },
  },
  fields: [
    {
      name: 'orderNumber',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      hooks: {
        beforeValidate: [
          async ({ value }: any) => {
            if (!value) {
              // Generate a unique order number, e.g., "ORD-YYYY-XXXX"
              const date = new Date()
              const year = date.getFullYear()
              const randomNum = Math.floor(1000 + Math.random() * 9000) // 4-digit random number
              return `ORD-${year}-${randomNum}`
            }
            return value
          },
        ],
      },
    },
    {
      name: 'orderedBy',
      type: 'relationship',
      relationTo: 'users',
      required: true,
      index: true, // Added index
    },
    {
      name: 'orderDate',
      type: 'date',
      required: true,
      defaultValue: () => new Date(),
    },
    {
      name: 'items',
      type: 'array',
      required: true,
      fields: [
        {
          name: 'product',
          type: 'relationship',
          relationTo: 'products',
          required: true,
        },
        {
          name: 'productName',
          type: 'text',
          required: true,
        },
        {
          name: 'price',
          type: 'number',
          required: true,
          validate: (value: any) => {
            if (typeof value === 'number' && value < 0) {
              return 'Price must be a positive number.';
            }
            return true;
          },
        },
        {
          name: 'lineTotal',
          type: 'number',
          required: true,
          validate: (value: any) => {
            if (typeof value === 'number' && value < 0) {
              return 'Line total must be a positive number.';
            }
            return true;
          },
        },
        {
          name: 'purchaseDetails',
          type: 'blocks',
          required: true,
          minRows: 1,
          maxRows: 1,
          blocks: [
            {
              slug: 'simpleItem',
              labels: {
                singular: 'Simple Item',
                plural: 'Simple Items',
              },
              fields: [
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
                },
                {
                  name: 'sku',
                  type: 'text',
                },
              ],
            },
            {
              slug: 'weightedItem',
              labels: {
                singular: 'Weighted Item',
                plural: 'Weighted Items',
              },
              fields: [
                {
                  name: 'weight',
                  type: 'number',
                  required: true,
                  validate: (value: any) => {
                    if (typeof value === 'number' && value <= 0) {
                      return 'Weight must be a positive number.';
                    }
                    return true;
                  },
                },
                {
                  name: 'unit',
                  type: 'text',
                  required: true,
                },
                {
                  name: 'sku',
                  type: 'text',
                },
              ],
            },
            {
              slug: 'variableItem',
              labels: {
                singular: 'Variable Item',
                plural: 'Variable Items',
              },
              fields: [
                {
                  name: 'variantName',
                  type: 'text',
                  required: true,
                },
                {
                  name: 'sku',
                  type: 'text',
                },
                {
                  name: 'quantity',
                  type: 'number',
                  required: true,
                  defaultValue: 1,
                },
              ],
            },
          ],
        },
      ],
    },
    {
      name: 'total',
      type: 'number',
      required: true,
      validate: (value: any) => {
        if (typeof value === 'number' && value < 0) {
          return 'Total must be a positive number.';
        }
        return true;
      },
    },
    {
      name: 'status',
      type: 'select',
      options: [
        {
          label: 'Paid',
          value: 'paid',
        },
        {
          label: 'Pending',
          value: 'pending',
        },
        {
          label: 'Processing',
          value: 'processing',
        },
        {
          label: 'Shipped',
          value: 'shipped',
        },
        {
          label: 'Delivered',
          value: 'delivered',
        },
        {
          label: 'Cancelled',
          value: 'cancelled',
        },
        {
          label: 'Refunded',
          value: 'refunded',
        },
      ],
      defaultValue: 'pending',
      required: true,
      index: true, // Added index
    },
    {
      name: 'shippingAddress',
      type: 'group',
      fields: [
        {
          name: 'street',
          type: 'text',
        },
        {
          name: 'city',
          type: 'text',
        },
        {
          name: 'state',
          type: 'text',
        },
        {
          name: 'postalCode',
          type: 'text',
        },
        {
          name: 'country',
          type: 'text',
        },
      ],
    },
    {
      name: 'stripeSessionId',
      type: 'text',
      index: true,
      unique: true,
      required: false, // Not required as some orders might not come from Stripe
    },
    {
      name: 'customerEmail',
      type: 'email',
      required: false, // Not always available, e.g., for guest checkouts where only email is provided
      index: true,
    },
    {
      name: 'paymentIntentID',
      type: 'text',
      index: true,
      unique: true,
    },
  ],
}