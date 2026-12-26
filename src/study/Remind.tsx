// Recordatorio diario en el calendario de la persona: suena aunque Berea esté cerrada y no hace falta darnos nada.
import { createSignal } from 'solid-js'
import { t } from '../lib/i18n'
import { dayStr } from '../lib/plans'
import { Dialog, Icon } from '../lib/ui'
import { saveFile } from './file'

const esc = (s: string) => s.replace(/[\\;,]/g, (c) => '\\' + c).replace(/\n/g, '\\n')
const two = (n: number) => String(n).padStart(2, '0')
/** Hora local sin zona: suena a la misma hora aunque se viaje. */
export function times(hour: string, now = new Date()) {
  const [h, m] = hour.split(':').map(Number) as [number, number], at = (x: Date) => `${x.getFullYear()}${two(x.getMonth() + 1)}${two(x.getDate())}T${two(x.getHours())}${two(x.getMinutes())}00`
  const a = new Date(now); a.setHours(h, m, 0, 0); if (a <= now) a.setDate(a.getDate() + 1)
  return [at(a), at(new Date(a.getTime() + 15 * 60_000))] as const
}
export function ics(name: string, url: string, hour: string, count: number, now = new Date()) {
  const [a, z] = times(hour, now), stamp = now.toISOString().replace(/[-:]|\.\d+/g, '')
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Berea//Plan//ES', 'BEGIN:VEVENT', `UID:${stamp}-${Math.random().toString(36).slice(2, 10)}@berea`, `DTSTAMP:${stamp}`, `DTSTART:${a}`, `DTEND:${z}`, `RRULE:FREQ=DAILY;COUNT=${count}`, `SUMMARY:${esc(name)}`, `DESCRIPTION:${esc(url)}`, `URL:${url}`, 'TRANSP:TRANSPARENT', 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(name)}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n')
}
export default function Remind(p: { name: string; path: string; days: number; onClose: () => void }) {
  const [hour, setHour] = createSignal('07:00')
  const url = () => location.origin + p.path, title = () => `Berea: ${p.name}`
  const google = () => { const [a, z] = times(hour() || '07:00'); return `https://calendar.google.com/calendar/render?${new URLSearchParams({ action: 'TEMPLATE', text: title(), dates: `${a}/${z}`, details: url(), recur: `RRULE:FREQ=DAILY;COUNT=${p.days}` })}` }
  const file = () => { saveFile(new Blob([ics(title(), url(), hour() || '07:00', p.days)], { type: 'text/calendar' }), `berea-${dayStr()}.ics`); p.onClose() }
  return (
    <Dialog title={t('pl_remind')} onClose={p.onClose}>
      <p class="dim">{t('pl_remind_sub')}</p>
      <label class="row"><span>{t('pl_hour')}</span><input class="field sel" type="time" value={hour()} onInput={(e) => setHour(e.currentTarget.value)} /></label>
      <a class="btn main wide" href={google()} target="_blank" rel="noopener" onClick={() => setTimeout(p.onClose, 100)}>{t('pl_google')}</a>
      <button class="btn wide" onClick={file}><Icon n="get" size={20} />{t('pl_ics')}</button>
    </Dialog>
  )
}
