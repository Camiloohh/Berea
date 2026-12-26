// Cómo se escriben las fechas de la línea de tiempo.
import { norm } from '../../shared/refs'
import type { Fact } from '../../shared/timeline'
import { t } from '../lib/i18n'

export const LAST = 100 // donde termina la línea: lo que llega hasta aquí continúa después
const full = (y: number) => (y < 0 ? t('bc', { n: -y }) : t('ad', { n: y }))
export function dates(f: Fact): string {
  const a = f.from.y, z = f.to.y
  const s = z === LAST ? t('tl_since', { x: full(a) }) : a === z ? full(a) : (a < 0) === (z < 0) ? (a < 0 ? t('bc', { n: `${-a}-${-z}` }) : t('ad', { n: `${a}-${z}` })) : `${full(a)} - ${full(z)}`
  return f.from.about || f.to.about ? t('about_y', { x: s }) : s
}
export const factKey = (f: Fact) => `${norm(f.es).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${Math.abs(f.from.y)}`
