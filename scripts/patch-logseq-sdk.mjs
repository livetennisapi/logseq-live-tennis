import { createHash } from 'node:crypto'
import { existsSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs'

const dist = new URL('../node_modules/@logseq/libs/dist/', import.meta.url)
const entry = new URL('lsplugin.user.js', dist)
const license = new URL('lsplugin.user.js.LICENSE.txt', dist)
const upstreamHash = 'fbf51e570989ac2eccbd726816ef8a619612fb6c047dfe39cc2c9103b12b4669'
const patchedHash = 'b12b2724f4e8de4c8868af1889b8b038ac5b665b827148b45bedd63b662241fd'
const licenseHash = 'eaef646c071bbc3a1bf13a78df5374bccc39042e74083e9932673fd719c0335a'
const hash = (data) => createHash('sha256').update(data).digest('hex')

function patch() {
  const source = readFileSync(entry, 'utf8')
  const sourceHash = hash(source)
  if (sourceHash === patchedHash && !existsSync(license)) return

  if (sourceHash !== upstreamHash || hash(readFileSync(license)) !== licenseHash) {
    throw new Error('SDK bundle or license differs from the expected @logseq/libs 0.0.17 files')
  }

  // Only webpack module 856 is DOMPurify. Module 729 and later modules stay intact.
  const start = source.indexOf(',856:function(e){')
  const end = source.indexOf(',729:e=>{', start)
  const banner = '/*! For license information please see lsplugin.user.js.LICENSE.txt */\n'
  const patched = (source.slice(banner.length, start) + source.slice(end))
    .replace('t=(n(856),n(996))', 't=n(996)')

  if (hash(patched) !== patchedHash) throw new Error('Unexpected patched SDK bundle')

  writeFileSync(entry, patched)
  // The upstream sidecar contains only the removed module's notice.
  unlinkSync(license)
  console.log('Removed unused DOMPurify from @logseq/libs 0.0.17')
}

try {
  patch()
} catch (error) {
  console.error('Logseq SDK patch failed:', error.message)
  process.exitCode = 1
}
