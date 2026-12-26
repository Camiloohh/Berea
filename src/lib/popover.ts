// Los celulares con un navegador anterior a 2023 no conocen «popover»: aquí se les da lo justo para el menú y las notas.
const old = !('showPopover' in HTMLElement.prototype)
export const isOpen = (el: HTMLElement) => (old ? el.classList.contains('pop-on') : el.matches(':popover-open'))
if (old) {
  Object.assign(HTMLElement.prototype, {
    showPopover(this: HTMLElement) { this.classList.add('pop-on') },
    hidePopover(this: HTMLElement) { this.classList.remove('pop-on') },
  })
  document.addEventListener('click', (e) => {
    const x = e.target as Element, id = x.closest('[popovertarget]')?.getAttribute('popovertarget')
    for (const el of document.querySelectorAll<HTMLElement>('[popover]:not([popover=manual])')) {
      if (el.id === id) el.classList.toggle('pop-on')
      else if (!el.contains(x)) el.classList.remove('pop-on')
    }
  })
}
