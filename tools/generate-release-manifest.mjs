#!/usr/bin/env node
// Run after building 42.tar.gz, before uploading the release.
// No dependencies beyond Node.js. Hash the exact compressed bytes on disk.
import { createHash, randomUUID } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { rename, rm, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const archivePath = resolve(process.argv[2] ?? '42.tar.gz')
const manifestPath = resolve(process.argv[3] ?? '42.release.json')
if (archivePath === manifestPath) throw new Error('Archive and manifest paths must differ')
const hash = createHash('sha256')
for await (const chunk of createReadStream(archivePath)) hash.update(chunk)
const digest = hash.digest()
const catalogHash = digest.subarray(0, 16).toString('base64url')
// Conservative invalidation: any archive change may affect shipped apps.
const timestamps = {
  '/apps.cbor': catalogHash,
  '/files.cbor': catalogHash,
  '/c/programs': catalogHash,
}
const metadata = JSON.stringify({ archive: digest.toString('base64url'), timestamps })
const revision = createHash('sha256').update(metadata).digest().subarray(0, 16).toString('base64url')
const temp = `${manifestPath}.${randomUUID()}.tmp`
try {
  await writeFile(temp, JSON.stringify({ revision, timestamps }, null, 2) + '\n', { flag: 'wx' })
  await rename(temp, manifestPath)
} finally {
  await rm(temp, { force: true })
}
console.log(`Wrote ${manifestPath} (revision ${revision})`)
