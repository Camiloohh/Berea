// Mis planes de lectura. Cada día es una marca aparte (qué lecturas llevo, en bits):
// así no se pisan dos dispositivos que marcan días distintos.
import { batch, createSignal } from 'solid-js'
import { planName, readings, type Own, type Reading } from '../../shared/plans'
import { get, list, put } from './marks'
import { prefs } from './prefs'
import { api, user } from './session'
import type { GroupPlan } from '../../shared/types'

export interface MyPlan { p: string; own?: Own; s: string; g?: number } // s: primer día, «2026-12-26»; g: el grupo que lo lee
export interface Active { id: string; name: string; plan: MyPlan; days: Reading[][]; next: number; done: number; late: number }

const DAY = 864e5
export const dayStr = (ms = Date.now()) => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
/** Días entre dos fechas, sin que estorbe el cambio de hora. */
export const between = (a: string, z: string) => Math.round((Date.parse(z + 'T00:00Z') - Date.parse(a + 'T00:00Z')) / DAY)
export const plusDays = (s: string, n: number) => new Date(Date.parse(s + 'T00:00Z') + n * DAY).toISOString().slice(0, 10)
const okDate = (s: unknown): s is string => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) && !Number.isNaN(Date.parse(s))

export const full = (day: Reading[]) => 2 ** day.length - 1
export const mask = (id: string, i: number) => get<number>(`pd:${id}.${i}`) ?? 0
export const start = (p: string, s: string, own?: Own) => { const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6); put(`pl:${id}`, { p, s, ...(own && { own }) }); return id }
export const drop = (id: string) => batch(() => { for (const [k] of list('pd')) if (k.startsWith(`pd:${id}.`)) put(k, null); put(`pl:${id}`, null) })
export const setMask = (id: string, i: number, m: number) => { put(`pd:${id}.${i}`, m || null); report(id) }
export const toggle = (id: string, i: number, k: number) => setMask(id, i, mask(id, i) ^ (1 << k))
/** La siguiente lectura pasa a ser la de hoy: atrasarse no obliga a leer de golpe. */
export const reschedule = (a: Active) => put(`pl:${a.id}`, { ...a.plan, s: plusDays(dayStr(), -a.next) })

export function active(id: string): Active | undefined {
  const plan = get<MyPlan>(`pl:${id}`)
  if (!plan || !okDate(plan.s)) return
  const days = readings(plan.p, plan.own)
  if (!days.length) return
  let done = 0, next = days.length
  days.forEach((d, i) => { if ((mask(id, i) & full(d)) === full(d)) done++; else if (next > i) next = i })
  return { id, plan, days, done, next, name: planName(plan.p, plan.own, prefs.lang), late: next < days.length ? between(plan.s, dayStr()) - next : 0 }
}
/** Los que están en marcha, primero el que empezó hace menos. */
export const mine = (): Active[] => list<MyPlan>('pl').sort((a, z) => (a[0] < z[0] ? 1 : -1)).flatMap(([k]) => active(k.slice(3)) ?? [])
/** El plan cuya lectura de hoy termina en uno de estos capítulos, si alguno. */
export function dueAt(b: number, c1: number, c2: number): { plan: Active; k: number; r: Reading } | undefined {
  const lo = b * 1e6 + c1 * 1000, hi = b * 1e6 + c2 * 1000 + 999
  for (const plan of mine()) {
    const day = plan.days[plan.next]; if (!day || plan.late < 0) continue
    const k = day.findIndex(([, z], i) => z >= lo && z <= hi && !(mask(plan.id, plan.next) & (1 << i)))
    if (k >= 0) return { plan, k, r: day[k]! }
  }
}

// ---- el plan que lee un grupo ----
export const groupPlan = (g: number, k: string) => `g${g}-${k}`
/** Pone el plan del grupo entre los míos, o lo retira si el grupo lo cambió, lo dejó o ya no estoy. */
export function joinPlan(g: number, plan: GroupPlan | null) {
  const id = plan && groupPlan(g, plan.k)
  batch(() => {
    for (const [k, x] of list<MyPlan>('pl')) if (x.g === g && k !== `pl:${id}`) drop(k.slice(3))
    if (id && !get(`pl:${id}`)) put(`pl:${id}`, { p: plan.p, s: plan.s, g, ...(plan.own && { own: plan.own }) } satisfies MyPlan)
  })
}
/** Sube cada vez que el servidor recibe mi avance. */
export const [reported, setReported] = createSignal(0)
const timers = new Map<string, number>()
function report(id: string) {
  const g = get<MyPlan>(`pl:${id}`)?.g
  if (!g || !user()) return
  clearTimeout(timers.get(id))
  timers.set(id, window.setTimeout(() => {
    const a = active(id); if (!a) return
    const days = a.days.flatMap((d, i) => ((mask(id, i) & full(d)) === full(d) ? [i] : []))
    // Sin conexión no pasa nada: se envía entero con la próxima marca o al abrir el grupo
    api(`/groups/${g}/days`, { k: id.slice(id.indexOf('-') + 1), days }, 'PUT').then(() => setReported((n) => n + 1), () => {})
  }, 800))
}
/** Al abrir el grupo: si aquí hay más leído de lo que el servidor sabe, se le cuenta. */
export const catchUp = (id: string, known: number) => { if ((active(id)?.done ?? 0) > known) report(id) }
