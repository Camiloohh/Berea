// Descargas: qué Biblias y qué material de estudio están guardados en este dispositivo.
import { createResource, createSignal, For, onMount, Show } from 'solid-js'
import { STUDY } from '../../shared/packs'
import { t, type Key } from '../lib/i18n'
import { canSave, cancel, check, download, offline, packName, packs, remove } from '../lib/offline'
import { prefs, verName, VERSIONS } from '../lib/prefs'
import { Dialog, Icon } from '../lib/ui'
import { compared } from './Versions'

export default function Offline(p: { onClose: () => void }) {
  const [info] = createResource(() => packs().catch(() => null))
  const [used, { refetch }] = createResource(() => navigator.storage?.estimate?.().then((e) => e.usage ?? 0).catch(() => 0) ?? 0)
  const [all, setAll] = createSignal(false)
  onMount(() => void check())
  // Primero lo descargado, luego las de siempre; el resto, detrás de un toque
  const near = [...new Set([...VERSIONS.filter((v) => offline.have.includes(v.id)), ...compared()])], rest = VERSIONS.filter((v) => !near.includes(v))
  const mb = (kb?: number) => (kb ? t('mb', { n: Math.max(1, Math.round(kb / 1024)) }) : '')
  const Row = (q: { id: string; name: string; sub?: string }) => {
    const busy = () => offline.busy[q.id], have = () => offline.have.includes(q.id)
    return (
      <li>
        <div><b><bdi>{q.name}</bdi></b><small classList={{ bad: !!offline.fail[q.id] }} role={offline.fail[q.id] ? 'alert' : undefined}>{offline.fail[q.id] ? t(offline.fail[q.id]!) : [have() ? t('off_have') : mb(info()?.[q.id]?.kb), q.sub].filter(Boolean).join(' · ')}</small>
          <Show when={busy() !== undefined}><progress max="1" value={busy()} aria-label={q.name} /></Show></div>
        <Show when={busy() === undefined} fallback={<button class="icon" aria-label={`${t('cancel')}: ${q.name}`} onClick={() => cancel(q.id)}><Icon n="x" /></button>}>
          <Show when={have()} fallback={<button class="icon on" aria-label={`${t('off_get')}: ${q.name}`} title={t('off_get')} onClick={() => void download(q.id).then(() => refetch())}><Icon n="get" /></button>}>
            <button class="icon" aria-label={`${t('delete')}: ${q.name}`} title={t('delete')} onClick={() => void remove(q.id).then(() => refetch())}><Icon n="trash" /></button>
          </Show>
        </Show>
      </li>
    )
  }
  return (
    <Dialog title={t('off')} onClose={p.onClose}>
      <p class="dim">{t(canSave ? 'off_sub' : 'off_cant')}</p>
      <Show when={canSave}><div class="off">
        <h3>{t('off_bibles')}</h3>
        <ul class="plain"><For each={all() ? [...near, ...rest] : near}>{(v) => <Row id={v.id} name={verName(v, prefs.lang)} />}</For></ul>
        <Show when={!all()}><button class="link" onClick={() => setAll(true)}>{t('off_more', { n: rest.length })}</button></Show>
        <h3>{t('tools')}</h3>
        <ul class="plain"><For each={STUDY}>{(id) => <Row id={id} name={packName(id)} sub={t(`off_${id}_s` as Key)} />}</For></ul>
        <Show when={used()}><p class="dim">{t('off_used', { x: mb(used()! / 1024) })}</p></Show>
      </div></Show>
    </Dialog>
  )
}
