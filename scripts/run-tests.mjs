// Compiles the pure logic under tests/ and runs unit + static project checks.
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join, resolve, dirname, relative } from 'node:path'
import { createRequire } from 'node:module'

const ROOT = resolve(import.meta.dirname, '..')
const MP = join(ROOT, 'miniprogram')
const tsc = join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc')

let failed = 0
const failures = []
function pass(label) { console.log(`  ok - ${label}`) }
function fail(label, detail) {
  failed += 1
  failures.push(`${label}${detail ? `: ${detail}` : ''}`)
  console.error(`  NOT OK - ${label}${detail ? `: ${detail}` : ''}`)
}
function check(condition, label, detail) {
  if (condition) pass(label)
  else fail(label, detail)
}

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    const stat = statSync(path)
    if (stat.isDirectory()) walk(path, out)
    else out.push(path)
  }
  return out
}

function exists(p) { return existsSync(p) }

function read(p) { return readFileSync(p, 'utf8') }

function getPath(obj, path) {
  return path.split('.').reduce((value, key) => (value == null ? undefined : value[key]), obj)
}

console.log('Compiling test bundle…')
const compile = spawnSync(process.execPath, [tsc, '-p', 'tsconfig.test.json'], {
  cwd: ROOT,
  encoding: 'utf8',
})
if (compile.status !== 0) {
  console.error(compile.stdout || '')
  console.error(compile.stderr || '')
  fail('TypeScript test build', `tsc exited ${compile.status}`)
} else {
  pass('TypeScript test build')
}

if (exists(join(ROOT, '.test-build', 'tests', 'core.js'))) {
  const unit = spawnSync(process.execPath, [join('.test-build', 'tests', 'core.js')], {
    cwd: ROOT,
    stdio: 'inherit',
  })
  if (unit.status !== 0) fail('Logic tests', `exited ${unit.status}`)
  else pass('Logic tests')
} else {
  fail('Logic tests', 'compiled test bundle missing')
}

console.log('\nStatic project checks')

// JSON validity
const jsonFiles = walk(MP).filter((file) => file.endsWith('.json'))
let jsonOk = true
for (const file of jsonFiles) {
  try { JSON.parse(read(file)) } catch (e) {
    jsonOk = false
    fail(`Invalid JSON ${relative(ROOT, file)}`, e.message)
  }
}
if (jsonOk) pass('All Mini Program JSON files parse')

const app = JSON.parse(read(join(MP, 'app.json')))
check(Array.isArray(app.pages) && app.pages.length >= 4, 'app.json declares pages')
for (const page of app.pages) {
  const base = join(MP, page)
  const missing = ['.ts', '.json', '.wxml', '.wxss'].filter((ext) => !exists(base + ext))
  check(missing.length === 0, `Page ${page} has all four files`, missing.join(', '))
}

// usingComponents paths
let componentOk = true
for (const file of jsonFiles) {
  let json
  try { json = JSON.parse(read(file)) } catch (e) { continue }
  const using = json.usingComponents || {}
  for (const [name, path] of Object.entries(using)) {
    const base = path.startsWith('/') ? join(MP, path.slice(1)) : join(dirname(file), path)
    const missing = ['.ts', '.json', '.wxml', '.wxss'].filter((ext) => !exists(base + ext))
    if (missing.length) {
      componentOk = false
      fail(`Component ${name} in ${relative(ROOT, file)}`, `missing ${missing.join(', ')}`)
    }
  }
}
if (componentOk) pass('All usingComponents paths resolve')

// Asset references
const sourceFiles = walk(MP).filter((file) => /\.(ts|wxml|wxss|json)$/.test(file))
const assetRefs = new Set()
for (const file of sourceFiles) {
  const text = read(file)
  const regex = /\/assets\/[A-Za-z0-9_./-]+\.(?:png|jpe?g|mp4|mp3|wav)/g
  let match
  while ((match = regex.exec(text))) assetRefs.add(match[0])
}
let assetsOk = true
for (const ref of assetRefs) {
  const path = join(MP, ref.slice(1))
  if (!exists(path)) {
    assetsOk = false
    fail(`Missing asset ${ref}`)
  }
}
if (assetsOk) pass(`All ${assetRefs.size} referenced assets exist`)
for (const mood of ['happy', 'excited', 'calm', 'grateful', 'neutral', 'tired', 'anxious', 'sad', 'frustrated']) {
  if (!exists(join(MP, 'assets', 'moods', `${mood}.png`))) fail(`Missing mood icon ${mood}`)
}
for (const nav of ['diary', 'wellbeing', 'insights', 'profile']) {
  if (!exists(join(MP, 'assets', 'icons', `nav-${nav}.png`))) fail(`Missing nav icon ${nav}`)
  if (!exists(join(MP, 'assets', 'icons', `nav-${nav}-active.png`))) fail(`Missing active nav icon ${nav}`)
}

// Prohibited network / cloud / upload code
const codeFiles = walk(MP).filter((file) => /\.(ts|wxml|wxss|json)$/.test(file))
const prohibited = [
  ['wx.uploadFile', /wx\.uploadFile/],
  ['wx.cloud', /wx\.cloud/],
  ['cloudPath', /cloudPath/],
  ['wx.request', /wx\.request/],
  ['HTTPS URL', /https?:\/\//],
  ['OpenAI key', /sk-[A-Za-z0-9]{10,}/],
]
let prohibitedOk = true
for (const file of codeFiles) {
  const text = read(file)
  for (const [label, regex] of prohibited) {
    if (regex.test(text)) {
      prohibitedOk = false
      fail(`Prohibited pattern “${label}” in ${relative(ROOT, file)}`)
    }
  }
}
if (prohibitedOk) pass('No upload, cloud, network, or external AI code')

// Japanese kana anywhere in the product
let kanaOk = true
for (const file of codeFiles) {
  if (/[぀-ヿ]/.test(read(file))) {
    kanaOk = false
    fail(`Japanese kana found in ${relative(ROOT, file)}`)
  }
}
if (kanaOk) pass('No Japanese kana in product source')

// WXML limitations / localization keys / handlers
const requireCompiled = createRequire(import.meta.url)
const dict = requireCompiled(join(ROOT, '.test-build', 'miniprogram', 'src', 'i18n', 'locales', 'en.js')).en

let wxmlOk = true
for (const file of walk(MP).filter((f) => f.endsWith('.wxml'))) {
  const text = read(file)
  if (/\.replace\s*\(/.test(text)) {
    wxmlOk = false
    fail(`Method call in WXML ${relative(ROOT, file)}`)
  }
  const keyRegex = /\btr\.([A-Za-z0-9_]+(?:\.[A-Za-z0-9_]+)+)/g
  let match
  while ((match = keyRegex.exec(text))) {
    const value = getPath(dict, match[1])
    if (typeof value !== 'string') {
      wxmlOk = false
      fail(`Missing i18n key tr.${match[1]} in ${relative(ROOT, file)}`)
    }
  }
}
if (wxmlOk) pass('WXML uses no method calls and all tr.* keys exist')

// TS translation keys
let tsKeysOk = true
for (const file of walk(MP).filter((f) => f.endsWith('.ts'))) {
  const text = read(file)
  const patterns = [
    /toastKey\('([^']+)'/g,
    /setNavigationTitle\('([^']+)'/g,
    /\bt\('([^']+)'/g,
    /translate\(dict,\s*'([^']+)'/g,
  ]
  for (const regex of patterns) {
    let match
    while ((match = regex.exec(text))) {
      if (typeof getPath(dict, match[1]) !== 'string') {
        tsKeysOk = false
        fail(`Missing i18n key ${match[1]} in ${relative(ROOT, file)}`)
      }
    }
  }
}
if (tsKeysOk) pass('All static translation keys exist')

// Event handlers exist in the matching page/component TS
let handlerOk = true
const wxmlFiles = walk(MP).filter((f) => f.endsWith('.wxml'))
for (const file of wxmlFiles) {
  const text = read(file)
  const tsFile = file.replace(/\.wxml$/, '.ts')
  if (!exists(tsFile)) continue
  const ts = read(tsFile)
  const regex = /(?:bind|catch)[A-Za-z:]*="([A-Za-z_][A-Za-z0-9_]*)"/g
  let match
  while ((match = regex.exec(text))) {
    const name = match[1]
    if (!new RegExp(`\\b${name}\\s*\\(`).test(ts)) {
      handlerOk = false
      fail(`Handler ${name} missing in ${relative(ROOT, tsFile)}`)
    }
  }
}
if (handlerOk) pass('Every WXML event handler exists in its page/component')

// Bundle budget
let bytes = 0
for (const file of walk(MP)) bytes += statSync(file).size
check(bytes < 2 * 1024 * 1024, `Mini Program package is under 2 MB (${(bytes / 1024 / 1024).toFixed(2)} MB)`)

console.log('\nStatic checks complete')
if (failures.length) {
  console.error(`\n${failures.length} static check(s) failed.`)
  process.exit(1)
}
console.log('All checks passed.')
