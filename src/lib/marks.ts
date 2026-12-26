// Estudio personal. Vive primero en el dispositivo (funciona sin cuenta y sin conexión)
// y, si la persona entra con su cuenta, se sincroniza: gana siempre el cambio más reciente.
import { batch, createSignal } from 'solid-js'
import type { Mark } from '../../shared/types'
import type { Ver } from './prefs'
import { api, setAskLogin, user } from './session'
import { toast } from './toast'
import { t } from './i18n'
import { unvid } from '../../shared/refs'

export interface Highlight { v: number; c: number; ver?: Ver; s?: number; e?: number } // sin ver/s/e = versículo entero
export interface Note { a: number; z: number; text: string }
export interface MyLink { a1: number; z1: number; a2: number; z2: number; note: string; pub?: number }
export interface Ribbon { v: number }

interface Saved { owner: number; since: number; items: Record<string, [string | null, number]>; dirty: string[] }
const KEY = 'study'
const load = (): Saved => {
  try { const s = JSON.parse(localStorage.getItem(KEY)!); if (s?.items) return s } catch { /* vacío o dañado */ }
  return { owner: 0, since: 0, items: {}, dirty: [] }
}
let db = load()
const cache = new Map<string, unknown>()
const [rev, bump] = createSignal(0)
export { rev as marksRev }

let saveTimer = 0
const persist = () => { clearTimeout(saveTimer); saveTimer = 0; try { localStorage.setItem(KEY, JSON.stringify(db)) } catch { /* sin espacio */ } }
const later = () => { if (!saveTimer) saveTimer = window.setTimeout(persist, 400) }
addEventListener('pagehide', () => { if (saveTimer) persist(); void sync() })
// Otra pestaña cambió algo: adoptamos su versión
window.addEventListener('storage', (e) => { if (e.key === KEY) { db = load(); cache.clear(); bump((n) => n + 1) } })

export function get<T>(id: string): T | undefined {
  rev()
  if (!cache.has(id)) { const raw = db.items[id]?.[0]; cache.set(id, raw ? JSON.parse(raw) : undefined) }
  return cache.get(id) as T | undefined
}
export function list<T>(kind: string): [string, T][] {
  rev()
  const out: [string, T][] = []
  for (const id in db.items) if (id.startsWith(kind + ':') && db.items[id]![0]) out.push([id, get<T>(id)!])
  return out
}
export const updatedAt = (id: string) => db.items[id]?.[1] ?? 0

export function put(id: string, value: unknown) {
  const data = value === null ? null : JSON.stringify(value)
  if ((db.items[id]?.[0] ?? null) === data) return
  db.items[id] = [data, Date.now()]
  cache.delete(id)
  if (!db.dirty.includes(id)) db.dirty.push(id)
  bump((n) => n + 1)
  later()
  if (user()) { clearTimeout(syncTimer); syncTimer = window.setTimeout(sync, 2500) }
  else if (data && /^(hl|note|link|nb):/.test(id)) nudge()
}
let nudged = !!sessionStorage.getItem('nudged')
function nudge() {
  if (nudged) return
  nudged = true
  sessionStorage.setItem('nudged', '1')
  toast(t('guest_saved'), { label: t('login'), run: () => setAskLogin(true) })
}

let syncTimer = 0, busy = false
export async function sync(): Promise<void> {
  const u = user()
  if (!u || busy) return
  busy = true
  try {
    if (db.owner !== u.id) {
      // Lo hecho como invitado se suma a la cuenta; lo de otra cuenta, no.
      db = db.owner ? { owner: u.id, since: 0, items: {}, dirty: [] } : { ...db, owner: u.id, since: 0, dirty: Object.keys(db.items) }
      cache.clear()
    }
    for (let more = true, changed = false; more;) {
      const ids = db.dirty.slice(0, 40)
      const items: Mark[] = ids.map((id) => ({ id, data: db.items[id]![0], updated: db.items[id]![1] }))
      const r = await api<{ items: Mark[]; since: number; more: boolean }>('/sync', { since: db.since, items })
      for (const m of r.items) {
        const mine = db.items[m.id]
        if (!mine || m.updated > mine[1]) { db.items[m.id] = [m.data, m.updated]; cache.delete(m.id); changed = true }
      }
      // Solo dejan de estar pendientes los que no cambiaron mientras se enviaban
      const sent = new Map(items.map((m) => [m.id, m.updated]))
      db.dirty = db.dirty.filter((id) => sent.get(id) !== undefined ? db.items[id]![1] > sent.get(id)! : true)
      db.since = r.since
      more = r.more || db.dirty.length > 0
      if (!more && changed) bump((n) => n + 1)
      persist()
    }
  } catch { /* se reintenta con el próximo cambio o al volver a la página */ } finally { busy = false }
}
addEventListener('online', () => void sync())
document.addEventListener('visibilitychange', () => { if (!document.hidden) void sync() })

/** Al salir, el estudio ya está en la cuenta: se retira del dispositivo por si es compartido. */
export function forget() { strokes = []; setUndoable(0); db = { owner: 0, since: 0, items: {}, dirty: [] }; cache.clear(); persist(); bump((n) => n + 1) }

// ---------- Consultas para pintar la página ----------
interface ChapterMarks { hl: Map<number, Highlight[]>; notes: Set<number>; links: Set<number> }
let byCh = new Map<number, ChapterMarks>(), byChRev = -1
export function chapterMarks(b: number, c: number): ChapterMarks {
  if (byChRev !== rev()) {
    byChRev = rev(); byCh = new Map()
    const at = (id: number) => { const k = Math.floor(id / 1000); let e = byCh.get(k); if (!e) byCh.set(k, (e = { hl: new Map(), notes: new Set(), links: new Set() })); return e }
    for (const [, h] of list<Highlight>('hl')) { const m = at(h.v).hl, v = h.v % 1000; m.set(v, [...(m.get(v) ?? []), h]) }
    for (const [, n] of list<Note>('note')) at(n.a).notes.add(n.a % 1000)
    for (const [, l] of list<MyLink>('link')) { at(l.a1).links.add(l.a1 % 1000); at(l.a2).links.add(l.a2 % 1000) }
  }
  return byCh.get(b * 1000 + c) ?? { hl: new Map(), notes: new Set(), links: new Set() }
}

// Cada trazo recuerda lo que había antes, para poder deshacerlo
let strokes: [string, string | null][][] = [], stroke: [string, string | null][] | null = null
const [undoable, setUndoable] = createSignal(0)
export { undoable }
const mark = (id: string, h: Highlight | null) => { stroke?.push([id, db.items[id]?.[0] ?? null]); put(id, h) }
const recorded = (run: () => void) => { stroke = []; batch(run); if (stroke.length) strokes = [...strokes.slice(-49), stroke]; stroke = null; setUndoable(strokes.length) }
export function undo() {
  const s = strokes.pop()
  if (s) batch(() => { for (const [id, raw] of s.reverse()) put(id, raw ? JSON.parse(raw) : null) })
  setUndoable(strokes.length)
}
export const erase = (ids: string[]) => recorded(() => ids.forEach((id) => mark(id, null)))

/** Subraya versículos o fragmentos. color 0 = quitar. `len` es el largo del versículo. */
export const paint = (parts: { v: number; s?: number; e?: number; len?: number }[], color: number, ver: Ver) => recorded(() => {
  for (const p of parts) {
    const whole = p.s === undefined
    for (const [id, h] of list<Highlight>('hl')) {
      if (h.v !== p.v) continue
      if (whole) { mark(id, null); continue }
      if (h.s === undefined) {
        // Borrar unas palabras de un versículo entero deja marcado el resto
        if (!color) { mark(id, null); if (p.len) { if (p.s! > 0) add({ v: p.v, c: h.c, ver, s: 0, e: p.s }); if (p.e! < p.len) add({ v: p.v, c: h.c, ver, s: p.e, e: p.len }) } }
        continue
      }
      if (h.ver !== ver || h.s >= p.e! || h.e! <= p.s!) continue
      // El trazo nuevo recorta los que pisa
      mark(id, null)
      if (h.s < p.s!) add({ ...h, e: p.s })
      if (h.e! > p.e!) add({ ...h, s: p.e })
    }
    if (color) add(whole ? { v: p.v, c: color } : { v: p.v, c: color, ver, s: p.s, e: p.e })
  }
})
const add = (h: Highlight) => mark(h.s === undefined ? `hl:${h.v}` : `hl:${h.v}.${h.ver}.${h.s}.${h.e}`, h)

export const noteId = (a: number) => `note:${a}`
export const where = (id: number) => unvid(id)
