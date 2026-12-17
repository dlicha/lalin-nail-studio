// Shop data + availability rules for Lalin Nail Studio (fictional demo shop)

export const SHOP = {
  name: 'Lalin Nail Studio',
  nameTh: 'ลลิน เนล สตูดิโอ',
  open: '10:00',
  close: '20:00',
  slotMinutes: 30,
  daysAhead: 14,
  timezone: 'Asia/Bangkok (UTC+7)',
};

export const SERVICES = [
  { id: 'gel', name: 'ทาสีเจล', price: 350, minutes: 60, desc: 'ทาสีเจลมือหรือเท้า เลือกสีได้กว่า 100 เฉด ติดทน 3-4 สัปดาห์', keywords: ['เจล', 'ทาสี', 'สีเจล', 'gel', 'ทาเล็บ'] },
  { id: 'extension', name: 'ต่อเล็บ', price: 900, minutes: 120, desc: 'ต่อเล็บ PVC หรืออะคริลิก พร้อมทาสีเจล 1 สี เหมาะกับคนเล็บสั้นหรือเล็บเปราะ', keywords: ['ต่อเล็บ', 'ต่อ', 'อะคริลิก', 'pvc', 'เล็บยาว', 'extension'] },
  { id: 'art', name: 'เพ้นท์เล็บ', price: 550, minutes: 90, desc: 'ทาสีเจลพร้อมเพ้นท์ลาย ติดอะไหล่ หรือทำลายตามรูปตัวอย่าง', keywords: ['เพ้นท์', 'ลาย', 'วาด', 'อะไหล่', 'art', 'paint'] },
  { id: 'spa', name: 'ทำเล็บ + สปามือ', price: 290, minutes: 60, desc: 'ตัดแต่งเล็บ ดันหนัง ขัดผิว นวดมือ ไม่ทาสี', keywords: ['สปา', 'ตัดเล็บ', 'ตะไบ', 'ดูแล', 'นวด', 'spa'] },
  { id: 'remove', name: 'ถอดเจล / ถอดเล็บต่อ', price: 150, minutes: 30, desc: 'ถอดสีเจลหรือเล็บต่อเดิมอย่างถนอมเล็บ', keywords: ['ถอด', 'ล้าง', 'remove'] },
];

export const TECHNICIANS = [
  { id: 'mint', name: 'ช่างมิ้นท์', skills: ['gel', 'art', 'spa', 'remove'], note: 'ถนัดงานเพ้นท์ลายมินิมอลและลายการ์ตูน' },
  { id: 'fai', name: 'ช่างฝ้าย', skills: ['gel', 'extension', 'remove'], note: 'ถนัดต่อเล็บทรงอัลมอนด์และบัลเลริน่า' },
  { id: 'prae', name: 'ช่างแพร', skills: ['gel', 'extension', 'art', 'spa', 'remove'], note: 'ทำได้ทุกบริการ ถนัดลายหินอ่อนและออมเบร' },
];

const toMin = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const toTime = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

// Current time in Bangkok as { date: 'YYYY-MM-DD', minutes }
export function bangkokNow() {
  const d = new Date(Date.now() + 7 * 3600 * 1000);
  return { date: d.toISOString().slice(0, 10), minutes: d.getUTCHours() * 60 + d.getUTCMinutes() };
}

function addDays(dateStr, n) {
  const d = new Date(dateStr + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function normalizeDate(input) {
  if (!input) return null;
  const s = String(input).trim().toLowerCase();
  const today = bangkokNow().date;
  if (['today', 'วันนี้'].includes(s)) return today;
  if (['tomorrow', 'พรุ่งนี้'].includes(s)) return addDays(today, 1);
  if (['มะรืน', 'มะรืนนี้', 'day after tomorrow'].includes(s)) return addDays(today, 2);
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  m = s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/); // DD/MM/YYYY (also Buddhist year)
  if (m) {
    let y = Number(m[3]);
    if (y > 2400) y -= 543;
    return `${y}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  }
  return null;
}

export function normalizeTime(input) {
  if (!input) return null;
  const m = String(input).trim().match(/^(\d{1,2})(?:[:.](\d{2}))?/);
  if (!m) return null;
  const h = Number(m[1]); const mi = Number(m[2] || 0);
  if (h > 23 || mi > 59) return null;
  return toTime(h * 60 + mi);
}

export function findService(input) {
  if (!input) return null;
  const s = String(input).trim().toLowerCase();
  return SERVICES.find((x) => x.id === s || x.name.toLowerCase() === s)
    || SERVICES.find((x) => s.includes(x.name.toLowerCase()) || x.keywords.some((k) => s.includes(k)))
    || null;
}

export function findTechnician(input) {
  if (!input) return null;
  const s = String(input).trim().toLowerCase();
  if (['any', 'ใครก็ได้', 'ไม่ระบุ', ''].includes(s)) return null;
  return TECHNICIANS.find((t) => t.id === s || t.name === input || s.includes(t.name.replace('ช่าง', '')) || s.includes(t.id)) || null;
}

export function validateDate(date) {
  if (!date) return 'กรุณาระบุวันที่ (YYYY-MM-DD หรือ วันนี้/พรุ่งนี้)';
  const today = bangkokNow().date;
  if (date < today) return 'วันที่นี้ผ่านไปแล้ว';
  if (date > addDays(today, SHOP.daysAhead)) return `จองล่วงหน้าได้ไม่เกิน ${SHOP.daysAhead} วัน`;
  return null;
}

// Free start times for one technician + service on a date
function freeStarts(tech, service, date, bookings) {
  const open = toMin(SHOP.open); const close = toMin(SHOP.close);
  const now = bangkokNow();
  const busy = bookings
    .filter((b) => b.date === date && b.technicianId === tech.id)
    .map((b) => [toMin(b.time), toMin(b.time) + b.minutes]);
  const out = [];
  for (let start = open; start + service.minutes <= close; start += SHOP.slotMinutes) {
    if (date === now.date && start < now.minutes + 30) continue; // need 30 min notice
    const end = start + service.minutes;
    if (busy.some(([a, b]) => start < b && end > a)) continue;
    out.push(toTime(start));
  }
  return out;
}

export function availability({ date, service, technician, bookings }) {
  const techs = TECHNICIANS.filter((t) => t.skills.includes(service.id) && (!technician || t.id === technician.id));
  const byTech = techs.map((t) => ({ technicianId: t.id, technicianName: t.name, times: freeStarts(t, service, date, bookings) }));
  const all = [...new Set(byTech.flatMap((t) => t.times))].sort();
  return { date, service: service.id, serviceName: service.name, minutes: service.minutes, price: service.price, availableTimes: all, byTechnician: byTech };
}

export function pickTechnician({ date, time, service, technician, bookings }) {
  const techs = TECHNICIANS.filter((t) => t.skills.includes(service.id) && (!technician || t.id === technician.id));
  return techs.find((t) => freeStarts(t, service, date, bookings).includes(time)) || null;
}

export function bookingView(b) {
  return {
    code: b.code, name: b.name, phone: b.phone,
    service: b.serviceId, serviceName: b.serviceName, price: b.price,
    technician: b.technicianId, technicianName: b.technicianName,
    date: b.date, time: b.time, endTime: toTime(toMin(b.time) + b.minutes),
    note: b.note || '', createdAt: b.createdAt,
  };
}
