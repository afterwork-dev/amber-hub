import type { FastifyInstance, FastifyRequest } from 'fastify'
import { getAppFileMaxBytes } from '../../config/env'
import {
  deleteAppFileHandler,
  getAppFileHandler,
  uploadAppFileHandler,
} from '../../controllers/appFiles/appFilesController'
import { AppError } from '../../errors/AppError'

function tooLarge(maxBytes: number): AppError {
  return new AppError(
    'APP_FILE_TOO_LARGE',
    `The file is larger than the ${Math.floor(maxBytes / (1024 * 1024))} MB an app may store.`,
    413,
  )
}

/**
 * Reads an upload's raw bytes, whatever its type, and stops as soon as it passes the limit, so an
 * oversized upload fails with APP_FILE_TOO_LARGE instead of being read to the end.
 */
function readFileBody(
  request: FastifyRequest,
  payload: NodeJS.ReadableStream,
  done: (error: Error | null, body?: Buffer) => void,
): void {
  const maxBytes = getAppFileMaxBytes()
  const declared = Number(request.headers['content-length'])
  if (Number.isFinite(declared) && declared > maxBytes) {
    done(tooLarge(maxBytes))
    return
  }

  const chunks: Buffer[] = []
  let size = 0
  let finished = false
  const finish = (error: Error | null, body?: Buffer) => {
    if (finished) return
    finished = true
    done(error, body)
  }
  payload.on('data', (chunk: Buffer) => {
    size += chunk.length
    if (size > maxBytes) {
      payload.removeAllListeners('data')
      finish(tooLarge(maxBytes))
      return
    }
    chunks.push(chunk)
  })
  payload.on('end', () => finish(null, Buffer.concat(chunks)))
  payload.on('error', (error: Error) => finish(error))
}

/**
 * App file storage, under the app's `/resources/{appId}/` namespace:
 * - `POST /:appId/files?name=chart.png` stores the raw request body, typed by its Content-Type
 * - `GET /:appId/files/:fileId` serves it back
 * - `DELETE /:appId/files/:fileId` deletes it
 * The app decides each one: its backend's file access check is asked first (see appFileService).
 */
export async function appFilesRoutes(fastify: FastifyInstance): Promise<void> {
  // Scoped to this plugin: every upload is bytes, even application/json or text/plain.
  fastify.removeAllContentTypeParsers()
  fastify.addContentTypeParser('*', readFileBody)

  fastify.post('/:appId/files', uploadAppFileHandler)
  fastify.get('/:appId/files/:fileId', getAppFileHandler)
  fastify.delete('/:appId/files/:fileId', deleteAppFileHandler)
}
