import type { GlobalConfig } from 'payload'

import { link } from '../fields/link'
import { revalidateHeader } from './hooks/revalidateHeader'

export const Header: GlobalConfig = {
  slug: 'header',
  access: {
    read: () => true,
  },
  fields: [
    {
      name: 'navItems',
      type: 'blocks',
      blocks: [
        {
          slug: 'link',
          labels: {
            singular: 'Link',
            plural: 'Links',
          },
          fields: [
            link({
              appearances: false,
            }),
          ],
        },
        {
          slug: 'cartIcon',
          labels: {
            singular: 'Cart Icon',
            plural: 'Cart Icons',
          },
          fields: [
            {
              name: 'href',
              label: 'URL to Cart Page',
              type: 'text',
              required: true,
            },
          ],
        },
        {
          slug: 'loginButton',
          labels: {
            singular: 'Login Button',
            plural: 'Login Buttons',
          },
          fields: [
            {
              name: 'label',
              label: 'Button Label',
              type: 'text',
              required: true,
            },
          ],
        },
      ],
      maxRows: 8,
      admin: {
        initCollapsed: true,
      },
    },
  ],
  hooks: {
    afterChange: [revalidateHeader],
  },
}
