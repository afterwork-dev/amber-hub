import type { Readable } from 'node:stream'
import { AppError } from '../../errors/AppError'
import * as appFileRepository from '../../repositories/appFile/appFileRepository'
import type { AppFileDocument } from '../../repositories/appFile/appFileRepository'
import { getApp } from '../apps/appListService'

/** A stored file as the Hub hands it to an app (the SDK's `AppFile`). */
export interface AppFile {
  id: string
  name: string
  contentType: string
  size: number
  createdAt: string
  /** Where the app's frontend loads it, e.g. as an image's src. */
  url: string
}

export interface FileUpload {
  name: string | undefined
  contentType: string | undefined
  data: Buffer
}

const MAX_NAME_LENGTH = 200
const DEFAULT_NAME = 'file'
const DEFAULT_CONTENT_TYPE = 'application/octet-stream'
/** type/subtype with an optional parameter such as charset, nothing else. */
const CONTENT_TYPE_PATTERN = /^[a-z0-9][a-z0-9!#$&^_.+-]*\/[a-z0-9][a-z0-9!#$&^_.+-]*(\s*;.*)?$/i

export function appFileUrl(appId: string, fileId: string): string {
  return `/resources/${appId}/files/${fileId}`
}

/** Keeps the last path segment, without control characters, and at most 200 characters. */
export function cleanFileName(name: string | undefined): string {
  const lastSegment = (name ?? '').split(/[/\\]/).pop() ?? ''
  // eslint-disable-next-line no-control-regex
  const cleaned = lastSegment.replace(/[\u0000-\u001f\u007f]/g, '').trim()
  return cleaned.slice(0, MAX_NAME_LENGTH) || DEFAULT_NAME
}

export function cleanContentType(contentType: string | undefined): string {
  const value = contentType?.trim().toLowerCase()
  return value && CONTENT_TYPE_PATTERN.test(value) ? value : DEFAULT_CONTENT_TYPE
}

function toAppFile(file: AppFileDocument): AppFile {
  return {
    id: file.id,
    name: file.name,
    contentType: file.contentType,
    size: file.size,
    createdAt: file.createdAt.toISOString(),
    url: appFileUrl(file.appId, file.id),
  }
}

const APP_ID_PATTERN = /^[a-z0-9-]+$/

async function requireApp(appId: string): Promise<void> {
  if (!APP_ID_PATTERN.test(appId) || !(await getApp(appId))) {
    throw new AppError('APP_NOT_FOUND', `App "${appId}" was not found.`, 404)
  }
}

function notFound(): AppError {
  return new AppError('APP_FILE_NOT_FOUND', 'The requested app file could not be found.', 404)
}

/**
 * A file is the uploading user's, inside one app: another user, or the same user in another app,
 * gets "not found", never a hint that the file exists.
 */
async function requireOwnFile(
  appId: string,
  userId: string,
  fileId: string,
): Promise<AppFileDocument> {
  const file = await appFileRepository.findById(fileId)
  if (!file || file.appId !== appId || file.userId !== userId) {
    throw notFound()
  }
  return file
}

export async function storeAppFile(
  appId: string,
  userId: string,
  upload: FileUpload,
): Promise<AppFile> {
  await requireApp(appId)
  if (upload.data.length === 0) {
    throw new AppError('APP_FILE_INVALID', 'The file is empty.', 400)
  }
  const stored = await appFileRepository.insert({
    appId,
    userId,
    name: cleanFileName(upload.name),
    contentType: cleanContentType(upload.contentType),
    data: upload.data,
  })
  return toAppFile(stored)
}

export async function openAppFile(
  appId: string,
  userId: string,
  fileId: string,
): Promise<{ file: AppFile; stream: Readable }> {
  const file = await requireOwnFile(appId, userId, fileId)
  return { file: toAppFile(file), stream: appFileRepository.openDownloadStream(file.id) }
}

export async function deleteAppFile(appId: string, userId: string, fileId: string): Promise<void> {
  const file = await requireOwnFile(appId, userId, fileId)
  if (!(await appFileRepository.deleteById(file.id))) {
    throw notFound()
  }
}
