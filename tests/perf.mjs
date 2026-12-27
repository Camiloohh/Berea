// Mide la web con procesador y red limitados, simulando equipos modestos. Requiere Chrome y el servidor local.
import { chromium } from 'playwright-core'
const U = process.env.BASE ?? 'http://localhost:8787'
const DEVICES = {
  'celular básico': { viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, cpu: 6, down: 1600, rtt: 150 },
  'tableta modesta': { viewport: { width: 1024, height: 768 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1.5, cpu: 5, down: 4000, rtt: 80 },
  'laptop antigua': { viewport: { width: 1366, height: 657 }, cpu: 4, down: 9000, rtt: 50 },
}
const only = process.argv[2]
const b = await chromium.launch({ channel: 'chrome' })
const med = (a) => [...a].sort((x, y) => x - y)[a.length >> 1] ?? 0
for (const [name, { cpu, down, rtt, ...o }] of Object.entries(DEVICES)) {
  if (only && !name.includes(only)) continue
  const row = {}
  for (const [k, path, sel] of [['inicio', '/', '.day .vt'], ['Juan 3', '/biblia/juan/3', '.half .v, .scr .v'], ['Salmo 119', '/biblia/salmos/119', '.half .v, .scr .v'], ['comunidad', '/comunidad', '.top h1'], ['línea de tiempo', '/linea-de-tiempo', '.tl-b'], ['Apocalipsis 1', '/apocalipsis/1', '.rev .vt'], ['mapas', '/mapas?ruta=pablo-2', '.mp canvas'], ['árbol', '/arbol', '.tr canvas'], ['árbol: David', '/arbol?persona=david', '.tr-i h2'], ['planes', '/planes', '.pl-g .card']]) {
    const c = await b.newContext({ ...o, locale: 'es', serviceWorkers: 'block' }), p = await c.newPage(), cdp = await c.newCDPSession(p)
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu })
    await cdp.send('Network.enable')
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: rtt, downloadThroughput: (down * 1024) / 8, uploadThroughput: 1e5 })
    await p.addInitScript((sel) => {
      window.m = { long: 0, cls: 0, lcp: 0, ready: 0 }
      new PerformanceObserver((l) => l.getEntries().forEach((e) => (m.long += Math.max(0, e.duration - 50)))).observe({ type: 'longtask', buffered: true })
      new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (!e.hadRecentInput) m.cls += e.value })).observe({ type: 'layout-shift', buffered: true })
      new PerformanceObserver((l) => (m.lcp = l.getEntries().at(-1).startTime)).observe({ type: 'largest-contentful-paint', buffered: true })
      const t = setInterval(() => { if (document.querySelector(sel)) { m.ready = performance.now(); clearInterval(t) } }, 10)
    }, sel)
    await p.goto(U + path); await p.waitForSelector(sel, { timeout: 20000 }); await p.waitForTimeout(1200)
    const m = await p.evaluate(() => m)
    row[k] = `${(m.ready / 1000).toFixed(1)}s visible, LCP ${(m.lcp / 1000).toFixed(1)}s, bloqueo ${Math.round(m.long)}ms, CLS ${m.cls.toFixed(3)}`
    if (k === 'Juan 3') {
      // Respuesta al tocar un versículo: hasta el siguiente cuadro pintado
      row['tocar versículo'] = Math.round(await p.evaluate(async () => {
        const v = [...document.querySelectorAll('.half.r .v, .scr .v')][2], t = performance.now(); v.click()
        await new Promise((r) => requestAnimationFrame(() => setTimeout(r))); return performance.now() - t })) + 'ms'
      if (await p.$('.bk')) for (const [mode, motion] of [['giro automático', 'auto'], ['giro realista', 'full']]) {
        await p.evaluate((motion) => { localStorage.prefs = JSON.stringify({ ...JSON.parse(localStorage.prefs), motion }) }, motion); await p.reload(); await p.waitForSelector('.half .v, .scr .v'); await p.waitForTimeout(2500)
        const gaps = await p.evaluate(async () => { const g = []; let last = 0, on = true; const f = (t) => { if (last) g.push(t - last); last = t; if (on) requestAnimationFrame(f) }
          for (let i = 0; i < 3; i++) { last = 0; on = true; document.querySelector('.turn.next').click(); requestAnimationFrame(f); await new Promise((r) => setTimeout(r, 1000)); on = false; await new Promise((r) => setTimeout(r, 200)) } return g })
        row[mode] = `cuadro típico ${med(gaps).toFixed(0)}ms, peor ${Math.max(...gaps).toFixed(0)}ms, ${Math.round((gaps.filter((x) => x > 34).length / gaps.length) * 100)}% lentos`
      }
    }
    await c.close()
  }
  console.log(`\n${name} (CPU ÷${cpu}, ${down / 1000} Mbps)`); for (const k in row) console.log('  ' + k.padEnd(16), row[k])
}
await b.close()
