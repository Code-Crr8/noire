// @ts-nocheck

import { thumbHashToDataURL as thumbHashToDataURL_ } from './thumbhash.js';

export function thumbHashToDataURL(hash: Uint8Array): string {
  return thumbHashToDataURL_(hash);
}
