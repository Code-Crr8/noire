import type { Block } from 'payload';

export const ProductFilterBlock: Block = {
  slug: 'productFilter',
  labels: {
    singular: 'Product Filter',
    plural: 'Product Filters',
  },
  fields: [
    // --- 1. Toggles ---
    {
      type: 'row',
      fields: [
        {
          name: 'showPriceFilter',
          label: 'Enable Price Filter',
          type: 'checkbox',
          defaultValue: true,
        },
        {
          name: 'showBrandFilter',
          label: 'Enable Brand Filter',
          type: 'checkbox',
          defaultValue: true,
        },
        {
          name: 'showCategoryFilter',
          label: 'Enable Category Filter',
          type: 'checkbox',
          defaultValue: true,
        },
        {
          name: 'showTagFilter',
          label: 'Enable Tag Filter',
          type: 'checkbox',
          defaultValue: true,
        },
      ],
    },
    
    // --- 2. Editable Labels (Always Visible) ---
    {
      name: 'filterLabels',
      label: 'Text Labels & Placeholders',
      type: 'group',
      admin: {
        description: 'Translate or customize the filter text here.',
        style: {
            marginTop: '20px',
            borderTop: '1px solid #eaeaea',
            paddingTop: '20px'
        }
      },
      fields: [
        {
          name: 'title',
          label: 'Main Title',
          type: 'text',
          defaultValue: 'Filters',
        },
        {
          name: 'priceLabel',
          label: 'Price Label',
          type: 'text',
          defaultValue: 'Prijs',
          // Condition removed
        },
        {
          type: 'row',
          fields: [
            {
              name: 'brandLabel',
              label: 'Brand Label',
              type: 'text',
              defaultValue: 'Merk',
              admin: { width: '50%' } // Condition removed
            },
            {
              name: 'brandPlaceholder',
              label: 'Brand Placeholder',
              type: 'text',
              defaultValue: 'Alle merken',
              admin: { width: '50%' } // Condition removed
            },
          ]
        },
        {
          type: 'row',
          fields: [
            {
              name: 'categoryLabel',
              label: 'Category Label',
              type: 'text',
              defaultValue: 'Categorie',
              admin: { width: '50%' } // Condition removed
            },
            {
              name: 'categoryPlaceholder',
              label: 'Category Placeholder',
              type: 'text',
              defaultValue: 'Alle categorieën',
              admin: { width: '50%' } // Condition removed
            },
          ]
        },
        {
          type: 'row',
          fields: [
            {
              name: 'tagsLabel',
              label: 'Tags Label',
              type: 'text',
              defaultValue: 'Tags',
              admin: { width: '50%' } // Condition removed
            },
            {
              name: 'tagsPlaceholder',
              label: 'Tags Placeholder',
              type: 'text',
              defaultValue: 'Zoek tags...',
              admin: { width: '50%' } // Condition removed
            },
          ]
        },
        {
          type: 'row',
          fields: [
            {
              name: 'applyButtonText',
              label: 'Apply Button Text',
              type: 'text',
              defaultValue: 'Toepassen',
              admin: { width: '50%' }
            },
            {
              name: 'resetButtonText',
              label: 'Reset Button Text',
              type: 'text',
              defaultValue: 'Reset',
              admin: { width: '50%' }
            },
          ]
        }
      ],
    },
  ],
};