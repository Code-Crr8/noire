import type { Block } from 'payload';

export const ProductFilterBlock: Block = {
  slug: 'productFilter',
  labels: {
    singular: 'Product Filter',
    plural: 'Product Filters',
  },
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
    // Optionally add default values or more filter options here
  ],
};
