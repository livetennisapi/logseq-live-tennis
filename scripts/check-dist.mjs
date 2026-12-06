import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const dist = fileURLToPath(new URL('../dist/', import.meta.url))
const markers = /dompurify|\b2\.3\.8\b|sanitize|lsplugin\.user\.js\.LICENSE\.txt/i
let bundleFound = false

function scan(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) {
      scan(path)
    } else {
      const source = readFileSync(path, 'utf8')
      if (/\.[cm]?js$/i.test(entry.name) && source.trim()) bundleFound = true
      const match = entry.name.match(markers) ?? source.match(markers)
      if (match) throw new Error(`Unexpected sanitizer marker "${match[0]}" in ${path}`)
    }
  }
}

scan(dist)
if (!bundleFound) throw new Error('No JavaScript bundle found in dist')
console.log('No DOMPurify markers found in dist')
