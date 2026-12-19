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

const newFile = () => ({
  id: appFileRepository.newId(),
  appId: 'notes',
  uploadedBy: 'user-1',
  name: 'chart.png',
  contentType: 'image/png',
  size: 4,
})

describe('appFileRepository', () => {
  it('stores what the Hub knows about a file under the id it was given', async () => {
    const file = newFile()
    const stored = await appFileRepository.insert(file)

    expect(stored).toEqual({ ...file, createdAt: expect.any(Date) })
  })

  it('keeps one document per file in app_files, with no bytes in it', async () => {
    const stored = await appFileRepository.insert(newFile())

    const record = await getDb()
      .collection('app_files')
      .findOne({ _id: new ObjectId(stored.id) })
    expect(record).toEqual({
      _id: new ObjectId(stored.id),
      appId: 'notes',
      uploadedBy: 'user-1',
      name: 'chart.png',
      contentType: 'image/png',
      size: 4,
      createdAt: stored.createdAt,
    })
  })

  it('hands out a new, valid id each time', () => {
    const a = appFileRepository.newId()
    const b = appFileRepository.newId()

    expect(a).toMatch(/^[0-9a-f]{24}$/)
    expect(b).not.toBe(a)
  })

  it('finds a file by id, and nothing for an unknown or malformed id', async () => {
    const stored = await appFileRepository.insert(newFile())

    expect(await appFileRepository.findById(stored.id)).toEqual(stored)
    expect(await appFileRepository.findById('65f0c0ffee0000000000abcd')).toBeNull()
    expect(await appFileRepository.findById('not-an-id')).toBeNull()
  })

  it('deletes a file, and reports false for a missing one', async () => {
    const stored = await appFileRepository.insert(newFile())

    expect(await appFileRepository.deleteById(stored.id)).toBe(true)
    expect(await appFileRepository.findById(stored.id)).toBeNull()
    expect(await appFileRepository.deleteById(stored.id)).toBe(false)
    expect(await appFileRepository.deleteById('not-an-id')).toBe(false)
  })
})
