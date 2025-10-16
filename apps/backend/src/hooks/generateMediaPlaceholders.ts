import type { CollectionBeforeChangeHook } from 'payload'
import path from 'path'
import fs from 'fs/promises'
import { fileURLToPath } from 'url'
import sharp from 'sharp'
import { encode } from 'blurhash'
import { rgbaToThumbHash } from 'thumbhash'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const supportsPlaceholder = (mimeType: string): boolean => {
  const supportedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/jpg', 'image/svg+xml']
  return supportedTypes.includes(mimeType)
}

export const generateMediaPlaceholders: CollectionBeforeChangeHook = async ({
  data,
  req,
  operation,
}) => {
  // Only process on create, or update when there's a new file
  if (operation === 'create' || (operation === 'update' && req.file)) {
    try {
      // Check if we have the necessary data
      if (!data.filename || !data.mimeType) {
        req.payload.logger.warn(`Missing filename or mimeType for media upload`)
        return data
      }

      if (!supportsPlaceholder(data.mimeType)) {
        req.payload.logger.info(`Skipping blurhash generation for unsupported type: ${data.mimeType}`)
        return data
      }

      const filePath = path.join(dirname, '../../public/media/', data.filename)
      
      // Check if file exists
      try {
        await fs.access(filePath)
      } catch {
        req.payload.logger.warn(`File not found: ${filePath}`)
        return data
      }

      const fileBuffer = await fs.readFile(filePath)
      let imageToProcess = sharp(fileBuffer)

      // Handle SVG files by converting them to a raster format first
      if (data.mimeType === 'image/svg+xml') {
        imageToProcess = imageToProcess
          .png() // Convert SVG to PNG for better compatibility
          .resize(400, 400, { fit: 'inside', withoutEnlargement: true })
      }

      // Resize to a small size for blurhash (improves performance and is sufficient for blur)
      imageToProcess = imageToProcess
        .resize(32, 32, { fit: 'cover' }) // Small size for blurhash
        .ensureAlpha() // Ensure we have an alpha channel

      // Get the raw pixel data
      const { data: pixels, info } = await imageToProcess
        .raw()
        .toBuffer({ resolveWithObject: true })

      // Verify we have the expected data
      if (!pixels || info.width !== 32 || info.height !== 32 || info.channels !== 4) {
        throw new Error(`Unexpected image data: width=${info.width}, height=${info.height}, channels=${info.channels}`)
      }

      // Generate blurhash
      const blurhash = encode(
        new Uint8ClampedArray(pixels),
        info.width,
        info.height,
        4, // componentX
        3  // componentY
      )

      if (blurhash && blurhash.length > 0) {
        data.hashblur = blurhash
        req.payload.logger.info(`Generated blurhash for ${data.filename}: ${blurhash}`)

        // Generate ThumbHash
        const thumbHash = rgbaToThumbHash(info.width, info.height, pixels)
        // Convert binary hash to a string for storage
        data.thumbhash = Buffer.from(thumbHash).toString('base64')
        req.payload.logger.info(`Generated thumbhash for ${data.filename}: ${data.thumbhash}`)
      } else {
        throw new Error('Blurhash generation returned empty result')
      }

    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unknown error'
      req.payload.logger.error(`Error generating media placeholder for file ${data.filename}: ${message}`)
      
      // Don't fail the upload if blurhash generation fails
      // You might want to set a default placeholder here
      // data.hashblur = 'LEHV6nWB2yk8pyo0adR*.7kCMdnj' // Example default blurhash
    }
  }

  return data
}