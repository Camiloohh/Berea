import { createEffect, createSignal, Match, on, onMount, Show, Switch } from 'solid-js'
import { render } from 'solid-js/web'
import { label, unvid } from '../shared/refs'
import { t, type Key } from './lib/i18n'
import { forget, sync } from './lib/marks'
import { saving } from './lib/notebooks'
import { prefs, verName, verShort, version } from './lib/prefs'
import { head, headOf } from './lib/head'
import { go, home, path, resume, section, url } from './lib/router'
import { Back } from './lib/Back'
import { refreshApp } from './lib/offline'
import { api, askLogin, attempt, loadMe, modes, setAskLogin, setUser, unread, user } from './lib/session'
import { current, setCurrent, toast } from './lib/toast'
import { Avatar, Dialog, Icon } from './lib/ui'
import { Logo } from './lib/logo'
import { view } from './lib/view'
import './lib/popover'
import { dialog, setDialog, speaking, spot } from './bible/state'
import { Tip } from './bible/Tip'
import './styles.css'

const Home = view(() => import('./pages/Home').then((m) => m.default))
const Reader = view(() => import('./bible/Reader').then((m) => m.default))
const Feed = view(() => import('./community/Feed').then((m) => m.default))
const Compose = view(() => import('./community/Compose').then((m) => m.default))
const PostPage = view(() => import('./community/Post').then((m) => m.default))
const Mine = view(() => import('./pages/Mine').then((m) => m.default))
const Gospels = view(() => import('./study/Gospels').then((m) => m.default))
const Revelation = view(() => import('./study/Revelation').then((m) => m.default))
const Views = view(() => import('./study/Views').then((m) => m.default))
const Timeline = view(() => import('./study/Timeline').then((m) => m.default))
const Groups = view(() => import('./community/Groups').then((m) => m.default))
const Plans = view(() => import('./study/Plans').then((m) => m.default))
const Maps = view(() => import('./study/Maps').then((m) => m.default))
const Tree = view(() => import('./study/Tree').then((m) => m.default))
const NotebookPage = view(() => import('./study/Notebook').then((m) => m.default))
const SaveTo = view(() => import('./study/SaveTo').then((m) => m.default), true)
const People = () => import('./pages/People')
const Person = view(() => People().then((m) => m.Person))
const Notices = view(() => People().then((m) => m.Notices))
const Mod = view(() => People().then((m) => m.Mod))
const Static = () => import('./pages/Static')
const About = view(() => Static().then((m) => m.About))
const NotFound = view(() => Static().then((m) => m.NotFound))
const Dialogs = () => import('./bible/Dialogs')
const Picker = view(() => Dialogs().then((m) => m.Picker), true)
const Search = view(() => Dialogs().then((m) => m.Search), true)
const ReadSettings = view(() => Dialogs().then((m) => m.ReadSettings), true)
const Offline = view(() => import('./bible/Offline').then((m) => m.default), true)
const Versions = view(() => import('./bible/Versions').then((m) => m.Versions), true)

/** Páginas de estudio: cuelgan de la Biblia y ponen su propio título. */
const tool = () => /^\/(evangelios|apocalipsis|posturas|linea-de-tiempo|planes|mapas|arbol)(\/|$)/.test(path())
const NAV: [string, Key, string][] = [['/', 'home', 'home'], ['/biblia', 'bible', 'book'], ['/mapas', 'mp', 'map'], ['/arbol', 'tr_nav', 'tree'], ['/comunidad', 'community', 'people'], ['/mi-estudio', 'study', 'pen']]
const at = (p: string) => (p === '/' ? home() : path().startsWith(p) || (p === '/comunidad' && /^\/(aporte|grupo|unirse)/.test(path())) || (p === '/biblia' && tool() && !/^(mapas|arbol)$/.test(section(path()))))
const Nav = (p: { bottom?: boolean }) => (
  <nav class={p.bottom ? 'nav bottom' : 'nav'} aria-label="Berea">
    {NAV.map(([href, k, icon]) => <a href={/mapas|arbol/.test(href) ? resume(href) : href} title={t(k === 'tr_nav' ? 'tr' : k)} aria-current={at(href) ? 'page' : undefined}><Icon n={icon} size={p.bottom ? 25 : 20} /><span>{t(p.bottom && k === 'study' ? 'study_s' : k)}</span></a>)}
  </nav>
)

function Account() {
  let pop!: HTMLDivElement
  const out = async () => { pop.hidePopover(); await sync(); if (await attempt(() => api('/auth/logout', {}))) { setUser(null); forget() } }
  return (
    <Show when={user()} fallback={<button class="btn sm main" onClick={() => setAskLogin(true)}>{t('login')}</button>}>{(u) => (
      <>
        <button class="me" popovertarget="account" aria-label={t('account')}><Avatar id={u().id} name={u().name} /><Show when={unread()}><i class="badge">{unread()}</i></Show></button>
        <div id="account" class="menu" popover ref={pop} onClick={(e) => (e.target as Element).closest('a, button') && pop.hidePopover()}>
          <a href="/avisos"><Icon n="bell" />{t('notices')}<Show when={unread()}><b>{unread()}</b></Show></a>
          <a href="/grupos"><Icon n="group" />{t('gr')}</a>
          <a href={`/persona/${u().id}`}><Icon n="user" />{t('profile')}</a>
          <button onClick={() => setDialog('read')}><Icon n="sun" />{t('settings')}</button>
          <Show when={u().role === 'mod'}><a href="/moderacion"><Icon n="flag" />{t('mod')}</a></Show>
          <a href="/acerca"><Icon n="help" />{t('about')}</a>
          <button onClick={out}><Icon n="x" />{t('logout')}</button>
        </div>
      </>
    )}</Show>
  )
}

const reading = () => path().startsWith('/biblia')
function ReaderTools() {
  const mod = import('./bible/Reader')
  const Tool = (p: { k: Key; icon: string; on?: boolean; opt?: boolean; run: () => void }) => <button class="icon" classList={{ on: p.on, opt: p.opt }} aria-label={t(p.k)} title={t(p.k)} onClick={() => p.run()}><Icon n={p.icon} /></button>
  return (
    <div class="rtools">
      <button class="pill" onClick={() => setDialog('pick')} aria-label={t('choose_passage')}><b>{spot() ? label({ b: spot()!.b, c: unvid(spot()!.id).c, v1: 0, v2: 0 }, prefs.lang) : '…'}</b><Icon n="down" size={16} /></button>
      <button class="pill thin" onClick={() => setDialog('ver')} aria-label={`${t('version')}: ${verName(version(prefs.ver), prefs.lang)}`}>{verShort(version(prefs.ver), prefs.lang)}<Icon n="down" size={16} /></button>
      <span class="gap" />
      <Tool k="search" icon="search" run={() => setDialog('search')} />
      <Tool k={speaking() ? 'stop' : 'listen'} icon={speaking() ? 'stop' : 'play'} on={!!speaking()} opt={!speaking()} run={() => void mod.then((m) => m.listen())} />
      <Tool k="ribbon_here" icon="bookmark" opt run={() => void mod.then((m) => m.toggleRibbon())} />
      <Tool k="settings" icon="abc" run={() => setDialog('read')} />
    </div>
  )
}

function Login() {
  const [name, setName] = createSignal('')
  const dev = async (e: Event) => { e.preventDefault(); if (await attempt(() => api('/auth/dev', { name: name() }))) { setAskLogin(false); await loadMe(); void sync() } }
  return (
    <Dialog title={t('login_title')} onClose={() => setAskLogin(false)}>
      <p>{t('login_sub')}</p>
      <Show when={modes().google} fallback={<p class="warn">{t('login_off')}</p>}>
        <a class="btn google big wide" rel="external" href={`/api/auth/google?next=${encodeURIComponent(location.pathname + location.search)}`}>
          <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#4285f4" d="M45 24.500c0-1.600-.1-2.800-.4-4H24v7.300h12c-.2 2-1.600 5-4.600 7l7.100 5.500c4.200-3.900 6.500-9.700 6.500-15.800z" /><path fill="#34a853" d="M24 46c5.900 0 10.900-2 14.500-5.300l-7-5.500c-1.900 1.300-4.400 2.200-7.500 2.200-5.800 0-10.700-3.800-12.500-9.100l-7.200 5.600C7.900 41 15.400 46 24 46z" /><path fill="#fbbc05" d="M11.500 28.300a13.500 13.500 0 0 1 0-8.600l-7.300-5.700a22 22 0 0 0 0 20z" /><path fill="#ea4335" d="M24 10.600c4.100 0 6.900 1.800 8.500 3.300l6.200-6C34.900 4.200 29.900 2 24 2 15.400 2 7.900 7 4.200 14l7.300 5.700c1.800-5.300 6.700-9.100 12.500-9.100z" /></svg>
          {t('login_google')}
        </a>
        <p class="dim">{t('login_privacy')}</p>
      </Show>
      <Show when={modes().dev}><form class="dev" onSubmit={dev}><label for="dev">{t('dev_login')}</label><div class="row"><input id="dev" class="field" placeholder={t('name')} value={name()} minLength={2} required onInput={(e) => setName(e.currentTarget.value)} /><button class="btn">{t('login')}</button></div></form></Show>
    </Dialog>
  )
}

function App() {
  onMount(async () => {
    await loadMe()
    void sync()
    const l = url().searchParams.get('login')
    if (l) { toast(t(l === 'unavailable' ? 'login_off' : 'login_failed')); go('/', true) }
  })
  // La Biblia y los aportes ponen su propio título cuando conocen su contenido
  createEffect(on([path, () => prefs.lang], ([p]) => {
    if (p.startsWith('/biblia') || p.startsWith('/aporte/') || tool()) return
    if (home()) head(t('seo_home'), p)
    else if (p === '/comunidad') headOf(p, t('community'))
    else if (p === '/acerca') headOf(p, t('about'))
    else head(`Berea · ${t('tagline')}`) // personal o inexistente: fuera de los buscadores
  }))
  addEventListener('keydown', (e) => {
    if ((e.key === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !(e.target as HTMLElement).closest('input, textarea, dialog'))) { e.preventDefault(); setDialog('search') }
  })
  const close = () => setDialog(null)
  return (
    <>
      <header class="bar-top" classList={{ reading: reading() }}>
        <a class="logo" href="/" aria-label="Berea"><Logo size={30} /><b>Berea</b></a>
        <Nav />
        <Show when={reading()} fallback={<><span class="gap" /><button class="icon" aria-label={t('search')} title={t('search')} onClick={() => setDialog('search')}><Icon n="search" /></button><button class="icon" aria-label={t('settings')} title={t('settings')} onClick={() => setDialog('read')}><Icon n="abc" /></button></>}><ReaderTools /></Show>
        <Account />
      </header>
      <Switch fallback={<main class="page"><NotFound /></main>}>
        <Match when={home()}><Home /></Match>
        <Match when={reading()}><Reader /></Match>
        <Match when={path() === '/comunidad'}><Feed /></Match>
        <Match when={path() === '/comunidad/nuevo' && url().search + 'x'} keyed>{(_) => <Compose />}</Match>
        <Match when={/^\/aporte\/\d+$/.test(path())}><PostPage /></Match>
        <Match when={path() === '/mi-estudio'}><Mine /></Match>
        <Match when={/^\/mi-estudio\/cuaderno\/\w+$/.test(path()) && path()} keyed>{(_) => <NotebookPage />}</Match>
        <Match when={/^\/persona\/\d+$/.test(path())}><Person /></Match>
        <Match when={path() === '/avisos'}><Notices /></Match>
        <Match when={path() === '/moderacion'}><Mod /></Match>
        <Match when={/^\/evangelios(\/\d+)?$/.test(path())}><Gospels /></Match>
        <Match when={/^\/apocalipsis(\/\d+)?$/.test(path())}><Revelation /></Match>
        <Match when={/^\/posturas(\/[\w-]+)?$/.test(path())}><Views /></Match>
        <Match when={path() === '/linea-de-tiempo'}><Timeline /></Match>
        <Match when={/^\/mapas(\/[\w-]+)?$/.test(path())}><Maps /></Match>
        <Match when={path() === '/arbol'}><Tree /></Match>
        <Match when={/^\/planes(\/[\w-]+)?$/.test(path())}><Plans /></Match>
        <Match when={/^\/(grupos|grupo\/\d+|unirse\/\w+)$/.test(path())}><Groups /></Match>
        <Match when={path() === '/acerca'}><About /></Match>
      </Switch>
      <Nav bottom />
      <Tip />
      <Back reading={reading()} />
      <Show when={dialog() === 'pick'}><Picker onClose={close} /></Show>
      <Show when={dialog() === 'search'}><Search onClose={close} /></Show>
      <Show when={dialog() === 'read'}><ReadSettings onClose={close} reading={reading()} /></Show>
      <Show when={dialog() === 'ver'}><Versions onClose={close} /></Show>
      <Show when={dialog() === 'cmp'}><Versions onClose={close} compare /></Show>
      <Show when={dialog() === 'off'}><Offline onClose={close} /></Show>
      <Show when={saving()}><SaveTo /></Show>
      <Show when={askLogin()}><Login /></Show>
      <div class="toast" role="status" classList={{ on: !!current() }}><Show when={current()}>{(x) => <><span>{x().text}</span><Show when={x().action}>{(a) => <button onClick={() => { a().run(); setCurrent(null) }}>{a().label}</button>}</Show></>}</Show></div>
    </>
  )
}
document.getElementById('pre')?.remove() // el texto estático que ya leyeron los buscadores
render(() => <App />, document.getElementById('app')!)

if (import.meta.env.PROD && 'serviceWorker' in navigator) addEventListener('load', () => { void navigator.serviceWorker.register('/sw.js'); setTimeout(refreshApp, 8000) })
