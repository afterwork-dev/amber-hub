import type { FileAccessRequest } from '@amber-hub/app-sdk/backend'

/**
 * Who gets which picture. A page is only ever its writer's, and so are the pictures in it:
 * anyone may add one, and only whoever added it may see or delete it.
 */
export function canAccessFile({ action, user, file }: FileAccessRequest): boolean {
  return action === 'store' || file.uploadedBy === user.id
}
