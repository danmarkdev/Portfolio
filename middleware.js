const WINDOW_MS = 10000
const BASE_BLOCK_MS = 30000
const MAX_BLOCK_MS = 600000
const LIMITS = { status: 30, site: 60 }
const STATIC_FILE = /\.(css|js|mjs|json|png|jpe?g|webp|gif|svg|ico|pdf|woff2?|ttf|mp4|webm)$/i
const clients = new Map()
const attacks = []
let inspected = 0
let blockedTotal = 0

export const config = {
  matcher: '/:path*'
}

function mask(ip) {
  return ip.includes(':')
    ? ip.split(':').slice(0, 3).join(':') + ':****'
    : ip.split('.').slice(0, 2).join('.') + '.***.***'
}

function sweep(now) {
  if (clients.size < 5000) return
  for (const [key, client] of clients) {
    const last = client.hits[client.hits.length - 1] || 0
    if (now - last > WINDOW_MS && now > client.blockedUntil) clients.delete(key)
  }
  if (clients.size >= 5000) clients.clear()
}

function inspect(ip, bucket, path, now) {
  const key = bucket + ':' + ip
  const client = clients.get(key) || { hits: [], blockedUntil: 0, strikes: 0, attack: null }
  clients.set(key, client)
  client.hits = client.hits.filter(time => now - time < WINDOW_MS)

  if (now >= client.blockedUntil) {
    if (client.hits.length < LIMITS[bucket]) {
      client.hits.push(now)
      return { blocked: false, retryAfter: 0 }
    }
    client.strikes++
    const duration = Math.min(BASE_BLOCK_MS * 2 ** (client.strikes - 1), MAX_BLOCK_MS)
    client.blockedUntil = now + duration
    client.attack = { time: now, ip: mask(ip), path, dropped: 0, duration: duration / 1000, until: client.blockedUntil }
    attacks.unshift(client.attack)
    if (attacks.length > 50) attacks.pop()
  }

  client.attack.dropped++
  blockedTotal++
  return { blocked: true, retryAfter: Math.ceil((client.blockedUntil - now) / 1000) }
}

export default function middleware(request) {
  const now = Date.now()
  const path = new URL(request.url).pathname
  if (STATIC_FILE.test(path)) return

  const bucket = path === '/api/shield' ? 'status' : 'site'
  const ip = request.headers.get('x-real-ip') || (request.headers.get('x-forwarded-for') || 'unknown').split(',')[0].trim()

  sweep(now)
  if (bucket !== 'status') inspected++
  const result = inspect(ip, bucket, path, now)
  const headers = { 'Cache-Control': 'no-store' }
  if (bucket === 'status') headers['Access-Control-Allow-Origin'] = '*'
  if (result.blocked) headers['Retry-After'] = String(result.retryAfter)
  const status = result.blocked ? 429 : 200

  if (result.blocked) {
    return new Response(`DanShield blocked this request. Try again in ${result.retryAfter} seconds.`, { status, headers })
  }

  if (bucket === 'status') {
    return Response.json({
      inspected,
      blocked: blockedTotal,
      active: new Set(attacks.filter(attack => attack.until > now).map(attack => attack.ip)).size,
      attacks
    }, { headers })
  }
}
