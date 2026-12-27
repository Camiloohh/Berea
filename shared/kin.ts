// Las personas del Árbol de la Vida y su parentesco (los datos los hace scripts/people.mjs).
export interface Person {
  i: number; id: string; es: string; en: string; aes: string; aen: string
  up: Person | null; ma: Person | null; kids: Person[]; mates: Person[]
  /** Se sabe de qué familia viene, pero no la lista de generaciones. */
  loose: boolean; female: boolean
  /** Versículos en los que se nombra y descendientes que cuelgan de esta persona. */
  n: number; all: number
}
export interface Kin { list: Person[]; by: Map<string, Person>; root: Person; jesus: Person; mary: Person; heli: Person; david: Person; matthew: Person[]; luke: Person[] }
export type Row = [string, string, string | 0, number, number, number, number, string?, string?]
export interface Raw { people: Row[]; pairs: [number, number][] }

/** De una persona hasta Adán, empezando por ella. */
export const line = (p: Person | null): Person[] => { const out: Person[] = []; for (let x = p; x; x = x.up) out.push(x); return out }
export function build(raw: Raw): Kin {
  const list = raw.people.map(([id, es, en, , , f, n, aes = '', aen = ''], i): Person => ({ i, id, es, en: en || es, aes, aen, up: null, ma: null, kids: [], mates: [], loose: !!(f & 2), female: !!(f & 1), n, all: 0 }))
  raw.people.forEach(([, , , up, ma], i) => { const p = list[i]!; p.ma = list[ma] ?? null; if (up >= 0) { p.up = list[up]!; p.up.kids.push(p) } })
  for (const [a, b] of raw.pairs) { list[a]!.mates.push(list[b]!); list[b]!.mates.push(list[a]!) }
  for (const p of list) for (let x = p.up; x; x = x.up) x.all++
  const by = new Map(list.map((p) => [p.id, p])), jesus = by.get('jesus')!, matthew = line(jesus).reverse()
  const heli = by.get('heli')!, luke = [...line(heli).reverse(), jesus]
  return { list, by, root: matthew[0]!, jesus, mary: jesus.ma!, heli, david: by.get('david')!, matthew, luke }
}
