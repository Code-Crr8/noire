import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { Upload } from '@aws-sdk/lib-storage'
import { cloudStoragePlugin } from '@payloadcms/plugin-cloud-storage'
import type { Adapter, File, HandleDelete, HandleUpload } from '@payloadcms/plugin-cloud-storage/types'
import type { FileData, PayloadRequest, Plugin } from 'payload'
import fs from 'fs'
import path from 'path'

type CompanyStorage = {
  s3BucketName?: string | null
  s3Region?: string | null
  s3Endpoint?: string | null
  s3AccessKeyId?: string | null
  s3SecretAccessKey?: string | null
}

const mediaImageSizes = [
  'thumbnail',
  'thumbnail_avif',
  'square',
  'square_avif',
  'small',
  'small_avif',
  'medium',
  'medium_avif',
  'large',
  'large_avif',
  'xlarge',
  'xlarge_avif',
  'og',
  'og_avif',
]

function getCompanyId(value: unknown): number | null {
  const company = Array.isArray(value) ? value[0] : value
  if (typeof company === 'number') return company
  if (company && typeof company === 'object' && 'id' in company && typeof company.id === 'number') {
    return company.id
  }
  return null
}

async function getStorage(req: PayloadRequest, value: unknown): Promise<CompanyStorage> {
  let companyId = getCompanyId(value) ?? getCompanyId(req.user?.company)

  if (!companyId) {
    const host = req.headers.get('x-forwarded-host') || req.headers.get('host')
    if (host) {
      const normalizedHost = host.split(',')[0].trim()
      const companies = await req.payload.find({
        collection: 'companies',
        where: { domain: { equals: normalizedHost } },
        limit: 1,
        depth: 0,
        overrideAccess: true,
      })
      companyId = companies.docs[0]?.id ?? null
    }
  }

  if (!companyId) throw new Error('A company is required for S3 media storage.')

  const company = await req.payload.findByID({
    collection: 'companies',
    id: companyId,
    depth: 0,
    overrideAccess: true,
  })

  if (!company.s3BucketName || !company.s3Region || !company.s3AccessKeyId || !company.s3SecretAccessKey) {
    throw new Error(`S3 credentials are not configured for company ${companyId}.`)
  }

  return company
}

function createClient(storage: CompanyStorage) {
  return new S3Client({
    region: storage.s3Region!,
    credentials: {
      accessKeyId: storage.s3AccessKeyId!,
      secretAccessKey: storage.s3SecretAccessKey!,
    },
    endpoint: storage.s3Endpoint || `https://s3.${storage.s3Region}.backblazeb2.com`,
    forcePathStyle: true,
  })
}

function fileKey(prefix: string | undefined, filename: string) {
  return path.posix.join(prefix || '', filename)
}

const adapter: Adapter = ({ collection, prefix }) => {
  const handleUpload: HandleUpload = async ({ data, file, req }) => {
    const storage = await getStorage(req, data.company)
    const client = createClient(storage)
    const body = file.tempFilePath ? fs.createReadStream(file.tempFilePath) : file.buffer
    const key = fileKey(data.prefix || prefix, file.filename)

    if (file.buffer.length >= 50 * 1024 * 1024) {
      await new Upload({
        client,
        params: {
          Bucket: storage.s3BucketName!,
          Key: key,
          Body: body,
          ContentType: file.mimeType,
        },
        partSize: 50 * 1024 * 1024,
        queueSize: 4,
      }).done()
    } else {
      await client.send(new PutObjectCommand({
        Bucket: storage.s3BucketName!,
        Key: key,
        Body: body,
        ContentType: file.mimeType,
      }))
    }
  }

  const handleDelete: HandleDelete = async ({ doc, filename, req }) => {
    const storage = await getStorage(req, (doc as FileData & { company?: unknown }).company)
    await createClient(storage).send(new DeleteObjectCommand({
      Bucket: storage.s3BucketName!,
      Key: fileKey(doc.prefix || prefix, filename),
    }))
  }

  return {
    name: 'company-s3',
    handleUpload,
    handleDelete,
    generateURL: ({ data, filename, prefix: dataPrefix }) => {
      return `/api/media/file/${encodeURIComponent(filename)}`
    },
    staticHandler: async (req: PayloadRequest, { doc, params }) => {
      let company = (doc as { company?: unknown } | undefined)?.company
      let mediaPrefix = (doc as { prefix?: string } | undefined)?.prefix

      if (!company && doc?.id) {
        const media = await req.payload.findByID({
          collection: 'media',
          id: doc.id,
          depth: 0,
          overrideAccess: true,
        })
        company = media.company
        mediaPrefix = (media as typeof media & { prefix?: string }).prefix
      }

      if (!company) {
        const media = await req.payload.find({
          collection: 'media',
          where: {
            or: [
              { filename: { equals: params.filename } },
              ...mediaImageSizes.map((size) => ({
                [`sizes.${size}.filename`]: { equals: params.filename },
              })),
            ],
          },
          limit: 1,
          depth: 0,
          overrideAccess: true,
        })
        company = media.docs[0]?.company
        mediaPrefix = (media.docs[0] as (typeof media.docs)[number] & { prefix?: string } | undefined)?.prefix
      }

      const storage = await getStorage(req, company)
      const response = await createClient(storage).send(new GetObjectCommand({
        Bucket: storage.s3BucketName!,
        Key: fileKey(mediaPrefix, params.filename),
      }))
      if (!response.Body) {
        throw new Error(`S3 returned an empty response for ${params.filename}.`)
      }

      return new Response(response.Body as BodyInit, {
        status: 200,
        headers: {
          'Content-Type': response.ContentType || 'application/octet-stream',
          ...(response.ContentLength ? { 'Content-Length': String(response.ContentLength) } : {}),
        },
      })
    },
  }
}

export const companyS3Storage = (): Plugin => (config) =>
  cloudStoragePlugin({
    collections: {
      media: {
        adapter,
      },
    },
  })(config)
