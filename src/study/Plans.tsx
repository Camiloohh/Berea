// Planes de lectura: elegir uno, seguirlo a tu ritmo y recordarlo cada día.
import { createEffect, createSignal, For, Show } from 'solid-js'
import { BOOKS } from '../../shared/books'
import { chapterCount, minutes, planName, PLANS, readings, type Own } from '../../shared/plans'
import { Fold } from '../bible/Forms'
import { head, headOf } from '../lib/head'
import { shortDate, t, tn } from '../lib/i18n'
import { active, dayStr, drop, mask, full, mine, plusDays, reschedule, start, type Active } from '../lib/plans'
import { prefs } from '../lib/prefs'
import { go, path } from '../lib/router'
import { Confirm, Dialog, Icon } from '../lib/ui'
import { Bar, Readings, state } from './Day'
import Remind from './Remind'

/** Elegir qué plan, y desde cuándo. También lo usa quien guía un grupo. */
export function Choose(p: { onPick: (id: string, start: string, own?: Own) => void }) {
  const [pick, setPick] = createSignal<string>()
  return (
    <>
      <div class="pl-g">
        <For each={PLANS}>{(x) => <button class="card" onClick={() => setPick(x.id)}><b>{x[prefs.lang][0]}</b><span>{x[prefs.lang][1]}</span><small class="dim">{t('pl_n_days', { n: x.days })}</small></button>}</For>
        <button class="card own" onClick={() => setPick('own')}><b><Icon n="plus" size={20} />{t('pl_own')}</b><span>{t('pl_own_sub')}</span></button>
      </div>
      <Show when={pick()} keyed>{(id) => <Start id={id} onClose={() => setPick()} onPick={(s, own) => { setPick(); p.onPick(id, s, own) }} />}</Show>
    </>
  )
}
function Start(p: { id: string; onClose: () => void; onPick: (start: string, own?: Own) => void }) {
  const [day, setDay] = createSignal(dayStr()), [f, setF] = createSignal(45), [z, setZ] = createSignal(45), [d, setD] = createSignal(16)
  const own = (): Own | undefined => (p.id === 'own' ? { f: Math.min(f(), z()), t: Math.max(f(), z()), d: Math.max(1, Math.min(d() || 1, 730, chapterCount({ f: Math.min(f(), z()), t: Math.max(f(), z()) }))) } : undefined)
  const days = () => readings(p.id, own()), mean = () => Math.round(days().reduce((n, x) => n + minutes(x), 0) / days().length)
  const Book = (q: { label: string; value: number; set: (n: number) => void }) => <label><span>{q.label}</span><select class="field" onChange={(e) => q.set(+e.currentTarget.value)}><For each={BOOKS}>{(b) => <option value={b.n} selected={b.n === q.value}>{b[prefs.lang]}</option>}</For></select></label>
  const chosen = (set: (n: number) => void) => (n: number) => { set(n); setD(Math.min(730, Math.ceil(chapterCount({ f: Math.min(f(), z()), t: Math.max(f(), z()) }) / 2))) }
  return (
    <Dialog title={p.id === 'own' ? t('pl_own') : planName(p.id, undefined, prefs.lang)} onClose={p.onClose}>
      <form class="form" onSubmit={(e) => { e.preventDefault(); p.onPick(day() || dayStr(), own()) }}>
        <Show when={p.id === 'own'} fallback={<p>{PLANS.find((x) => x.id === p.id)?.[prefs.lang][1]}</p>}>
          <Book label={t('pl_from')} value={f()} set={chosen((n) => { setF(n); if (z() < n) setZ(n) })} />
          <Book label={t('pl_to')} value={z()} set={chosen((n) => { setZ(n); if (f() > n) setF(n) })} />
          <label><span>{t('pl_in_days')}</span><input class="field" type="number" inputmode="numeric" min="1" max={Math.min(730, chapterCount(own()!))} value={d()} onInput={(e) => setD(+e.currentTarget.value)} /></label>
        </Show>
        <label><span>{t('pl_start')}</span><input class="field" type="date" value={day()} required onInput={(e) => setDay(e.currentTarget.value)} /></label>
        <p class="dim">{t('pl_mean', { n: mean(), x: days().length })}</p>
        <button class="btn main wide">{t('pl_go')}</button>
      </form>
    </Dialog>
  )
}

/** Todos los días, de treinta en treinta. */
const All = (p: { a: Active }) => (
  <section class="card folds"><For each={Array.from({ length: Math.ceil(p.a.days.length / 30) }, (_, i) => i * 30)}>{(from) => {
    const to = Math.min(from + 30, p.a.days.length), ids = Array.from({ length: to - from }, (_, i) => from + i)
    return <Fold title={<>{t('pl_days', { a: from + 1, z: to })} <small class="dim">{ids.filter((i) => mask(p.a.id, i) === full(p.a.days[i]!)).length}/{to - from}</small></>}>
      <ol class="plain pl-l"><For each={ids}>{(i) => <li classList={{ next: i === p.a.next }}><b>{i + 1}<small>{shortDate(plusDays(p.a.plan.s, i))}</small></b><Readings plan={p.a} day={i} /></li>}</For></ol>
    </Fold>
  }}</For></section>
)
function One(p: { id: string }) {
  const [ask, setAsk] = createSignal(false), [bell, setBell] = createSignal(false), a = () => active(p.id)
  return (
    <main class="page narrow">
      <a class="btn soft sm" href="/planes"><Icon n="left" size={18} />{t('pl')}</a>
      <Show when={a()} fallback={<div class="empty"><p>{t('pl_gone')}</p></div>}>{(x) => <>
        <header><h1>{x().name}</h1></header>
        <Bar n={x().done} of={x().days.length} label={x().name} />
        <p class="dim">{t('pl_done_of', { n: x().done, x: x().days.length })} · {state(x())}</p>
        <Show when={x().next < x().days.length} fallback={<section class="card pl-end"><Icon n="check" size={30} /><p>{t('pl_end')}</p></section>}>
          <section class="card pl-t"><header><h2>{t('pl_day', { n: x().next + 1 })}</h2><small class="dim">{shortDate(plusDays(x().plan.s, x().next))} · {t('pl_min', { n: minutes(x().days[x().next]!) })}</small></header><Readings plan={x()} day={x().next} /></section>
          <div class="row">
            <button class="btn sm" onClick={() => setBell(true)}><Icon n="bell" size={19} />{t('pl_remind')}</button>
            <Show when={x().late > 0 && !x().plan.g}><button class="btn sm" onClick={() => reschedule(x())}><Icon n="plan" size={19} />{t('pl_shift')}</button></Show>
            <Show when={x().plan.g}>{(g) => <a class="btn sm" href={`/grupo/${g()}`}><Icon n="group" size={19} />{t('gr_see')}</a>}</Show>
          </div>
        </Show>
        <All a={x()} />
        <Show when={!x().plan.g}><p><button class="link bad" onClick={() => setAsk(true)}>{t('pl_drop')}</button></p></Show>
        <Show when={bell()}><Remind name={x().name} path={`/planes/${p.id}`} days={x().days.length - x().next} onClose={() => setBell(false)} /></Show>
      </>}</Show>
      <Show when={ask()}><Confirm text={t('pl_drop_q')} ok={t('pl_drop')} onOk={() => { go('/planes', true); drop(p.id) }} onClose={() => setAsk(false)} /></Show>
    </main>
  )
}
function Index() {
  return (
    <main class="page narrow">
      <header><h1>{t('pl')}</h1><p class="dim">{t('pl_sub')}</p></header>
      <Show when={mine().length}><section class="rows"><h2>{t('pl_mine')}</h2><For each={mine().map((x) => x.id)}>{(id) => <Show when={active(id)}>{(x) => <a class="card pl-c" href={`/planes/${id}`}><b>{x().name}</b><small class="dim">{tn(x().done, 'pl_read1', 'pl_read')} · {state(x())}</small><Bar n={x().done} of={x().days.length} label={x().name} /></a>}</Show>}</For></section></Show>
      <section class="rows"><Show when={mine().length}><h2>{t('pl_new')}</h2></Show><Choose onPick={(id, s, own) => go(`/planes/${start(id, s, own)}`)} /></section>
    </main>
  )
}
export default function Plans() {
  createEffect(() => { const id = path().split('/')[2]; if (id) head(`${active(id)?.name || t('pl')} | Berea`); else headOf('/planes', t('pl')) })
  return <Show when={path().split('/')[2]} keyed fallback={<Index />}>{(id) => <One id={id} />}</Show>
}
