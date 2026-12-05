/**
 * Creates (or resets) a known login in a local development database, so a developer or an
 * automated session can start the Hub and sign in without registering by hand.
 *
 *   npm run seed:dev --workspace backend
 *
 * The credentials are deliberately public and only meant for throwaway local data. The script
 * refuses to touch a database that isn't on this machine unless ALLOW_DEV_SEED=1 is set.
 *
 * It never starts MongoDB itself: if nothing answers at MONGODB_URI it exits with a message
 * asking for MongoDB to be started.
 */
import bcrypt from 'bcrypt'
import { MongoClient } from 'mongodb'
import { ErrorCodes } from '@amber-hub/shared'
import { getMongodbUri } from '../config/env'
import { connectMongo, disconnectMongo, getDb } from '../db/mongoClient'
import { AppError } from '../errors/AppError'
import { ensureIndexes } from '../repositories/user/userRepository'
import { register } from '../services/user/userService'

const DEV_USERNAME = process.env.DEV_USERNAME || 'dev_user'
const DEV_PASSWORD = process.env.DEV_PASSWORD || 'dev-password'

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '[::1]'])
const REACHABILITY_TIMEOUT_MS = 3000

function isLocalUri(uri: string): boolean {
  try {
    const hosts = uri.replace(/^mongodb(\+srv)?:\/\//, '').split('/')[0] ?? ''
    const hostList = hosts.includes('@') ? (hosts.split('@')[1] ?? '') : hosts
    return hostList
      .split(',')
      .map((host) => host.replace(/:\d+$/, ''))
      .every((host) => LOCAL_HOSTS.has(host))
  } catch {
    return false
  }
}

async function assertReachable(uri: string): Promise<void> {
  const probe = new MongoClient(uri, { serverSelectionTimeoutMS: REACHABILITY_TIMEOUT_MS })
  try {
    await probe.connect()
    await probe.db().command({ ping: 1 })
  } catch {
    console.error(
      `MongoDB is not reachable at ${uri}.\n` +
        'Please start MongoDB (see "Dev login and screenshots" in CLAUDE.md), then run this again.',
    )
    process.exit(2)
  } finally {
    await probe.close()
  }
}

async function main(): Promise<void> {
  const uri = getMongodbUri()

  if (!isLocalUri(uri) && process.env.ALLOW_DEV_SEED !== '1') {
    console.error(
      `Refusing to seed a non-local database (${uri}). Set ALLOW_DEV_SEED=1 if this really is a dev database.`,
    )
    process.exit(1)
  }

  await assertReachable(uri)
  await connectMongo()
  await ensureIndexes()

  try {
    await register({ username: DEV_USERNAME, password: DEV_PASSWORD })
    console.log(`Created dev user "${DEV_USERNAME}".`)
  } catch (error) {
    if (!(error instanceof AppError && error.errorCode === ErrorCodes.USERNAME_TAKEN)) {
      throw error
    }
    // Reset the password so the documented credentials always work.
    const passwordHash = await bcrypt.hash(DEV_PASSWORD, 12)
    await getDb()
      .collection('users')
      .updateOne({ usernameNormalized: DEV_USERNAME.toLowerCase() }, { $set: { passwordHash } })
    console.log(`Dev user "${DEV_USERNAME}" already existed; password reset.`)
  }

  console.log(`Log in with username "${DEV_USERNAME}" and password "${DEV_PASSWORD}".`)
  await disconnectMongo()
}

main().catch(async (error) => {
  console.error(error)
  await disconnectMongo()
  process.exit(1)
})
