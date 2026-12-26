import { defineConfig } from 'vite'
import solid from 'vite-plugin-solid'
import { prerender } from './scripts/prerender.mjs'

// FAST=1 reconstruye solo el código, sin volver a copiar los miles de archivos de la Biblia
const fast = !!process.env.FAST
const API = 'http://localhost:8787'
export default defineConfig({
  plugins: [solid(), { name: 'paginas', apply: 'build', closeBundle: () => prerender() }],
  publicDir: fast ? false : 'public',
  build: { target: ['chrome90', 'firefox90', 'safari15'], modulePreload: { polyfill: false }, emptyOutDir: !fast },
  server: {
    // En desarrollo la API corre en wrangler; el Worker solo acepta escrituras de su propio origen
    proxy: { '/api': { target: API, changeOrigin: true, configure: (p) => { p.on('proxyReq', (r) => { if (r.getHeader('origin')) r.setHeader('origin', API) }) } } },
  },
})
