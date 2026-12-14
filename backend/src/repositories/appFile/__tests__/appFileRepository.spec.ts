import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { ObjectId } from 'mongodb'
import { MongoMemoryServer } from 'mongodb-memory-server'

let mongod: MongoMemoryServer
let connectMongo: (typeof import('../../../db/mongoClient'))['connectMongo']
let disconnectMongo: (typeof import('../../../db/mongoClient'))['disconnectMongo']
let getDb: (typeof import('../../../db/mongoClient'))['getDb']
let appFileRepository: typeof import('../appFileRepository')

beforeAll(async () => {
  mongod = await MongoMemoryServer.create()
  process.env.MONGODB_URI = mongod.getUri()

  const mongoClient = await import('../../../db/mongoClient')
  connectMongo = mongoClient.connectMongo
  disconnectMongo = mongoClient.disconnectMongo
  getDb = mongoClient.getDb
  appFileRepository = await import('../appFileRepository')

  await connectMongo()
}, 60_000)

afterAll(async () => {
  await disconnectMongo()
  await mongod.stop()
})

async function readAll(id: string): Promise<Buffer> {
  const chunks: Buffer[] = []
  for await (const chunk of appFileRepository.openDownloadStream(id)) {
    chunks.push(chunk as Buffer)
  }
  return Buffer.concat(chunks)
}

const newFile = (data: Buffer) => ({
  appId: 'notes',
  uploadedBy: 'user-1',
  name: 'chart.png',
  contentType: 'image/png',
  data,
})

describe('appFileRepository', () => {
  it('stores a file and returns its metadata with a string id', async () => {
    const stored = await appFileRepository.insert(newFile(Buffer.from([1, 2, 3, 4])))

    expect(stored).toEqual({
      id: expect.any(String),
      appId: 'notes',
      uploadedBy: 'user-1',
      name: 'chart.png',
      contentType: 'image/png',
      size: 4,
      createdAt: expect.any(Date),
    })
  })

  it('gives the same bytes back, also for a file spread over several GridFS chunks', async () => {
    const data = Buffer.alloc(600 * 1024, 7) // GridFS chunks are 255 KiB
    data[0] = 1
    data[data.length - 1] = 9
    const stored = await appFileRepository.insert(newFile(data))

    expect((await readAll(stored.id)).equals(data)).toBe(true)
  })

  it('keeps files in the app_files GridFS bucket', async () => {
    const stored = await appFileRepository.insert(newFile(Buffer.from('bucket')))

    const files = await getDb().collection('app_files.files').find({}).toArray()
    expect(files.map((file) => file._id.toString())).toContain(stored.id)
  })

  it('finds a file by id, and nothing for an unknown or malformed id', async () => {
    const stored = await appFileRepository.insert(newFile(Buffer.from('find me')))

    expect(await appFileRepository.findById(stored.id)).toEqual(stored)
    expect(await appFileRepository.findById('65f0c0ffee0000000000abcd')).toBeNull()
    expect(await appFileRepository.findById('not-an-id')).toBeNull()
  })

  it('deletes a file with its chunks, and reports false for a missing one', async () => {
    const stored = await appFileRepository.insert(newFile(Buffer.from('delete me')))
    const chunksOf = () =>
      getDb()
        .collection('app_files.chunks')
        .countDocuments({ files_id: new ObjectId(stored.id) })
    expect(await chunksOf()).toBe(1)

    expect(await appFileRepository.deleteById(stored.id)).toBe(true)
    expect(await appFileRepository.findById(stored.id)).toBeNull()
    expect(await chunksOf()).toBe(0)
    expect(await appFileRepository.deleteById(stored.id)).toBe(false)
    expect(await appFileRepository.deleteById('not-an-id')).toBe(false)
  })
})
