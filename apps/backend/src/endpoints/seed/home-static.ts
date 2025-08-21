import type { Company } from '@/payload-types'
import type { RequiredDataFromCollectionSlug } from 'payload'

// Used for pre-seeded content so that the homepage is not empty
export const homeStatic: (args: { company: Company }) => RequiredDataFromCollectionSlug<'pages'> = ({ company }) => ({
  slug: 'home',
  _status: 'published',
  layout: [
    {
      blockType: 'hero',
      headline: 'Payload Website Template',
      subheadline: 'Visit the admin dashboard to make your account and seed content for your website.',
      alignment: 'center',
    },
  ],
  meta: {
    description: 'An open-source website built with Payload and Next.js.',
    title: 'Payload Website Template',
  },
  title: 'Home',
  company: company.id,
})

