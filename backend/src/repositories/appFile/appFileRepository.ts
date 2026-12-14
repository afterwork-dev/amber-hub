import type { Readable } from 'node:stream'
import { GridFSBucket, MongoRuntimeError, ObjectId, type GridFSFile } from 'mongodb'
import { getDb } from '../../db/mongoClient'

/**
 * App files live in one GridFS bucket (collections `app_files.files` and `app_files.chunks`),
 * next to the apps' records in the same database, so they're backed up and restored with them.
 * The app a file belongs to and the user who uploaded it are part of its metadata.
 */
const BUCKET_NAME = 'app_files'

export interface AppFileDocument {
  id: string
  appId: string
  /** The user who uploaded it: a fact the app may use in its access check, nothing more. */
  uploadedBy: string
  name: string
  contentType: string
  size: number
  createdAt: Date
}

export interface NewAppFile {
  appId: string
  uploadedBy: string
  name: string
  contentType: string
  data: Buffer
}

interface AppFileMetadata {
  appId: string
  uploadedBy: string
  contentType: string
}

function bucket(): GridFSBucket {
  return new GridFSBucket(getDb(), { bucketName: BUCKET_NAME })
}

function toDomain(file: GridFSFile): AppFileDocument {
  const metadata = file.metadata as AppFileMetadata
  return {
    id: file._id.toString(),
    appId: metadata.appId,
    uploadedBy: metadata.uploadedBy,
    name: file.filename,
    contentType: metadata.contentType,
    size: file.length,
    createdAt: file.uploadDate,
  }
}

export async function insert(file: NewAppFile): Promise<AppFileDocument> {
  const id = new ObjectId()
  const metadata: AppFileMetadata = {
    appId: file.appId,
    uploadedBy: file.uploadedBy,
    contentType: file.contentType,
  }
  await new Promise<void>((resolve, reject) => {
    const upload = bucket().openUploadStreamWithId(id, file.name, { metadata })
    upload.once('finish', () => resolve())
    upload.once('error', reject)
    upload.end(file.data)
  })
  const stored = await findById(id.toString())
  if (!stored) {
    throw new Error(`File ${id.toString()} was not found right after it was stored`)
  }
  return stored
}

export async function findById(id: string): Promise<AppFileDocument | null> {
  if (!ObjectId.isValid(id)) {
    return null
  }
  const [file] = await bucket()
    .find({ _id: new ObjectId(id) })
    .limit(1)
    .toArray()
  return file ? toDomain(file) : null
}

/** The file's bytes. Look the file up with findById first: this assumes it exists. */
export function openDownloadStream(id: string): Readable {
  return bucket().openDownloadStream(new ObjectId(id))
}

export async function deleteById(id: string): Promise<boolean> {
  if (!ObjectId.isValid(id)) {
    return false
  }
  try {
    await bucket().delete(new ObjectId(id))
    return true
  } catch (error) {
    // GridFS reports a missing file as an error; for callers that's simply "nothing deleted".
    if (error instanceof MongoRuntimeError && error.message.startsWith('File not found')) {
      return false
    }
    throw error
  }
}
