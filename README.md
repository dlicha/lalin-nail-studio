# Lalin Nail Studio — ระบบจองคิวร้านทำเล็บ + AI Agent

ระบบจองคิวร้านทำเล็บ (ร้านตัวอย่าง) ที่มีทั้งหน้าเว็บ, REST API และ AI Agent บน Botnoi ที่จองคิวได้จริงผ่านแชต

- เว็บ: https://lalin-nail-studio.vercel.app
- แชตบอท (Botnoi AI Agent): https://lalin-nail-studio.vercel.app/chat.html
- เอกสาร API: https://lalin-nail-studio.vercel.app/docs.html · OpenAPI: `/openapi.json`

## การทำงาน

```
ลูกค้า (แชต) → AI Agent บน Botnoi → MCP (/api/mcp) → Booking API → Vercel Blob
ลูกค้า (เว็บ) ───────────────────────────────────────→ Booking API → Vercel Blob
```

- **Part 1 — Platform + API**: หน้าเว็บเลือกบริการ ช่าง วัน และเวลาว่างจริง, ดู/ยกเลิกคิวด้วยเบอร์โทร
- **Part 2 — AI Agent**: Agent บน Botnoi เชื่อมผ่าน MCP Server ได้เครื่องมือ 5 ตัว
  (`get_services`, `check_availability`, `book_appointment`, `find_bookings`, `cancel_booking`)

## API

| Method | Path | ใช้ทำอะไร |
|---|---|---|
| GET | `/api/services` | บริการ ราคา ช่าง เวลาเปิดร้าน |
| GET | `/api/availability?date=&service=&technician=` | เวลาเริ่มที่ยังว่าง |
| POST | `/api/bookings` | จองคิว (กันเวลาชนกันของช่างแต่ละคน) |
| GET | `/api/bookings?phone=` | ดูการจองของเบอร์นี้ |
| DELETE | `/api/bookings?code=&phone=` | ยกเลิก (ต้องใช้รหัสคู่กับเบอร์) |
| POST | `/api/mcp` | MCP server สำหรับ AI Agent |

## โครงสร้าง

- `public/` หน้าเว็บ (`index.html`, `chat.html`, `docs.html`)
- `api/` Vercel Functions
- `lib/` ข้อมูลร้าน, กฎคิวว่าง, การเก็บข้อมูล (Vercel Blob)

## เครื่องมือที่ใช้

Claude Code (เขียนโค้ดแทน Lovable เพราะเครดิตไม่พอ), Vercel (hosting + Blob), Botnoi Agentic Builder (AI Agent + Web chat)
