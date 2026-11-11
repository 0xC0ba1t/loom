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

