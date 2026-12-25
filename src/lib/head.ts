// Título y dirección oficial de la página que se está viendo. Sin dirección, no se indexa.
const tag = (sel: string, make: () => HTMLElement) => document.head.querySelector<HTMLElement>(sel) ?? document.head.appendChild(make())
export function head(title: string, path?: string) {
  document.title = title
  if (path) {
    const l = tag('link[rel=canonical]', () => Object.assign(document.createElement('link'), { rel: 'canonical' })) as HTMLLinkElement
    l.href = new URL(path, l.href || location.origin).href
    document.head.querySelector('meta[name=robots]')?.remove()
  } else {
    document.head.querySelector('link[rel=canonical]')?.remove()
    ;(tag('meta[name=robots]', () => Object.assign(document.createElement('meta'), { name: 'robots' })) as HTMLMetaElement).content = 'noindex'
  }
}
