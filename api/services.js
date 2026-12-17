import { handle, send } from '../lib/http.js';
import { SHOP, SERVICES, TECHNICIANS } from '../lib/shop.js';

// GET /api/services - shop info, services, technicians
export default handle(async (req, res) => {
  send(res, 200, {
    ok: true,
    shop: SHOP,
    services: SERVICES.map(({ keywords, ...s }) => ({
      ...s,
      technicians: TECHNICIANS.filter((t) => t.skills.includes(s.id)).map((t) => t.name),
    })),
    technicians: TECHNICIANS.map((t) => ({
      id: t.id, name: t.name, note: t.note,
      services: t.skills.map((id) => SERVICES.find((s) => s.id === id).name),
    })),
  });
});
