import { readFileSync } from 'node:fs'
import { PNG } from 'pngjs'

const png = PNG.sync.read(readFileSync(process.argv[2]))
const counts = new Map()
const q = (v) => Math.min(255, Math.round(v / 8) * 8)
for (let i = 0; i < png.data.length; i += 4) {
  if (png.data[i + 3] < 240) continue
  const key = `${q(png.data[i])},${q(png.data[i + 1])},${q(png.data[i + 2])}`
  counts.set(key, (counts.get(key) || 0) + 1)
}
const hex = (key) => `#${key.split(',').map((x) => Number(x).toString(16).padStart(2, '0')).join('').toUpperCase()}`
const all = [...counts.entries()].sort((a, b) => b[1] - a[1])
console.log('ALL')
for (const [key, count] of all.slice(0, 30)) console.log(hex(key), count)
console.log('ACCENTS')
let shown = 0
for (const [key, count] of all) {
  const [r, g, b] = key.split(',').map(Number)
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  if (min > 238) continue // near-white background
  if (max - min < 18) continue // grayscale text/shadows
  console.log(hex(key), count)
  shown += 1
  if (shown >= 80) break
}
