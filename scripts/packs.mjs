// Qué archivos forman cada descarga para usar sin internet, y cuánto pesan ya comprimidos.
// Se ejecuta al final de `npm run data`; también solo: node scripts/packs.mjs
import { readdirSync } from 'node:fs'
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { gzip } from 'node:zlib'
import { VERSIONS } from '../shared/versions.ts'

const OUT = join(import.meta.dirname, '../public/bible'), zip = promisify(gzip)
const all = (dir) => readdirSync(join(OUT, dir), { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => join(f.parentPath, f.name).slice(OUT.length + 1).replaceAll('\\', '/')).sort()
const STUDY = { words: ['il', 'gram', 'strong', 'etym', 'dict', 'conc'], refs: ['xref'], jfb: ['com/jfb'], mhenry: ['com/mhenry'] }

export async function makePacks() {
  const out = {}, todo = []
  for (const id of [...VERSIONS.map((v) => v.id), ...Object.keys(STUDY)]) {
    const files = (STUDY[id] ?? [id]).flatMap(all).filter((f) => !/\/s\d+\.json$/.test(f)) // la web no usa esos
    // Los archivos de una versión se deducen (shared/packs.ts); los de estudio van en la lista
    out[id] = { n: files.length, kb: 0, ...(STUDY[id] && { f: files }) }
    for (const f of files) todo.push([out[id], f])
  }
  await Promise.all(Array.from({ length: 16 }, async () => { for (let x; (x = todo.pop());) { const z = await zip(await readFile(join(OUT, x[1]))); x[0].kb += z.length / 1024 } }))
  for (const x of Object.values(out)) x.kb = Math.round(x.kb)
  await writeFile(join(OUT, 'packs.json'), JSON.stringify(out))
  return out
}
if (process.argv[1] === import.meta.filename) console.log(Object.entries(await makePacks()).map(([k, x]) => `${k} ${x.n} archivos, ${(x.kb / 1024).toFixed(1)} MB`).join('\n'))
