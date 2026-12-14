import type { ApiResponse } from '@amber-hub/shared'
import { createAppApiError } from './callAppApi'

/** A file your App stored, as the Hub returns it. */
export interface AppFile {
  /** Hub-assigned id. */
  id: string
  /** The name it was stored under, without any folder part. */
  name: string
  /** Its MIME type, such as `image/png`; `application/octet-stream` when unknown. */
  contentType: string
  /** Size in bytes. */
  size: number
  /** When it was stored, as an ISO string. */
  createdAt: string
  /** Where your frontend loads it, e.g. as an `<img>` src. Same as `appFileUrl(appId, id)`. */
  url: string
}

/** Where a stored file is served: same-origin, for the signed-in user who stored it. */
export function appFileUrl(appId: string, fileId: string): string {
  return `/resources/${encodeURIComponent(appId)}/files/${encodeURIComponent(fileId)}`
}

async function send<T>(url: string, init: RequestInit): Promise<T> {
  let fetchResponse: Response
  try {
    fetchResponse = await fetch(url, init)
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : 'Failed to reach the Hub'
    throw createAppApiError('APP_API_TRANSPORT_ERROR', message)
  }

  let response: ApiResponse<T> | undefined
  try {
    response = (await fetchResponse.json()) as ApiResponse<T>
  } catch {
    response = undefined
  }

  if (!response) {
    // A proxy in front of the Hub can turn away a big upload with its own page, not the Hub's JSON.
    if (fetchResponse.status === 413) {
      throw createAppApiError('APP_FILE_TOO_LARGE', 'The file is too large to store.')
    }
    throw createAppApiError(
      'APP_API_TRANSPORT_ERROR',
      `The Hub answered with status ${fetchResponse.status} and no readable response`,
    )
  }
  if (!response.success || response.error) {
    const { errorCode, errorMessage, details } = response.error ?? {
      errorCode: 'APP_API_TRANSPORT_ERROR',
      errorMessage: 'The Hub returned an unsuccessful response with no error details',
    }
    throw createAppApiError(errorCode, errorMessage, details)
  }
  return response.data as T
}

/**
 * Stores a file, such as an image the user pasted, for the signed-in user. It's typed by the
 * Blob's own type and named after the File (or `options.name`). Rejects with an `AppApiError`:
 * `APP_FILE_TOO_LARGE` (over 10 MB by default), `APP_FILE_INVALID` (empty), `APP_NOT_FOUND`.
 */
export async function uploadAppFile(
  appId: string,
  file: Blob,
  options: { name?: string } = {},
): Promise<AppFile> {
  const name =
    options.name ?? (typeof File !== 'undefined' && file instanceof File ? file.name : '')
  const query = name ? `?${new URLSearchParams({ name }).toString()}` : ''
  return send<AppFile>(`/resources/${encodeURIComponent(appId)}/files${query}`, {
    method: 'POST',
    headers: file.type ? { 'Content-Type': file.type } : undefined,
    body: file,
  })
}

/** Deletes one of the signed-in user's files. Rejects with `APP_FILE_NOT_FOUND` if it's gone. */
export async function deleteAppFile(appId: string, fileId: string): Promise<void> {
  await send<null>(appFileUrl(appId, fileId), { method: 'DELETE' })
}
