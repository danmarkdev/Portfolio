const RATE_LIMIT = 5;
const RATE_WINDOW_S = 300;

function getClientIp(req) {
  const fwd = req.headers['x-forwarded-for'];
  if (fwd) return fwd.split(',')[0].trim();
  return req.socket?.remoteAddress || 'unknown';
}

async function checkRateLimit(ip) {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) {
    throw new Error('Rate limiter not configured');
  }
  const key = `feedback_rl:${ip}`;
  const incrRes = await fetch(`${url}/incr/${key}`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  const incrData = await incrRes.json();
  const count = incrData.result;
  if (count === 1) {
    await fetch(`${url}/expire/${key}/${RATE_WINDOW_S}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  }
  return count <= RATE_LIMIT;
}

function isValidPayload(body) {
  if (!body || typeof body !== 'object') return false;
  const { name, affiliation, rating, message, website } = body;
  if (website) return false;
  if (typeof name !== 'string' || !name.trim() || name.length > 40) return false;
  if (affiliation !== null && affiliation !== undefined) {
    if (typeof affiliation !== 'string' || affiliation.length > 40) return false;
  }
  if (typeof message !== 'string' || !message.trim() || message.length > 500) return false;
  const r = Number(rating);
  if (!Number.isInteger(r) || r < 1 || r > 5) return false;
  return true;
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const ip = getClientIp(req);

  try {
    const allowed = await checkRateLimit(ip);
    if (!allowed) {
      res.status(429).json({ error: 'Too many requests. Please wait a few minutes before posting again.' });
      return;
    }
  } catch (err) {
    res.status(503).json({ error: 'Service temporarily unavailable' });
    return;
  }

  if (!isValidPayload(req.body)) {
    res.status(400).json({ error: 'Invalid submission' });
    return;
  }

  const { name, affiliation, rating, message } = req.body;

  try {
    const response = await fetch(
      `${process.env.SUPABASE_URL.replace(/\/$/, '')}/rest/v1/feedback?select=*`,
      {
        method: 'POST',
        headers: {
          apikey: process.env.SUPABASE_SERVICE_ROLE_KEY,
          Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,
          'Content-Type': 'application/json',
          Prefer: 'return=representation'
        },
        body: JSON.stringify({
          name: name.slice(0, 40),
          affiliation: affiliation ? affiliation.slice(0, 40) : null,
          rating,
          message: message.slice(0, 500)
        })
      }
    );
    if (!response.ok) throw new Error(`Supabase insert failed: ${response.status}`);
    const rows = await response.json();
    res.status(200).json(rows[0] || {});
  } catch (err) {
    res.status(502).json({ error: 'Could not save feedback right now' });
  }
};
