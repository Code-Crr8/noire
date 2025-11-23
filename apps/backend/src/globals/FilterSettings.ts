import { GlobalConfig } from 'payload/types';

export const FilterSettings: GlobalConfig = {
  slug: 'filter-settings',
  access: {
    read: () => true,
  },
  fields: [
    {
      name: 'priceFilterLabel',
      type: 'text',
      label: 'Price Filter Label',
      defaultValue: 'Prijs',
    },
    {
      name: 'brandFilterLabel',
      type: 'text',
      label: 'Brand Filter Label',
      defaultValue: 'Merk',
    },
    {
      name: 'categoryFilterLabel',
      type: 'text',
      label: 'Category Filter Label',
      defaultValue: 'Categorie',
    },
    {
      name: 'tagFilterLabel',
      type: 'text',
      label: 'Tag Filter Label',
      defaultValue: 'Tags',
    },
  ],
};
