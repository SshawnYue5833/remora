let counter = 0

export function newId(prefix = 'r'): string {
  counter = (counter + 1) % 100000
  return `${prefix}-${Date.now().toString(36)}-${counter.toString(36)}`
}
