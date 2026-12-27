// En el panel de estudio: lo que la profecía, la historia y el mapa dicen de este versículo.
import { createResource, For, Show } from 'solid-js'
import { passageAt } from '../../shared/places'
import { echoesOf, REV } from '../../shared/revelation'
import { FACTS } from '../../shared/timeline'
import { t } from '../lib/i18n'
import { prefs } from '../lib/prefs'
import { Icon } from '../lib/ui'
import { Cite } from './bits'
import { spotName, spotsAt } from './geo'
import { called, kinAt } from './kin'
import { dates, factKey } from './when'

export function Here(p: { id: number }) {
  const rev = () => p.id >= REV * 1e6, echoes = () => echoesOf(p.id)
  const facts = () => FACTS.filter((f) => f.refs.some(([a, z]) => a <= p.id && z >= p.id))
  const [spots] = createResource(() => p.id, (id) => spotsAt(id).catch(() => []))
  const [people] = createResource(() => p.id, (id) => kinAt(id).catch(() => []))
  return (
    <>
      <Show when={facts().length}><section class="gsp-p"><h3 class="sub">{t('tl_here')}</h3><ul class="plain here-t"><For each={facts()}>{(f) => <li><a href={`/linea-de-tiempo?ver=${factKey(f)}`}>{f[prefs.lang]}</a> <small class="dim">{dates(f)}</small></li>}</For></ul></section></Show>
      <Show when={echoes().length}><section class="gsp-p"><h3 class="sub">{t(rev() ? 'rev_here' : 'rev_there')}</h3>
        <ul class="plain here-e"><For each={echoes()}>{(x) => <li><b>{x[prefs.lang]}</b><p class="refs-in"><For each={rev() ? x.ot : [x]}>{(o) => <Cite a={o.a} z={o.z} />}</For></p></li>}</For></ul>
        <a class="btn wide" href={`/apocalipsis/${echoes()[0]!.c}?ver=${echoes()[0]!.id}`}><Icon n="compare" size={19} />{t('rev_go')}</a>
      </section></Show>
      <For each={passageAt(p.id)}>{(x) => <section class="gsp-p"><h3 class="sub">{x.q[prefs.lang]}</h3><a class="btn wide" href={`/posturas/${x.id}`}><Icon n="views" size={19} />{t('vw_go')}</a></section>}</For>
      <Show when={people.latest?.length}><section class="gsp-p"><h3 class="sub">{t('tr_here')}</h3><div class="chips"><For each={people.latest}>{(x) => <a href={`/arbol?persona=${x.id}`}><Icon n="tree" size={17} />{called(x)}</a>}</For></div></section></Show>
      <Show when={spots.latest?.length}><section class="gsp-p"><h3 class="sub">{t('mp_here')}</h3><div class="chips"><For each={spots.latest}>{(s) => <a href={`/mapas?lugar=${s.id}`}><Icon n="pin" size={17} />{spotName(s)}</a>}</For></div></section></Show>
    </>
  )
}
