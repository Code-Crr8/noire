import type { GlobalConfig } from 'payload'

export const Analytics: GlobalConfig = {
  slug: 'analytics',
  label: 'Google Analytics',
  admin: {
    group: 'Marketing & SEO',
    description: 'View Google Analytics 4 traffic and performance dashboard',
    components: {
      views: {
        edit: {
          root: {
            Component: '@/components/AnalyticsDashboard#AnalyticsDashboard',
          },
        },
      },
    },
  },
  access: {
    read: ({ req }) => Boolean(req.user),
  },
  fields: [],
}
