import { readFile } from 'node:fs/promises'
import { validateBytes } from 'gltf-validator'

const bytes = await readFile(new URL('../public/c172/left-seat.glb', import.meta.url))
const { issues, info } = await validateBytes(bytes)
const { numErrors, numWarnings, messages } = issues
console.log({ numErrors, numWarnings, triangles: info.totalTriangleCount, draws: info.drawCallCount })
if (numWarnings || numErrors) {
  console.log(messages.filter(m => m.severity < 2).slice(0, 12))
  process.exitCode = 1
}
