import type { Block } from 'payload'

export const FooterBlock: Block = {
  slug: 'footer',
  labels: {
    singular: 'Footer',
    plural: 'Footers',
  },
  fields: [
    {
      name: 'headline',
      type: 'text',
      label: 'Headline',
    },
    {
      name: 'text',
      type: 'textarea',
      label: 'Text',
    },
    {
      name: 'privacyLabel',
      type: 'text',
      label: 'Privacy button label',
      defaultValue: 'Privacy instellingen',
    },
    {
      name: 'showPrivacyLink',
      type: 'checkbox',
      label: 'Show privacy settings button',
      defaultValue: true,
    },
  ],
}
