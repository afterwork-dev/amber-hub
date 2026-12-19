import { ObjectId, type Collection } from 'mongodb'
import { getDb } from '../../db/mongoClient'

/**
 * What the Hub knows about each stored file: one document per file in `app_files`, next to the
 * apps' records. The bytes themselves are in the file store (see fileStore/).
 */
interface AppFileRecord {
  _id: ObjectId
  appId: string
  uploadedBy: string
  name: string
  contentType: string
  size: number
  createdAt: Date
}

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

export type NewAppFile = Omit<AppFileDocument, 'createdAt'>

function appFiles(): Collection<AppFileRecord> {
  return getDb().collection<AppFileRecord>('app_files')
}

function toDomain(record: AppFileRecord): AppFileDocument {
  return {
    id: record._id.toHexString(),
    appId: record.appId,
    uploadedBy: record.uploadedBy,
    name: record.name,
    contentType: record.contentType,
    size: record.size,
    createdAt: record.createdAt,
  }
}

/** A new file id, known before the file is stored so its bytes can be written first. */
export function newId(): string {
  return new ObjectId().toHexString()
}

export async function insert(file: NewAppFile): Promise<AppFileDocument> {
  const record: AppFileRecord = {
    _id: new ObjectId(file.id),
    appId: file.appId,
    uploadedBy: file.uploadedBy,
    name: file.name,
    contentType: file.contentType,
    size: file.size,
    createdAt: new Date(),
  }
  await appFiles().insertOne(record)
  return toDomain(record)
}

export async function findById(id: string): Promise<AppFileDocument | null> {
  if (!ObjectId.isValid(id)) {
    return null
  }
  const record = await appFiles().findOne({ _id: new ObjectId(id) })
  return record ? toDomain(record) : null
}

export async function deleteById(id: string): Promise<boolean> {
  if (!ObjectId.isValid(id)) {
    return false
  }
  const result = await appFiles().deleteOne({ _id: new ObjectId(id) })
  return result.deletedCount === 1
}
