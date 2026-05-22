import fs from 'node:fs'
import path from 'node:path'
import http from 'node:http'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const repoRoot = path.resolve(__dirname, '..')
const outDir = path.join(repoRoot, 'public', 'style-thumbs')
const htmlPath = path.join(repoRoot, 'scripts', 'map-thumb-capture.html')

const CHROME_BIN = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const ATTEMPTS = [
  { width: 1467, height: 1173, timeoutMs: 45000, minContentWaitMs: 20000 },
  { width: 1200, height: 960, timeoutMs: 50000, minContentWaitMs: 24000 },
  { width: 1000, height: 800, timeoutMs: 55000, minContentWaitMs: 28000 },
]
const LON = 121.4737
const LAT = 31.2304
const ZOOM = 11.07

const STYLE_SPECS = [
  ['arctic', '/styles/arctic.json'],
  ['aureole', '/styles/aureole.json'],
  ['aurora-radar', '/styles/aurora-radar.json'],
  ['bathymetric-cyan', '/styles/bathymetric-cyan.json'],
  ['bubblegum', '/styles/bubblegum.json'],
  ['candy', '/styles/candy.json'],
  ['noir', '/styles/noir.json'],
  ['dark', '/styles/dark.json'],
  ['inverted', '/styles/inverted.json'],
  ['dusty', '/styles/dusty.json'],
  ['golden', '/styles/golden.json'],
  ['ivory', '/styles/ivory.json'],
  ['lavender-print', '/styles/lavender-print.json'],
  ['lavender', '/styles/lavender.json'],
  ['midnight-aureole', '/styles/midnight-aureole.json'],
  ['mint', '/styles/mint.json'],
  ['monochrome', '/styles/monochrome.json'],
  ['outdoors', '/styles/outdoors.json'],
  ['peach-blossom', '/styles/peach_blossom.json'],
  ['polar-hud', '/styles/polar-hud.json'],
  ['primary-grid', '/styles/primary-grid.json'],
  ['railway-annual', '/styles/railway-annual.json'],
  ['riso-orchard', '/styles/riso-orchard.json'],
  ['sand', '/styles/sand.json'],
  ['sand-sage', '/styles/sand-sage.json'],
  ['sandstormink', '/styles/sandstormink.json'],
  ['screenprint-pop', '/styles/screenprint-pop.json'],
  ['thermal-noir', '/styles/thermal-noir.json'],
  ['soviet-cartography', '/styles/soviet_cartography.json'],
  ['blueprint', '/styles/blueprint.json'],
  ['whiteprint', '/styles/whiteprint.json'],
  ['blackprint', '/styles/blackprint.json'],
  ['copper-oxide', '/styles/copper-oxide.json'],
  ['coral', '/styles/coral.json'],
  ['icy-violet', '/styles/icy_violet.json'],
  ['pistachio', '/styles/pistachio.json'],
  ['tea-house', '/styles/tea_house.json'],
  ['neon', '/styles/neon.json'],
  ['cyber-lime', '/styles/cyber_lime.json'],
  ['moonlight', '/styles/moonlight.json'],
  ['sepia-antique', '/styles/sepia-antique.json'],
  ['parchment-fade', '/styles/parchment-fade.json'],
  ['voltage-red', '/styles/voltage-red.json'],
  ['noir-signal', '/styles/noir-signal.json'],
  ['cyanotype-grid', '/styles/cyanotype-grid.json'],
  ['harbor-gold', '/styles/harbor-gold.json'],
  ['superman', '/styles/superman.json'],
  ['decimal', '/styles/decimal.json'],
  ['odyssey', '/styles/odyssey.json'],
  ['satellite', '/styles/satellite.json'],
]

const ONLY_STYLE_ID = (process.env.ONLY_STYLE_ID || '').trim()
const DEBUG_THUMBS = process.env.DEBUG_THUMBS === '1'

function loadMapToken() {
  const envPath = path.join(repoRoot, '.env.local')
  if (!fs.existsSync(envPath)) return ''
  const raw = fs.readFileSync(envPath, 'utf8')
  const m = raw.match(/^VITE_MAPLIBRE_TOKEN=(.+)$/m)
  return m ? m[1].trim() : ''
}

function contentType(filePath) {
  if (filePath.endsWith('.html')) return 'text/html; charset=utf-8'
  if (filePath.endsWith('.js')) return 'text/javascript; charset=utf-8'
  if (filePath.endsWith('.css')) return 'text/css; charset=utf-8'
  if (filePath.endsWith('.json')) return 'application/json; charset=utf-8'
  if (filePath.endsWith('.png')) return 'image/png'
  if (filePath.endsWith('.svg')) return 'image/svg+xml'
  return 'application/octet-stream'
}

function safeJoin(base, targetPath) {
  const p = path.resolve(base, targetPath)
  if (!p.startsWith(base)) return null
  return p
}

function createServer() {
  return http.createServer((req, res) => {
    const url = new URL(req.url || '/', 'http://127.0.0.1')
    const pathname = decodeURIComponent(url.pathname)
    let filePath = null

    if (pathname === '/capture-thumb.html') {
      filePath = htmlPath
    } else if (pathname.startsWith('/styles/')) {
      filePath = safeJoin(path.join(repoRoot, 'public', 'styles'), pathname.slice('/styles/'.length))
    } else if (pathname.startsWith('/node_modules/')) {
      filePath = safeJoin(repoRoot, pathname.slice(1))
    } else {
      filePath = safeJoin(repoRoot, pathname.slice(1))
    }

    const exists = !!(filePath && fs.existsSync(filePath) && !fs.statSync(filePath).isDirectory())
    if (DEBUG_THUMBS) {
      console.error(`[thumb-server] ${req.method} ${pathname} -> ${filePath || 'null'} ${exists ? '200' : '404'}`)
    }
    if (!exists) {
      res.statusCode = 404
      res.end('Not found')
      return
    }

    res.setHeader('Content-Type', contentType(filePath))
    fs.createReadStream(filePath).pipe(res)
  })
}

async function listenAsync(server, host = '127.0.0.1', port = 0) {
  return new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(port, host, () => {
      server.off('error', reject)
      const addr = server.address()
      if (!addr || typeof addr === 'string') return reject(new Error('failed to resolve server address'))
      resolve(addr.port)
    })
  })
}

async function runChrome(args) {
  return new Promise((resolve) => {
    const child = spawn(CHROME_BIN, args, { stdio: ['ignore', 'pipe', 'pipe'] })
    let stdout = ''
    let stderr = ''
    child.stdout.on('data', (chunk) => { stdout += chunk.toString() })
    child.stderr.on('data', (chunk) => { stderr += chunk.toString() })
    child.on('close', (code) => resolve({ code: code ?? 1, stdout, stderr }))
  })
}

async function runPngquant(filePath) {
  return new Promise((resolve, reject) => {
    const child = spawn('pngquant', [
      '--quality=65-80',
      '--force',
      '--output',
      filePath,
      filePath,
    ], { stdio: ['ignore', 'pipe', 'pipe'] })
    let stderr = ''
    child.stderr.on('data', (chunk) => { stderr += chunk.toString() })
    child.on('error', reject)
    child.on('close', (code) => {
      if (code === 0) {
        resolve()
        return
      }
      reject(new Error(`pngquant failed for ${path.relative(repoRoot, filePath)}: ${stderr.trim() || `exit ${code}`}`))
    })
  })
}

function extractAttr(dom, name) {
  const re = new RegExp(`${name}="([^"]*)"`)
  const m = dom.match(re)
  return m ? m[1] : ''
}

function closeAsync(server) {
  return new Promise((resolve, reject) => {
    server.close((err) => (err ? reject(err) : resolve()))
  })
}

async function run() {
  if (!fs.existsSync(CHROME_BIN)) {
    throw new Error(`Chrome binary not found: ${CHROME_BIN}`)
  }

  fs.mkdirSync(outDir, { recursive: true })
  const token = loadMapToken()

  const server = createServer()
  const port = await listenAsync(server)
  try {
    const targets = ONLY_STYLE_ID ? STYLE_SPECS.filter(([id]) => id === ONLY_STYLE_ID) : STYLE_SPECS
    if (ONLY_STYLE_ID && targets.length === 0) {
      throw new Error(`unknown ONLY_STYLE_ID: ${ONLY_STYLE_ID}`)
    }
    for (const [id, style] of targets) {
      const out = path.join(outDir, `${id}.png`)
      let generated = false
      let lastErr = ''

      for (let i = 0; i < ATTEMPTS.length; i += 1) {
        const attempt = ATTEMPTS[i]
        const url = new URL(`http://127.0.0.1:${port}/capture-thumb.html`)
        url.searchParams.set('style', style)
        url.searchParams.set('token', token)
        url.searchParams.set('lng', String(LON))
        url.searchParams.set('lat', String(LAT))
        url.searchParams.set('zoom', String(ZOOM))
        url.searchParams.set('timeoutMs', String(attempt.timeoutMs))
        url.searchParams.set('minContentWaitMs', String(attempt.minContentWaitMs))
        if (DEBUG_THUMBS) console.error(`[thumb-url][${id}][attempt ${i + 1}] ${url.toString()}`)

        const result = await runChrome([
          '--headless=new',
          '--disable-web-security', 
          '--disable-web-security',  
          '--use-gl=angle',
          '--use-angle=swiftshader',
          '--enable-unsafe-swiftshader',
          '--enable-webgl',
          '--ignore-gpu-blocklist',
          '--hide-scrollbars',
          '--mute-audio',
          '--window-size=' + `${attempt.width},${attempt.height}`,
          `--virtual-time-budget=${attempt.timeoutMs + 5000}`, 
          `--timeout=${attempt.timeoutMs + 2000}`,
          '--dump-dom',
          url.toString(),
        ])

        if (result.code !== 0) {
          lastErr = `chrome-exit:${result.code} ${(result.stderr || '').slice(0, 220).replace(/\s+/g, ' ')}`
          continue
        }
        const dom = result.stdout || ''
        const ready = extractAttr(dom, 'data-ready')
        const tilesLoaded = extractAttr(dom, 'data-tiles-loaded')
        const unique = Number(extractAttr(dom, 'data-canvas-unique') || '0')
        const std = Number(extractAttr(dom, 'data-canvas-std') || '0')
        if (DEBUG_THUMBS) {
          const htmlTag = dom.match(/<html[^>]*>/)?.[0] || '<html?>'
          console.error(`[thumb-dom][${id}][attempt ${i + 1}] ${htmlTag}`)
        }

        const m = dom.match(/data-png=\"data:image\/png;base64,([^\"]+)\"/)
        if (!m) {
          lastErr = `no-png ready=${ready} tiles=${tilesLoaded} unique=${unique} std=${std}`
          continue
        }
        if (!(unique >= 3 || std >= 0.8 || tilesLoaded === '1')) {
          lastErr = `blank-png ready=${ready} tiles=${tilesLoaded} unique=${unique} std=${std}`
          continue
        }

        fs.writeFileSync(out, Buffer.from(m[1], 'base64'))
        await runPngquant(out)
        generated = true
        process.stdout.write(`generated ${path.relative(repoRoot, out)} (attempt ${i + 1}, ${attempt.width}x${attempt.height}, pngquant 65-80)\n`)
        break
      }

      if (!generated) {
        throw new Error(`capture failed for ${id}: ${lastErr || 'unknown reason'}`)
      }
    }
  } finally {
    await closeAsync(server)
  }
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})
