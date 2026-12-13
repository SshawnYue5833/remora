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
const all = [...counts.entries()]
const groups = {
  yellow: ([r, g, b]) => r > 200 && g > 150 && b < 140,
  orange: ([r, g, b]) => r > 180 && g >= 80 && g <= 175 && b < 120,
  red: ([r, g, b]) => r > 150 && r > g + 45 && r > b + 45,
  blue: ([r, g, b]) => b > 150 && b > r + 35 && b > g + 5,
  green: ([r, g, b]) => g > 100 && g > r + 20 && g > b + 10,
}
for (const [name, test] of Object.entries(groups)) {
  console.log(`== ${name}`)
  const list = all
    .filter(([key]) => test(key.split(',').map(Number)))
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
  for (const [key, count] of list) console.log(hex(key), count)
}
