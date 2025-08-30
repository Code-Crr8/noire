import { decode } from 'blurhash';

export function blurhashToDataUrl(blurhash: string, width: number, height: number): string {
  if (!blurhash) {
    return '';
  }

  const pixels = decode(blurhash, width, height);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    return '';
  }

  const imageData = ctx.createImageData(width, height);
  imageData.data.set(pixels);
  ctx.putImageData(imageData, 0, 0);

  return canvas.toDataURL();
}
