import type { CollectionConfig, PayloadRequest, Where } from 'payload'
import { lexicalEditor, BlocksFeature, HeadingFeature, HorizontalRuleFeature, InlineToolbarFeature, FixedToolbarFeature } from '@payloadcms/richtext-lexical'
import { slugField } from '../fields/slug' // Assuming slugField is in fields directory
import type { User } from '../payload-types' // Assuming payload-types.ts is in the root of backend

// Helper function for company-specific access, similar to Posts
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

export const Products: CollectionConfig = {
  slug: 'products',
  admin: {
    useAsTitle: 'name',
    group: 'Store Management',
  },
  access: {
    read: ({ req }): boolean | Where => {
      // All authenticated users and public (for browsing published products).
      if (req.user) {
        return true; // Authenticated users can read all
      }
      // Public can read published products
      return {
        status: {
          equals: 'published',
        },
      };
    },
    create: ({ req }): boolean | Where => {
      // admin -> all products
      // company-moderator, user -> products from their company
      if (req.user?.role === 'admin') {
        return true;
      }
      if (req.user?.role === 'companyModerator' || req.user?.role === 'user') {
        const companyIds = normalizeCompanyIds(req.user.company);
        if (companyIds.length === 0) {
          return false;
        }
        return {
          company: {
            in: companyIds,
          },
        };
      }
      return false;
    },
    update: ({ req }): boolean | Where => {
      // admin -> all products
      // company-moderator, user -> products from their company
      if (req.user?.role === 'admin') {
        return true;
      }
      if (req.user?.role === 'companyModerator' || req.user?.role === 'user') {
        const companyIds = normalizeCompanyIds(req.user.company);
        if (companyIds.length === 0) {
          return false;
        }
        return {
          company: {
            in: companyIds,
          },
        };
      }
      return false;
    },
    delete: ({ req }): boolean | Where => {
      // admin -> all products
      // company-moderator, user -> products from their company
      if (req.user?.role === 'admin') {
        return true;
      }
      if (req.user?.role === 'companyModerator' || req.user?.role === 'user') {
        const companyIds = normalizeCompanyIds(req.user.company);
        if (companyIds.length === 0) {
          return false;
        }
        return {
          company: {
            in: companyIds,
          },
        };
      }
      return false;
    },
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
    },
    ...slugField(), // Auto-generated slug
    {
      name: 'company',
      type: 'relationship',
      relationTo: 'companies',
      required: true,
      hasMany: false,
      index: true, // Added index
    },
     {
      name: 'description',
      type: 'richText',
      editor: lexicalEditor({
        features: ({ rootFeatures }) => {
          return [
            ...rootFeatures,
            HeadingFeature({ enabledHeadingSizes: ['h1', 'h2', 'h3', 'h4'] }),
            BlocksFeature({ blocks: [] }), // No specific blocks for description richText
            FixedToolbarFeature(),
            InlineToolbarFeature(),
            HorizontalRuleFeature(),
          ]
        },
      }),
    },
    {
      name: 'brand',
      type: 'relationship',
      relationTo: 'brands',
      hasMany: false,
    },
      {
      name: 'tags',
      type: 'relationship',
      relationTo: 'tags',
      hasMany: true,
    },
 
    {
      name: 'categories',
      type: 'relationship',
      relationTo: 'categories',
      hasMany: true,
    },
    {
      name: 'media',
      type: 'relationship',
      relationTo: 'media',
      hasMany: true,
    },
    {
      name: 'status',
      type: 'select',
      options: [
        {
          label: 'Draft',
          value: 'draft',
        },
        {
          label: 'Published',
          value: 'published',
        },
      ],
      defaultValue: 'draft',
      required: true,
      index: true, // Added index
      admin: {
        position: 'sidebar',
      },
    },
    
    {
      name: 'productType',
      type: 'blocks',
      minRows: 1,
      maxRows: 1,
      required: true,
      blocks: [
        {
          slug: 'simple',
          labels: {
            singular: 'Simple Product',
            plural: 'Simple Products',
          },
          fields: [
            {
              name: 'price',
              type: 'number',
              required: true,
            },
            {
              name: 'sku',
              type: 'text',
              unique: true,
            },
            
            {
              name: 'stock',
              type: 'number',
              required: true,
              defaultValue: 0,
            },
             {
              name: 'skipStockCheck', // For items that are always available (e.g. Bread)
              type: 'checkbox',
              defaultValue: false,
             },
          ],
        },
        {
          slug: 'weighted',
          labels: {
            singular: 'Weighted Product',
            plural: 'Weighted Products',
          },
          fields: [
            {
              name: 'pricePerUnit',
              type: 'number',
              required: true,
            },
            {
              name: 'unit',
              type: 'select',
              options: ['g', 'kg', 'oz', 'lb'],
              required: true,
            },
            {
              name: 'minOrderWeight',
              type: 'number',
            },
            {
              name: 'weightIncrement',
              type: 'number',
            },
            {
              name: 'sku',
              type: 'text',
              unique: true,
            },
            {
              name: 'stockInGrams',
              type: 'number',
              required: true,
            },
          ],
        },
        {
          slug: 'variable',
          labels: {
            singular: 'Variable Product',
            plural: 'Variable Products',
          },
          fields: [
            {
              name: 'variants',
              type: 'array',
              minRows: 1,
              required: true,
              fields: [
                {
                  name: 'name',
                  type: 'text',
                  required: true,
                },
                {
                  name: 'price',
                  type: 'number',
                  required: true,
                },
                {
                  name: 'sku',
                  type: 'text',
                  unique: true,
                },
                {
                  name: 'stock',
                  type: 'number',
                  required: true,
                  defaultValue: 0,
                },
                
                {
                  name: 'image',
                  type: 'relationship',
                  relationTo: 'media',
                  hasMany: false,
                },
              ],
            },
          ],
        },
      ],
    },
  ],
}
