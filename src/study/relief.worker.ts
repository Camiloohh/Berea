// El relieve se prepara aparte para no frenar el mapa en equipos modestos.
import { shade } from './relief'
onmessage = async (e: MessageEvent<string>) => {
  try {
    const bmp = (await shade(e.data, (w, h) => new OffscreenCanvas(w, h), async () => {})).transferToImageBitmap()
    ;(self as unknown as Worker).postMessage({ url: e.data, bmp }, [bmp])
  } catch { postMessage({ url: e.data }) }
}
