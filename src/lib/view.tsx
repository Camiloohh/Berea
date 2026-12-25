// Páginas y ventanas que se descargan al abrirse.
// No usa <Suspense> a propósito: envolvería también los datos, y cada versículo pendiente
// sacaría del documento la página entera (se pierde el cursor y se maqueta todo dos veces).
import { createSignal, Match, Switch, untrack, type Component } from 'solid-js'
import { Failed, Loading } from './ui'

/** Si falla, se recarga: o no hay conexión, o la web se actualizó y ese archivo ya no existe. */
export function view<P extends object>(load: () => Promise<Component<P>>, quiet = false): Component<P> {
  const [comp, setComp] = createSignal<Component<P>>()
  const [failed, setFailed] = createSignal(false)
  const start = () => { load().then((c) => setComp(() => c), () => setFailed(true)) }
  return (props) => {
    if (!untrack(comp)) start()
    return (
      <Switch fallback={quiet ? null : <div class="page"><Loading /></div>}>
        <Match when={comp()} keyed>{(C) => <C {...props} />}</Match>
        <Match when={failed()}><div class="page"><Failed retry={() => location.reload()} /></div></Match>
      </Switch>
    )
  }
}
