import { findRefs, span } from './refs'

const PART = 2600
/** Partes de lectura cómoda, cortadas entre párrafos o, si uno es muy largo, entre frases. */
export function partsOf(text: string): string[] {
  const out: string[] = []
  let now = ''
  const push = (x: string) => { if (now && now.length + x.length + 2 > PART) { out.push(now); now = '' } now += (now ? '\n\n' : '') + x }
  for (let p of text.split('\n')) {
    while (p.length > PART) { const cut = Math.max(p.lastIndexOf('. ', PART), p.lastIndexOf('? ', PART), p.lastIndexOf('; ', PART)) + 1 || PART; push(p.slice(0, cut)); p = p.slice(cut).trim() }
    if (p) push(p)
  }
  if (now) out.push(now)
  return out
}

/** La parte que más habla de un versículo: la que más veces lo cita, y con las citas más precisas. -1 si ninguna lo cita. */
export function startAt(parts: string[], id: number): number {
  const score = parts.map((s) => findRefs(s).reduce((n, r) => { const [a, z] = span(r.ref); return a <= id && z >= id ? n + 1 / (z - a + 1) : n }, 0))
  const best = Math.max(...score)
  return best ? score.indexOf(best) : -1
}
