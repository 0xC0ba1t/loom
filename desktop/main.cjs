const { app, BrowserWindow, shell } = require('electron')
const http = require('node:http')
const fs = require('node:fs')
const path = require('node:path')

/**
 * Loom for desktop.
 *
 * Development: set LOOM_WEB_URL to the Expo dev server
 * (`LOOM_WEB_URL=http://localhost:8081 bun run desktop`).
 * Production: the exported Expo web build ships in resources/web and is
 * served over loopback, so client-side routes and hashed assets behave
 * exactly as they do on the web.
 */

const DEV_URL = process.env.LOOM_WEB_URL || ''
const WEB_ROOT = app.isPackaged
  ? path.join(process.resourcesPath, 'web')
  : path.join(__dirname, '..', 'apps', 'app', 'dist')

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.otf': 'font/otf',
  '.ttf': 'font/ttf',
  '.ico': 'image/x-icon',
  '.map': 'application/json',
}

function startStaticServer() {
  return new Promise((resolve, reject) => {
    if (!fs.existsSync(path.join(WEB_ROOT, 'index.html'))) {
      reject(new Error(`No web build found at ${WEB_ROOT}. Run "bun run build:web" first.`))
      return
    }

    const server = http.createServer((request, response) => {
      const url = new URL(request.url || '/', 'http://localhost')
      let filePath = path.join(WEB_ROOT, decodeURIComponent(url.pathname))

      if (filePath !== WEB_ROOT && !filePath.startsWith(WEB_ROOT + path.sep)) {
        response.writeHead(403).end('Forbidden')
        return
      }
      if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
        filePath = path.join(filePath, 'index.html')
      }
      if (!fs.existsSync(filePath)) {
        filePath = path.join(WEB_ROOT, 'index.html')
      }

      const body = fs.readFileSync(filePath)
      response.writeHead(200, {
        'Content-Type': MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
        'Cache-Control': 'no-cache',
      })
      response.end(body)
    })

    // A fixed port keeps the page's origin the same on every launch, so the sign-in session (stored per
    // origin) survives a restart. If something else has the port, fall back to any free one.
    const PORT = 47321
    const done = () => {
      const address = server.address()
      resolve({ server, url: `http://127.0.0.1:${address.port}` })
    }
    server.once('error', (error) => {
      if (error.code === 'EADDRINUSE') server.listen(0, '127.0.0.1', done)
      else reject(error)
    })
    server.listen(PORT, '127.0.0.1', done)
  })
}

