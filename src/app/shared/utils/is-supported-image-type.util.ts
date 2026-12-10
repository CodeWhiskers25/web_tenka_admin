import { SUPPORTED_IMAGE_TYPES } from '../constants/supported-image-types.constant';

export function isSupportedImageType(mimeType: string): boolean {
  return SUPPORTED_IMAGE_TYPES.includes(mimeType);
}
