export function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'no-store');
}

export function send(res, status, body) {
  cors(res);
  res.status(status).json(body);
}

// Merge query string and JSON body so an agent can call with either
export function params(req) {
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }
  return { ...(req.query || {}), ...(body && typeof body === 'object' ? body : {}) };
}

export function handle(fn) {
  return async (req, res) => {
    if (req.method === 'OPTIONS') { cors(res); res.status(204).end(); return; }
    try { await fn(req, res); } catch (e) {
      console.error(e);
      send(res, 500, { ok: false, error: 'เกิดข้อผิดพลาดในระบบ ลองใหม่อีกครั้ง' });
    }
  };
}
