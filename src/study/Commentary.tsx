// Comentarios clásicos junto al versículo. Son largos y están en inglés: se abren a un toque, por partes, y cada parte se puede traducir.
import { createResource, createSignal, For, Show } from 'solid-js'
import { partsOf, startAt } from '../../shared/parts'
import { fromSpan, label } from '../../shared/refs'
import { commentary, type Classic, type Remark } from '../bible/data'
import { Fold } from '../bible/Forms'
import { t, type Key } from '../lib/i18n'
import { prefs } from '../lib/prefs'
import { Rich } from '../lib/rich'
import { Failed, Icon, Loading } from '../lib/ui'

const google = (s: string) => `https://translate.google.com/?sl=en&tl=es&op=translate&text=${encodeURIComponent(s.replace(/\*\*/g, ''))}`

function Text(p: { x: Remark; id: number }) {
  const parts = partsOf(p.x.text)
  // Una sección puede abarcar medio capítulo: se abre por donde cita este versículo
  const found = p.x.intro || p.x.a === p.id ? 0 : startAt(parts, p.id), at = Math.max(0, found)
  const [from, setFrom] = createSignal(at), [n, setN] = createSignal(at + 1)
  return (
    <section class="com">
      <h4>{p.x.intro ? t('com_intro') : label(fromSpan(p.x.a, p.x.z), prefs.lang)}</h4>
      <Show when={p.x.cut && found < 0}><p class="dim">{t('com_short_of')}</p></Show>
      <Show when={from()}><button class="btn sm soft" onClick={() => setFrom(0)}>{t('com_start')}</button></Show>
      <For each={parts.slice(from(), n())}>{(s) => <>
        <div lang="en"><Rich text={s} /></div>
        <Show when={prefs.lang === 'es'}><a class="com-t" href={google(s)} target="_blank" rel="noopener noreferrer" title={t('com_google')}><Icon n="abc" size={18} />{t(parts.length > 1 ? 'com_tr_part' : 'com_tr')}</a></Show>
      </>}</For>
      <Show when={n() < parts.length}><button class="btn sm soft" onClick={() => setN(n() + 1)}>{t('com_more')} <small class="dim">{n()}/{parts.length}</small></button></Show>
      <Show when={p.x.cut && n() >= parts.length}><p class="dim">{t('com_cut')}</p></Show>
    </section>
  )
}
function Book(p: { which: Classic; id: number; by: Key }) {
  const [xs, { refetch }] = createResource(() => [p.which, p.id] as const, ([w, id]) => commentary(w, id))
  return (
    <Show when={!xs.error} fallback={<Failed retry={() => void refetch()} />}><Show when={!xs.loading} fallback={<Loading />}>
      <For each={xs()} fallback={<p class="dim">{t('com_none')}</p>}>{(x) => <Text x={x} id={p.id} />}</For>
      <p class="com-by">{t(p.by)}</p>
    </Show></Show>
  )
}
export function Commentaries(p: { id: number }) {
  return (
    <section class="coms" aria-label={t('com')}>
      <h3 class="sub">{t('com')}</h3>
      <p class="dim">{t('com_sub')}</p>
      <div class="folds">
        <Fold title={t('com_short')}><Book which="jfb" id={p.id} by="com_jfb" /></Fold>
        <Fold title={t('com_long')}><Book which="mhenry" id={p.id} by="com_mh" /></Fold>
      </div>
    </section>
  )
}
