import type { CollectionConfig } from 'payload'

import { authenticated } from '../access/authenticated'
import { anyone } from '../access/anyone'

export const Companies: CollectionConfig = {
  slug: 'companies',
  labels: {
    singular: 'Company',
    plural: 'Companies',
  },
  access: {
    create: authenticated,
    read: anyone,
    update: authenticated,
    delete: authenticated,
  },
  admin: {
    useAsTitle: 'name',
    description: 'Represents the SaaS tenants - the companies using the platform. It holds their branding and core SaaS subscription info.',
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
  ],
}
