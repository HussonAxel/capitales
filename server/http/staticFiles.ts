import { existsSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { HttpServerResponse } from 'effect/http'

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
}

export function serveStaticFile(
  serveDir: string,
  rawPath: string,
): HttpServerResponse.HttpServerResponse {
  if (rawPath.includes('\0') || rawPath.includes('\\')) {
    return HttpServerResponse.text('Chemin invalide.', { status: 400 })
  }

  let decoded: string
  try {
    decoded = decodeURIComponent(rawPath)
  } catch {
    return HttpServerResponse.text('Chemin invalide.', { status: 400 })
  }

  const root = path.resolve(serveDir)
  const clean = path.posix.normalize(decoded).replace(/^\/+/, '')
  const segments = clean.split('/').filter(Boolean)
  if (segments.some((seg) => seg === '..' || seg.startsWith('.'))) {
    return HttpServerResponse.text('Accès refusé.', { status: 403 })
  }

  const candidate = clean ? path.resolve(root, clean) : path.resolve(root, 'index.html')
  if (candidate !== root && !candidate.startsWith(root + path.sep)) {
    return HttpServerResponse.text('Accès refusé.', { status: 403 })
  }

  if (existsSync(candidate) && statSync(candidate).isFile()) {
    const ext = path.extname(candidate).toLowerCase()
    const contentType = MIME_TYPES[ext] ?? 'application/octet-stream'
    const isImmutableAsset = clean.startsWith('assets/')
    const body = readFileSync(candidate)
    return HttpServerResponse.uint8Array(new Uint8Array(body), {
      status: 200,
      contentType,
      headers: {
        'cache-control': isImmutableAsset ? 'public, max-age=31536000, immutable' : 'no-cache',
      },
    })
  }

  // Fallback SPA uniquement pour les routes sans extension (/, /bilan, /stats).
  if (!path.extname(clean)) {
    const indexPath = path.resolve(root, 'index.html')
    if (existsSync(indexPath) && statSync(indexPath).isFile()) {
      const html = readFileSync(indexPath, 'utf8')
      return HttpServerResponse.text(html, {
        status: 200,
        contentType: 'text/html; charset=utf-8',
        headers: { 'cache-control': 'no-cache' },
      })
    }
  }

  return HttpServerResponse.text('Introuvable.', { status: 404 })
}
