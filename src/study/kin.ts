// Carga de las personas del Árbol de la Vida (los datos los hace scripts/people.mjs).
import { build, type Kin, type Person, type Raw } from '../../shared/kin'
import { prefs } from '../lib/prefs'
import listUrl from './tree/people.json?url'
import refsUrl from './tree/refs.json?url'

const get = <T,>(u: string) => fetch(u).then((r) => { if (!r.ok) throw new Error('offline'); return r.json() as Promise<T> })
let all: Promise<Kin> | undefined, refs: Promise<number[][]> | undefined
export const kin = () => (all ??= get<Raw>(listUrl).then(build).catch((e) => { all = undefined; throw e }))
export const verseLists = () => (refs ??= get<number[][]>(refsUrl).then((r) => r.map((d) => { let n = 0; return d.map((x) => (n += x)) })).catch((e) => { refs = undefined; throw e }))
export const called = (p: Person) => p[prefs.lang]
export const also = (p: Person) => (prefs.lang === 'es' ? p.aes : p.aen)
/** Quiénes del árbol se nombran en un versículo. */
export async function kinAt(id: number): Promise<Person[]> { const [k, r] = await Promise.all([kin(), verseLists()]); return k.list.filter((p) => r[p.i]!.includes(id)) }
