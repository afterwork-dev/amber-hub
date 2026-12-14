import type { Readable } from 'node:stream'
import type { FastifyReply, FastifyRequest } from 'fastify'
import type { ApiResponse } from '@amber-hub/shared'
import {
  deleteAppFile,
  openAppFile,
  storeAppFile,
  type AppFile,
} from '../../services/appFiles/appFileService'

type FileParams = { appId: string; fileId: string }

/**
 * Every stored file is served as a download in a sandbox: an HTML or SVG file opened directly
 * can't run script on the Hub's origin. Images still show in an app's <img>, since a sandbox
 * only applies to the file as a page.
 */
const FILE_CSP = "sandbox; default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'"

function contentDisposition(name: string): string {
  // ASCII fallback for old clients, then the exact UTF-8 name (RFC 6266).
  const fallback = name.replace(/[^\x20-\x7e]|["\\]/g, '_')
  return `inline; filename="${fallback}"; filename*=UTF-8''${encodeURIComponent(name)}`
}

export async function uploadAppFileHandler(
  request: FastifyRequest<{ Params: { appId: string }; Querystring: { name?: string } }>,
  reply: FastifyReply,
): Promise<void> {
  const file = await storeAppFile(request.params.appId, request.user!.id, {
    name: request.query.name,
    contentType: request.headers['content-type'],
    // No body at all reaches here as undefined; it's stored as nothing, so it fails as empty.
    data: Buffer.isBuffer(request.body) ? request.body : Buffer.alloc(0),
  })
  const body: ApiResponse<AppFile> = { success: true, data: file, error: null }
  reply.status(201).send(body)
}

export async function getAppFileHandler(
  request: FastifyRequest<{ Params: FileParams }>,
  reply: FastifyReply,
): Promise<Readable> {
  const { appId, fileId } = request.params
  const { file, stream } = await openAppFile(appId, request.user!.id, fileId)
  reply
    .status(200)
    .type(file.contentType)
    .header('content-length', file.size)
    .header('content-disposition', contentDisposition(file.name))
    // A file never changes once stored, and only its owner may load it.
    .header('cache-control', 'private, max-age=31536000, immutable')
    .header('x-content-type-options', 'nosniff')
    .header('content-security-policy', FILE_CSP)
  return stream
}

export async function deleteAppFileHandler(
  request: FastifyRequest<{ Params: FileParams }>,
  reply: FastifyReply,
): Promise<void> {
  const { appId, fileId } = request.params
  await deleteAppFile(appId, request.user!.id, fileId)
  const body: ApiResponse<null> = { success: true, data: null, error: null }
  reply.status(200).send(body)
}
