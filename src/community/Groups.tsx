// Grupos de estudio privados: conversación, plan de lectura en común y miembros. Se entra solo con invitación.
import { createEffect, createResource, createSignal, For, Match, on, onCleanup, onMount, Show, Switch } from 'solid-js'
import { planName, readings } from '../../shared/plans'
import { LIMITS, type Group, type Member, type Talk } from '../../shared/types'
import { clip } from '../bible/clip'
import { ago, shortDate, t, tn, type Key } from '../lib/i18n'
import { active, catchUp, dayStr, groupPlan, joinPlan, plusDays, reported } from '../lib/plans'
import { prefs } from '../lib/prefs'
import { Rich } from '../lib/rich'
import { go, path, url } from '../lib/router'
import { api, ApiError, attempt, ready, setAskLogin, user } from '../lib/session'
import { toast } from '../lib/toast'
import { Avatar, Confirm, Dialog, Failed, Grow, Icon, Loading, Segmented } from '../lib/ui'
import { NotFound } from '../pages/Static'
import { Bar, Readings, state } from '../study/Day'
import { Choose } from '../study/Plans'
import { CommentBox, ReportDialog } from './Post'

const missing = (e: unknown) => e instanceof ApiError && e.code === 'not_found'
const Enter = (p: { text: Key }) => <div class="empty"><Icon n="group" size={34} /><p>{t(p.text)}</p><button class="btn main" onClick={() => setAskLogin(true)}>{t('login')}</button></div>

/** Nombre y descripción: para crear un grupo o cambiarlos. */
function Edit(p: { title: Key; name?: string; about?: string; ok: Key; onSave: (x: { name: string; about: string }) => Promise<unknown>; onClose: () => void }) {
  const [name, setName] = createSignal(p.name ?? ''), [about, setAbout] = createSignal(p.about ?? ''), [busy, setBusy] = createSignal(false)
  return (
    <Dialog title={t(p.title)} onClose={p.onClose}>
      <form class="form" onSubmit={async (e) => { e.preventDefault(); setBusy(true); await p.onSave({ name: name(), about: about() }); setBusy(false) }}>
        <label><span>{t('name')}</span><input class="field" value={name()} required minLength={2} maxLength={LIMITS.group} placeholder={t('gr_name_ph')} onInput={(e) => setName(e.currentTarget.value)} /></label>
        <div class="lab"><span>{t('gr_about')}</span><Grow label={t('gr_about')} placeholder={t('gr_about_ph')} value={about()} onInput={setAbout} max={LIMITS.about} /></div>
        <button class="btn main wide" disabled={busy()}>{t(p.ok)}</button>
      </form>
    </Dialog>
  )
}
interface Row { id: number; name: string; lead: 0 | 1; n: number; fresh: number }
function Index() {
  const [data, { refetch }] = createResource(() => user()?.id, () => api<{ items: Row[] }>('/groups').then((r) => r.items))
  const [make, setMake] = createSignal(false)
  return (
    <main class="page narrow">
      <header class="top"><div><h1>{t('gr')}</h1><p class="dim">{t('gr_sub')}</p></div><Show when={user()}><button class="btn main" onClick={() => setMake(true)}><Icon n="plus" size={20} />{t('gr_new')}</button></Show></header>
      <Switch fallback={<Loading />}>
        <Match when={ready() && !user()}><Enter text="gr_login" /></Match>
        <Match when={data.error}><Failed retry={() => void refetch()} /></Match>
        <Match when={data.latest}><ul class="plain rows"><For each={data.latest} fallback={<div class="empty"><Icon n="group" size={34} /><p>{t('gr_empty')}</p></div>}>{(g) => (
          <li><a class="card gr-c" href={`/grupo/${g.id}`}><Avatar id={g.id * 7} name={g.name} size={44} /><div><b>{g.name}</b><small class="dim">{tn(g.n, 'gr_n1', 'gr_n')}</small></div><Show when={g.fresh}><i class="badge" aria-label={tn(g.fresh, 'gr_fresh1', 'gr_fresh')}>{g.fresh}</i></Show></a></li>
        )}</For></ul></Match>
      </Switch>
      <Show when={make()}><Edit title="gr_new" ok="nb_create" onClose={() => setMake(false)} onSave={async (x) => { const r = await attempt(() => api<{ id: number }>('/groups', x)); if (r) { setMake(false); go(`/grupo/${r.id}?invitar=1`) } }} /></Show>
    </main>
  )
}

function Join(p: { code: string }) {
  const [g, { refetch }] = createResource(() => [p.code, user()?.id] as const, ([c]) => api<{ id: number; name: string; about: string; n: number }>(`/groups/invite/${c}`))
  const [busy, setBusy] = createSignal(false)
  createEffect(() => { const x = !g.error && g(); if (x && x.id) go(`/grupo/${x.id}`, true) })
  const join = async () => { if (!user()) { setAskLogin(true); return } setBusy(true); const r = await attempt(() => api<{ id: number }>(`/groups/invite/${p.code}`, {})); setBusy(false); if (r) go(`/grupo/${r.id}`, true) }
  return (
    <main class="page narrow">
      <Show when={!g.error} fallback={missing(g.error) ? <div class="empty"><p>{t('gr_bad_code')}</p></div> : <Failed retry={() => void refetch()} />}><Show when={g.latest} fallback={<Loading />}>{(x) => (
        <section class="card gr-j"><Avatar id={7} name={x().name} size={64} /><p class="dim">{t('gr_invited')}</p><h1>{x().name}</h1><Show when={x().about}><p class="pre">{x().about}</p></Show><p class="dim">{tn(x().n, 'gr_n1', 'gr_n')}</p><button class="btn main big" disabled={busy()} onClick={() => void join()}>{t(user() ? 'gr_join' : 'gr_join_login')}</button></section>
      )}</Show></Show>
    </main>
  )
}

function Invite(p: { g: Group; onClose: () => void; onNew: () => void }) {
  const link = () => `${location.origin}/unirse/${p.g.code}`
  const send = async () => { const text = t('gr_share', { x: p.g.name }); if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ text, url: link() }) } catch { /* cancelado */ } } else await clip(`${text}\n${link()}`, t('copied_link')) }
  return (
    <Dialog title={t('gr_invite')} onClose={p.onClose}>
      <p>{t('gr_invite_sub')}</p>
      <input class="field" readonly value={link()} aria-label={t('gr_link')} onFocus={(e) => e.currentTarget.select()} />
      <button class="btn main wide" onClick={() => void send()}><Icon n="share" size={20} />{t('share')}</button>
      <Show when={p.g.lead}><button class="link" onClick={p.onNew}>{t('gr_new_code')}</button></Show>
    </Dialog>
  )
}

function Talks(p: { g: Group }) {
  const [items, setItems] = createSignal<Talk[]>([]), [replies, setReplies] = createSignal<Talk[]>([]), [next, setNext] = createSignal<number | null>(null)
  const [st, setSt] = createSignal<'busy' | 'idle' | 'fail'>('busy'), [answer, setAnswer] = createSignal(0), [ask, setAsk] = createSignal(0), [rep, setRep] = createSignal(0)
  const load = async (before?: number, quiet = false) => {
    if (!quiet) setSt('busy')
    try {
      const r = await api<{ items: Talk[]; replies: Talk[]; next: number | null }>(`/groups/${p.g.id}/talks${before ? `?before=${before}` : ''}`)
      if (before) { setItems([...items(), ...r.items]); setReplies([...replies(), ...r.replies]); setNext(r.next) }
      else {
        // Al refrescar se conserva lo más antiguo que ya se había cargado
        const last = r.items.at(-1)?.id ?? 0, old = r.next ? items().filter((x) => x.id < last) : [], keep = new Set(old.map((x) => x.id))
        setItems([...r.items, ...old]); setReplies([...r.replies, ...replies().filter((x) => keep.has(x.parent_id!))]); if (!old.length) setNext(r.next)
      }
      setSt('idle')
    } catch { if (!quiet) setSt('fail') }
  }
  onMount(() => {
    void load()
    // Con la página a la vista se mira si hay algo nuevo cada minuto
    const look = () => { if (!document.hidden) void load(undefined, true) }, id = setInterval(look, 60_000)
    document.addEventListener('visibilitychange', look)
    onCleanup(() => { clearInterval(id); document.removeEventListener('visibilitychange', look) })
  })
  const One = (q: { x: Talk }) => (
    <article class="cm"><Avatar id={q.x.user_id} name={q.x.author} size={32} /><div>
      <p class="cm-h"><a class="who" href={`/persona/${q.x.user_id}`}>{q.x.author}</a> <small>{ago(q.x.created)}</small></p>
      <Rich text={q.x.body} />
      <div class="acts">
        <button class="act" onClick={() => setAnswer(answer() === q.x.id ? 0 : q.x.id)}>{t('reply')}</button>
        <Show when={q.x.user_id === p.g.me || p.g.lead}><button class="act" onClick={() => setAsk(q.x.id)}>{t('delete')}</button></Show>
        <Show when={q.x.user_id !== p.g.me}><button class="act" onClick={() => setRep(q.x.id)}>{t('report')}</button></Show>
      </div>
      <Show when={answer() === q.x.id}><CommentBox to={`/groups/${p.g.id}/talks`} parent={q.x.id} autofocus onDone={() => { setAnswer(0); void load(undefined, true) }} /></Show>
    </div></article>
  )
  return (
    <section class="cms gr-t">
      <CommentBox to={`/groups/${p.g.id}/talks`} label={t('gr_write')} ok={t('gr_send')} onDone={() => void load(undefined, true)} />
      <For each={items()} fallback={<Show when={st() === 'idle'}><p class="dim">{t('gr_quiet')}</p></Show>}>{(x) => <div class="thread"><One x={x} /><div class="kids"><For each={replies().filter((r) => r.parent_id === x.id)}>{(r) => <One x={r} />}</For></div></div>}</For>
      <Show when={st() === 'busy'}><Loading /></Show><Show when={st() === 'fail'}><Failed retry={() => void load()} /></Show>
      <Show when={next() && st() === 'idle'}><button class="btn wide" onClick={() => void load(items().at(-1)!.id)}>{t('more')}</button></Show>
      <Show when={ask()}><Confirm text={t('delete_comment_q')} ok={t('delete')} onOk={async () => { const id = ask(); if (await attempt(() => api(`/groups/${p.g.id}/talks/${id}`, undefined, 'DELETE'))) { setItems(items().filter((x) => x.id !== id)); setReplies(replies().filter((x) => x.id !== id)) } }} onClose={() => setAsk(0)} /></Show>
      <Show when={rep()}><ReportDialog kind="talk" id={rep()} onClose={() => setRep(0)} /></Show>
    </section>
  )
}

function GroupReading(p: { g: Group; refetch: () => void }) {
  const [change, setChange] = createSignal(false), [stop, setStop] = createSignal(false)
  const save = async (plan: unknown) => { if (await attempt(() => api(`/groups/${p.g.id}`, { plan }, 'PATCH'))) { setChange(false); p.refetch() } }
  const mine = () => p.g.plan && active(groupPlan(p.g.id, p.g.plan.k)), total = () => readings(p.g.plan!.p, p.g.plan!.own).length
  // Lo que marco aquí o en la Biblia lo ve el grupo: al llegar al servidor se refresca la lista
  createEffect(on(reported, () => p.refetch(), { defer: true }))
  return (
    <Show when={p.g.plan && !change()} fallback={<Show when={p.g.lead} fallback={<div class="empty"><p>{t('gr_no_plan')}</p></div>}>
      <Show when={p.g.plan}><button class="btn soft sm" onClick={() => setChange(false)}><Icon n="left" size={18} />{t('back')}</button></Show>
      <p class="dim">{t('gr_pick_plan')}</p><Choose onPick={(id, s, own) => void save({ p: id, s, own })} />
    </Show>}>
      <h2>{planName(p.g.plan!.p, p.g.plan!.own, prefs.lang)}</h2>
      <Show when={mine()}>{(a) => <>
        <Show when={a().next < a().days.length} fallback={<p class="dim">{t('pl_finished')}</p>}><section class="card pl-t"><header><h3>{t('pl_day', { n: a().next + 1 })}</h3><small class="dim">{shortDate(plusDays(a().plan.s, a().next))} · {state(a())}</small></header><Readings plan={a()} day={a().next} /></section></Show>
        <a class="btn sm" href={`/planes/${a().id}`}><Icon n="plan" size={19} />{t('gr_all_days')}</a>
      </>}</Show>
      <section class="card gr-m"><h3>{t('gr_progress')}</h3><p class="dim">{t('gr_seen')}</p><ul class="plain"><For each={p.g.members}>{(m) => <li><Avatar id={m.id} name={m.name} size={32} /><div><b>{m.name}</b><Show when={m.today}><small class="ok"><Icon n="check" size={15} />{t('gr_today')}</small></Show><Bar n={m.done} of={total()} label={`${m.name}: ${t('pl_done_of', { n: m.done, x: total() })}`} /></div><small class="dim">{m.done}/{total()}</small></li>}</For></ul></section>
      <Show when={p.g.lead}><div class="row"><button class="btn sm soft" onClick={() => setChange(true)}>{t('gr_change')}</button><button class="link bad" onClick={() => setStop(true)}>{t('gr_stop')}</button></div></Show>
      <Show when={stop()}><Confirm text={t('gr_stop_q')} ok={t('gr_stop')} onOk={() => void save(null)} onClose={() => setStop(false)} /></Show>
    </Show>
  )
}

function People(p: { g: Group; refetch: () => void }) {
  const [out, setOut] = createSignal<Member | null>(null), [edit, setEdit] = createSignal(false), [end, setEnd] = createSignal(false)
  const leave = async (m: Member) => { if (await attempt(() => api(`/groups/${p.g.id}/members/${m.id}`, undefined, 'DELETE'))) { if (m.id === p.g.me) { joinPlan(p.g.id, null); go('/grupos', true) } else p.refetch() } }
  const lead = async (m: Member) => { if (await attempt(() => api(`/groups/${p.g.id}/members/${m.id}`, { lead: !m.lead }, 'PATCH'))) p.refetch() }
  return (
    <>
      <section class="card gr-m"><ul class="plain"><For each={p.g.members}>{(m) => <li><Avatar id={m.id} name={m.name} size={36} /><div><b>{m.name}</b><Show when={m.lead}><small class="dim">{t('gr_leads')}</small></Show></div>
        <Show when={p.g.lead && m.id !== p.g.me}><button class="act" onClick={() => void lead(m)}>{t(m.lead ? 'gr_unlead' : 'gr_lead')}</button><button class="act" aria-label={`${t('gr_out')}: ${m.name}`} onClick={() => setOut(m)}>{t('gr_out')}</button></Show></li>}</For></ul></section>
      <div class="row"><Show when={p.g.lead}><button class="btn sm" onClick={() => setEdit(true)}><Icon n="pen" size={19} />{t('gr_edit')}</button></Show><button class="btn sm" onClick={() => setOut(p.g.members.find((m) => m.id === p.g.me)!)}>{t('gr_leave')}</button><Show when={p.g.lead}><button class="link bad" onClick={() => setEnd(true)}>{t('gr_delete')}</button></Show></div>
      <Show when={out()}>{(m) => <Confirm text={m().id === p.g.me ? t('gr_leave_q') : t('gr_out_q', { x: m().name })} ok={t(m().id === p.g.me ? 'gr_leave' : 'gr_out')} onOk={() => void leave(m())} onClose={() => setOut(null)} />}</Show>
      <Show when={end()}><Confirm text={t('gr_delete_q')} ok={t('gr_delete')} onOk={async () => { if (await attempt(() => api(`/groups/${p.g.id}`, undefined, 'DELETE'))) { joinPlan(p.g.id, null); toast(t('deleted')); go('/grupos', true) } }} onClose={() => setEnd(false)} /></Show>
      <Show when={edit()}><Edit title="gr_edit" ok="save" name={p.g.name} about={p.g.about} onClose={() => setEdit(false)} onSave={async (x) => { if (await attempt(() => api(`/groups/${p.g.id}`, x, 'PATCH'))) { setEdit(false); p.refetch() } }} /></Show>
    </>
  )
}

function One(p: { id: number }) {
  const [g, { refetch }] = createResource(() => user() && p.id, (id) => api<Group>(`/groups/${id}?date=${dayStr()}`))
  const [tab, setTab] = createSignal<'talk' | 'plan' | 'people'>('talk'), [inv, setInv] = createSignal(url().searchParams.has('invitar'))
  const again = () => void refetch()
  createEffect(() => { const x = !g.error && g(); if (x) { document.title = `${x.name} | Berea`; joinPlan(x.id, x.plan); if (x.plan) catchUp(groupPlan(x.id, x.plan.k), x.members.find((m) => m.id === x.me)?.done ?? 0) } })
  return (
    <main class="page narrow">
      <a class="btn soft sm" href="/grupos"><Icon n="left" size={18} />{t('gr')}</a>
      <Switch fallback={<Loading />}>
        <Match when={ready() && !user()}><Enter text="gr_login" /></Match>
        <Match when={g.error}>{missing(g.error) ? <NotFound /> : <Failed retry={again} />}</Match>
        <Match when={g.latest}>{(x) => <>
          <header class="top"><div><h1>{x().name}</h1><Show when={x().about}><p class="dim pre">{x().about}</p></Show></div><button class="btn main" onClick={() => setInv(true)}><Icon n="plus" size={20} />{t('gr_invite')}</button></header>
          <Segmented label={x().name} value={tab()} onChange={setTab} options={[['talk', t('gr_talk')], ['plan', t('gr_plan')], ['people', t('gr_people', { n: x().members.length })]]} />
          <Switch>
            <Match when={tab() === 'talk'}><Talks g={x()} /></Match>
            <Match when={tab() === 'plan'}><GroupReading g={x()} refetch={again} /></Match>
            <Match when={tab() === 'people'}><People g={x()} refetch={again} /></Match>
          </Switch>
          <Show when={inv()}><Invite g={x()} onClose={() => { setInv(false); if (url().search) go(`/grupo/${p.id}`, true) }} onNew={async () => { if (await attempt(() => api(`/groups/${p.id}`, { code: 1 }, 'PATCH'))) { toast(t('gr_code_done')); again() } }} /></Show>
        </>}</Match>
      </Switch>
    </main>
  )
}
export default function Groups() {
  return <Show when={path()} keyed>{(x) => { const [, k, id] = x.split('/'); return k === 'unirse' ? <Join code={id!} /> : k === 'grupo' ? <One id={+id!} /> : <Index /> }}</Show>
}
