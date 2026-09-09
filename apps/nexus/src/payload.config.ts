// storage-adapter-import-placeholder
import { postgresAdapter } from '@payloadcms/db-postgres'
import { s3Storage } from '@payloadcms/storage-s3'

import * as sharp from 'sharp';
import path from 'path'
import dotenv from 'dotenv'
import { buildConfig, PayloadRequest } from 'payload'

import { fileURLToPath } from 'url'

import { Categories } from './collections/Categories'
import { Tags } from './collections/Tags'
import { Companies } from './collections/Companies'
import { Media } from './collections/Media'
import { Pages } from './collections/Pages'
import { Posts } from './collections/Posts'
import { Products } from './collections/Products'
import { Orders } from './collections/Orders'
import { Cart } from './collections/Cart'
import { Discounts } from './collections/Discounts'
import { ShippingMethods } from './collections/ShippingMethods'
import { Payments } from './collections/Payments'
import { Users } from './collections/Users'
import { Brands } from './collections/Brands'
import { Footer } from './Footer/config'
import { Header } from './Header/config'
import { plugins } from './plugins'
import { defaultLexical } from '@/fields/defaultLexical'
import { getServerSideURL } from './utilities/getURL'
import { initEndpoint, pageSlugEndpoint } from './endpoints/init'
import { resendAdapter } from '@payloadcms/email-resend'
const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

if (!process.env.DATABASE_URI) {
  dotenv.config({ path: path.resolve(dirname, '../../../.env.local') })
}

import { Analytics } from './globals/Analytics'
import { FilterSettings } from './globals/FilterSettings'

export default buildConfig({
  // @ts-expect-error-next-line
  sharp,
  debug: true,
  admin: {
    components: {
      beforeLogin: ['@/components/BeforeLogin'],
      beforeDashboard: ['@/components/BeforeDashboard'],
    },
    importMap: {
      baseDir: path.resolve(dirname),
    },
    user: Users.slug,
    livePreview: {
      breakpoints: [
        {
          label: 'Mobile',
          name: 'mobile',
          width: 375,
          height: 667,
        },
        {
          label: 'Tablet',
          name: 'tablet',
          width: 768,
          height: 1024,
        },
        {
          label: 'Desktop',
          name: 'desktop',
          width: 1440,
          height: 900,
        },
      ],
    },
  },
  editor: defaultLexical,
  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URI || '',
    },
  }),
  collections: [Pages, Posts, Media, Categories, Tags, Companies, Users, Header, Footer, Products, Orders, Cart, Discounts, Brands,ShippingMethods, Payments],
  cors: [getServerSideURL(), 'http://localhost:3001', 'https://ecommerce-template-cms-frontend.vercel.app', process.env.NEXT_PUBLIC_SERVER_URL].filter(Boolean) as string[],
  globals: [Analytics, FilterSettings],
  localization: {
    locales: [
      {
        label: 'English',
        code: 'en',
      },
      {
        label: 'Nederlands',
        code: 'nl',
      },
      {
        label: 'French',
        code: 'fr',
      },
    ],
    defaultLocale: 'nl',
    fallback: true,
  },
  plugins: [
    ...plugins,
    // storage-adapter-placeholder
    s3Storage({
      collections: {
        media: true,
      },
      bucket: process.env.S3_BUCKET_NAME!,
      config: {
        credentials: {
          accessKeyId: process.env.S3_ACCESS_KEY_ID!,
          secretAccessKey: process.env.S3_SECRET_ACCESS_KEY!,
        },
        region: process.env.S3_REGION!,
        // IMPORTANT: For Backblaze B2, you need to specify the endpoint
        endpoint: `https://s3.${process.env.S3_REGION}.backblazeb2.com`,
      },
    }),
  ],
  secret: process.env.PAYLOAD_SECRET || 'TEMPORARY_SECRET_FOR_BUILD_PURPOSES_ONLY_32_CHARS',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  jobs: {
    access: {
      run: (args: { req: PayloadRequest }): boolean => {
        if (args.req.user) return true
        const authHeader = args.req.headers.get('authorization')
        return authHeader === `Bearer ${process.env.CRON_SECRET}`
      },
    },
    tasks: [],
  },
    email: resendAdapter({
    defaultFromName: process.env.RESEND_DEFAULT_NAME || '',
    defaultFromAddress: process.env.RESEND_DEFAULT_EMAIL || '', // Use 'onboarding@resend.dev' for testing if you don't have a domain yet
    apiKey: process.env.RESEND_API_KEY || '',
  }),
  endpoints: [
    {
      path: '/hello',
      method: 'get',
      handler: async (_req) => {
       return Response.json({
          message: 'successfully updated tracking info',
        })
      },
    },
    initEndpoint,
    pageSlugEndpoint,
  ],
})