// Biblias enteras y material de estudio guardados en el dispositivo, para usarlos sin internet.
// Van al mismo sitio donde public/sw.js guarda lo que se abre: lo ya leído no se vuelve a bajar.
import { createStore, produce } from 'solid-js/store'
import { STUDY, versionFiles, type Pack } from '../../shared/packs'
import { version, verShort } from '../../shared/versions'
import { t, type Key } from './i18n'
import { prefs } from './prefs'
import { toast } from './toast'

const BIBLE = 'bible-2', APP = 'app-1', KEY = 'packs' // los nombres de public/sw.js
export const canSave = 'caches' in window && 'serviceWorker' in navigator
/** Descargas terminadas en este dispositivo. */
const read = (): string[] => { try { const x = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return Array.isArray(x) ? x : [] } catch { return [] } }
interface Now { have: string[]; busy: Record<string, number>; fail: Record<string, Key> } // busy: de 0 a 1
export const [offline, set] = createStore<Now>({ have: read(), busy: {}, fail: {} })
const keep = (have: string[]) => { set('have', have); try { localStorage.setItem(KEY, JSON.stringify(have)) } catch { /* modo privado */ } }

let list: Promise<Record<string, Pack>> | undefined
export const packs = () => (list ??= fetch('/bible/packs.json', { headers: { 'X-Pack': '1' } }).then((r) => { if (!r.ok) throw new Error('offline'); return r.json() }).catch((e) => { list = undefined; throw e }))
const files = async (id: string): Promise<string[]> => ((STUDY as readonly string[]).includes(id) ? (await packs())[id]!.f! : versionFiles(id))
const stored = async () => new Set((await (await caches.open(BIBLE)).keys()).map((r) => new URL(r.url).pathname))

/** El navegador puede borrar lo guardado si se queda sin espacio: se comprueba de verdad qué sigue entero. */
export async function check() {
  if (!canSave) return
  const now = await stored(), ok: string[] = []
  for (const id of offline.have) if (await files(id).then((f) => f.every((x) => now.has('/bible/' + x)), () => true)) ok.push(id)
  if (ok.length !== offline.have.length) keep(ok)
}

const stops = new Map<string, AbortController>()
export const cancel = (id: string) => stops.get(id)?.abort()
export async function download(id: string) {
  if (stops.has(id)) return
  const stop = new AbortController(); stops.set(id, stop)
  set(produce((s) => { s.busy[id] = 0; delete s.fail[id] }))
  try {
    void navigator.storage?.persist?.() // pide que no se borre solo
    const cache = await caches.open(BIBLE), had = await stored(), all = await files(id), todo = all.filter((f) => !had.has('/bible/' + f)).reverse()
    let done = all.length - todo.length, shown = 0
    const one = async (f: string) => {
      for (let k = 0; ; k++) {
        try {
          const r = await fetch('/bible/' + f, { headers: { 'X-Pack': '1' }, signal: stop.signal })
          if (!r.ok || r.headers.get('content-type')?.includes('html')) throw new Error('offline')
          await cache.put('/bible/' + f, r); return
        } catch (e) { if (stop.signal.aborted || k > 1 || (e as Error).name === 'QuotaExceededError') throw e; await new Promise((r) => setTimeout(r, 700 * (k + 1))) }
      }
    }
    // De a seis: rápido sin ahogar a un equipo modesto
    await Promise.all(Array.from({ length: 6 }, async () => { for (let f; (f = todo.pop()) && !stop.signal.aborted;) { await one(f); done++; if (done / all.length - shown > 0.01) set('busy', id, (shown = done / all.length)) } }))
    if (stop.signal.aborted) return
    await saveApp()
    if (!offline.have.includes(id)) keep([...offline.have, id])
    toast(t('off_done', { x: packName(id) }))
  } catch (e) {
    if (!stop.signal.aborted) set('fail', id, (e as Error).name === 'QuotaExceededError' ? 'off_full' : 'off_cut')
    stop.abort()
  } finally { stops.delete(id); set(produce((s) => { delete s.busy[id] })) }
}
export async function remove(id: string) {
  const cache = await caches.open(BIBLE)
  keep(offline.have.filter((x) => x !== id))
  await Promise.all((await files(id)).map((f) => cache.delete('/bible/' + f)))
}
export const packName = (id: string) => ((STUDY as readonly string[]).includes(id) ? t(`off_${id}` as Key) : verShort(version(id), prefs.lang))

/** Guarda también la propia web: sus páginas se descargan al abrirse, y sin internet no llegarían. */
async function saveApp() {
  const list = await fetch('/app.json', { cache: 'no-cache', headers: { 'X-Pack': '1' } }).then((r): string[] | Promise<string[]> => (r.ok && r.headers.get('content-type')?.includes('json') ? (r.json() as Promise<string[]>) : [])).catch((): string[] => [])
  if (!list.length) return // en desarrollo no existe
  const cache = await caches.open(APP), had = new Map((await cache.keys()).map((r) => [new URL(r.url).pathname, r]))
  await Promise.all(list.map(async (p) => { if (!had.has(p)) { const r = await fetch(p, { headers: { 'X-Pack': '1' } }); if (r.ok) await cache.put(p, r) } }))
  if (!had.has('/')) { const r = await fetch('/', { headers: { 'X-Pack': '1' } }); if (r.ok) await cache.put('/', r) }
  // Los de una versión anterior de la web ya no hacen falta
  for (const [p, r] of had) if (p.startsWith('/assets/') && !list.includes(p)) await cache.delete(r)
}
/** Con algo descargado, la web guardada se pone al día sola cuando hay internet. */
export const refreshApp = () => { if (canSave && offline.have.length && navigator.onLine) void saveApp().catch(() => {}) }
