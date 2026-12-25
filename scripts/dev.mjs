// Desarrollo: API + base de datos local (wrangler) y web con recarga instantánea (vite).
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, copyFileSync } from 'node:fs'
if (!existsSync('dist')) mkdirSync('dist') // wrangler exige la carpeta aunque vite sirva la web
if (!existsSync('.dev.vars')) copyFileSync('.dev.vars.example', '.dev.vars')
const kids = [['node_modules/wrangler/bin/wrangler.js', 'dev', '--port', '8787'], ['node_modules/vite/bin/vite.js']].map((a) => spawn(process.execPath, a, { stdio: 'inherit' }))
const stop = () => { kids.forEach((k) => k.kill()); process.exit() }
kids.forEach((k) => k.on('exit', stop))
process.on('SIGINT', stop)
