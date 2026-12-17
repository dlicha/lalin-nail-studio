// MCP server (Streamable HTTP, stateless JSON responses) so an AI agent such as Botnoi can call the booking API as tools.
import { cors } from '../lib/http.js';
import services from './services.js';
import availability from './availability.js';
import bookings from './bookings.js';

const SERVICE_ENUM = ['gel', 'extension', 'art', 'spa', 'remove'];
const TECH_ENUM = ['any', 'mint', 'fai', 'prae'];

const TOOLS = [
  {
    name: 'get_services',
    description: 'ดูข้อมูลร้านลลิน เนล สตูดิโอ: เวลาเปิดปิด รายการบริการ ราคา ระยะเวลา และช่างแต่ละคนถนัดอะไร ใช้เมื่อลูกค้าถามเรื่องบริการ ราคา หรือขอคำแนะนำ',
    inputSchema: { type: 'object', properties: { topic: { type: 'string', description: 'สิ่งที่ลูกค้าถาม เช่น ราคา บริการ ช่าง (ไม่บังคับ)' } } },
    run: () => call(services, 'GET', {}),
  },
  {
    name: 'check_availability',
    description: 'เช็กเวลาเริ่มที่ยังว่างของบริการในวันที่ระบุ ใช้ก่อนจองทุกครั้ง',
    inputSchema: {
      type: 'object',
      properties: {
        date: { type: 'string', description: 'วันที่ YYYY-MM-DD หรือ today / tomorrow' },
        service: { type: 'string', enum: SERVICE_ENUM, description: 'gel=ทาสีเจล, extension=ต่อเล็บ, art=เพ้นท์เล็บ, spa=ทำเล็บ+สปามือ, remove=ถอดเจล' },
        technician: { type: 'string', enum: TECH_ENUM, description: 'mint=ช่างมิ้นท์, fai=ช่างฝ้าย, prae=ช่างแพร, any=ใครก็ได้' },
      },
      required: ['date', 'service'],
    },
    run: (a) => call(availability, 'GET', a),
  },
  {
    name: 'book_appointment',
    description: 'จองคิว ต้องมีชื่อ เบอร์โทร บริการ วัน และเวลาครบ และยืนยันกับลูกค้าก่อนเรียก ถ้าเวลาไม่ว่างจะได้รายการเวลาว่างกลับมา',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'ชื่อลูกค้า' },
        phone: { type: 'string', description: 'เบอร์โทร 10 หลัก' },
        service: { type: 'string', enum: SERVICE_ENUM },
        technician: { type: 'string', enum: TECH_ENUM },
        date: { type: 'string', description: 'YYYY-MM-DD' },
        time: { type: 'string', description: 'เวลาเริ่ม HH:MM' },
        note: { type: 'string', description: 'หมายเหตุ เช่น สีหรือทรงที่อยากได้' },
      },
      required: ['name', 'phone', 'service', 'date', 'time'],
    },
    annotations: { title: 'Book appointment', readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    run: (a) => call(bookings, 'POST', { ...a, source: 'chatbot' }),
  },
  {
    name: 'find_bookings',
    description: 'ค้นหาการจองของลูกค้าด้วยเบอร์โทร หรือด้วยรหัสการจอง',
    inputSchema: {
      type: 'object',
      properties: { phone: { type: 'string' }, code: { type: 'string', description: 'รหัสการจอง เช่น LN-AB12C' } },
    },
    run: (a) => call(bookings, 'GET', a),
  },
  {
    name: 'cancel_booking',
    description: 'ยกเลิกการจอง ต้องมีรหัสการจองและเบอร์โทรที่ใช้จอง และให้ลูกค้ายืนยันก่อน',
    inputSchema: {
      type: 'object',
      properties: { code: { type: 'string' }, phone: { type: 'string' } },
      required: ['code', 'phone'],
    },
    annotations: { title: 'Cancel booking', readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    run: (a) => call(bookings, 'DELETE', a),
  },
];

// Run an existing API handler in-process and capture its JSON
async function call(handler, method, args) {
  let out = null;
  const res = {
    statusCode: 200,
    setHeader() {}, status(c) { this.statusCode = c; return this; },
    json(o) { out = o; return this; }, end() { return this; },
  };
  await handler({ method, query: method === 'POST' ? {} : { ...args }, body: method === 'POST' ? args : undefined, headers: {} }, res);
  return out;
}

const ok = (id, result) => ({ jsonrpc: '2.0', id, result });
const fail = (id, code, message) => ({ jsonrpc: '2.0', id, error: { code, message } });

async function rpc(msg) {
  const { id, method, params } = msg || {};
  console.log('[mcp]', method, params?.name || '', params?.arguments ? JSON.stringify(params.arguments) : '');
  if (id === undefined || id === null) return null; // notification
  switch (method) {
    case 'initialize':
      return ok(id, {
        protocolVersion: params?.protocolVersion || '2025-03-26',
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: 'lalin-nail-booking', version: '1.0.0' },
        instructions: 'เครื่องมือจองคิวร้านทำเล็บ ลลิน เนล สตูดิโอ (เวลาไทย) เช็กคิวว่างก่อนจองเสมอ',
      });
    case 'ping':
      return ok(id, {});
    case 'tools/list':
      return ok(id, { tools: TOOLS.map(({ run, ...t }) => t) });
    case 'tools/call': {
      const tool = TOOLS.find((t) => t.name === params?.name);
      if (!tool) return fail(id, -32602, `Unknown tool: ${params?.name}`);
      const data = await tool.run(params?.arguments || {});
      return ok(id, { content: [{ type: 'text', text: JSON.stringify(data) }], isError: !data?.ok && data?.ok !== undefined });
    }
    default:
      return fail(id, -32601, `Method not found: ${method}`);
  }
}

export default async function handler(req, res) {
  cors(res);
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Mcp-Session-Id, Mcp-Protocol-Version, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method === 'GET') {
    return res.status(405).json({ info: 'Lalin Nail Studio MCP server. POST JSON-RPC here.', tools: TOOLS.map((t) => t.name) });
  }
  if (req.method === 'DELETE') return res.status(200).end();
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { return res.status(400).json(fail(null, -32700, 'Parse error')); } }
  try {
    if (Array.isArray(body)) {
      const out = (await Promise.all(body.map(rpc))).filter(Boolean);
      return out.length ? res.status(200).json(out) : res.status(202).end();
    }
    const out = await rpc(body);
    return out ? res.status(200).json(out) : res.status(202).end();
  } catch (e) {
    console.error(e);
    return res.status(200).json(fail(body?.id ?? null, -32603, 'Internal error'));
  }
}
