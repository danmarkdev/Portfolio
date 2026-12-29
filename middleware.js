const STATIC_FILE = /\.(css|js|mjs|json|png|jpe?g|webp|gif|svg|ico|pdf|woff2?|ttf|mp4|webm)$/i

export const config = {
  matcher: '/:path*'
}

function mask(ip) {
  return ip.includes(':')
    ? ip.split(':').slice(0, 3).join(':') + ':****'
    : ip.split('.').slice(0, 2).join('.') + '.***.***'
}

async function fingerprint(ip) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(ip))
  return Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, '0')).join('')
}

async function database(name, body) {
  const key = process.env.SUPABASE_SECRET_KEY
  const headers = { apikey: key, 'Content-Type': 'application/json' }
  if (key.startsWith('eyJ')) headers.Authorization = `Bearer ${key}`
  const response = await fetch(`${process.env.SUPABASE_URL}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(3000)
  })
  if (!response.ok) throw new Error(`${name} failed with ${response.status}`)
  return response.json()
}

export default async function middleware(request) {
  const path = new URL(request.url).pathname
  if (STATIC_FILE.test(path)) return

  const headers = { 'Cache-Control': 'no-store' }

  if (path === '/api/shield') {
    headers['Access-Control-Allow-Origin'] = '*'
    try {
      return Response.json(await database('shield_status', {}), { headers })
    } catch (error) {
      console.error(error.message)
      return Response.json({ error: 'unavailable' }, { status: 503, headers })
    }
  }

  const ip = request.headers.get('x-real-ip') || (request.headers.get('x-forwarded-for') || 'unknown').split(',')[0].trim()

  try {
    const result = await database('shield_hit', { p_client: await fingerprint(ip), p_ip: mask(ip), p_path: path })
    if (result.blocked) {
      headers['Retry-After'] = String(result.retryAfter)
      return new Response(`DanShield blocked this request. Try again in ${result.retryAfter} seconds.`, { status: 429, headers })
    }
  } catch (error) {
    console.error(error.message)
  }
}
