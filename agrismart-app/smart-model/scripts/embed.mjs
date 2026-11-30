import { readFile, writeFile } from 'node:fs/promises'

const build = new URL('../dist/', import.meta.url)
const output = new URL('../smartDocument.js', import.meta.url)
let html = await readFile(new URL('index.html', build), 'utf8')
const javascript = html.match(/<script type="module"[^>]* src="([^"]+)"><\/script>/)
const stylesheet = html.match(/<link rel="stylesheet"[^>]* href="([^"]+)">/)

if (!javascript || !stylesheet) throw new Error('Le modèle AgriSmart doit contenir son JavaScript et ses styles.')

const script = await readFile(new URL(javascript[1], build), 'utf8')
const css = await readFile(new URL(stylesheet[1], build), 'utf8')
html = html.replace(javascript[0], () => `<script type="module">${script.replace(/<\/script/gi, '<\\/script')}</script>`)
html = html.replace(stylesheet[0], () => `<style>${css}</style>`)

await writeFile(output, `// Généré par npm run build:smart.\nexport default ${JSON.stringify(html)}\n`)
