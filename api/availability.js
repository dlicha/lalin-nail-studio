import { handle, send, params } from '../lib/http.js';
import { availability, findService, findTechnician, normalizeDate, validateDate, SERVICES } from '../lib/shop.js';
import { allBookings } from '../lib/store.js';

// GET /api/availability?date=2026-12-18&service=gel&technician=any
export default handle(async (req, res) => {
  const p = params(req);
  const service = findService(p.service || 'gel');
  if (!service) return send(res, 400, { ok: false, error: 'ไม่พบบริการนี้', services: SERVICES.map((s) => s.id) });
  const date = normalizeDate(p.date || 'today');
  const err = validateDate(date);
  if (err) return send(res, 400, { ok: false, error: err });
  const technician = findTechnician(p.technician);
  const result = availability({ date, service, technician, bookings: await allBookings() });
  send(res, 200, {
    ok: true,
    ...result,
    summary: result.availableTimes.length
      ? `วันที่ ${date} บริการ${service.name} ว่าง ${result.availableTimes.length} เวลา: ${result.availableTimes.join(', ')}`
      : `วันที่ ${date} บริการ${service.name} คิวเต็มแล้ว ลองวันอื่น`,
  });
});
