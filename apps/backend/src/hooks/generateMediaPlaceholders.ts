import type { CollectionBeforeChangeHook } from 'payload'
import lqip from 'lqip-modern'
import path from 'path'
import fs from 'fs/promises'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

const filename = fileURLToPath(import.meta.url);
const dirname = path.dirname(filename);

const supportsPlaceholder = (mimeType: string): boolean => {
  const supportedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/jpg', 'image/svg+xml'];
  return supportedTypes.includes(mimeType);
};

export const generateMediaPlaceholders: CollectionBeforeChangeHook = async ({
  data,
  req,
  operation,
}) => {
  if (operation === 'create' || operation === 'update') {
    try {
      if (data.mimeType && supportsPlaceholder(data.mimeType)) {
        const filePath = path.join(dirname, '../../public/media/', data.filename || '')
        const fileBuffer = await fs.readFile(filePath);
        
        // Rasterize SVG before processing if needed
        const imageBuffer = data.mimeType === 'image/svg+xml'
          ? await sharp(fileBuffer).toFormat('webp').toBuffer()
          : fileBuffer;

        const resizedBuffer = await sharp(imageBuffer).resize(32).toBuffer();
        const result = await lqip(resizedBuffer);
        
        data.lqip = result.metadata.dataURIBase64;
      }
    } catch (err: unknown) {
      let message = 'Unknown error';
      if (err instanceof Error) {
        message = err.message;
      }
      req.payload.logger.error(`Error generating media placeholder for file ${data.filename}: ${message}`)
    }
  }

  return data;
}
