import type { FileAccess, FileAccessInput } from '../interfaces';

export function resolveFileAccess(input: FileAccessInput): FileAccess {
  const { permissions, activeCompanyId, ownerCompanyId, hasImage } = input;
  const isOwner = activeCompanyId === ownerCompanyId;

  return {
    canRead: permissions.R,
    canUpload: isOwner && (hasImage ? permissions.U : permissions.C),
    canDelete: isOwner && hasImage && permissions.D,
  };
}
