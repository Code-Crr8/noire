import type { CollectionConfig, CollectionBeforeChangeHook, CollectionAfterChangeHook } from 'payload'
import { anyone } from '../access/anyone'
import { authenticated } from '../access/authenticated'
import { slugField } from '@/fields/slug'

// --- HOOK 1: Generate Breadcrumbs (The Logic) ---
const populateBreadcrumbs: CollectionBeforeChangeHook = async ({ data, req }) => {
  // Only run if there is a parent set
  if (data.parent) {
    const breadcrumbs = []
    let currentParentId = data.parent

    // Loop upwards to find all parents (Grandparent -> Parent)
    while (currentParentId) {
      const parentDoc = await req.payload.findByID({
        collection: 'categories',
        id: currentParentId,
        depth: 0,
      })

      if (parentDoc) {
        // Add to the START of the array
        breadcrumbs.unshift({
          doc: parentDoc.id,
          label: parentDoc.title,
          // Construct URL. You can customize this logic.
          // Assuming top level is /slug, nested is /parent/slug
          url: `/${parentDoc.slug}`, 
        })
        
        // Move up the tree
        currentParentId = parentDoc.parent
      } else {
        break
      }
    }

    // Update the URLs in the chain to be full paths if you want /eten/dranken instead of just /dranken
    // (Optional: depends on your routing preference)
    let builtUrl = ''
    const finalBreadcrumbs = breadcrumbs.map(crumb => {
      builtUrl += `${crumb.url}`
      return { ...crumb, url: builtUrl } // cumulative URL
    })

    // Add the current parent's path to the current doc
    data.breadcrumbs = finalBreadcrumbs
  } else {
    data.breadcrumbs = []
  }

  return data
}

// --- HOOK 2: Auto-Update Children (The Fix for Wijn) ---
const updateChildren: CollectionAfterChangeHook = async ({ doc, req, operation }) => {
  // Only run on update, not create
  if (operation === 'update') {
    // Find all immediate children
    const children = await req.payload.find({
      collection: 'categories',
      where: {
        parent: { equals: doc.id },
      },
      depth: 0,
      limit: 1000,
    })

    // Re-save them to trigger their hooks
    if (children.docs.length > 0) {
      await Promise.all(
        children.docs.map(async (child: any) => {
          await req.payload.update({
            collection: 'categories',
            id: child.id,
            data: {
              parent: doc.id, // Re-asserting parent triggers the change
            },
            req,
          })
        })
      )
    }
  }
  return doc
}

export const Categories: CollectionConfig = {
  slug: 'categories',
  access: {
    create: authenticated,
    delete: authenticated,
    read: anyone,
    update: authenticated,
  },
  admin: {
    useAsTitle: 'title',
    group: 'Store Management',
    defaultColumns: ['title', 'slug', 'parent'],
  },
  hooks: {
    beforeChange: [populateBreadcrumbs],
    afterChange: [updateChildren],
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      required: true,
    },
    // --- ADD THIS: Parent Relationship ---
    {
      name: 'parent',
      type: 'relationship',
      relationTo: 'categories',
      filterOptions: ({ id }) => {
        if (id) {
          return {
            id: { not_equals: id }, // Prevent selecting self as parent
          }
        }
        return true // Allow all options if we are creating a new category
      },
    },
    // --- ADD THIS: Breadcrumbs Array ---
    {
      name: 'breadcrumbs',
      type: 'array',
      fields: [
        {
          name: 'doc',
          type: 'relationship',
          relationTo: 'categories',
          maxDepth: 0,
          admin: {
            disabled: true,
          },
        },
        {
          type: 'text',
          name: 'url',
          label: 'URL',
          admin: {
            width: '50%',
          },
        },
        {
          type: 'text',
          name: 'label',
          label: 'Label',
          admin: {
            width: '50%',
          },
        },
      ],
      admin: {
        readOnly: true, // Don't let users edit this manually
      },
    },
    {
      name: 'subtitle',
      type: 'text',
    },
    {
      name: 'shortDescription',
      type: 'textarea',
    },
    {
      name: 'picture',
      label: 'Picture',
      type: 'upload',
      relationTo: 'media',
    },
    ...slugField(),
  ],
}