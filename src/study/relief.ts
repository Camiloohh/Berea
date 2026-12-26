// Convierte los grises del relieve en sombras y luces transparentes: 128 no deja nada.
type Surface = HTMLCanvasElement | OffscreenCanvas
export async function shade<C extends Surface>(url: string, make: (w: number, h: number) => C, rest: () => Promise<unknown>): Promise<C> {
  const img = await createImageBitmap(await (await fetch(url)).blob()), c = make(img.width, img.height)
  const g = c.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D
  g.drawImage(img, 0, 0); img.close()
  for (let y = 0; y < c.height; y += 96) {
    const d = g.getImageData(0, y, c.width, Math.min(96, c.height - y)), a = new Uint32Array(d.data.buffer)
    for (let i = 0; i < a.length; i++) { const s = (a[i]! & 255) - 128; a[i] = s > 3 ? (Math.min(255, s * 2) << 24) | 0xffffff : s < -3 ? Math.min(255, -s * 2) << 24 : 0 }
    g.putImageData(d, 0, y)
    await rest()
  }
  return c
}
