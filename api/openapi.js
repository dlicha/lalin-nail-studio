import { handle, send } from '../lib/http.js';

// GET /api/openapi (also /openapi.json) - OpenAPI 3 spec for connecting an AI agent
export default handle(async (req, res) => {
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  const proto = req.headers['x-forwarded-proto'] || 'https';
  const str = (description, example) => ({ type: 'string', description, ...(example ? { example } : {}) });
  send(res, 200, {
    openapi: '3.0.3',
    info: {
      title: 'Lalin Nail Studio Booking API',
      version: '1.0.0',
      description: 'API จองคิวร้านทำเล็บ ลลิน เนล สตูดิโอ: ดูบริการ เช็กคิวว่าง จอง ค้นหา และยกเลิกคิว เวลาทั้งหมดเป็นเวลาไทย',
    },
    servers: [{ url: `${proto}://${host}` }],
    paths: {
      '/api/services': {
        get: {
          operationId: 'getServices',
          summary: 'ดูรายการบริการ ราคา ระยะเวลา ช่าง และเวลาเปิดร้าน',
          responses: { 200: { description: 'ข้อมูลร้าน บริการ และช่าง' } },
        },
      },
      '/api/availability': {
        get: {
          operationId: 'checkAvailability',
          summary: 'เช็กเวลาที่ยังว่างของบริการในวันที่ระบุ',
          parameters: [
            { name: 'date', in: 'query', required: true, schema: str('วันที่ YYYY-MM-DD หรือ today/tomorrow', '2026-12-18') },
            { name: 'service', in: 'query', required: true, schema: { type: 'string', enum: ['gel', 'extension', 'art', 'spa', 'remove'], description: 'gel=ทาสีเจล, extension=ต่อเล็บ, art=เพ้นท์เล็บ, spa=ทำเล็บ+สปามือ, remove=ถอดเจล' } },
            { name: 'technician', in: 'query', required: false, schema: { type: 'string', enum: ['any', 'mint', 'fai', 'prae'], description: 'mint=ช่างมิ้นท์, fai=ช่างฝ้าย, prae=ช่างแพร, any=ใครก็ได้' } },
          ],
          responses: { 200: { description: 'availableTimes = เวลาเริ่มที่ว่าง' } },
        },
      },
      '/api/bookings': {
        get: {
          operationId: 'findBookings',
          summary: 'ค้นหาการจองด้วยเบอร์โทรหรือรหัสการจอง',
          parameters: [
            { name: 'phone', in: 'query', required: false, schema: str('เบอร์โทรลูกค้า', '0812345678') },
            { name: 'code', in: 'query', required: false, schema: str('รหัสการจอง', 'LN-AB12C') },
          ],
          responses: { 200: { description: 'รายการจอง' } },
        },
        post: {
          operationId: 'createBooking',
          summary: 'จองคิว (ต้องถามชื่อ เบอร์ บริการ วัน เวลา ให้ครบก่อนเรียก)',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['name', 'phone', 'service', 'date', 'time'],
                  properties: {
                    name: str('ชื่อลูกค้า', 'พราว'),
                    phone: str('เบอร์โทร 10 หลัก', '0812345678'),
                    service: { type: 'string', enum: ['gel', 'extension', 'art', 'spa', 'remove'] },
                    technician: { type: 'string', enum: ['any', 'mint', 'fai', 'prae'] },
                    date: str('YYYY-MM-DD', '2026-12-18'),
                    time: str('HH:MM เวลาเริ่ม', '14:00'),
                    note: str('หมายเหตุ เช่น สีที่อยากได้'),
                    source: str('ช่องทาง เช่น chatbot', 'chatbot'),
                  },
                },
              },
            },
          },
          responses: { 201: { description: 'จองสำเร็จ ได้รหัสการจอง' }, 409: { description: 'เวลานี้ไม่ว่าง พร้อมเวลาที่ว่างแทน' } },
        },
        delete: {
          operationId: 'cancelBooking',
          summary: 'ยกเลิกการจอง ต้องใช้รหัสการจองคู่กับเบอร์โทร',
          parameters: [
            { name: 'code', in: 'query', required: true, schema: str('รหัสการจอง', 'LN-AB12C') },
            { name: 'phone', in: 'query', required: true, schema: str('เบอร์โทรที่ใช้จอง', '0812345678') },
          ],
          responses: { 200: { description: 'ยกเลิกแล้ว' } },
        },
      },
    },
  });
});
