import type { CollectionConfig } from 'payload'

import { authenticated } from '../../access/authenticated'

export const Users: CollectionConfig = {
  slug: 'users',
  access: {
    admin: authenticated,
    create: authenticated,
    delete: authenticated,
    read: authenticated,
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
        create: ({ req }) => req.user?.admin ?? false,
        update: ({ req }) => req.user?.admin ?? false,
      },
    },
    {
      name: 'admin',
      type: 'checkbox',
      defaultValue: false,
      access: {
        read: ({ req }) => req.user?.admin ?? false,
        create: ({ req }) => req.user?.admin ?? false,
        update: ({ req }) => req.user?.admin ?? false,
      },
      admin: {
        // Show this field only to admins
        condition: ({ user }) => user?.admin ?? false,
      },
    },
  ],
  timestamps: true,
}
