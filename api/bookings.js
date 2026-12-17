import { handle, send, params } from '../lib/http.js';
import {
  findService, findTechnician, normalizeDate, normalizeTime, validateDate,
  pickTechnician, availability, bookingView, SERVICES,
} from '../lib/shop.js';
import { allBookings, saveBooking, deleteBooking } from '../lib/store.js';

const cleanPhone = (p) => String(p || '').replace(/\D/g, '');

function newCode() {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < 5; i++) s += abc[Math.floor(Math.random() * abc.length)];
  return `LN-${s}`;
}

// GET    /api/bookings?phone=0812345678       -> list bookings of this phone
// POST   /api/bookings {name, phone, service, technician, date, time, note} -> create
// DELETE /api/bookings {code, phone}           -> cancel (also POST with action=cancel)
export default handle(async (req, res) => {
  const p = params(req);
  const action = (p.action || '').toLowerCase();

  if (req.method === 'GET' && action !== 'create' && action !== 'cancel') {
    const phone = cleanPhone(p.phone);
    const code = String(p.code || '').trim().toUpperCase();
    if (!phone && !code) return send(res, 400, { ok: false, error: 'กรุณาระบุเบอร์โทร (phone) หรือรหัสการจอง (code)' });
    const list = (await allBookings())
      .filter((b) => (phone ? b.phone === phone : true) && (code ? b.code === code : true))
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
      .map(bookingView);
    return send(res, 200, { ok: true, count: list.length, bookings: list });
  }

  if (req.method === 'DELETE' || action === 'cancel') {
    const code = String(p.code || '').trim().toUpperCase();
    const phone = cleanPhone(p.phone);
    if (!code || !phone) return send(res, 400, { ok: false, error: 'การยกเลิกต้องระบุรหัสการจอง (code) และเบอร์โทร (phone)' });
    const b = (await allBookings()).find((x) => x.code === code);
    if (!b || b.phone !== phone) return send(res, 404, { ok: false, error: 'ไม่พบการจองนี้ หรือเบอร์โทรไม่ตรงกับการจอง' });
    await deleteBooking(code);
    return send(res, 200, { ok: true, message: `ยกเลิกคิว ${code} (${b.serviceName} ${b.date} ${b.time}) เรียบร้อยแล้ว`, booking: bookingView(b) });
  }

  // create
  const name = String(p.name || '').trim();
  const phone = cleanPhone(p.phone);
  const service = findService(p.service);
  const date = normalizeDate(p.date);
  const time = normalizeTime(p.time);
  const technician = findTechnician(p.technician);
  const missing = [];
  if (!name) missing.push('name (ชื่อลูกค้า)');
  if (phone.length < 9 || phone.length > 10) missing.push('phone (เบอร์โทร 9-10 หลัก)');
  if (!service) missing.push(`service (${SERVICES.map((s) => s.id).join('/')})`);
  if (!date) missing.push('date (YYYY-MM-DD)');
  if (!time) missing.push('time (HH:MM)');
  if (missing.length) return send(res, 400, { ok: false, error: `ข้อมูลไม่ครบหรือไม่ถูกต้อง: ${missing.join(', ')}` });
  const dErr = validateDate(date);
  if (dErr) return send(res, 400, { ok: false, error: dErr });

  const bookings = await allBookings();
  const tech = pickTechnician({ date, time, service, technician, bookings });
  if (!tech) {
    const alt = availability({ date, service, technician, bookings }).availableTimes;
    return send(res, 409, {
      ok: false,
      error: `เวลา ${time} ของวันที่ ${date} ไม่ว่าง${technician ? `สำหรับ${technician.name}` : ''}`,
      availableTimes: alt,
      suggestion: alt.length ? `เวลาที่ยังว่าง: ${alt.slice(0, 8).join(', ')}` : 'วันนี้คิวเต็มแล้ว ลองวันอื่น',
    });
  }

  let code = newCode();
  while (bookings.some((b) => b.code === code)) code = newCode();
  const b = {
    code, name, phone, note: String(p.note || '').slice(0, 200),
    serviceId: service.id, serviceName: service.name, price: service.price, minutes: service.minutes,
    technicianId: tech.id, technicianName: tech.name, date, time,
    source: String(p.source || 'web').slice(0, 20), createdAt: new Date().toISOString(),
  };
  await saveBooking(b);
  const v = bookingView(b);
  send(res, 201, {
    ok: true,
    message: `จองสำเร็จ รหัส ${code}: ${service.name} กับ${tech.name} วันที่ ${date} เวลา ${time}-${v.endTime} ราคา ${service.price} บาท`,
    booking: v,
  });
});
