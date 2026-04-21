#!/usr/bin/env node
/**
 * Restores original TypeScript source from inline base64 sourcemaps.
 * Overwrites compiled files with their original source content.
 */

const fs = require('fs')
const path = require('path')
const { execSync } = require('child_process')

const srcDir = path.join(__dirname, 'restored-src/src')

const files = execSync(
  `find ${srcDir} -type f \\( -name "*.ts" -o -name "*.tsx" \\)`,
  { encoding: 'utf8' }
).trim().split('\n').filter(Boolean)

let restored = 0
let skipped = 0
let failed = 0

for (const filePath of files) {
  const content = fs.readFileSync(filePath, 'utf8')
  const match = content.match(/\/\/# sourceMappingURL=data:application\/json;charset=utf-8;base64,([A-Za-z0-9+/=]+)/)
  if (!match) {
    skipped++
    continue
  }

  try {
    const mapJson = JSON.parse(Buffer.from(match[1], 'base64').toString('utf8'))
    if (!mapJson.sourcesContent || !mapJson.sourcesContent[0]) {
      skipped++
      continue
    }

    const original = mapJson.sourcesContent[0]
    fs.writeFileSync(filePath, original, 'utf8')
    restored++
  } catch (e) {
    console.error(`FAILED: ${filePath}`, e.message)
    failed++
  }
}

console.log(`Done: ${restored} restored, ${skipped} skipped (no sourcemap), ${failed} failed`)
