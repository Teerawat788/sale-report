// ===== บอท LINE ผู้ช่วยทีมขาย — สร้างจาก line-bot/src ด้วย `npm run build` (อย่าแก้ไฟล์นี้โดยตรง) =====

// ---------- Config.gs ----------
/**
 * การตั้งค่าบอท — ค่าที่เป็นความลับ/เปลี่ยนบ่อยเก็บใน Script Properties
 * (Project Settings > Script Properties) ดูรายละเอียดใน README.md
 *
 *  LINE_CHANNEL_ACCESS_TOKEN  (จำเป็น) token ของ Messaging API channel
 *  BOT_USER_ID                (แนะนำ)  Bot user ID (Uxxxx) ใช้กรอง webhook ปลอม
 *  GROUP_ID                   ตั้งให้อัตโนมัติเมื่อพิมพ์ "ลงทะเบียน" ในกลุ่ม
 *  SHEET_ID                   ว่างได้ถ้าสคริปต์ผูกกับ Google Sheet
 *  CALENDAR_ID                ว่าง = ปฏิทินหลักของเจ้าของสคริปต์
 *  DASHBOARD_URL              URL ของ dashboard.json
 *  MORNING_HOUR               ชั่วโมงส่งสรุปเช้า (ค่าเริ่มต้น 7)
 *  WORK_DAYS                  วันทำงาน 0=อา..6=ส (ค่าเริ่มต้น 1,2,3,4,5,6)
 *  BRIEF_ENABLED / REVIEW_ENABLED / REMINDER_ENABLED  true|false
 *  REMIND_BEFORE_MIN          เตือนก่อนนัดกี่นาที (ค่าเริ่มต้น 30)
 *  BIRTHDAY_SHEET_ID          Google Sheet วันเกิดลูกค้า (แจ้งทุกเช้า)
 *  BIRTHDAY_DAYS_AHEAD        แจ้งล่วงหน้ากี่วัน (ค่าเริ่มต้น 7) / BIRTHDAY_ENABLED true|false
 *  MORNING_TIME / MORNING_DAYS ข้อความเช้า (ค่าเริ่มต้น 07:30 / 1,2,3,4,5,6 = จ.–ส.)
 *  UPLOAD_GROUP_ID            กลุ่มสำหรับส่งไฟล์ยอด (ตั้งด้วยคำสั่ง "กลุ่มอัปโหลด")
 *  AUTO_REPORT                true = มีไฟล์ใหม่ในโฟลเดอร์ Drive แล้วส่งรายงานเข้ากลุ่มหลักทันที (ค่าเริ่มต้น false)
 *  AI_ANALYSIS                (ไม่บังคับ) true = แนบบทวิเคราะห์ AI ท้ายรายงานยอด + คำสั่ง "วิเคราะห์" (ค่าเริ่มต้นปิด)
 *  LEGACY_COMMANDS            (ไม่บังคับ) true = เปิดคำสั่งงาน/นัด/งานประจำแบบเดิม (ค่าเริ่มต้นปิด กันคำทั่วไปทำให้บอทตอบ)
 *  REPORT_LINK                (ไม่บังคับ) ลิงก์ 1: ไฟล์รายงานการเข้าพบลูกค้า (คำสั่ง "ดูรายงาน")
 *  RESULT_LINK                (ไม่บังคับ) ลิงก์ 2: ไฟล์กรอกผลการเลี้ยงปลา (คำสั่ง "ผลการเลี้ยง")
 *  FRY_LINK                   (ไม่บังคับ) ลิงก์ 3: ไฟล์กรอกข้อมูลลูกปลา (คำสั่ง "ข้อมูลลูกปลา")
 *  SCHEDULE_LINK              (ไม่บังคับ) ลิงก์ 4: ไฟล์จดบันทึกกำหนดการ (คำสั่ง "ไฟล์กำหนดการ") · "ลิงก์" = ทุกไฟล์
 *                             ตั้งลิงก์ผ่านแชทในห้องสั่งการ: ตั้งลิงก์ เข้าพบ|ผลการเลี้ยง|ลูกปลา|กำหนดการ|บันทึก https://…
 *  APPT_EMAIL                 (ไม่บังคับ) อีเมลรับนัดใหม่ (หัวข้อ NKS-APPT, JSON) → Power Automate เพิ่มแถวในไฟล์กำหนดการ
 *  PRICE_EMAIL                (ไม่บังคับ) อีเมลรับแถวราคาปลาที่บันทึกจากแชท → Power Automate อัปเดตไฟล์ Fish_Price_Record.xlsx บน OneDrive
 *  PRICE_REMIND_TIME          (ไม่บังคับ) เวลาเตือนกลุ่มหลักให้อัปเดตราคาปลา (ค่าเริ่มต้น 09:00) · PRICE_REMIND_DAYS วัน (1 = จันทร์) · PRICE_REMIND = off ปิด
 *  VISIT_EMAIL                (ไม่บังคับ) อีเมลที่รับบันทึกการเข้าพบทุกครั้ง → Power Automate เพิ่มแถวในไฟล์ Excel
 *  NOTE_GROUPS                (บอทจัดการเอง) กลุ่มที่จดการเข้าพบ/นัดหมาย — สั่งด้วย เปิดบันทึก / ปิดบันทึก (ยังไม่ตั้ง = กลุ่มหลัก · ห้องสั่งการจดเสมอ)
 *  NOTE_LOG                   (ไม่บังคับ) off = ไม่จดลงชีท "บันทึกทีม" (จดเฉพาะการเข้าพบ/ติดตามลูกค้า + นัดหมาย · แชททั่วไปไม่จด · ไม่จดแชทส่วนตัว)
 *  NOTE_LINK                  (ตั้งในห้องสั่งการ: ตั้งลิงก์บันทึก <ลิงก์>) ลิงก์โฟลเดอร์เก็บบันทึก แนบในข้อความ "บันทึกแล้ว"
 *  NOTE_AI                    (ไม่บังคับ) off = ไม่ให้ AI (Gemini) ช่วยดูว่าข้อความที่พิมพ์อิสระเป็นการเข้าพบ/ติดตามลูกค้าไหม (ใช้แค่คำที่ตั้งไว้)
 *  NOTE_APPT                  (ไม่บังคับ) off = ไม่จับวัน/เวลาล่วงหน้าในแชทเป็นนัด (ชีท "นัดหมาย" · เตือนเช้าวันนัด)
 *  NOTE_ACK                   (ไม่บังคับ) off = จดเงียบ ๆ ไม่ตอบ "📌 จดนัดไว้แล้วค่ะ" / "📒 บันทึก…แล้วค่ะ" ในกลุ่ม (แท็กบอท/ห้องสั่งการยังตอบ)
 *  AUTO_ANNOUNCE              (ไม่บังคับ) false = ข้อความทั่วไปในห้องสั่งการไม่ส่งทุกกลุ่ม (กลับไปเป็นถามบอท) · สั่งในแชท: ประกาศอัตโนมัติ ปิด/เปิด
 *  ANNOUNCE_TAG_ALL           (ไม่บังคับ) false = ประกาศไม่ใส่ @All ให้เอง
 *  ANNOUNCE_GROUPS            (ไม่บังคับ) กลุ่มที่รับประกาศประจำ — ตั้งจากแชท: กลุ่มประกาศ 2 3 · กลุ่มประกาศ ทุกกลุ่ม
 *  NOTE_SHEET_ID              (ไม่บังคับ) Google Sheet แยกสำหรับบันทึกทีม/นัดหมาย (ว่าง = สเปรดชีตเดียวกับยอดขาย)
 *  LAST_APPT_REMIND           (บอทจัดการเอง) วันที่เตือนนัดตอนเช้าล่าสุด
 *  ALLOWED_GROUPS             (บอทจัดการเอง) กลุ่มที่ห้องสั่งการอนุญาต นอกจากกลุ่มหลัก + ห้องสั่งการ — สั่งด้วย อนุญาตกลุ่ม / ยกเลิกกลุ่ม
 *                             กลุ่มอื่น: บอทแจ้งไม่อนุญาต ออกจากกลุ่ม และแจ้งห้องสั่งการ · ไม่คุยส่วนตัว (1:1) กับใครเลย
 *  ALL_GROUPS                 (ไม่บังคับ) false = ข้อความที่บอทส่งเอง (ข้อความเช้า · ส่งยอด/ประกาศจากห้องสั่งการ · แจ้งเตือน) ส่งเฉพาะกลุ่มหลัก
 *                             (ค่าเริ่มต้น: ทุกกลุ่มที่มีน้องขุนศึก ยกเว้นห้องสั่งการ — MORNING_ALL_GROUPS = false ก็ได้ผลเหมือนกัน)
 *  KNOWN_GROUPS               (บอทจัดการเอง) กลุ่มที่น้องขุนศึกอยู่ + กลุ่มที่พิมพ์ "ไม่รับข้อความเช้า" — ดู/ปิดได้ด้วยคำสั่ง "กลุ่ม"
 *  LOCK_GROUPS                (ไม่บังคับ) true = ตอบเฉพาะกลุ่มหลัก + ห้องสั่งการ (ค่าเริ่มต้น: ทุกกลุ่มที่มีบอทใช้คำสั่งทีมได้)
 *  GEMINI_API_KEY             (ไม่บังคับ) เปิด AI ด้วย Google Gemini (aistudio.google.com) / GEMINI_MODEL
 *  ANTHROPIC_API_KEY          (ไม่บังคับ) เปิด AI ด้วย Claude / AI_PROVIDER = gemini | claude
 *  FILE_DATE_LAG_DAYS         วันที่ข้อมูล = วันที่ส่งไฟล์ − N วัน (ค่าเริ่มต้น 1 = ยอดถึงเมื่อวาน)
 *  IMPORT_FOLDER_ID           โฟลเดอร์ Google Drive ที่วางไฟล์ export จาก Power BI
 *  HOLIDAYS                   วันหยุดที่ไม่นับเป็นวันทำงาน เช่น 5/12/2026,10/12/2026 — ตั้งจาก LINE ได้: วันหยุด 5/12 10/12 (ห้องสั่งการ)
 *  DATE_ORDER                 DMY (ค่าเริ่มต้น) หรือ MDY ถ้าเดาจากไฟล์ไม่ได้
 */
const CONFIG = {
  DASHBOARD_URL: 'https://raw.githubusercontent.com/teerawat788/sale-report/main/dashboard.json',
  DASHBOARD_PAGE: 'https://teerawat788.github.io/sale-report/',
  EVENT_DEFAULT_MINUTES: 60,
  REMIND_BEFORE_MIN: 30,
  MORNING_HOUR: 7,
  REVIEW_DAY: 5,      // ศุกร์
  REVIEW_HOUR: 16,
  WORK_DAYS: '1,2,3,4,5,6',
};

function prop_(key, def) {
  const v = PropertiesService.getScriptProperties().getProperty(key);
  return v === null || v === undefined || v === '' ? def : v;
}

function setProp_(key, value) {
  PropertiesService.getScriptProperties().setProperty(key, String(value));
}

function flag_(key, def) {
  return String(prop_(key, def === undefined ? 'true' : String(def))).toLowerCase() === 'true';
}

/** แยกไว้เป็นฟังก์ชันเพื่อให้ทดสอบโดยกำหนดเวลาได้ */
function now_() {
  return new Date();
}

// ---------- Util.gs ----------
/** วันที่/เวลา และตัวช่วยจัดรูปแบบ (ไม่เรียก Google service — ทดสอบได้) */

const TH_DAYS = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์'];
const TH_DAYS_SHORT = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'];
const TH_MONTHS_SHORT = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.',
  'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];

function toDate_(v) {
  if (!v) return null;
  if (typeof v.getTime === 'function') return new Date(v.getTime());
  const d = new Date(v);
  return isNaN(d.getTime()) ? null : d;
}

function startOfDay_(d) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function addDays_(d, n) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n,
    d.getHours(), d.getMinutes(), d.getSeconds());
}

/** วันจันทร์ 00:00 ของสัปดาห์ที่ d อยู่ */
function startOfWeek_(d) {
  const s = startOfDay_(d);
  const offset = (s.getDay() + 6) % 7;
  return addDays_(s, -offset);
}

function dayDiff_(a, b) {
  return Math.round((startOfDay_(a).getTime() - startOfDay_(b).getTime()) / 86400000);
}

/** รหัสสัปดาห์แบบ ISO เช่น 2026-W47 ใช้ติ๊กงานประจำรายสัปดาห์ */
function isoWeekKey_(d) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((t - yearStart) / 86400000 + 1) / 7);
  return t.getUTCFullYear() + '-W' + (week < 10 ? '0' : '') + week;
}

function pad2_(n) {
  return (n < 10 ? '0' : '') + n;
}

function fmtTime_(d) {
  return pad2_(d.getHours()) + ':' + pad2_(d.getMinutes());
}

/** "พฤ. 19 พ.ย." */
function fmtDate_(d) {
  return TH_DAYS_SHORT[d.getDay()] + ' ' + d.getDate() + ' ' + TH_MONTHS_SHORT[d.getMonth()];
}

/** "พฤหัสบดี 19 พ.ย. 2569" */
function fmtDateLong_(d) {
  return TH_DAYS[d.getDay()] + ' ' + d.getDate() + ' ' + TH_MONTHS_SHORT[d.getMonth()] + ' ' + (d.getFullYear() + 543);
}

function fmtNum_(n, digits) {
  if (n === null || n === undefined || isNaN(n)) return '-';
  const dg = digits === undefined ? 2 : digits;
  const parts = Number(n).toFixed(dg).split('.');
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return parts.join('.');
}

/** ป้ายกำหนดส่งเทียบกับวันนี้ */
function dueLabel_(due, now) {
  if (!due) return 'ไม่มีกำหนด';
  const diff = dayDiff_(due, now);
  if (diff < 0) return '🔴 เลยกำหนด ' + (-diff) + ' วัน';
  if (diff === 0) return '🟠 วันนี้';
  if (diff === 1) return '🟡 พรุ่งนี้';
  return fmtDate_(due);
}

function truncate_(s, max) {
  return s.length > max ? s.slice(0, max - 1) + '…' : s;
}

// ---------- Parser.gs ----------
/** แปลงข้อความในกลุ่มเป็นคำสั่ง (ไม่เรียก Google service — ทดสอบได้) */

const COMMANDS = {
  help: ['เมนู', 'คำสั่ง', 'ช่วยเหลือ', 'help'],
  register: ['ลงทะเบียน', 'register'],
  registerupload: ['กลุ่มอัปโหลด', 'ลงทะเบียนอัปโหลด'],
  whoami: ['ไอดี', 'myid'],
  sales: ['ยอด', 'สรุปยอด', 'ยอดขาย', 'sales'],
  salesday: ['ยอดเมื่อวาน', 'ยอดล่าสุด', 'ยอดรายวัน'],
  saleshistory: ['ยอดย้อนหลัง', 'ยอดขายย้อนหลัง', 'ประวัติยอด', 'ประวัติยอดขาย', 'ยอดรายเดือน'],
  salesrank: ['ยอดเซลส์', 'อันดับเซลส์', 'ranking'],
  salescust: ['ยอดลูกค้า', 'ลูกค้าท็อป', 'ลูกค้า', 'ลูกค้าเขต'],
  salesprod: ['ยอดสินค้า', 'สินค้าท็อป'],
  // เขตไหนขายแบรนด์อะไร ให้ปลาชนิดไหน (Brands.gs)
  brand: ['แบรนด์', 'เเบรนด์', 'แบรนด', 'แบรน', 'แบรนด์อาหาร', 'ยี่ห้อ', 'brand'],
  mapbrand: ['จับคู่แบรนด์', 'จับคู่สินค้า'],
  importsales: ['อัปเดตยอด', 'ดึงยอด'],
  tasks: ['งาน', 'งานค้าง', 'tasks'],
  mytasks: ['งานฉัน', 'งานของฉัน', 'mytasks'],
  addtask: ['งาน+', '+งาน', 'เพิ่มงาน', 'task+'],
  done: ['เสร็จ', 'ปิดงาน', 'done'],
  deltask: ['ลบงาน'],
  movetask: ['เลื่อน', 'เลื่อนงาน'],
  today: ['วันนี้', 'agenda'],
  tomorrow: ['พรุ่งนี้'],
  week: ['สัปดาห์นี้', 'week'],
  addevent: ['นัด+', '+นัด', 'เพิ่มนัด'],
  weekly: ['ประจำ', 'งานประจำ', 'weekly'],
  addweekly: ['ประจำ+', '+ประจำ', 'เพิ่มประจำ'],
  weeklydone: ['เช็ค', 'เช็ก', 'ประจำเสร็จ'],
  delweekly: ['ลบประจำ'],
  brief: ['สรุปเช้า', 'brief'],
  birthday: ['วันเกิด', 'วันเกิดลูกค้า', 'hbd'],
  sendsales: ['ส่งยอด', 'ส่งยอดขาย'],
  visits: ['ดูการเข้าพบ', 'ดูเยี่ยม', 'ประวัติเยี่ยม', 'ดูติดตาม', 'ดูเข้าพบ', 'ประวัติติดตาม'],
  notvisited: ['ยังไม่ได้เข้าพบ', 'ไม่ได้เข้าพบ', 'ไม่ได้เยี่ยม', 'ยังไม่เยี่ยม'],
  visithelp: ['วิธีบันทึก', 'วิธีบันทึกการเข้าพบ', 'วิธีบันทึกเยี่ยม', 'สอนบันทึก', 'บันทึกยังไง'],
  sendvisithelp: ['ส่งวิธีบันทึก'],
  reportlink: ['ดูรายงาน', 'ไฟล์รายงาน', 'ลิงก์รายงาน', 'ลิงค์รายงาน', 'รายงานการเข้าพบ', 'ไฟล์เยี่ยม', 'ไฟล์เข้าพบ', 'บันทึกการเข้าพบ', 'ลิงก์เข้าพบ', 'ลิงค์เข้าพบ'],
  resultlink: ['ผลการเลี้ยง', 'ผลการเลี้ยงปลา', 'ไฟล์ผลการเลี้ยง', 'ลิงก์ผลการเลี้ยง', 'ลิงค์ผลการเลี้ยง', 'กรอกผลการเลี้ยง', 'บันทึกผลการเลี้ยง'],
  schedulelink: ['ไฟล์กำหนดการ', 'กำหนดการ', 'ลิงก์กำหนดการ', 'ลิงค์กำหนดการ', 'ไฟล์นัด', 'ไฟล์นัดหมาย', 'ตารางกำหนดการ'],
  viewnotes: ['ดูบันทึก', 'บันทึกที่ผ่านมา', 'ลิงก์บันทึก', 'ลิงค์บันทึก'],
  orders: ['การส่งงาน', 'ส่งงาน', 'งานที่ต้องส่ง', 'งานค้างส่ง', 'ดูงานค้างส่ง'],
  addorder: ['สั่งงาน'],
  noteorder: ['จดงาน', 'จดงานส่ง', 'สั่งงานเงียบ'],
  followorders: ['ติดตามงานค้างส่ง', 'ตามงานค้างส่ง', 'ทวงงาน'],
  orderdone: ['ส่งครบ', 'งานส่งครบ', 'ปิดงานส่ง'],
  ordercancel: ['ยกเลิกงาน', 'ลบงานส่ง'],
  announcegroups: ['กลุ่มประกาศ', 'กลุ่มแจ้งเตือน', 'กลุ่มรับประกาศ'],
  autoannounce: ['ประกาศอัตโนมัติ', 'แจ้งอัตโนมัติ'],
  setlink: ['ตั้งลิงก์', 'ตั้งลิงค์', 'ใส่ลิงก์', 'ใส่ลิงค์'],
  frylink: ['ข้อมูลลูกปลา', 'ไฟล์ลูกปลา', 'ไฟล์ข้อมูลลูกปลา', 'ลิงก์ลูกปลา', 'ลิงค์ลูกปลา', 'กรอกลูกปลา', 'ลงลูกปลา'],
  pricehelp: ['คู่มือราคา', 'คู่มือราคาปลา', 'วิธีบันทึกราคา', 'วิธีบันทึกราคาปลา'],
  friends: ['ใครแอดบอท', 'ใครแอด', 'เพื่อนบอท', 'คนแอดบอท', 'ใครแอดน้องขุนศึก'],
  allowgroup: ['อนุญาตกลุ่ม'],
  revokegroup: ['ยกเลิกกลุ่ม', 'ไม่อนุญาตกลุ่ม'],
  priceform: ['วิธีกรอกราคา', 'วิธีกรอกราคาปลา', 'ฟอร์มราคา', 'ฟอร์มราคาปลา', 'กรอกราคา', 'กรอกราคาปลา'],
  sendprices: ['ส่งราคาปลา', 'ส่งราคา'],
  remindprices: ['เตือนราคาปลา', 'เตือนราคา'],
  formlinks: ['ลิงก์', 'ลิงค์', 'ลิงก์ทั้งหมด', 'ลิงค์ทั้งหมด', 'แบบฟอร์ม', 'ฟอร์ม', 'ไฟล์กรอกข้อมูล'],
  sendformlinks: ['ส่งลิงก์', 'ส่งลิงค์', 'ส่งแบบฟอร์ม'],
  groups: ['กลุ่ม', 'กลุ่มทั้งหมด', 'รายชื่อกลุ่ม', 'โควตา', 'โควต้า'],
  monthclose: ['ปิดเดือน', 'ยอดปิดเดือน', 'สรุปปิดเดือน'],
  setmain: ['ตั้งกลุ่มหลัก', 'เปลี่ยนกลุ่มหลัก'],
  holidays: ['วันหยุด', 'วันทำงาน'],
  delholiday: ['ลบวันหยุด'],
  morningoff: ['ไม่รับข้อความเช้า', 'ปิดข้อความเช้า', 'หยุดข้อความเช้า'],
  morningon: ['รับข้อความเช้า', 'เปิดข้อความเช้า'],
  sendbirthday: ['ส่งวันเกิด'],
  aisales: ['วิเคราะห์', 'วิเคราะห์ยอด'],
  review: ['สรุปสัปดาห์', 'review'],
  // สมุดบันทึกทีม + นัดหมายที่จดจากแชท (Notes.gs)
  appts: ['นัดหมาย', 'ดูนัด', 'ดูนัดหมาย', 'ตารางนัด', 'รายการนัด'],
  notes: ['บันทึกทีม', 'ดูบันทึกทีม', 'สมุดทีม', 'สมุดบันทึก', 'โน้ตทีม', 'โน๊ตทีม', 'บันทึกแชท', 'ค้นบันทึก', 'ค้นแชท', 'ค้นข้อความ', 'หาข้อความ'],
  cancelappt: ['ยกเลิกนัด', 'ลบนัด'],
  cancelnote: ['ยกเลิกบันทึก', 'ลบบันทึก'],
  notelink: ['ตั้งลิงก์บันทึก', 'ตั้งลิงค์บันทึก', 'ลิงก์บันทึก', 'ลิงค์บันทึก'],
  notegroups: ['บันทึกกลุ่ม', 'กลุ่มบันทึก', 'กลุ่มที่บันทึก', 'กลุ่มที่จด'],
  noteon: ['เปิดบันทึก'],
  noteoff: ['ปิดบันทึก', 'หยุดบันทึก'],
  moveappt: ['เลื่อนนัด', 'แก้นัด'],
};

/** คำสั่งที่ต้องพิมพ์โดด ๆ (กันบอทตอบแชทปกติ เช่น "วันนี้ ไปไหนกัน") */
const NO_ARG_COMMANDS = ['friends', 'groups', 'notegroups', 'cancelnote', 'resultlink', 'frylink', 'schedulelink', 'pricehelp', 'formlinks', 'visithelp', 'reportlink', 'help', 'register', 'whoami', 'tasks', 'mytasks', 'today',
  'tomorrow', 'week', 'weekly', 'brief', 'review', 'salesday', 'salesrank',
  'salesprod', 'aisales'];

const ALIAS_TO_CMD = (function () {
  const m = {};
  Object.keys(COMMANDS).forEach(function (cmd) {
    COMMANDS[cmd].forEach(function (a) { m[a.toLowerCase()] = cmd; });
  });
  return m;
})();

/**
 * ตัด @mention ออกจากข้อความตามตำแหน่งที่ LINE ส่งมา
 * คืน { text, mentions: [{userId, name}] } (ไม่รวมการ mention ตัวบอทเอง)
 */
function stripMentions_(text, mention) {
  const list = (mention && mention.mentionees) ? mention.mentionees.slice() : [];
  list.sort(function (a, b) { return b.index - a.index; });
  const mentions = [];
  let out = text;
  let botMentioned = false;
  list.forEach(function (m) {
    const raw = text.substr(m.index, m.length);
    out = out.slice(0, m.index) + ' ' + out.slice(m.index + m.length);
    if (m.isSelf) botMentioned = true;
    if (m.isSelf || m.type === 'all') return;
    mentions.unshift({ userId: m.userId || '', name: raw.replace(/^@/, '').trim() });
  });
  const multiline = out.split(/\r?\n/).map(function (l) { return l.replace(/[ \t\u00a0]+/g, ' ').trim(); })
    .join('\n').replace(/\n{3,}/g, '\n\n').trim();
  // ตัวเลขไทย / ตัวอักษรเต็มความกว้าง (ｆ３) → ตัวปกติ สำหรับจับคำสั่ง
  const plain = out.replace(/[\uFF01-\uFF5E]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); })
    .replace(/[๐-๙]/g, function (c) { return String(c.charCodeAt(0) - 0x0E50); });
  return { text: plain.replace(/\s+/g, ' ').trim(), multiline: multiline, mentions: mentions, botMentioned: botMentioned };
}

/** คืน { cmd, args: string[], argText } หรือ null ถ้าไม่ใช่คำสั่ง */
function parseCommand_(text) {
  let t = String(text || '').trim();
  if (!t) return null;
  t = t.replace(/^[\/!]/, '');
  // "นัดพรุ่งนี้" / "ดูนัดสัปดาห์หน้า" / "นัดทั้งหมด" → นัดหมาย <ช่วง>
  t = t.replace(/^(?:ดู)?นัด(?:หมาย)?(วันนี้|พรุ่งนี้|สัปดาห์นี้|อาทิตย์นี้|สัปดาห์หน้า|อาทิตย์หน้า|ทั้งหมด|ย้อนหลัง)$/, 'นัดหมาย $1');
  // "แบรนด์F3" / "แบรนด์ปลานิล" (ไม่เว้นวรรค)
  t = t.replace(/^แบรนด์(?=(?:f\s?\d|เขต|ปลา|กบ|ลูกปลา|ลูกค้า|เซล|นิล|ทับทิม|กะพง))/i, 'แบรนด์ ');
  let tokens = t.split(/\s+/);
  // รองรับ "งาน +", "นัด +", "ประจำ +"
  if (tokens.length > 1 && tokens[1] === '+' && ALIAS_TO_CMD[tokens[0] + '+']) {
    tokens = [tokens[0] + '+'].concat(tokens.slice(2));
  }
  const cmd = ALIAS_TO_CMD[tokens[0].toLowerCase()];
  if (!cmd) return null;
  const args = tokens.slice(1);
  if (NO_ARG_COMMANDS.indexOf(cmd) >= 0 && args.length) return null;
  // "ยอด <ทีม/ชื่อเซลส์>" — ถ้าหาไม่เจอบอทจะเงียบ (กันตอบแชทปกติ)
  if (cmd === 'sales' && args.length > 6) return null;
  if (cmd === 'registerupload' && args.length && args.join('') !== 'ยืนยัน') return null;
  if ((cmd === 'morningoff' || cmd === 'morningon' || cmd === 'setmain') && args.length > 8) return null;
  if (cmd === 'monthclose' && args.length > 3) return null;
  if (cmd === 'saleshistory' && args.length > 1) return null;
  if (cmd === 'brand' && args.length > 8) return null;
  if ((cmd === 'holidays' || cmd === 'delholiday') && !args.every(function (a) { return /^[\d\/,]+$/.test(a); })) return null;
  if ((cmd === 'visits' || cmd === 'notvisited') && args.length > 4) return null;
  if (cmd === 'birthday' && args.length > 1) return null;
  if (cmd === 'priceform' && args.length > 1) return null;
  // นัดหมาย/บันทึกทีม: อาร์กิวเมนต์ยาว = พิมพ์นัด/แชทปกติ (ให้จดเป็นนัดแทน)
  if (cmd === 'appts' && args.length > 2) return null;
  if (cmd === 'notes' && args.length > 4) return null;
  if (cmd === 'cancelappt' && !(args.length && args.length <= 10 && args.every(function (a) { return /^#?\d+$/.test(a); }))) return null;
  if (cmd === 'moveappt' && !(args.length && args.length <= 8 && /^#?\d+$/.test(args[0]))) return null;
  if ((cmd === 'allowgroup' || cmd === 'revokegroup' || cmd === 'noteon' || cmd === 'noteoff') && args.length > 8) return null;
  if (cmd === 'notelink' && args.length > 1) return null;
  if (cmd === 'autoannounce' && args.length > 1) return null;
  if ((cmd === 'orders' || cmd === 'viewnotes') && args.length > 4) return null;
  if (cmd === 'followorders' && args.length > 8) return null;
  if ((cmd === 'orderdone' || cmd === 'ordercancel') && !(args.length && args.length <= 10 && args.every(function (a) { return /^#?\d+$/.test(a); }))) return null;
  if (cmd === 'announcegroups' && args.length > 8) return null;
  // หลายไฟล์ในข้อความเดียว: "ตั้งลิงก์ เข้าพบ <ลิงก์>\nตั้งลิงก์ กำหนดการ <ลิงก์>"
  if (cmd === 'setlink' && args.length > 3 &&
      !(args.length <= 16 && args.some(function (a) { return /^https:\/\//i.test(a); }))) return null;
  // ห้องสั่งการ: ต่อท้ายด้วยชื่อกลุ่มได้ (ส่งยอด F5 ตัวตึงด้ามขวาน)
  if ((cmd === 'sendbirthday' || cmd === 'sendsales' || cmd === 'sendformlinks' || cmd === 'sendvisithelp' || cmd === 'sendprices' || cmd === 'remindprices') &&
      args.length > 8) return null;
  if (cmd === 'importsales' && (args.length > 1 || (args.length && !/^\d{1,2}[\/-]\d{1,2}([\/-]\d{2,4})?$/.test(args[0])))) return null;
  if ((cmd === 'done' || cmd === 'deltask' || cmd === 'weeklydone' || cmd === 'delweekly') &&
      !(args.length && args.every(function (a) { return /^#?\d+$/.test(a); }))) return null;
  return { cmd: cmd, args: args, argText: args.join(' ') };
}

function parseIds_(args) {
  return args.map(function (a) { return Number(String(a).replace('#', '')); })
    .filter(function (n) { return n > 0; });
}

const DAY_ALIASES = {
  'อาทิตย์': 0, 'จันทร์': 1, 'อังคาร': 2, 'พุธ': 3, 'พฤหัส': 4, 'พฤหัสบดี': 4,
  'ศุกร์': 5, 'เสาร์': 6,
  'sun': 0, 'mon': 1, 'tue': 2, 'wed': 3, 'thu': 4, 'fri': 5, 'sat': 6,
};
const DAY_SHORT_ALIASES = { 'อา': 0, 'จ': 1, 'อ': 2, 'พ': 3, 'พฤ': 4, 'ศ': 5, 'ส': 6 };

/** "จันทร์", "วันศุกร์หน้า", "พฤ." → { dow, nextWeek } */
function parseDayName_(tok, allowShort) {
  let t = String(tok).toLowerCase().replace(/\.$/, '');
  let nextWeek = false;
  t = t.replace(/^วัน(?=.)/, '');
  if (/หน้า$/.test(t)) { nextWeek = true; t = t.replace(/หน้า$/, ''); }
  t = t.replace(/นี้$/, '');
  if (DAY_ALIASES.hasOwnProperty(t)) return { dow: DAY_ALIASES[t], nextWeek: nextWeek };
  if (allowShort && DAY_SHORT_ALIASES.hasOwnProperty(t)) return { dow: DAY_SHORT_ALIASES[t], nextWeek: nextWeek };
  return null;
}

/** แปลงคำบอกวันเป็น Date (00:00) หรือ null */
function parseDateToken_(tok, now) {
  const t = String(tok).trim().toLowerCase();
  const today = startOfDay_(now);
  if (t === 'วันนี้' || t === 'today') return today;
  if (t === 'พรุ่งนี้' || t === 'tomorrow') return addDays_(today, 1);
  if (t === 'มะรืน' || t === 'มะรืนนี้') return addDays_(today, 2);

  const day = parseDayName_(t, false);
  if (day) {
    const diff = (day.dow - today.getDay() + 7) % 7;
    return addDays_(today, diff + (day.nextWeek ? 7 : 0));
  }

  const m = t.match(/^(\d{1,2})[\/-](\d{1,2})(?:[\/-](\d{2,4}))?$/);
  if (m) {
    const dd = Number(m[1]);
    const mm = Number(m[2]) - 1;
    let yyyy;
    if (m[3]) {
      yyyy = Number(m[3]);
      if (yyyy < 100) yyyy += yyyy >= 50 ? 2500 : 2000; // 69 → 2569, 26 → 2026
      if (yyyy > 2400) yyyy -= 543;                    // พ.ศ. → ค.ศ.
    } else {
      yyyy = today.getFullYear();
    }
    let d = new Date(yyyy, mm, dd);
    if (d.getMonth() !== mm || d.getDate() !== dd) return null;
    if (!m[3] && dayDiff_(d, today) < -31) d = new Date(yyyy + 1, mm, dd);
    return d;
  }
  return null;
}

/** "14:00", "9.30น.", "14:00-15:30", "14น." → { h, m, endH?, endM? } */
function parseTimeToken_(tok) {
  const t = String(tok).trim().replace(/\s/g, '').replace(/น\.?$/, '');
  const hm = '(\\d{1,2})(?:[:.](\\d{2}))?';
  const m = t.match(new RegExp('^' + hm + '(?:-' + hm + ')?$'));
  if (!m) return null;
  // ตัวเลขโดด ๆ เช่น "3" ไม่ถือเป็นเวลา (ยกเว้นมี "น." หรือ ":")
  if (m[2] === undefined && m[3] === undefined && !/น\.?$/.test(String(tok).trim())) return null;
  const r = { h: Number(m[1]), m: Number(m[2] || 0) };
  if (m[3] !== undefined) { r.endH = Number(m[3]); r.endM = Number(m[4] || 0); }
  if (r.h > 23 || r.m > 59 || (r.endH !== undefined && (r.endH > 23 || r.endM > 59))) return null;
  return r;
}

/** "ส่งใบเสนอราคา ฟาร์ม A พรุ่งนี้ @สมชาย" → { text, due, names } */
function parseTaskInput_(argText, now) {
  const tokens = String(argText || '').split(/\s+/).filter(Boolean);
  let due = null;
  const words = [];
  const names = [];
  tokens.forEach(function (tok) {
    if (/^@\S+/.test(tok)) { names.push(tok.slice(1)); return; }
    if (!due) {
      const d = parseDateToken_(tok, now);
      if (d) { due = d; return; }
    }
    words.push(tok);
  });
  return { text: words.join(' '), due: due, names: names };
}

/** "25/11 14:00-15:00 เยี่ยมฟาร์มคุณสมชาย" → { title, start, end, allDay } */
function parseEventInput_(argText, now) {
  const tokens = String(argText || '').split(/\s+/).filter(Boolean);
  let date = null;
  let time = null;
  const words = [];
  tokens.forEach(function (tok) {
    if (!date) {
      const d = parseDateToken_(tok, now);
      if (d) { date = d; return; }
    }
    if (!time) {
      const t = parseTimeToken_(tok);
      if (t) { time = t; return; }
    }
    words.push(tok);
  });
  if (!words.length) return null;
  const day = date || startOfDay_(now);
  if (!time) return { title: words.join(' '), start: day, end: addDays_(day, 1), allDay: true };
  const start = new Date(day.getFullYear(), day.getMonth(), day.getDate(), time.h, time.m);
  let end = time.endH !== undefined
    ? new Date(day.getFullYear(), day.getMonth(), day.getDate(), time.endH, time.endM)
    : new Date(start.getTime() + CONFIG.EVENT_DEFAULT_MINUTES * 60000);
  if (end <= start) end = new Date(start.getTime() + CONFIG.EVENT_DEFAULT_MINUTES * 60000);
  return { title: words.join(' '), start: start, end: end, allDay: false };
}

/** "จันทร์ ส่งรายงาน @สมชาย" → { dow ('' = ภายในสัปดาห์), text, names } */
function parseWeeklyInput_(argText) {
  const tokens = String(argText || '').split(/\s+/).filter(Boolean);
  let dow = '';
  if (tokens.length) {
    const d = parseDayName_(tokens[0], true);
    if (d) { dow = d.dow; tokens.shift(); }
    else if (tokens[0] === 'ทุกวัน' || tokens[0] === 'สัปดาห์' || tokens[0] === 'ทุกสัปดาห์') tokens.shift();
  }
  const names = [];
  const words = [];
  tokens.forEach(function (tok) {
    if (/^@\S+/.test(tok)) names.push(tok.slice(1)); else words.push(tok);
  });
  return { dow: dow, text: words.join(' '), names: names };
}

// ---------- Line.gs ----------
/** เรียก LINE Messaging API */

const LINE_API = 'https://api.line.me/v2/bot';
const LINE_TEXT_MAX = 4900;

/** quiet = ไม่ต้อง log เมื่อ LINE ตอบไม่สำเร็จ (เช่น 404 ตอนเช็กว่าเป็นสมาชิกกลุ่มไหม) */
function lineFetch_(path, method, payload, quiet) {
  const token = prop_('LINE_CHANNEL_ACCESS_TOKEN', '');
  if (!token) throw new Error('ยังไม่ได้ตั้ง LINE_CHANNEL_ACCESS_TOKEN ใน Script Properties');
  const opts = {
    method: method,
    headers: { Authorization: 'Bearer ' + token },
    muteHttpExceptions: true,
  };
  if (payload) {
    opts.contentType = 'application/json';
    opts.payload = JSON.stringify(payload);
  }
  const res = UrlFetchApp.fetch(LINE_API + path, opts);
  const code = res.getResponseCode();
  if (code >= 300 && !quiet) console.error('LINE API ' + path + ' ' + code + ': ' + res.getContentText());
  return { code: code, body: res.getContentText() };
}

/** ข้อความยาวเกินจะถูกแบ่งเป็นหลายบับเบิล (สูงสุด 5) */
function toMessages_(input) {
  const items = (Array.isArray(input) ? input : [input]).reduce(function (acc, x) { return acc.concat(x); }, []);
  const out = [];
  items.forEach(function (it) {
    // ข้อความที่มีปุ่มลัด: ยาวเกินก็แบ่งเหมือนกัน ปุ่มอยู่บับเบิลสุดท้าย
    const obj = typeof it !== 'string';
    if (obj && !(it && it.type === 'text' && it.text.length > LINE_TEXT_MAX)) { out.push(it); return; }
    let rest = obj ? it.text : it;
    while (rest.length > LINE_TEXT_MAX) {
      let cut = rest.lastIndexOf('\n', LINE_TEXT_MAX);
      if (cut < LINE_TEXT_MAX / 2) cut = LINE_TEXT_MAX;
      out.push({ type: 'text', text: rest.slice(0, cut) });
      rest = rest.slice(cut).replace(/^\n/, '');
    }
    if (rest) out.push(obj ? Object.assign({}, it, { text: rest }) : { type: 'text', text: rest });
  });
  return out.slice(0, 5);
}

/** การ์ด (Flex) → ข้อความธรรมดา (ใช้เมื่อ LINE ไม่รับการ์ด) */
function flexFallback_(m) {
  if (!m || m.type !== 'flex') return m;
  const t = { type: 'text', text: truncate_(flexToText_(m.contents), LINE_TEXT_MAX) };
  if (m.quickReply) t.quickReply = m.quickReply;
  return t;
}

/** ส่ง แล้วถ้า LINE ไม่รับการ์ด (400) ส่งซ้ำเป็นข้อความธรรมดา — รายงานต้องถึงกลุ่มเสมอ */
function lineSend_(path, body) {
  const res = lineFetch_(path, 'post', body);
  if (res.code === 400 && body.messages.some(function (m) { return m.type === 'flex'; })) {
    console.error('LINE ไม่รับการ์ด → ส่งเป็นข้อความแทน: ' + res.body);
    return lineFetch_(path, 'post', Object.assign({}, body, { messages: body.messages.map(flexFallback_) }));
  }
  return res;
}

/** ตอบกลับ (reply ไม่นับโควตาข้อความ) */
function lineReply_(replyToken, messages) {
  return lineSend_('/message/reply', { replyToken: replyToken, messages: toMessages_(messages) });
}

/** ส่งหาแบบ push (นับโควตาข้อความของ LINE OA ตามจำนวนสมาชิกในกลุ่ม) */
function linePush_(to, messages) {
  if (!to) { console.warn('ไม่มีปลายทาง push — พิมพ์ "ลงทะเบียน" ในกลุ่มก่อน'); return null; }
  return lineSend_('/message/push', { to: to, messages: toMessages_(messages) });
}

/** ไฟล์ที่ส่งในแชท (ดาวน์โหลดได้ภายในเวลาจำกัดหลังส่ง) */
function lineContent_(messageId) {
  const res = UrlFetchApp.fetch('https://api-data.line.me/v2/bot/message/' + messageId + '/content', {
    method: 'get',
    headers: { Authorization: 'Bearer ' + prop_('LINE_CHANNEL_ACCESS_TOKEN', '') },
    muteHttpExceptions: true,
  });
  if (res.getResponseCode() !== 200) throw new Error('ดาวน์โหลดไฟล์จาก LINE ไม่ได้ (' + res.getResponseCode() + ')');
  return res.getBlob();
}

/** ชื่อที่แสดงของผู้ส่ง (cache 6 ชม.) */
function lineDisplayName_(source) {
  if (!source || !source.userId) return 'ไม่ทราบชื่อ';
  const cache = CacheService.getScriptCache();
  const key = 'name_' + source.userId;
  const hit = cache.get(key);
  if (hit) return hit;
  let path = '/profile/' + source.userId;
  if (source.type === 'group') path = '/group/' + source.groupId + '/member/' + source.userId;
  if (source.type === 'room') path = '/room/' + source.roomId + '/member/' + source.userId;
  const res = lineFetch_(path, 'get');
  let name = 'สมาชิก';
  if (res.code === 200) {
    try { name = JSON.parse(res.body).displayName || name; } catch (e) { /* ignore */ }
  }
  cache.put(key, name, 21600);
  return name;
}

/** ปุ่มลัดใต้ข้อความ */
function withQuickReply_(text, labels) {
  return {
    type: 'text',
    text: text,
    quickReply: {
      items: labels.map(function (l) {
        return { type: 'action', action: { type: 'message', label: l, text: l } };
      }),
    },
  };
}

/** รันจาก editor ครั้งเดียว: ดู Bot user ID แล้วบันทึกเป็น BOT_USER_ID ให้อัตโนมัติ */
function showBotInfo() {
  const res = lineFetch_('/info', 'get');
  console.log(res.body);
  if (res.code === 200) {
    const info = JSON.parse(res.body);
    setProp_('BOT_USER_ID', info.userId);
    console.log('บันทึก BOT_USER_ID = ' + info.userId + ' (' + info.displayName + ')');
  }
}

// ---------- Flex.gs ----------
/**
 * Flex Message — การ์ด/ตารางที่อ่านง่ายบน LINE
 *  - คอลัมน์ตรงกัน ตัวเลขชิดขวา
 *  - ตัวเลขไม่กลายเป็นลิงก์เบอร์โทร (ข้อความธรรมดา LINE ขีดเส้นใต้ตัวเลขยาว ๆ)
 *  - ถ้า LINE ไม่รับการ์ด ระบบส่งเป็นข้อความธรรมดาแทนให้อัตโนมัติ (ดู Line.gs)
 */

const FX = {
  band: '#1E3A5F',    // แถบหัวการ์ด
  bandText: '#FFFFFF',
  bandSub: '#D6E2F0',
  text: '#1F2937',
  sub: '#6B7280',
  muted: '#9CA3AF',
  line: '#E5E7EB',
  green: '#15803D',
  amber: '#B45309',
  red: '#B91C1C',
};

/** ข้อความ 1 ช่อง — LINE ไม่รับข้อความว่าง จึงแทนด้วย "-" */
function fxText_(text, o) {
  const s = text === null || text === undefined ? '' : String(text);
  const t = { type: 'text', text: s.trim() ? s : '-' };
  if (o) {
    Object.keys(o).forEach(function (k) {
      if (o[k] !== undefined && o[k] !== null && o[k] !== '') t[k] = o[k];
    });
  }
  return t;
}

function fxBox_(layout, contents, o) {
  const list = (contents || []).filter(Boolean);
  const b = { type: 'box', layout: layout, contents: list.length ? list : [fxText_('-', { size: 'xs', color: FX.muted })] };
  if (o) {
    Object.keys(o).forEach(function (k) {
      if (o[k] !== undefined && o[k] !== null && o[k] !== '') b[k] = o[k];
    });
  }
  return b;
}

function fxSep_(margin) {
  return { type: 'separator', margin: margin || 'md', color: FX.line };
}

/** หัวข้อย่อยในการ์ด เช่น "⚖️ ตัน" */
function fxSection_(title) {
  return fxText_(title, { size: 'sm', weight: 'bold', color: FX.text, margin: 'lg' });
}

/** หมายเหตุตัวเล็กสีเทา */
function fxNote_(text, color) {
  return fxText_(text, { size: 'xs', color: color || FX.muted, wrap: true, margin: 'md' });
}

/** cell: "ข้อความ" หรือ { t, color, bold } */
function fxCell_(cell, col, rowBold) {
  const c = cell !== null && typeof cell === 'object' ? cell : { t: cell };
  return fxText_(c.t, {
    size: col.size || 'sm',
    flex: col.flex || 1,
    align: col.align === 'end' || col.align === 'center' ? col.align : undefined,
    color: c.color || col.color,
    weight: c.bold || rowBold ? 'bold' : undefined,
    wrap: col.wrap ? true : undefined,
  });
}

/**
 * ตาราง: cols = [{ label, flex, align: 'end', wrap }]
 *        rows = [[cell, ...]] หรือ { cells: [...], bold: true } หรือ 'sep' (เส้นคั่น)
 */
function fxTable_(cols, rows, o) {
  const opt = o || {};
  const out = [];
  if (!opt.noHead) {
    out.push(fxBox_('horizontal', cols.map(function (c) {
      return fxText_(c.label, { size: 'xxs', color: FX.muted, flex: c.flex || 1, weight: 'bold',
        align: c.align === 'end' || c.align === 'center' ? c.align : undefined });
    }), { spacing: 'sm' }));
    out.push(fxSep_('sm'));
  }
  rows.forEach(function (r) {
    if (r === 'sep') { out.push(fxSep_('sm')); return; }
    const cells = Array.isArray(r) ? r : r.cells;
    out.push(fxBox_('horizontal', cells.map(function (cell, j) { return fxCell_(cell, cols[j] || {}, !Array.isArray(r) && r.bold); }),
      { spacing: 'sm', margin: 'sm' }));
  });
  return fxBox_('vertical', out, { margin: opt.margin || 'md' });
}

/** รายการ ป้าย : ค่า (ค่าชิดขวา) — pairs = [[label, value, { color, bold }]] */
function fxKV_(pairs, o) {
  return fxBox_('vertical', pairs.filter(Boolean).map(function (p) {
    if (p === 'sep') return fxSep_('sm');
    const st = p[2] || {};
    return fxBox_('horizontal', [
      fxText_(p[0], { size: 'sm', color: FX.sub, flex: 5 }),
      fxText_(p[1], { size: 'sm', color: st.color || FX.text, flex: 6, align: 'end', weight: st.bold ? 'bold' : undefined }),
    ], { margin: 'sm' });
  }), { margin: (o && o.margin) || 'md' });
}

/**
 * การ์ด 1 ใบ: { title, lines: [บรรทัดรองในแถบหัว], body: [components], footer: 'หมายเหตุ' }
 */
function fxBubble_(o) {
  const head = [fxText_(o.title, { size: 'lg', weight: 'bold', color: FX.bandText, wrap: true })];
  (o.lines || []).forEach(function (l) {
    if (l) head.push(fxText_(l, { size: 'xs', color: FX.bandSub, wrap: true, margin: 'xs' }));
  });
  const bubble = {
    type: 'bubble',
    size: o.size || 'giga',
    header: fxBox_('vertical', head, { paddingAll: 'lg', backgroundColor: FX.band }),
    body: fxBox_('vertical', o.body, { paddingAll: 'lg', paddingTop: 'md' }),
  };
  if (o.footer) {
    bubble.footer = fxBox_('vertical', [fxText_(o.footer, { size: 'xs', color: FX.muted, wrap: true })],
      { paddingAll: 'lg', paddingTop: 'none' });
  }
  return bubble;
}

/** ข้อความ Flex — ใหญ่เกินที่ LINE รับ (bubble ≤ 30KB) จะส่งเป็นข้อความธรรมดาแทน */
function fxMessage_(altText, bubble) {
  const alt = truncate_(String(altText || 'รายงาน').replace(/\s+/g, ' ').trim(), 400);
  if (utf8Bytes_(JSON.stringify(bubble)) > FLEX_MAX_BYTES) {
    return { type: 'text', text: truncate_(flexToText_(bubble), 4900) };
  }
  return { type: 'flex', altText: alt, contents: bubble };
}

const FLEX_MAX_BYTES = 25000;

function utf8Bytes_(s) {
  let n = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c < 0x80) n += 1;
    else if (c < 0x800) n += 2;
    else if (c >= 0xD800 && c <= 0xDBFF) { n += 4; i++; }
    else n += 3;
  }
  return n;
}

/** แปลงการ์ดเป็นข้อความธรรมดา (สำรองเมื่อ LINE ไม่รับ / ใช้ในการทดสอบ) */
function flexToText_(node) {
  if (!node) return '';
  if (node.type === 'flex') return flexToText_(node.contents);
  if (node.type === 'carousel') return node.contents.map(flexToText_).join('\n\n');
  if (node.type === 'bubble') {
    return ['header', 'body', 'footer'].map(function (k) { return node[k] ? flexToText_(node[k]) : ''; })
      .filter(Boolean).join('\n\n');
  }
  if (node.type === 'text') return node.text || '';
  if (node.type === 'button') return node.action ? '▸ ' + node.action.label + '\n' + node.action.uri : '';
  if (node.type !== 'box' || node.position === 'absolute') return '';
  if (node.layout === 'vertical') {
    const out = [];
    node.contents.forEach(function (c) {
      const s = flexToText_(c);
      if (!s) return;
      if (out.length && /^(lg|xl|xxl)$/.test(c.margin || '')) out.push('');
      out.push(s);
    });
    return out.join('\n');
  }
  const cells = node.contents.map(flexToText_).filter(Boolean).map(function (t) { return t.split('\n'); });
  const rows = Math.max.apply(null, cells.map(function (c) { return c.length; }).concat([0]));
  const out = [];
  for (let i = 0; i < rows; i++) {
    out.push(cells.map(function (c) { return c[i] || ''; }).filter(Boolean).join(' · '));
  }
  return out.join('\n');
}

// ---------------------------------------------------------------- กราฟแท่ง

/** สีกราฟ (เขต/ไซส์) — ตัดกันชัด อ่านง่ายบนพื้นขาว */
const FX_SERIES = ['#2563EB', '#EA580C', '#0891B2', '#DB2777', '#7C3AED', '#65A30D'];

/** ค่าบนแกนตั้ง: ตัวเลขกลม ๆ 3–6 ค่า ครอบช่วง min–max */
function fxNiceTicks_(min, max) {
  let lo = min;
  let hi = max;
  if (hi - lo < 1e-9) { lo -= Math.max(1, Math.abs(lo) * 0.05); hi += Math.max(1, Math.abs(hi) * 0.05); }
  const raw = (hi - lo) / 4;
  const mag = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10));
  const step = [1, 2, 2.5, 5, 10].map(function (m) { return m * mag; }).filter(function (x) { return x >= raw; })[0];
  let start = Math.floor(lo / step + 1e-9) * step;
  if (start < 0 && min >= 0) start = 0;
  const end = Math.ceil(hi / step - 1e-9) * step;
  const out = [];
  for (let t = start; t <= end + step / 2; t += step) out.push(Math.round(t * 1000) / 1000);
  return out.length > 1 ? out : [start, start + step];
}

/** เส้นตาราง/เส้นฐาน: กล่องทึบวางตำแหน่งแน่นอนในพื้นที่กราฟ (ซ้าย/กว้างเป็น % · บน/สูงเป็น px) */
function fxShape_(left, width, top, height, color) {
  return { type: 'box', layout: 'vertical', contents: [], position: 'absolute',
    offsetTop: Math.round(top) + 'px', offsetStart: Math.round(left) + '%', width: width, height: Math.round(height) + 'px', backgroundColor: color };
}

/**
 * กราฟแท่งในการ์ด LINE — วาดด้วยกล่อง Flex ล้วน ไม่ใช้รูปหรือเว็บภายนอก (ข้อมูลไม่ออกนอก LINE)
 * แต่ละรอบ = กลุ่มแท่ง สีละชุดข้อมูล · แท่งเริ่มจาก 0 · มีชุดเดียว = มีตัวเลขบนแท่ง
 * labels: ชื่อรอบใต้กราฟ เก่า → ใหม่ (ขึ้นบรรทัดใหม่ด้วย \n ได้ · '' = เว้นว่าง) · series: [{ color, values: [ตัวเลข | null] }]
 * o: { height (px), fmt (ตัวเลขบนแท่ง/แกน), margin }
 */
function fxBarChart_(labels, series, o) {
  const opt = o || {};
  const H = opt.height || 140;
  const n = labels.length;
  const m = series.length;
  const ok = function (v) { return v !== null && v !== undefined && !isNaN(v); };
  const all = [];
  series.forEach(function (s) { s.values.forEach(function (v) { if (ok(v)) all.push(v); }); });
  if (!n || !all.length) return null;
  const fmt = opt.fmt || function (v) { return fmtNum_(v, Math.round(v) === v ? 0 : 1); };
  const showVal = m === 1;
  const ticks = fxNiceTicks_(0, Math.max.apply(null, all));
  const hi = ticks[ticks.length - 1];
  const room = H - 6 - (showVal ? 14 : 0); // เว้นที่ด้านบนให้ตัวเลขบนแท่ง
  const h = function (v) { return Math.max(1, Math.round(v / hi * room)); };
  // ความกว้างแท่ง (px): กราฟบนมือถือกว้างราว 230px
  const barW = Math.max(4, Math.min(showVal ? 22 : 16, Math.floor(230 / n * 0.72 / m)));
  const grid = ticks.map(function (t) { return fxShape_(0, '100%', H - h(t), 1, t === 0 ? '#D1D5DB' : FX.line); });
  const groups = labels.map(function (l, i) {
    const bars = series.map(function (s) {
      const v = s.values[i];
      // ไม่มีราคารอบนั้น = เว้นช่องไว้ แท่งสีอื่นอยู่ตำแหน่งเดิม
      if (!ok(v)) return { type: 'box', layout: 'vertical', contents: [], width: barW + 'px', height: '1px', flex: 0 };
      const bar = { type: 'box', layout: 'vertical', contents: [], width: barW + 'px', height: h(v) + 'px', backgroundColor: s.color, cornerRadius: '2px', flex: 0 };
      if (!showVal) return bar;
      return { type: 'box', layout: 'vertical', alignItems: 'center', flex: 0,
        contents: [fxText_(fmt(v), { size: 'xxs', color: FX.text, weight: 'bold', align: 'center' }), bar] };
    });
    return { type: 'box', layout: 'horizontal', contents: bars, flex: 1, justifyContent: 'center', alignItems: 'flex-end', spacing: m > 1 ? '1px' : 'none' };
  });
  const yAxis = ticks.map(function (t) {
    return { type: 'box', layout: 'vertical', position: 'absolute', offsetTop: Math.max(0, Math.min(H - 14, H - h(t) - 7)) + 'px',
      offsetStart: '0%', width: '100%', paddingEnd: '6px', contents: [fxText_(fmt(t), { size: 'xxs', color: FX.muted, align: 'end' })] };
  });
  return fxBox_('vertical', [
    fxBox_('horizontal', [
      { type: 'box', layout: 'vertical', contents: yAxis, height: H + 'px', flex: 2 },
      { type: 'box', layout: 'horizontal', contents: grid.concat(groups), height: H + 'px', flex: 11 },
    ]),
    fxBox_('horizontal', [
      { type: 'box', layout: 'vertical', contents: [], flex: 2 },
      fxBox_('horizontal', labels.map(function (l) {
        return l ? fxText_(l, { size: 'xxs', color: FX.sub, align: 'center', wrap: true, flex: 1 })
          : { type: 'box', layout: 'vertical', contents: [], flex: 1 };
      }), { flex: 11 }),
    ], { margin: 'xs' }),
  ], { margin: opt.margin || 'md' });
}

/** แถวคำอธิบายสี: สี่เหลี่ยมสี + ชื่อ + ค่าทางขวา */
function fxLegendRow_(color, name, value, o) {
  const opt = o || {};
  return fxBox_('horizontal', [
    { type: 'box', layout: 'vertical', contents: [], width: '12px', height: '12px', cornerRadius: '2px', backgroundColor: color, flex: 0 },
    fxText_(name, { size: 'sm', color: FX.text, flex: 6, wrap: true, margin: 'md' }),
    fxText_(value, { size: 'sm', color: opt.color || FX.text, flex: 4, align: 'end', weight: 'bold' }),
  ], { alignItems: 'center', margin: opt.margin || 'sm' });
}

// ---------------------------------------------------------------- ตัวเลขในการ์ด

/** ตัน: ทศนิยม 1 ตำแหน่ง (น้อยกว่า 1 ตัน ใช้ 2 ตำแหน่ง) */
function fmtTon_(n) {
  if (n === null || n === undefined || isNaN(n)) return '-';
  return fmtNum_(n, Math.abs(n) < 1 && n !== 0 ? 2 : 1);
}

/** บาท → ล้านบาท ทศนิยม 2 ตำแหน่ง */
function fmtMB_(n) {
  if (n === null || n === undefined || isNaN(n)) return '-';
  return fmtNum_(n / 1e6, 2);
}

function fmtPct_(p, digits) {
  if (p === null || p === undefined || isNaN(p)) return '-';
  return fmtNum_(p, digits === undefined ? 0 : digits) + '%';
}

/** สัดส่วน: ไม่ถึง 1% แสดง "<1%" (ไม่ให้ดูเหมือน 0) */
function fmtShare_(p) {
  if (p === null || p === undefined || isNaN(p)) return '-';
  return p > 0 && p < 1 ? '<1%' : fmtPct_(p);
}

/** +12.3 / −4.5 */
function fmtSigned_(n, f) {
  if (n === null || n === undefined || isNaN(n)) return '-';
  return (n > 0 ? '+' : n < 0 ? '−' : '') + (f || fmtTon_)(Math.abs(n));
}

/** สีตาม % คาดปิด: ≥100 เขียว, 95–99 ส้ม, <95 แดง */
function pctColor_(p) {
  if (p === null || p === undefined || isNaN(p)) return FX.text;
  return p >= 100 ? FX.green : p >= 95 ? FX.amber : FX.red;
}

// ---------- Store.gs ----------
/** เก็บข้อมูลใน Google Sheet: แท็บ Tasks และ Weekly (สร้างให้อัตโนมัติ) */

const TASK_SHEET = 'Tasks';
const TASK_HEADERS = ['ID', 'งาน', 'ผู้รับผิดชอบ', 'userIds', 'กำหนดส่ง', 'สถานะ',
  'สร้างโดย', 'สร้างเมื่อ', 'เสร็จเมื่อ', 'ปิดโดย'];
const WEEKLY_SHEET = 'Weekly';
const WEEKLY_HEADERS = ['ID', 'รายการ', 'วันกำหนด (0=อา..6=ส, ว่าง=ภายในสัปดาห์)',
  'ผู้รับผิดชอบ', 'userIds', 'ใช้งาน', 'สัปดาห์ที่ทำแล้ว', 'ทำโดย', 'ทำเมื่อ'];

const STATUS_OPEN = 'ค้าง';
const STATUS_DONE = 'เสร็จ';

function spreadsheet_() {
  const id = prop_('SHEET_ID', '');
  return id ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActiveSpreadsheet();
}

function sheet_(name, headers) {
  const ss = spreadsheet_();
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.appendRow(headers);
    sh.setFrozenRows(1);
  }
  return sh;
}

/** คืน [{row, v: [...]}] ไม่รวมหัวตาราง */
function rows_(sh) {
  const values = sh.getDataRange().getValues();
  const out = [];
  for (let i = 1; i < values.length; i++) {
    if (values[i][0] === '' || values[i][0] === null) continue;
    out.push({ row: i + 1, v: values[i] });
  }
  return out;
}

function nextId_(sh) {
  return rows_(sh).reduce(function (max, r) { return Math.max(max, Number(r.v[0]) || 0); }, 0) + 1;
}

function withLock_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { return fn(); } finally { lock.releaseLock(); }
}

function splitIds_(s) {
  return String(s || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean);
}

/** รวมผู้รับผิดชอบจาก @mention จริง + @ชื่อที่พิมพ์เอง; ไม่มีเลย = ผู้สั่ง */
function resolveOwners_(mentions, names, sender) {
  const owners = mentions.slice();
  names.forEach(function (n) {
    if (!owners.some(function (o) { return o.name === n; })) owners.push({ userId: '', name: n });
  });
  if (!owners.length && sender) owners.push(sender);
  return owners;
}

// ---------- Tasks.gs ----------
/** งานติดตาม (follow-up tasks) */

function taskFromRow_(r) {
  const v = r.v;
  return {
    row: r.row,
    id: Number(v[0]),
    text: String(v[1]),
    owner: String(v[2] || ''),
    ownerIds: splitIds_(v[3]),
    due: toDate_(v[4]),
    status: String(v[5] || STATUS_OPEN),
    createdBy: String(v[6] || ''),
    createdAt: toDate_(v[7]),
    doneAt: toDate_(v[8]),
    doneBy: String(v[9] || ''),
  };
}

function getTasks_() {
  return rows_(sheet_(TASK_SHEET, TASK_HEADERS)).map(taskFromRow_);
}

function openTasks_() {
  return getTasks_().filter(function (t) { return t.status !== STATUS_DONE; });
}

function addTask_(text, due, owners, createdBy) {
  return withLock_(function () {
    const sh = sheet_(TASK_SHEET, TASK_HEADERS);
    const id = nextId_(sh);
    sh.appendRow([
      id, text,
      owners.map(function (o) { return o.name; }).join(', '),
      owners.map(function (o) { return o.userId; }).filter(Boolean).join(','),
      due || '', STATUS_OPEN, createdBy, now_(), '', '',
    ]);
    return id;
  });
}

/** คืน { done: [task], missing: [id] } */
function completeTasks_(ids, byName) {
  return withLock_(function () {
    const sh = sheet_(TASK_SHEET, TASK_HEADERS);
    const tasks = rows_(sh).map(taskFromRow_);
    const done = [];
    const missing = [];
    ids.forEach(function (id) {
      const t = tasks.find(function (x) { return x.id === id; });
      if (!t || t.status === STATUS_DONE) { missing.push(id); return; }
      sh.getRange(t.row, 6).setValue(STATUS_DONE);
      sh.getRange(t.row, 9).setValue(now_());
      sh.getRange(t.row, 10).setValue(byName);
      done.push(t);
    });
    return { done: done, missing: missing };
  });
}

function deleteTask_(id) {
  return withLock_(function () {
    const sh = sheet_(TASK_SHEET, TASK_HEADERS);
    const t = rows_(sh).map(taskFromRow_).find(function (x) { return x.id === id; });
    if (!t) return null;
    sh.deleteRow(t.row);
    return t;
  });
}

function rescheduleTask_(id, due) {
  return withLock_(function () {
    const sh = sheet_(TASK_SHEET, TASK_HEADERS);
    const t = rows_(sh).map(taskFromRow_).find(function (x) { return x.id === id; });
    if (!t) return null;
    sh.getRange(t.row, 5).setValue(due);
    t.due = due;
    return t;
  });
}

function sortTasks_(tasks) {
  return tasks.slice().sort(function (a, b) {
    if (a.due && b.due) return a.due - b.due || a.id - b.id;
    if (a.due) return -1;
    if (b.due) return 1;
    return a.id - b.id;
  });
}

function formatTaskLine_(t, now) {
  return '#' + t.id + ' ' + t.text + (t.owner ? ' — ' + t.owner : '') + ' (' + dueLabel_(t.due, now) + ')';
}

function formatTaskList_(title, tasks, now, max) {
  if (!tasks.length) return title + '\nไม่มีงานค้าง 🎉';
  const limit = max || 30;
  const sorted = sortTasks_(tasks);
  const lines = sorted.slice(0, limit).map(function (t) { return '• ' + formatTaskLine_(t, now); });
  if (sorted.length > limit) lines.push('…และอีก ' + (sorted.length - limit) + ' งาน');
  const overdue = tasks.filter(function (t) { return t.due && dayDiff_(t.due, now) < 0; }).length;
  return title + ' ' + tasks.length + ' งาน' + (overdue ? ' (เลยกำหนด ' + overdue + ')' : '') + '\n' + lines.join('\n');
}

function isMine_(t, user) {
  if (user.userId && t.ownerIds.indexOf(user.userId) >= 0) return true;
  const names = t.owner.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
  // เทียบชื่อเฉพาะงานที่มีผู้รับผิดชอบแบบพิมพ์ชื่อเอง (ไม่มี userId ครบทุกคน)
  if (t.ownerIds.length >= names.length) return false;
  return !!user.name && names.indexOf(user.name) >= 0;
}

// ---------- Weekly.gs ----------
/** งานติดตามประจำสัปดาห์ (เช็กลิสต์ที่วนทุกสัปดาห์) */

function weeklyFromRow_(r) {
  const v = r.v;
  const dowRaw = v[2];
  return {
    row: r.row,
    id: Number(v[0]),
    text: String(v[1]),
    dow: dowRaw === '' || dowRaw === null ? '' : Number(dowRaw),
    owner: String(v[3] || ''),
    ownerIds: splitIds_(v[4]),
    active: String(v[5]).toUpperCase() !== 'FALSE' && v[5] !== false,
    doneWeek: String(v[6] || ''),
    doneBy: String(v[7] || ''),
  };
}

function getWeekly_() {
  return rows_(sheet_(WEEKLY_SHEET, WEEKLY_HEADERS)).map(weeklyFromRow_)
    .filter(function (w) { return w.active; });
}

function addWeekly_(text, dow, owners) {
  return withLock_(function () {
    const sh = sheet_(WEEKLY_SHEET, WEEKLY_HEADERS);
    const id = nextId_(sh);
    sh.appendRow([
      id, text, dow,
      owners.map(function (o) { return o.name; }).join(', '),
      owners.map(function (o) { return o.userId; }).filter(Boolean).join(','),
      true, '', '', '',
    ]);
    return id;
  });
}

function checkWeekly_(ids, byName) {
  return withLock_(function () {
    const sh = sheet_(WEEKLY_SHEET, WEEKLY_HEADERS);
    const items = rows_(sh).map(weeklyFromRow_);
    const week = isoWeekKey_(now_());
    const done = [];
    const missing = [];
    ids.forEach(function (id) {
      const w = items.find(function (x) { return x.id === id && x.active; });
      if (!w) { missing.push(id); return; }
      sh.getRange(w.row, 7).setValue(week);
      sh.getRange(w.row, 8).setValue(byName);
      sh.getRange(w.row, 9).setValue(now_());
      done.push(w);
    });
    return { done: done, missing: missing };
  });
}

function deleteWeekly_(id) {
  return withLock_(function () {
    const sh = sheet_(WEEKLY_SHEET, WEEKLY_HEADERS);
    const w = rows_(sh).map(weeklyFromRow_).find(function (x) { return x.id === id; });
    if (!w) return null;
    sh.deleteRow(w.row);
    return w;
  });
}

function weeklyDueLabel_(dow) {
  return dow === '' ? 'ภายในสัปดาห์' : 'ภายใน ' + TH_DAYS_SHORT[dow];
}

function isWeeklyDone_(w, now) {
  return w.doneWeek === isoWeekKey_(now);
}

/** งานประจำที่ยังไม่ทำ และถึง/เลยวันกำหนดของสัปดาห์นี้แล้ว */
function weeklyDueNow_(items, now) {
  const dayIdx = (now.getDay() + 6) % 7; // จ=0..อา=6
  return items.filter(function (w) {
    if (isWeeklyDone_(w, now) || w.dow === '') return false;
    return (w.dow + 6) % 7 <= dayIdx;
  });
}

function formatWeeklyList_(items, now) {
  const start = startOfWeek_(now);
  const head = '🔁 งานประจำสัปดาห์ (' + fmtDate_(start) + ' – ' + fmtDate_(addDays_(start, 6)) + ')';
  if (!items.length) return head + '\nยังไม่มีรายการ — เพิ่มด้วย "ประจำ+ จันทร์ ส่งรายงาน @ชื่อ"';
  const sorted = items.slice().sort(function (a, b) {
    const ka = a.dow === '' ? 99 : (a.dow + 6) % 7;
    const kb = b.dow === '' ? 99 : (b.dow + 6) % 7;
    return ka - kb || a.id - b.id;
  });
  const doneCount = items.filter(function (w) { return isWeeklyDone_(w, now); }).length;
  const lines = sorted.map(function (w) {
    const mark = isWeeklyDone_(w, now) ? '✅' : '⬜';
    return mark + ' #' + w.id + ' ' + w.text + (w.owner ? ' — ' + w.owner : '') + ' (' + weeklyDueLabel_(w.dow) + ')';
  });
  return head + ' ทำแล้ว ' + doneCount + '/' + items.length + '\n' + lines.join('\n') +
    '\nติ๊กว่าทำแล้ว: "เช็ค <เลข>"';
}

// ---------- Calendar.gs ----------
/** ปฏิทิน / agenda — ใช้ Google Calendar */

function calendar_() {
  const id = prop_('CALENDAR_ID', '');
  const cal = id ? CalendarApp.getCalendarById(id) : CalendarApp.getDefaultCalendar();
  if (!cal) throw new Error('ไม่พบปฏิทิน CALENDAR_ID=' + id);
  return cal;
}

function getEvents_(start, end) {
  return calendar_().getEvents(start, end).map(function (ev) {
    return {
      id: ev.getId(),
      title: ev.getTitle(),
      start: toDate_(ev.getStartTime()),
      end: toDate_(ev.getEndTime()),
      allDay: ev.isAllDayEvent(),
      location: ev.getLocation() || '',
    };
  }).sort(function (a, b) { return (b.allDay - a.allDay) || (a.start - b.start); });
}

function createEvent_(ev, attendees, createdBy) {
  const cal = calendar_();
  const desc = 'สร้างจาก LINE โดย ' + createdBy +
    (attendees.length ? '\nผู้เกี่ยวข้อง: ' + attendees.map(function (a) { return a.name; }).join(', ') : '');
  const created = ev.allDay
    ? cal.createAllDayEvent(ev.title, ev.start, { description: desc })
    : cal.createEvent(ev.title, ev.start, ev.end, { description: desc });
  return created.getId();
}

function formatEventLine_(e) {
  const when = e.allDay ? 'ทั้งวัน' : fmtTime_(e.start) + '–' + fmtTime_(e.end);
  return '• ' + when + ' ' + e.title + (e.location ? ' 📍' + e.location : '');
}

function formatAgenda_(title, events, emptyText) {
  if (!events.length) return title + '\n' + (emptyText || 'ไม่มีนัด');
  return title + ' (' + events.length + ')\n' + events.map(formatEventLine_).join('\n');
}

/** agenda หลายวัน จัดกลุ่มตามวัน */
function formatAgendaDays_(title, events, from, days) {
  if (!events.length) return title + '\nไม่มีนัด';
  const out = [title + ' (' + events.length + ')'];
  for (let i = 0; i < days; i++) {
    const day = addDays_(from, i);
    const evs = events.filter(function (e) {
      const s = startOfDay_(e.start);
      const lastDay = e.allDay ? addDays_(startOfDay_(e.end), -1) : startOfDay_(e.end);
      return s <= day && day <= lastDay;
    });
    if (!evs.length) continue;
    out.push('\n' + fmtDate_(day));
    evs.forEach(function (e) { out.push(formatEventLine_(e)); });
  }
  return out.join('\n');
}

// ---------- Sales.gs ----------
/** สรุปยอดขายจาก dashboard.json (ไฟล์เดียวกับหน้า Sales Command Center) */

function fetchDashboard_() {
  const url = prop_('DASHBOARD_URL', CONFIG.DASHBOARD_URL);
  const res = UrlFetchApp.fetch(url + (url.indexOf('?') >= 0 ? '&' : '?') + 't=' + now_().getTime(),
    { muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) throw new Error('โหลด dashboard.json ไม่ได้ (' + res.getResponseCode() + ')');
  return JSON.parse(res.getContentText());
}

function pct_(a, b) {
  return b ? (a / b) * 100 : null;
}

/**
 * ข้อมูลยอดจากไฟล์ที่นำเข้า — ยังไม่มีไฟล์จะคืน { source: 'none' }
 * (ใช้ dashboard.json เดิมได้ถ้าตั้ง USE_DASHBOARD_JSON = true)
 */
function getSalesSnapshot_() {
  const rows = readSalesRows_();
  const snap = rows.length ? buildSalesSnapshot_(rows, now_()) : null;
  if (snap) return snap;
  return flag_('USE_DASHBOARD_JSON', false) ? fetchDashboard_() : { source: 'none' };
}

/** ยอด ณ สิ้นวัน until (ใช้ดูยอดปิดเดือนก่อน) — null = ไม่มีข้อมูลถึงวันนั้น */
function salesSnapshotAt_(until) {
  const rows = readSalesRows_(until);
  return rows.length ? buildSalesSnapshot_(rows, until) : null;
}

// ---------------------------------------------------------------- ดูยอดย้อนหลัง

/**
 * ยอดของแต่ละเดือนที่มีข้อมูล (ใหม่ → เก่า) — [{ key: '2026-11', snap }]
 * snap = ยอด ณ ไฟล์สุดท้ายของเดือนนั้น (เดือนนี้ = ถึงวันนี้) · อ่านชีทครั้งเดียว
 */
function salesMonthSnapshots_(now, max) {
  const today = startOfDay_(now);
  const snaps = readMtdSnaps_();
  const rows = snaps.length ? snaps : readDailySalesRows_();
  const byMonth = {};
  rows.forEach(function (r) {
    if (r.date > today) return;
    const k = monthKey_(r.date);
    (byMonth[k] = byMonth[k] || []).push(r);
  });
  const sh = spreadsheet_().getSheetByName(TARGET_SHEET);
  const targetValues = sh ? sh.getDataRange().getValues() : [];
  const targetsFn = function (k) { return readTargets_(k, targetValues); };
  return Object.keys(byMonth).sort().reverse().slice(0, max || 12).map(function (k) {
    const end = new Date(Number(k.slice(0, 4)), Number(k.slice(5, 7)), 0);
    const until = end > today ? today : end;
    const snap = buildSalesSnapshot_(snaps.length ? mtdToDailyRows_(byMonth[k], until) : byMonth[k], until, targetsFn);
    return snap && snap.monthKey === k ? { key: k, snap: snap } : null;
  }).filter(Boolean);
}

/** ปี 2 หลัก/พ.ศ. → ค.ศ. (69 → 2026 · 2569 → 2026 · 26 → 2026) */
function normYear_(y) {
  let n = Number(y);
  if (n < 100) n += n >= 50 ? 2500 : 2000;
  if (n > 2400) n -= 543;
  return n;
}

/** "15/11" · "15/11/69" · "15 พ.ย." · "15 พ.ย. 69" · "เมื่อวาน" → วันที่ที่ผ่านมาแล้ว (ไม่ใส่ปี = ครั้งล่าสุดที่ไม่เกินวันนี้) */
function parsePastDate_(q, now) {
  const t = String(q || '').trim();
  const today = startOfDay_(now);
  if (t === 'วันนี้') return today;
  if (t === 'เมื่อวาน' || t === 'เมื่อวานนี้') return addDays_(today, -1);
  let d = 0;
  let mo = 0;
  let y = null;
  let m = t.match(/^(?:วันที่\s*)?(\d{1,2})\s*[\/\-]\s*(\d{1,2})(?:\s*[\/\-]\s*(\d{2,4}))?$/);
  if (m) { d = Number(m[1]); mo = Number(m[2]); y = m[3] ? normYear_(m[3]) : null; }
  else {
    m = t.match(/^(?:วันที่\s*)?(\d{1,2})\s*([^\d\s][^\d]*?)\s*(\d{2,4})?$/);
    if (!m || !thaiMonth_(m[2])) return null;
    d = Number(m[1]); mo = thaiMonth_(m[2]); y = m[3] ? normYear_(m[3]) : null;
  }
  let out = new Date(y || today.getFullYear(), mo - 1, d);
  if (out.getMonth() !== mo - 1 || out.getDate() !== d) return null;
  // ไม่ระบุปี + เป็นวันข้างหน้า: เดือนนี้/ภายใน 7 วัน = ตอบว่ายังไม่ถึง · ไกลกว่านั้น = ปีที่แล้ว (เช่น ม.ค. พิมพ์ 25/12)
  const ahead = Math.round((out - today) / 86400000);
  if (y === null && ahead > 0 && out.getMonth() !== today.getMonth() && ahead > 7) out = new Date(today.getFullYear() - 1, mo - 1, d);
  return out;
}

/** "ต.ค." · "ตุลาคม 2568" · "ต.ค. 68" · "เดือน 10" · "เดือนก่อน" · "เดือนนี้" → { month, year|null } หรือ { prev: true } */
function parseMonthYear_(q, now) {
  const t = String(q || '').trim();
  if (/^(?:เดือน)?(?:ก่อน|ที่แล้ว|แล้ว|ที่ผ่านมา)$/.test(t)) return { prev: true };
  if (t === 'เดือนนี้') return { month: now.getMonth() + 1, year: now.getFullYear() };
  let month = 0;
  let year = null;
  let m = t.match(/^เดือน\s*(\d{1,2})(?:\s*[\/\-]?\s*(\d{2,4}))?$/);
  if (m && Number(m[1]) >= 1 && Number(m[1]) <= 12) {
    month = Number(m[1]);
    year = m[2] ? normYear_(m[2]) : null;
  } else {
    m = t.match(/^(?:เดือน\s*)?([^\d]+?)\s*(\d{2,4})?$/);
    if (!m || !thaiMonth_(m[1])) return null;
    month = thaiMonth_(m[1]);
    year = m[2] ? normYear_(m[2]) : null;
  }
  return { month: month, year: year };
}

/**
 * "ยอดขาย ..." แบบดูย้อนหลัง — ไม่ใช่ = null (ไปหาเขต/ลูกค้า/เซลส์ต่อ)
 *  ย้อนหลัง [F3] → { kind: 'list' } · ต.ค. [69] [F3] / เดือนก่อน → { kind: 'month' } · 15/11 [F3] / 15 พ.ย. → { kind: 'date' }
 */
function parseSalesHistoryArg_(argText, now) {
  let zone = '';
  const words = [];
  String(argText || '').trim().split(/\s+/).filter(Boolean).forEach(function (t) {
    if (!zone && /^(?:f|fish|เขต)\s*[1-9]$/i.test(t)) zone = t;
    else words.push(t);
  });
  if (!words.length) return null;
  const q = words.join(' ');
  if (/^(?:ย้อนหลัง|ทุกเดือน|รายเดือน|ประวัติ|ทั้งหมด)$/.test(q)) return { kind: 'list', zone: zone };
  const date = parsePastDate_(q, now);
  if (date) return { kind: 'date', date: date, zone: zone };
  const my = parseMonthYear_(q, now);
  if (my) return Object.assign({ kind: 'month', zone: zone }, my);
  return null;
}

/** สิ้นเดือนที่ถาม — ไม่ใส่ปี = ครั้งล่าสุดที่ไม่เกินเดือนของข้อมูลล่าสุด · prev = เดือนก่อนข้อมูลล่าสุด */
function salesMonthEnd_(h, latest) {
  const a = latest.asOf;
  if (h.prev) return new Date(a.getFullYear(), a.getMonth(), 0);
  const y = h.year || (h.month - 1 > a.getMonth() ? a.getFullYear() - 1 : a.getFullYear());
  return new Date(y, h.month, 0);
}

/** ยอดของเดือนที่ end อยู่: เดือนล่าสุด = latest · เดือนก่อน ๆ = ยอด ณ ไฟล์สุดท้ายของเดือนนั้น · ไม่มี = ข้อความ */
function monthSnapshot_(end, latest) {
  if (monthKey_(end) === latest.monthKey) return latest;
  const none = 'ยังไม่มีข้อมูลยอดของเดือน ' + monthLabel_(end) + ' ค่ะ\nดูเดือนที่มีข้อมูล: ยอดขาย ย้อนหลัง';
  if (end > latest.asOf) return none;
  const snap = salesSnapshotAt_(end);
  if (!snap || snap.monthKey !== monthKey_(end)) return none;
  snap.forceClosed = true;
  return snap;
}

/** "ยอดขาย ย้อนหลัง" · "ยอดขาย ต.ค. [F3]" · "ยอดขาย 15/11 [F3]" */
function salesHistoryReply_(h, now) {
  if (h.kind === 'list') return salesHistoryMessages_(now, h.zone);
  const latest = getSalesSnapshot_();
  if (!latest || latest.source !== 'sheet') return NO_SHEET_SALES_TEXT;
  if (h.kind === 'date') return salesAtDateMessages_(h.date, h.zone, latest, now);
  const snap = monthSnapshot_(salesMonthEnd_(h, latest), latest);
  if (typeof snap === 'string') return snap;
  if (snap !== latest) return monthCloseCards_(snap, h.zone);
  if (!h.zone) return salesMessages_(latest, null);
  const team = findTeam_(latest, h.zone);
  return team ? salesMessages_(latest, team) : 'ไม่มีเขต ' + h.zone.toUpperCase() + ' ค่ะ — มีเขต ' +
    latest.teams.map(function (t) { return t.name; }).join(', ') + ' นะคะ';
}

/** ยอดสะสม ณ วันที่ที่ถาม (ไฟล์ล่าสุดที่ไม่เกินวันนั้น) */
function salesAtDateMessages_(date, zoneQ, latest, now) {
  if (date > startOfDay_(now)) return 'ยังไม่ถึงวันที่ ' + fmtDateShortYear_(date) + ' ค่ะ';
  let snap = latest;
  if (date < startOfDay_(latest.asOf)) {
    snap = salesSnapshotAt_(date);
    if (!snap || snap.monthKey !== monthKey_(date)) {
      return 'ยังไม่มีข้อมูลยอดถึงวันที่ ' + fmtDateShortYear_(date) + ' ค่ะ\nดูเดือนที่มีข้อมูล: ยอดขาย ย้อนหลัง';
    }
    snap.past = true;
  }
  const team = zoneQ ? findTeam_(snap, zoneQ) : null;
  if (zoneQ && !team) return 'ไม่มียอดของ ' + zoneQ.toUpperCase() + ' ณ วันที่ ' + fmtDateShortYear_(snap.asOf) + ' ค่ะ';
  const msgs = salesMessages_(snap, team);
  if (startOfDay_(snap.asOf).getTime() !== date.getTime()) {
    msgs.unshift('ℹ️ ไม่มีไฟล์ยอดของวันที่ ' + fmtDateShortYear_(date) + ' ค่ะ — แสดงข้อมูลถึง ' + fmtDateShortYear_(snap.asOf) +
      (snap === latest ? ' (ข้อมูลล่าสุด)' : ' (ไฟล์ล่าสุดก่อนวันนั้น)'));
  }
  return msgs.slice(0, 5);
}

function normName_(s) {
  return String(s || '').toLowerCase().replace(/\s+/g, '');
}

function teamsOf_(d) {
  if (Array.isArray(d.teams)) return d.teams;
  const t = [];
  if (d.fish4) t.push(Object.assign({ name: 'Fish 4' }, d.fish4));
  if (d.fish5) t.push(Object.assign({ name: 'Fish 5' }, d.fish5));
  return t;
}

/** "fish4", "f4", "Fish 4" → ทีม */
function teamKey_(s) {
  const n = normName_(s);
  const m = n.match(/^(?:fish|f|เขต|zone|z)(\d+)$/);
  return m ? 'f' + Number(m[1]) : n;
}

/** "f4", "F4", "fish4", "Fish 4", "เขต4" → เขตเดียวกัน */
function findTeam_(d, q) {
  const k = teamKey_(q);
  return teamsOf_(d).find(function (t) { return teamKey_(t.name) === k; }) || null;
}

function teamLine_(t) {
  return '🐟 ' + t.name + ': ' + fmtNum_(t.actualTon) +
    (t.budgetTon ? ' / ' + fmtNum_(t.budgetTon) + ' ตัน (' + fmtNum_(t.achievement) + '%)' : ' ตัน');
}

/** team: null = ภาพรวม หรือ object ทีมจาก findTeam_ */
/** รายงานยอดเป็นหลายบับเบิล (ไฟล์ Power BI) หรือข้อความเดียว (dashboard.json) */
function salesMessages_(d, team, opt) {
  if (d.source === 'sheet') return salesSheetMessages_(d, team, opt);
  return [formatSales_(d, team)];
}

function formatSales_(d, team) {
  if (d.source === 'none') return NO_SHEET_SALES_TEXT;
  if (d.source === 'sheet') return formatSalesSheet_(d, team);
  const total = d.total || {};
  const passed = Number(d.workingDaysPassed) || 0;
  const all = Number(d.workingDaysTotal) || 0;
  const timeGone = pct_(passed, all);
  const lines = ['📊 สรุปยอดขาย Fish — ข้อมูล ณ ' + (d.date || '-')];
  if (all) lines.push('วันทำงาน ' + passed + '/' + all + ' (Time gone ' + fmtNum_(timeGone, 0) + '%)');
  lines.push('━━━━━━━━━━');

  if (team) {
    lines.push(teamLine_(team));
    if (timeGone !== null && team.budgetTon) lines.push(gapVsTimeLine_(team.achievement, timeGone));
    const remainDays = all - passed;
    if (team.budgetTon && remainDays > 0) {
      lines.push('🎯 ต้องทำอีก ' + fmtNum_(team.budgetTon - team.actualTon) + ' ตัน ≈ ' +
        fmtNum_((team.budgetTon - team.actualTon) / remainDays) + ' ตัน/วัน');
    }
    if (d.salesList) {
      const members = d.salesList.filter(function (s) { return s.team === team.name; });
      if (members.length) {
        lines.push('');
        members.forEach(function (s, i) {
          lines.push((i + 1) + '. ' + s.name + ' — ' + tonVsTarget_(s.actualTon, s.budgetTon, s.achievement) +
            paceIcon_(s.achievement, timeGone));
        });
      }
    }
  } else {
    lines.push('รวม: ' + fmtNum_(total.actualTon) +
      (total.budgetTon ? ' / ' + fmtNum_(total.budgetTon) + ' ตัน (' + fmtNum_(total.achievement) + '%)' : ' ตัน'));
    if (timeGone !== null && total.budgetTon && total.achievement !== undefined) lines.push(gapVsTimeLine_(total.achievement, timeGone));
    if (total.forecastTon !== undefined) {
      lines.push('🔮 คาดการณ์สิ้นเดือน ' + fmtNum_(total.forecastTon) + ' ตัน' +
        (total.budgetTon ? ' (' + fmtNum_(pct_(total.forecastTon, total.budgetTon), 1) + '%)' : '') +
        (total.gapTon !== undefined ? ' | Gap ' + fmtNum_(total.gapTon) : ''));
    }
    if (total.currentSpeed !== undefined && total.requiredSpeed !== undefined) {
      const diff = total.currentSpeed - total.requiredSpeed;
      lines.push('🚀 สปีด ' + fmtNum_(total.currentSpeed) + ' ตัน/วัน | ต้องการ ' + fmtNum_(total.requiredSpeed));
      lines.push(diff >= 0 ? '✅ เร็วกว่าเป้า +' + fmtNum_(diff) + ' ตัน/วัน'
        : '⚠️ ต้องเร่งอีก ' + fmtNum_(-diff) + ' ตัน/วัน');
    } else if (total.currentSpeed !== undefined) {
      lines.push('🚀 สปีด ' + fmtNum_(total.currentSpeed) + ' ตัน/วัน');
    }
    const teams = teamsOf_(d);
    if (teams.length) {
      lines.push('━━━━━━━━━━');
      teams.forEach(function (t) { lines.push(teamLine_(t)); });
    }
    if (d.lastDay) lines.push('📅 วันล่าสุด (' + fmtDate_(d.lastDay.date) + ') ' + fmtNum_(d.lastDay.total) + ' ตัน');
    if (d.status) {
      lines.push('สถานะ: ' + Object.keys(d.status).map(function (k) { return k + ' ' + d.status[k]; }).join(' · '));
    }
    appendBullets_(lines, '💡 โอกาส', d.opportunity);
    appendBullets_(lines, '👀 ต้องระวัง', d.watchout);
    appendBullets_(lines, '📝 สรุป', d.summary);
  }
  if (d.source === 'sheet') {
    lines.push('ดูเพิ่ม: ยอดเมื่อวาน | ยอดเซลส์ | ยอดลูกค้า | ยอดสินค้า | ยอด <ชื่อเซลส์>');
  } else {
    lines.push('🔗 ' + CONFIG.DASHBOARD_PAGE);
  }
  return lines.join('\n');
}

function gapVsTimeLine_(achievement, timeGone) {
  const gap = achievement - timeGone;
  return (gap >= 0 ? '🟢 นำ Time gone +' : '🔴 ตาม Time gone ') + fmtNum_(gap, 1) + ' pts';
}

function appendBullets_(lines, title, list) {
  if (!Array.isArray(list) || !list.length) return;
  lines.push(title);
  list.slice(0, 5).forEach(function (x) { lines.push('• ' + x); });
}

/** 🟢/🟡/🔴 ตาม % คาดปิด (ใช้ในข้อความแบบเดิม) */
function forecastIcon_(m) {
  const p = m.forecastPct !== null && m.forecastPct !== undefined ? m.forecastPct : m.forecastPctAmt;
  if (p === null || p === undefined) return '';
  return p >= 100 ? ' 🟢' : p >= 95 ? ' 🟡' : ' 🔴';
}

/** บรรทัดสั้นสำหรับสรุปเช้า/สรุปสัปดาห์ */
function formatSalesShort_(d) {
  const t = d.total || {};
  const parts = ['📊 ยอด ' + fmtNum_(t.actualTon) + (t.budgetTon ? '/' + fmtNum_(t.budgetTon) + ' ตัน (' + fmtNum_(t.achievement) + '%)' : ' ตัน')];
  if (t.forecastTon !== undefined) parts.push('คาดการณ์ ' + fmtNum_(t.forecastTon));
  if (t.currentSpeed !== undefined && t.requiredSpeed !== undefined) {
    const diff = t.currentSpeed - t.requiredSpeed;
    parts.push(diff >= 0 ? 'สปีดผ่านเป้า ✅' : 'ต้องเร่ง +' + fmtNum_(-diff) + ' ตัน/วัน ⚠️');
  }
  if (d.source === 'sheet') {
    const lines = ['📊 ยอดถึง ' + fmtDate_(d.asOf) + ' (วันทำงาน ' + d.workingDaysPassed + '/' + d.workingDaysTotal + ')',
      'ตัน ' + fmtNum_(t.actualTon) + pctText_(t.achievement) + ' → ปิด ' + fmtNum_(t.forecastTon) + pctText_(t.forecastPct) + forecastIcon_(t)];
    if (d.hasAmount) lines.push('บาท ' + fmtMoney_(t.actualAmt) + pctText_(t.achievementAmt) + ' → ปิด ' + fmtMoney_(t.forecastAmt) + pctText_(t.forecastPctAmt));
    if (d.teams.length) {
      lines.push(d.teams.map(function (z) { return z.name + ' ' + fmtNum_(z.forecastPct !== null ? z.forecastPct : z.achievement, 0) + '%' + forecastIcon_(z); }).join(' · '));
    }
    let x = lines.join('\n');
    if (d.lastDay.unavailable) return x;
    x += '\n📅 วันที่ ' + fmtDate_(d.lastDay.date) + ' ' + fmtNum_(d.lastDay.total) + ' ตัน' + (d.hasAmount && !d.lastDay.amtUnknown ? ' · ' + fmtMoney_(d.lastDay.totalAmt) : '');
    if (d.lastDay.bySales.length) {
      x += ' · ท็อป: ' + d.lastDay.bySales.slice(0, 3).map(function (e) { return e.name + ' ' + fmtNum_(e.ton, 1); }).join(', ');
    }
    return x;
  }
  let s = parts.join(' | ') + ' (ข้อมูล ' + (d.date || '-') + ')';
  if (d.lastDay) {
    s += '\n📅 ยอดวันที่ ' + fmtDate_(d.lastDay.date) + ' ' + fmtNum_(d.lastDay.total) + ' ตัน';
    if (d.lastDay.bySales.length) {
      s += ' · ท็อป: ' + d.lastDay.bySales.slice(0, 3).map(function (e) { return e.name + ' ' + fmtNum_(e.ton, 1); }).join(', ');
    }
  }
  return s;
}

function safeSalesShort_() {
  try { return formatSalesShort_(getSalesSnapshot_()); } catch (e) {
    console.error(e);
    return '📊 ยอด: โหลดข้อมูลไม่ได้';
  }
}

/** ใช้ในสรุปสัปดาห์: 5 อันดับเซลส์ */
function safeSalesTop_() {
  try {
    const snap = getSalesSnapshot_();
    if (!snap.salesList || !snap.salesList.length) return '';
    const tg = timeGonePct_(snap);
    return '🏆 ท็อปเซลส์เดือนนี้\n' + snap.salesList.slice(0, 5).map(function (s, i) {
      return (i + 1) + '. ' + s.name + ' — ' + tonVsTarget_(s.actualTon, s.budgetTon, s.achievement) + paceIcon_(s.achievement, tg);
    }).join('\n');
  } catch (e) {
    return '';
  }
}

// ---------- SalesData.gs ----------
/**
 * ยอดขายรายวันจาก Power BI
 *
 * ทางเข้าข้อมูล: Power BI → Export data (.csv หรือ .xlsx) → วางไฟล์ในโฟลเดอร์ Google Drive
 * (Script Property IMPORT_FOLDER_ID) → importSalesHourly() ดึงไฟล์ล่าสุดเข้าแท็บ SalesData
 * หรือจะวาง/คัดลอกข้อมูลลงแท็บ SalesData เองก็ได้
 *
 * แท็บ Targets: เป้ารายเดือน (ตัน) รายทีม และ/หรือ รายเซลส์
 */

const SALES_SHEET = 'SalesData';
const SALES_HEADERS = ['วันที่', 'ทีม', 'เซลส์', 'ลูกค้า', 'สินค้า', 'ตัน', 'ยอดเงิน'];
const TARGET_SHEET = 'Targets';
const TARGET_HEADERS = ['เดือน (yyyy-mm)', 'ทีม/เขต', 'เซลส์ (ว่าง = เป้าทั้งเขต)', 'เป้า (ตัน)', 'เป้า (ล้านบาท)'];

/** ชื่อคอลัมน์ที่ยอมรับจากไฟล์ export (ไม่สนตัวพิมพ์/ช่องว่าง/วงเล็บ) */
const MTD_SHEET = 'SalesMTD';
const MTD_HEADERS = ['ข้อมูล ณ วันที่', 'เขต', 'เซลส์ (PIC_New)', 'รหัสลูกค้า', 'ลูกค้า', 'ตันสะสม (MTD)', 'บาทสะสม (MTD)',
  'เป้า (ตัน)', 'เป้า (บาท)', 'Challenge (ตัน)', 'Challenge (บาท)', 'ปีก่อน (ตัน)', 'ปีก่อน (บาท)'];

/** คอลัมน์ในไฟล์รายเขต → ชื่อฟิลด์ (ตามลำดับ MTD_HEADERS ช่อง 8–13) */
const EXTRA_FIELDS = ['budgetTon', 'budgetAmt', 'challengeTon', 'challengeAmt', 'lastTon', 'lastAmt'];

const COLUMN_ALIASES = {
  custid: ['soldtopartyid', 'customerid', 'customercode', 'custid', 'รหัสลูกค้า', 'soldtoid', 'soldtocode'],
  date: ['วันที่', 'date', 'วันที่ขาย', 'วันที่เอกสาร', 'invoicedate', 'billingdate', 'docdate', 'documentdate', 'postingdate', 'salesdate', 'day'],
  team: ['areanew', 'ทีม', 'team', 'salesteam', 'เขต', 'zone', 'region', 'area', 'ภาค', 'division', 'salesgroup', 'salesoffice'],
  sales: ['picnew', 'pic', 'personincharge', 'เซลส์', 'sales', 'salesname', 'salesman', 'salesperson', 'salesrep', 'rep', 'พนักงานขาย', 'ผู้แทนขาย', 'ชื่อเซลส์', 'ชื่อพนักงานขาย', 'employee'],
  customer: ['soldtoparty', 'ลูกค้า', 'customer', 'customername', 'ชื่อลูกค้า', 'soldto', 'soldtoname', 'ร้าน', 'ฟาร์ม', 'dealer', 'shipto', 'shiptoname'],
  product: ['สินค้า', 'product', 'productname', 'material', 'materialdescription', 'materialname', 'item', 'itemname', 'sku', 'ชื่อสินค้า', 'brand'],
  ton: ['actualvolumethisyyton', 'actualvolumeton', 'actualvolume', 'ตัน', 'ton', 'tons', 'tonnage', 'qtyton', 'quantityton', 'sumofton', 'ปริมาณตัน', 'ยอดตัน', 'volume', 'kg', 'กก', 'กิโลกรัม', 'qty', 'quantity', 'ปริมาณ'],
  amount: ['actualvaluethisyybaht', 'actualvaluethisyy', 'actualvalue', 'actualamount', 'salesvalue', 'ยอดเงิน', 'amount', 'salesamount', 'netamount', 'netsales', 'revenue', 'value', 'บาท', 'มูลค่า', 'ยอดขายบาท'],
};

function normHeader_(s) {
  return String(s === null || s === undefined ? '' : s).toLowerCase().replace(/[\s_\-().\/:\[\]]/g, '');
}

/** หาว่าคอลัมน์ไหนคืออะไร → { date: 0, ton: 5, ... } */
function mapColumns_(header) {
  const h = header.map(normHeader_);
  const map = {};
  const used = {};
  const keys = ['custid', 'date', 'ton', 'amount', 'customer', 'product', 'team', 'sales'];
  // รอบ 1: ตรงทั้งคำ (ตามลำดับความสำคัญของชื่อ เช่น PIC_New มาก่อน PIC)  รอบ 2: มีคำนั้นอยู่ในชื่อคอลัมน์
  keys.forEach(function (key) {
    const aliases = COLUMN_ALIASES[key].map(normHeader_);
    for (let a = 0; a < aliases.length; a++) {
      const idx = h.findIndex(function (x, i) { return !used[i] && x === aliases[a]; });
      if (idx >= 0) { map[key] = idx; used[idx] = true; return; }
    }
  });
  keys.forEach(function (key) {
    if (map[key] !== undefined || key === 'custid') return;
    const aliases = COLUMN_ALIASES[key].map(normHeader_);
    const idx = h.findIndex(function (x, i) {
      return !used[i] && x && aliases.some(function (a) { return a.length >= 3 && x.indexOf(a) >= 0; });
    });
    if (idx >= 0) { map[key] = idx; used[idx] = true; }
  });
  return map;
}

/**
 * ไฟล์รายเขตแบบ "Actual 26 (฿) | Budget 26 (฿) | Challenge 26 (฿) | Actual 25 (฿) | ... (Ton)"
 * → { ton, amount, budgetTon, budgetAmt, challengeTon, challengeAmt, lastTon, lastAmt } (index คอลัมน์)
 * ปีที่มากกว่า = ปีนี้, ปีที่น้อยกว่า = ปีก่อน
 */
function detectMetricColumns_(header) {
  const found = [];
  header.forEach(function (h, i) {
    const m = String(h || '').match(/^\s*(actual|budget|challenge)\s*(\d{2,4})?\s*\(\s*(ton|tons|ตัน|฿|baht|thb|บาท)\s*\)/i);
    if (m) found.push({ kind: m[1].toLowerCase(), year: Number(m[2] || 0), unit: /ton|ตัน/i.test(m[3]) ? 'ton' : 'amt', idx: i });
  });
  const actualYears = found.filter(function (f) { return f.kind === 'actual'; }).map(function (f) { return f.year; });
  if (!actualYears.length) return null;
  const cur = Math.max.apply(null, actualYears);
  const out = {};
  const pick = function (key, kind, unit, year) {
    const f = found.find(function (x) { return x.kind === kind && x.unit === unit && (year === undefined || x.year === year); });
    if (f) out[key] = f.idx;
  };
  pick('ton', 'actual', 'ton', cur);
  pick('amount', 'actual', 'amt', cur);
  pick('budgetTon', 'budget', 'ton');
  pick('budgetAmt', 'budget', 'amt');
  pick('challengeTon', 'challenge', 'ton');
  pick('challengeAmt', 'challenge', 'amt');
  const prevYears = actualYears.filter(function (y) { return y < cur; });
  if (prevYears.length) {
    const ly = Math.max.apply(null, prevYears);
    pick('lastTon', 'actual', 'ton', ly);
    pick('lastAmt', 'actual', 'amt', ly);
  }
  return out.ton !== undefined || out.amount !== undefined ? out : null;
}

function parseNumber_(v) {
  if (typeof v === 'number') return v;
  let s = String(v === null || v === undefined ? '' : v).trim();
  if (!s) return NaN;
  const neg = /^\(.*\)$/.test(s) || /^-/.test(s);
  s = s.replace(/[(),\s฿]/g, '').replace(/^-/, '');
  const n = Number(s);
  return isNaN(n) ? NaN : (neg ? -n : n);
}

/** เดาว่าวันที่ในไฟล์เป็น วัน/เดือน หรือ เดือน/วัน */
function detectDateOrder_(values) {
  let dmy = 0;
  let mdy = 0;
  values.forEach(function (v) {
    if (typeof v !== 'string') return;
    const m = v.trim().match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.]\d{2,4}/);
    if (!m) return;
    if (Number(m[1]) > 12) dmy++;
    if (Number(m[2]) > 12) mdy++;
  });
  if (mdy > dmy) return 'MDY';
  if (dmy > mdy) return 'DMY';
  return String(prop_('DATE_ORDER', 'DMY')).toUpperCase();
}

function parseSheetDate_(v, order) {
  if (v === null || v === undefined || v === '') return null;
  if (typeof v.getTime === 'function') return isNaN(v.getTime()) ? null : startOfDay_(v);
  if (typeof v === 'number') {
    if (v < 20000 || v > 80000) return null; // Excel serial
    return startOfDay_(new Date(1899, 11, 30 + Math.floor(v)));
  }
  const s = String(v).trim();
  let m = s.match(/^(\d{4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})/);
  let y;
  let mo;
  let d;
  if (m) { y = Number(m[1]); mo = Number(m[2]); d = Number(m[3]); }
  else {
    m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})/);
    if (!m) return null;
    y = Number(m[3]);
    if (order === 'MDY') { mo = Number(m[1]); d = Number(m[2]); } else { d = Number(m[1]); mo = Number(m[2]); }
  }
  if (y < 100) y += y >= 50 ? 2500 : 2000;
  if (y > 2400) y -= 543;
  const out = new Date(y, mo - 1, d);
  return out.getMonth() === mo - 1 && out.getDate() === d ? out : null;
}

function cleanText_(v) {
  return String(v === null || v === undefined ? '' : v).replace(/[\s\u00a0]+/g, ' ').trim();
}

const OTHER_ZONE = 'อื่นๆ';

/** "TFM Fish3 East" / "Fish 3" / "f3" → "F3"; เขต TFM อื่น (Shrimp, Export ฯลฯ) → "อื่นๆ" (ไม่นำมาคิดยอด) */
function normZone_(v) {
  const s = cleanText_(v);
  const m = s.match(/(?:fish|^f|^เขต|^zone)\s*(\d+)/i);
  if (m) return 'F' + Number(m[1]);
  if (/^tfm\b/i.test(s)) return 'อื่นๆ';
  return s;
}

/** F1..F5 ก่อน แล้วค่อยเขตอื่น / อื่นๆ ท้ายสุด */
function zoneCompare_(a, b) {
  const rank = function (z) { return /^F\d+$/.test(z) ? 0 : z === 'อื่นๆ' ? 2 : 1; };
  return rank(a) - rank(b) || a.localeCompare(b, 'th', { numeric: true });
}

/** Power BI แสดงค่าว่างเป็น "#" */
function normPic_(v) {
  const s = cleanText_(v);
  return s === '#' || s === '(Blank)' || s === '(ว่าง)' ? '(ไม่ระบุ PIC)' : s;
}

function isTotalRow_(r) {
  const first = r.map(cleanText_).find(function (x) { return x; }) || '';
  return /^(total|grand ?total|รวม|รวมทั้งหมด|ผลรวม)$/i.test(first);
}

/**
 * ตาราง 2 มิติ (มีหัวตาราง) → { rows, columns, header, mode }
 * mode 'daily' = มีคอลัมน์วันที่ (ยอดรายวัน) / 'mtd' = ไม่มีวันที่ (ยอดสะสมทั้งเดือนรายลูกค้า)
 */
function rowsFromTable_(table) {
  let headerIdx = -1;
  let map = null;
  for (let i = 0; i < Math.min(table.length, 15); i++) {
    const m = mapColumns_(table[i]);
    if (m.ton !== undefined && (m.date !== undefined || m.team !== undefined || m.sales !== undefined)) {
      headerIdx = i; map = m; break;
    }
  }
  if (headerIdx < 0) {
    const seen = (table[0] || []).filter(function (x) { return x !== ''; }).join(', ');
    throw new Error('ไม่พบคอลัมน์ยอด (ตัน) และเขต/เซลส์/วันที่ในไฟล์ (คอลัมน์ที่เจอ: ' + truncate_(seen, 200) + ')');
  }
  const mode = map.date !== undefined ? 'daily' : 'mtd';
  const header = table[headerIdx];
  const metrics = detectMetricColumns_(header);
  if (metrics) {
    if (metrics.ton !== undefined) map.ton = metrics.ton;
    if (metrics.amount !== undefined) map.amount = metrics.amount;
  }
  const tonHeader = normHeader_(header[map.ton]);
  const divisor = /kg|กก|กิโล/.test(tonHeader) ? 1000 : 1;
  const body = table.slice(headerIdx + 1);
  const order = mode === 'daily' ? detectDateOrder_(body.map(function (r) { return r[map.date]; })) : 'DMY';
  const col = function (r, k) { return map[k] !== undefined ? cleanText_(r[map[k]]) : ''; };
  const rows = [];
  body.forEach(function (r) {
    const ton = parseNumber_(r[map.ton]);
    if (isNaN(ton) || isTotalRow_(r)) return;
    const date = mode === 'daily' ? parseSheetDate_(r[map.date], order) : null;
    if (mode === 'daily' && !date) return;
    const row = {
      date: date,
      team: normZone_(col(r, 'team')),
      sales: normPic_(col(r, 'sales')),
      custId: col(r, 'custid'),
      customer: col(r, 'customer'),
      product: col(r, 'product'),
      ton: ton / divisor,
      amount: null,
    };
    if (mode === 'mtd' && !row.team && !row.sales && !row.customer) return; // แถวสรุป/หมายเหตุ
    if (row.team === OTHER_ZONE) return; // เอาเฉพาะ F1–F5
    if (/^(total|รวม)$/i.test(row.sales)) row.sales = ''; // ไฟล์รายเขต: PIC = Total
    const amount = map.amount !== undefined ? parseNumber_(r[map.amount]) : NaN;
    row.amount = isNaN(amount) ? null : amount;
    if (metrics) {
      EXTRA_FIELDS.forEach(function (f) {
        if (metrics[f] === undefined) return;
        const v = parseNumber_(r[metrics[f]]);
        if (!isNaN(v)) row[f] = v;
      });
    }
    rows.push(row);
  });
  return { rows: rows, columns: map, header: header, mode: mode, zoneLevel: !!metrics && map.customer === undefined };
}

/** วันที่ของข้อมูลจากชื่อไฟล์: "data_18.xlsx" → วันที่ 18, "sales 2026-11-18.csv" → 18/11/2026 */
/**
 * วันที่ของข้อมูล = วันที่ส่ง/อัปโหลดไฟล์ − FILE_DATE_LAG_DAYS (ค่าเริ่มต้น 1 = ยอดถึงเมื่อวาน)
 * ถ้าชื่อไฟล์มีวันที่เต็ม เช่น "sales 2026-11-22.xlsx" หรือ "ยอด 22-11-2569.xlsx" ใช้วันที่นั้น
 * เลขอื่นในชื่อไฟล์ เช่น "data (19).xlsx" เป็นเลขดาวน์โหลดซ้ำ — ไม่ใช้
 */
function asOfFromFileName_(name, ref) {
  const base = String(name).replace(/\.[^.]+$/, '');
  const lag = Math.max(0, Number(prop_('FILE_DATE_LAG_DAYS', '1')) || 0);
  let m = base.match(/(\d{4})[-_.](\d{1,2})[-_.](\d{1,2})(T\d)?/);
  if (m) {
    const d = parseSheetDate_(m[1] + '-' + m[2] + '-' + m[3], 'DMY');
    // "data - 2026-11-24T053547" = เวลาที่กด export (ยอดถึงเมื่อวาน) ไม่ใช่วันที่ของยอด
    if (d) return m[4] ? addDays_(d, -lag) : d;
  }
  m = base.match(/(\d{1,2})[-_.](\d{1,2})[-_.](\d{4}|\d{2}(?!\d))/);
  if (m) { const d = parseSheetDate_(m[1] + '/' + m[2] + '/' + m[3], 'DMY'); if (d) return d; }
  return addDays_(startOfDay_(ref), -lag);
}

/**
 * รันจากหน้า Apps Script ครั้งเดียว เพื่อกดอนุญาตสิทธิ์ Google Drive
 * (บอทใช้ Drive เก็บไฟล์ยอดที่ส่งเข้ากลุ่ม) — สร้าง/ผูกโฟลเดอร์ให้ด้วย
 */
function authorizeDrive() {
  const folder = importFolder_();
  console.log('✅ ใช้ Google Drive ได้แล้ว — โฟลเดอร์: ' + folder.getName() + ' (' + folder.getId() + ')');
}

/** โฟลเดอร์เก็บไฟล์ยอด — ยังไม่ได้ตั้ง IMPORT_FOLDER_ID ก็สร้างให้เอง */
function importFolder_() {
  const id = prop_('IMPORT_FOLDER_ID', '');
  if (id) return DriveApp.getFolderById(id);
  const folder = DriveApp.createFolder('Sales Bot - ไฟล์ยอด');
  setProp_('IMPORT_FOLDER_ID', folder.getId());
  return folder;
}

/**
 * เก็บยอดสะสม ณ วันที่ asOf — ทับเฉพาะไฟล์ชนิดเดียวกันของวันเดิม
 * (ไฟล์รายเขต กับ ไฟล์รายลูกค้า ของวันเดียวกันเก็บไว้ทั้งคู่)
 */
function replaceMtdSnapshot_(rows, asOf, zoneLevel) {
  let prev = null;
  withLock_(function () {
    const sh = sheet_(MTD_SHEET, MTD_HEADERS);
    const values = sh.getDataRange().getValues();
    // ไฟล์ล่าสุดก่อนหน้า (ชนิดเดียวกัน เดือนเดียวกัน) — ใช้เตือนถ้ายอดสะสมลดลง
    const sums = {};
    values.slice(1).forEach(function (r) {
      const d = parseSheetDate_(r[0], 'DMY');
      if (!d || d >= asOf || monthKey_(d) !== monthKey_(asOf) || !cleanText_(r[4]) !== !!zoneLevel) return;
      if (normZone_(r[1]) === OTHER_ZONE) return;
      const t = parseNumber_(r[5]);
      sums[d.getTime()] = (sums[d.getTime()] || 0) + (isNaN(t) ? 0 : t);
    });
    const last = Object.keys(sums).map(Number).sort(function (a, b) { return b - a; })[0];
    if (last) prev = { date: new Date(last), total: sums[last] };
    const width = MTD_HEADERS.length;
    const today = startOfDay_(now_());
    const pad = function (r) { const x = r.slice(0, width); while (x.length < width) x.push(''); return x; };
    const keep = values.slice(1).filter(function (r) {
      if (r[0] === '' || r[0] === null) return false;
      const d = parseSheetDate_(r[0], 'DMY');
      const rowZoneLevel = !cleanText_(r[4]);
      if (d && d >= today && d > asOf) return false; // ยอดลงวันที่วันนี้/อนาคต (นำเข้าวันที่ผิดเมื่อก่อน) — ลบทิ้ง
      return !d || d.getTime() !== asOf.getTime() || rowZoneLevel !== !!zoneLevel;
    }).map(pad);
    const out = [MTD_HEADERS].concat(keep, rows.map(function (r) {
      return [asOf, r.team, r.sales, r.custId, r.customer, r.ton, r.amount === null ? '' : r.amount]
        .concat(EXTRA_FIELDS.map(function (f) { return r[f] === undefined ? '' : r[f]; }));
    }));
    sh.clearContents();
    sh.getRange(1, 1, out.length, MTD_HEADERS.length).setValues(out);
  });
  return prev;
}

/** ย้ายยอดสะสมที่ลงวันที่ from ไปเป็นวันที่ to (แทนที่ยอดชนิดเดียวกันที่ to) — คืนจำนวนแถวที่ย้าย */
function moveMtdDate_(from, to) {
  let moved = 0;
  withLock_(function () {
    const sh = spreadsheet_().getSheetByName(MTD_SHEET);
    if (!sh) return;
    const values = sh.getDataRange().getValues();
    const width = MTD_HEADERS.length;
    const at = function (r, d) { const x = parseSheetDate_(r[0], 'DMY'); return !!x && x.getTime() === d.getTime(); };
    const rows = values.slice(1).filter(function (r) { return r[0] !== '' && r[0] !== null; });
    const levels = {};
    rows.forEach(function (r) { if (at(r, from)) levels[!cleanText_(r[4])] = true; });
    if (!Object.keys(levels).length) return;
    const out = rows.filter(function (r) { return !(at(r, to) && levels[!cleanText_(r[4])]); }).map(function (r) {
      const x = r.slice(0, width);
      while (x.length < width) x.push('');
      if (at(r, from)) { x[0] = to; moved++; }
      return x;
    });
    sh.clearContents();
    sh.getRange(1, 1, out.length + 1, width).setValues([MTD_HEADERS].concat(out));
  });
  return moved;
}

/** เขียนแถวใหม่ทับช่วงวันที่เดียวกันในแท็บ SalesData (นำเข้าซ้ำได้ไม่ซ้ำซ้อน) */
function replaceSalesRows_(rows) {
  if (!rows.length) return { count: 0 };
  let from = rows[0].date;
  let to = rows[0].date;
  rows.forEach(function (r) { if (r.date < from) from = r.date; if (r.date > to) to = r.date; });
  withLock_(function () {
    const sh = sheet_(SALES_SHEET, SALES_HEADERS);
    const values = sh.getDataRange().getValues();
    const keep = values.slice(1).filter(function (r) {
      if (r[0] === '' || r[0] === null) return false;
      const d = parseSheetDate_(r[0], 'DMY');
      return !d || d < from || d > to;
    });
    const out = [SALES_HEADERS].concat(keep, rows.map(function (r) {
      return [r.date, r.team, r.sales, r.customer, r.product, r.ton, r.amount === null ? '' : r.amount];
    }));
    sh.clearContents();
    sh.getRange(1, 1, out.length, SALES_HEADERS.length).setValues(out);
  });
  return { count: rows.length, from: from, to: to };
}

function importTable_(table, opts) {
  const parsed = rowsFromTable_(table);
  if (!parsed.rows.length) throw new Error('ไฟล์ไม่มีแถวยอดขายที่อ่านได้');
  let r;
  if (parsed.mode === 'mtd') {
    const asOf = (opts && opts.asOf) || addDays_(startOfDay_(now_()), -1);
    const prev = replaceMtdSnapshot_(parsed.rows, asOf, parsed.zoneLevel);
    r = { mode: 'mtd', count: parsed.rows.length, from: asOf, to: asOf, prev: prev,
      total: parsed.rows.filter(function (x) { return x.team !== OTHER_ZONE; }).reduce(function (a, x) { return a + x.ton; }, 0) };
  } else {
    r = replaceSalesRows_(parsed.rows);
    r.mode = 'daily';
  }
  const need = parsed.zoneLevel ? ['team'] : parsed.mode === 'mtd' ? ['team', 'sales', 'customer'] : ['team', 'sales', 'customer', 'product'];
  r.zoneLevel = parsed.zoneLevel;
  r.missing = need.filter(function (k) { return parsed.columns[k] === undefined; });
  r.hasAmount = parsed.columns.amount !== undefined;
  clearCustomerIndex_();
  return r;
}

const MISSING_LABEL = { team: 'ทีม', sales: 'เซลส์', customer: 'ลูกค้า', product: 'สินค้า' };

function formatImportResult_(r, fileName) {
  const missing = r.missing && r.missing.length
    ? '\n⚠️ ไฟล์ไม่มีคอลัมน์: ' + r.missing.map(function (k) { return MISSING_LABEL[k]; }).join(', ') : '';
  if (r.mode === 'mtd') {
    const d = r.from;
    return '✅ นำเข้าไฟล์ยอดแล้วค่ะ' +
      (fileName ? '\n📄 ' + fileName : '') +
      '\n📋 ' + (r.zoneLevel ? 'ไฟล์รายเขต' : 'ไฟล์รายลูกค้า') + ' · ' + fmtNum_(r.count, 0) + ' แถว · ' + fmtTon_(r.total) + ' ตัน' +
      '\n📆 ยอดสะสมถึง ' + fmtDateShortYear_(d) +
      (r.movedFrom ? '\n🔁 ย้ายยอดที่ลงวันที่ ' + fmtDate_(r.movedFrom) + ' (ทุกไฟล์ที่ส่งชุดเดียวกัน) มาเป็น ' + fmtDate_(d) + ' แล้ว' : '') +
      '\n→ ' + (r.zoneLevel ? 'ใช้เป็นยอดรวม + เป้าของแต่ละเขต' : 'ใช้ดูยอดลูกค้าและเซลส์ (ยอดรวมใช้ไฟล์รายเขต)') +
      missing + dropWarning_(r) +
      '\n\nวันที่ไม่ถูก? พิมพ์: อัปเดตยอด ' + d.getDate() + '/' + (d.getMonth() + 1);
  }
  return '✅ นำเข้ายอดขายแล้วค่ะ' + (fileName ? '\n📄 ' + fileName : '') +
    '\n📋 ' + fmtNum_(r.count, 0) + ' แถว · ' + fmtDate_(r.from) + (r.to - r.from ? ' – ' + fmtDate_(r.to) : '') + missing;
}

/**
 * ยอดสะสม (MTD) ต้องเพิ่มขึ้นทุกวัน — ถ้าลดลงมาก มักเป็นไฟล์ของเดือนใหม่ที่ถูกลงวันที่เป็นเดือนเก่า
 * (เช่น export วันที่ 1 ธ.ค. แต่ Power BI ขึ้นยอดเดือน ธ.ค. แล้ว)
 */
function dropWarning_(r) {
  if (!r.prev || !(r.prev.total > 0) || !(r.total < r.prev.total * 0.9)) return '';
  const d = r.from;
  const next = new Date(d.getFullYear(), d.getMonth() + 1, 1);
  return '\n\n⚠️ ยอดสะสมไฟล์นี้ ' + fmtTon_(r.total) + ' ตัน ต่ำกว่าไฟล์ ' + fmtDate_(r.prev.date) + ' (' + fmtTon_(r.prev.total) + ' ตัน)' +
    (d.getDate() >= 25
      ? '\nถ้าเป็นยอดของเดือนใหม่ (' + TH_MONTHS_SHORT[next.getMonth()] + ') พิมพ์: อัปเดตยอด 1/' + (next.getMonth() + 1)
      : '\nตรวจว่าส่งไฟล์ถูกไหมนะคะ');
}

/** อ่านไฟล์ใน Drive เป็นตาราง 2 มิติ: CSV, Google Sheet, Excel */
function readDriveTable_(file) {
  return readDriveTables_(file)[0];
}

/** ทุกชีตในไฟล์ (Excel หลายชีต เช่น Fish_Price_Record.xlsx ที่ข้อมูลอยู่ชีตที่ 2) */
function readDriveTables_(file) {
  const all = function (ss) { return ss.getSheets().map(function (sh) { return sh.getDataRange().getValues(); }); };
  const mime = file.getMimeType();
  const name = file.getName();
  if (mime === 'application/vnd.google-apps.spreadsheet') {
    return all(SpreadsheetApp.openById(file.getId()));
  }
  if (/\.csv$/i.test(name) || /csv|text\/plain/.test(mime)) {
    const text = file.getBlob().getDataAsString('UTF-8').replace(/^﻿/, '');
    return [Utilities.parseCsv(text)];
  }
  if (/\.xlsx?$/i.test(name) || /spreadsheetml|ms-excel/.test(mime)) {
    // แปลง Excel เป็น Google Sheet ชั่วคราว แล้วลบทิ้ง
    const res = UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files/' + file.getId() + '/copy', {
      method: 'post',
      contentType: 'application/json',
      headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() },
      payload: JSON.stringify({ name: '_import_tmp_' + name, mimeType: 'application/vnd.google-apps.spreadsheet' }),
      muteHttpExceptions: true,
    });
    if (res.getResponseCode() !== 200) throw new Error('แปลงไฟล์ Excel ไม่ได้: ' + res.getContentText());
    const tmpId = JSON.parse(res.getContentText()).id;
    try {
      return all(SpreadsheetApp.openById(tmpId));
    } finally {
      DriveApp.getFileById(tmpId).setTrashed(true);
    }
  }
  throw new Error('ไม่รองรับไฟล์ ' + name + ' (ใช้ .csv หรือ .xlsx)');
}

/** นำเข้าไฟล์ล่าสุดในโฟลเดอร์ IMPORT_FOLDER_ID (ข้ามถ้าไฟล์เดิมเคยนำเข้าแล้ว เว้นแต่ force) */
function importSalesFromDrive_(force, asOfOverride, skipIds) {
  const folderId = prop_('IMPORT_FOLDER_ID', '');
  if (!folderId) return { skipped: true, message: 'ยังไม่ได้ตั้ง IMPORT_FOLDER_ID (โฟลเดอร์ Google Drive ที่วางไฟล์จาก Power BI)' };
  const it = DriveApp.getFolderById(folderId).getFiles();
  let latest = null;
  while (it.hasNext()) {
    const f = it.next();
    if (/^_import_tmp_/.test(f.getName()) || f.getName().indexOf(BRAND_FILE_PREFIX) === 0) continue;
    if (skipIds && skipIds.indexOf(f.getId()) >= 0) continue;
    if (!latest || f.getLastUpdated() > latest.getLastUpdated()) latest = f;
  }
  if (!latest) return { skipped: true, message: 'ยังไม่มีไฟล์ในโฟลเดอร์นำเข้าค่ะ' };
  const key = latest.getId() + '@' + latest.getLastUpdated().getTime();
  if (!force && prop_('LAST_IMPORT_KEY', '') === key) {
    return { skipped: true, message: 'ไฟล์ล่าสุด (' + latest.getName() + ') นำเข้าไปแล้วค่ะ' };
  }
  // ไฟล์แบรนด์ที่วางในโฟลเดอร์ → เข้าโหมดแบรนด์ เติมคำนำหน้าชื่อไว้ แล้วไปหาไฟล์ยอดขายต่อ
  const tables = readDriveTables_(latest);
  const brand = findBrandTables_(tables);
  if (brand) {
    const msg = importBrandTables_(brand, latest.getName(), asOfFromFileName_(latest.getName(), latest.getLastUpdated()));
    latest.setName(BRAND_FILE_PREFIX + latest.getName());
    const next = importSalesFromDrive_(force, asOfOverride, (skipIds || []).concat(latest.getId()));
    return next.skipped ? { brand: true, message: msg } : Object.assign(next, { message: msg + '\n\n' + next.message });
  }
  return importDriveFile_(latest, asOfOverride, tables[0]);
}

const BRAND_FILE_PREFIX = '_แบรนด์_';

function importDriveFile_(file, asOfOverride, table) {
  const asOf = asOfOverride || asOfFromFileName_(file.getName(), file.getLastUpdated());
  // แก้วันที่ไฟล์ที่นำเข้าไปแล้ว ("อัปเดตยอด 1/12"): ย้ายยอดทุกไฟล์ที่ลงวันที่เดิมไปวันที่ใหม่ด้วย
  // (เช่น ไฟล์รายเขต + รายลูกค้าที่ export วันเดียวกัน) ไม่ให้ยอดผิดค้างอยู่ที่วันที่เดิม
  let movedFrom = null;
  let last = null;
  try { last = JSON.parse(prop_('LAST_IMPORT_INFO', 'null')); } catch (e) { /* ignore */ }
  // (ไฟล์ที่นำเข้าล่าสุดภายใน 3 วัน — ตามที่ข้อความยืนยันการนำเข้าบอกวันที่ไว้)
  if (asOfOverride && last && last.asOf !== asOf.getTime() && now_().getTime() - (last.at || 0) < 3 * 86400000) {
    if (moveMtdDate_(new Date(last.asOf), asOf)) movedFrom = new Date(last.asOf);
  }
  const r = importTable_(table || readDriveTable_(file), { asOf: asOf });
  setProp_('LAST_IMPORT_KEY', file.getId() + '@' + file.getLastUpdated().getTime());
  setProp_('LAST_IMPORT_INFO', JSON.stringify({ id: file.getId(), asOf: asOf.getTime(), at: now_().getTime() }));
  r.movedFrom = movedFrom;
  r.fileName = file.getName();
  r.message = formatImportResult_(r, file.getName());
  return r;
}

/**
 * ไฟล์ Excel/CSV ที่ส่งเข้ากลุ่ม LINE → เก็บลงโฟลเดอร์นำเข้า แล้วนำเข้าทันที
 * คืน null ถ้าไม่ใช่ไฟล์ยอดขาย (ลบไฟล์ทิ้ง บอทไม่ตอบ)
 */
function importLineFile_(messageId, fileName) {
  const blob = lineContent_(messageId).setName(fileName);
  const file = importFolder_().createFile(blob);
  // ไฟล์ราคาปลา (Fish_Price_Record.xlsx) → นำเข้าแท็บราคาปลา ไม่ใช่ยอดขาย
  let tables = null;
  try { tables = readDriveTables_(file); } catch (e) { tables = null; }
  const price = tables && findPriceTable_(tables);
  if (price) {
    const msg = importPriceTable_(price, now_());
    file.setTrashed(true); // ไม่ให้ตัวนำเข้ายอดขายรายชั่วโมงหยิบไปอ่านเป็นไฟล์ยอด
    return msg ? { price: true, message: msg } : null;
  }
  // ไฟล์จับคู่สินค้า / ยอดรายสินค้า → โหมดแบรนด์ (Brands.gs) ไม่ปนกับยอดขาย
  const brand = tables && findBrandTables_(tables);
  if (brand) {
    const msg = importBrandTables_(brand, fileName, asOfFromFileName_(fileName, now_()));
    file.setTrashed(true);
    return { brand: true, message: msg };
  }
  try {
    return importDriveFile_(file, null, tables && tables[0]);
  } catch (e) {
    if (/ไม่พบคอลัมน์|ไม่มีแถวยอดขาย/.test(String(e && e.message))) {
      file.setTrashed(true);
      return null;
    }
    throw e;
  }
}

/** Trigger: ทุกชั่วโมง — มีไฟล์ใหม่ก็นำเข้า */
function importSalesHourly() {
  importSalesQuietly_(true);
}

/** report: true = มีไฟล์ใหม่แล้วส่งรายงานเข้ากลุ่ม (สรุปเช้าใช้ false เพราะมียอดอยู่แล้ว) */
function importSalesQuietly_(report) {
  try {
    const r = importSalesFromDrive_(false);
    if (!r.skipped) {
      console.log(r.message);
      if (report && !r.brand) autoReportSales_();
    }
  } catch (e) {
    console.error('นำเข้ายอดไม่สำเร็จ: ' + (e && e.message || e));
  }
}

/** มีไฟล์ยอดใหม่เข้ามา → ส่งรายงาน (+ บทวิเคราะห์ AI ถ้ามีคีย์) เข้ากลุ่มเอง */
function autoReportSales_() {
  if (!flag_('AUTO_REPORT', false) || !morningTargets_().length) return;
  const snap = getSalesSnapshot_();
  if (snap.source !== 'sheet') return;
  const messages = salesMessages_(snap, null);
  const ai = aiSalesComment_(snap);
  if (ai) messages.push(ai);
  pushToGroups_(messages, now_(), false);
}

/** สร้างแท็บ SalesData / Targets (รันจาก editor ได้) */
function setupSalesSheets() {
  sheet_(SALES_SHEET, SALES_HEADERS);
  sheet_(MTD_SHEET, MTD_HEADERS);
  const t = sheet_(TARGET_SHEET, TARGET_HEADERS);
  // แท็บเก่าที่ยังไม่มีคอลัมน์เป้าบาท
  const head = t.getDataRange().getValues()[0] || [];
  if (head.length < TARGET_HEADERS.length || head[4] === '' || head[4] === undefined) {
    t.getRange(1, 5).setValue(TARGET_HEADERS[4]);
  }
}

// ---------------------------------------------------------------- อ่าน + คำนวณ

/**
 * ยอดสะสม (MTD) หลายวัน → แถวรายวัน = ยอดสะสมวันนี้ − ยอดสะสมไฟล์ก่อนหน้า (เดือนเดียวกัน)
 * ไฟล์แรกของเดือนจะเป็นยอดก้อนเดียว (ยังคำนวณยอดรายวันไม่ได้)
 */
/**
 * ยอดสะสม (หลายวัน) → ยอดรายวัน แยก 2 ชุด
 *  • ชุดเขต (team อย่างเดียว): ใช้คิดยอดรวม/รายเขต — วันไหนมีไฟล์รายเขตใช้ไฟล์นั้น (ครบทุกโรงงาน)
 *    ไม่มีก็รวมจากไฟล์รายลูกค้า
 *  • ชุดลูกค้า (detailOnly): ใช้ดูยอดรายลูกค้า/เซลส์ จากไฟล์รายลูกค้าเท่านั้น ไม่นับซ้ำในยอดรวม
 */
function mtdToDailyRows_(snaps, now) {
  const today = startOfDay_(now);
  const zoneBy = {};
  const detBy = {};
  snaps.forEach(function (r) {
    if (r.date > today) return;
    const t = r.date.getTime();
    if (r.customer) (detBy[t] = detBy[t] || []).push(r);
    else (zoneBy[t] = zoneBy[t] || []).push(r);
  });
  const dates = uniq_(Object.keys(zoneBy).concat(Object.keys(detBy))).map(Number).sort(function (a, b) { return a - b; });
  const hasAmt = function (rows) { return rows.some(function (r) { return !isNaN(r.amount); }); };
  const sumRows = function (rows, keyFn, zoneOnly) {
    const m = {};
    rows.forEach(function (r) {
      const k = keyFn(r);
      const c = m[k] || (m[k] = { team: r.team, sales: zoneOnly ? '' : r.sales || '', customer: zoneOnly ? '' : r.customer || '', ton: 0, amount: 0 });
      c.ton += r.ton;
      c.amount += isNaN(r.amount) ? 0 : r.amount;
    });
    return m;
  };
  const out = [];
  const firstOfMonth = {};
  // series: [{ t, map, hasAmt }] ตามวันที่ → ผลต่างจากวันก่อนหน้าในเดือนเดียวกัน
  const emit = function (series, extra) {
    let prev = null;
    let prevHasAmt = false;
    let prevMonth = '';
    // มูลค่าสะสมจากไฟล์ล่าสุดที่มีคอลัมน์บาท — วันที่มีแต่ไฟล์รายลูกค้า (ไม่มีบาท) ต้องไม่ทำให้มูลค่าถูกนับซ้ำ
    let lastAmt = {};
    series.forEach(function (x) {
      const d = new Date(x.t);
      const mk = monthKey_(d);
      if (mk !== prevMonth) { prev = null; lastAmt = {}; prevMonth = mk; }
      const firstOk = !prev && isFirstWorkingDay_(d);
      const cur = x.map;
      const extraKeys = (prev ? Object.keys(prev) : []).concat(x.hasAmt ? Object.keys(lastAmt) : []);
      const keys = uniq_(Object.keys(cur).concat(extraKeys.filter(function (k) { return !(k in cur); })));
      keys.forEach(function (k) {
        const base = (prev && prev[k]) || lastAmt[k];
        const c = cur[k] || { team: base.team, sales: base.sales, customer: base.customer, ton: 0, amount: 0 };
        const p = prev && prev[k] ? prev[k] : { ton: 0, amount: 0 };
        const dt = c.ton - p.ton;
        const da = x.hasAmt ? c.amount - (lastAmt[k] ? lastAmt[k].amount : 0) : NaN;
        if (Math.abs(dt) < 1e-9 && !(Math.abs(da) > 1e-9)) return;
        // ไฟล์ก่อนหน้าไม่มีคอลัมน์มูลค่า: มูลค่าของวันนี้เป็นยอดสะสมก้อนเดียว ไม่ใช่ยอดรายวัน
        out.push(Object.assign({ date: d, team: c.team, sales: c.sales, customer: c.customer, product: '', ton: dt, amount: da,
          amtLump: !!(prev && x.hasAmt && !prevHasAmt), firstSnap: !prev && !firstOk }, extra));
      });
      prev = cur;
      prevHasAmt = x.hasAmt;
      if (x.hasAmt) lastAmt = cur;
    });
  };
  const zoneSeries = dates.map(function (t) {
    const rows = zoneBy[t] || detBy[t];
    const mk = monthKey_(new Date(t));
    if (!(mk in firstOfMonth)) firstOfMonth[mk] = t;
    return { t: t, hasAmt: hasAmt(rows), map: sumRows(rows, function (r) { return r.team; }, true) };
  });
  emit(zoneSeries, {});
  const detDates = dates.filter(function (t) { return detBy[t]; });
  emit(detDates.map(function (t) {
    return { t: t, hasAmt: hasAmt(detBy[t]),
      map: sumRows(detBy[t], function (r) { return [r.team, r.sales, r.custId || r.customer].join('|'); }) };
  }), { detailOnly: true });

  const last = dates.length ? dates[dates.length - 1] : null;
  const lastDetailed = detDates.length ? detDates[detDates.length - 1] : null;
  // เป้า/ปีก่อน: จากไฟล์รายเขตล่าสุดของเดือน
  const zoneDates = dates.filter(function (t) { return zoneBy[t]; });
  const infoDate = zoneDates.length && last && monthKey_(new Date(zoneDates[zoneDates.length - 1])) === monthKey_(new Date(last))
    ? zoneDates[zoneDates.length - 1] : null;
  const since = dates.length > 1 && monthKey_(new Date(dates[dates.length - 2])) === monthKey_(new Date(last)) ? dates[dates.length - 2] : null;
  out.meta = { asOf: last ? new Date(last) : null, firstOfMonth: firstOfMonth,
    hasAmount: snaps.some(function (r) { return !isNaN(r.amount); }),
    zoneInfo: infoDate ? zoneInfoOf_(zoneBy[infoDate]) : {},
    since: since ? new Date(since) : null,
    detailAsOf: lastDetailed && lastDetailed !== last ? new Date(lastDetailed) : null };
  return out;
}

/** เป้า / Challenge / ปีก่อน รายเขต จากไฟล์ล่าสุด */
function zoneInfoOf_(rows) {
  const info = {};
  rows.forEach(function (r) {
    EXTRA_FIELDS.forEach(function (f) {
      if (typeof r[f] !== 'number' || isNaN(r[f])) return;
      const z = info[r.team] || (info[r.team] = {});
      z[f] = (z[f] || 0) + r[f];
    });
  });
  return info;
}

/** until = ตัดข้อมูลถึงวันนั้น (ไม่ใส่ = ถึงวันนี้) */
function readSalesRows_(until) {
  const snaps = readMtdSnaps_();
  if (snaps.length) return mtdToDailyRows_(snaps, until || now_());
  return readDailySalesRows_();
}

/** ยอดสะสมทุกไฟล์ที่นำเข้า (แท็บ SalesMTD — เก็บทุกวันทุกเดือน ใช้ดูย้อนหลัง) เฉพาะเขตปลา */
function readMtdSnaps_() {
  const mtd = spreadsheet_().getSheetByName(MTD_SHEET);
  if (!mtd) return [];
  const snaps = [];
  mtd.getDataRange().getValues().slice(1).forEach(function (v) {
    const date = parseSheetDate_(v[0], 'DMY');
    const ton = parseNumber_(v[5]);
    if (!date || isNaN(ton)) return;
    const row = { date: date, team: normZone_(v[1]), sales: cleanText_(v[2]), custId: cleanText_(v[3]),
      customer: cleanText_(v[4]), ton: ton, amount: parseNumber_(v[6]) };
    EXTRA_FIELDS.forEach(function (f, i) { row[f] = parseNumber_(v[7 + i]); });
    if (row.team !== OTHER_ZONE) snaps.push(row);
  });
  return snaps;
}

/** แท็บ SalesData แบบเดิม (ยอดรายวัน วางเอง/ไฟล์รายวัน) */
function readDailySalesRows_() {
  const ss = spreadsheet_();
  const sh = ss.getSheetByName(SALES_SHEET);
  if (!sh) return [];
  const values = sh.getDataRange().getValues();
  const out = [];
  for (let i = 1; i < values.length; i++) {
    const v = values[i];
    const date = parseSheetDate_(v[0], 'DMY');
    const ton = parseNumber_(v[5]);
    if (!date || isNaN(ton)) continue;
    out.push({ date: date, team: cleanText_(v[1]), sales: cleanText_(v[2]), customer: cleanText_(v[3]),
      product: cleanText_(v[4]), ton: ton, amount: parseNumber_(v[6]) });
  }
  return out;
}

function monthKey_(d) {
  return d.getFullYear() + '-' + pad2_(d.getMonth() + 1);
}

function normMonthKey_(v) {
  if (v && typeof v.getTime === 'function') return monthKey_(v);
  const s = cleanText_(v);
  let m = s.match(/^(\d{4})[\/\-.](\d{1,2})/);
  if (m) return m[1] + '-' + pad2_(Number(m[2]));
  m = s.match(/^(\d{1,2})[\/\-.](\d{4})$/);
  if (m) {
    let y = Number(m[2]);
    if (y > 2400) y -= 543;
    return y + '-' + pad2_(Number(m[1]));
  }
  return s;
}

/**
 * { team: {ทีม: {ton, amt}}, sales: {เซลส์: {ton, amt}}, salesTeam: {เซลส์: ทีม} } ของเดือนนั้น
 * values = ค่าทั้งแท็บ Targets ที่อ่านไว้แล้ว (ดูหลายเดือนไม่ต้องอ่านชีทซ้ำ)
 */
function readTargets_(mKey, values) {
  const out = { team: {}, sales: {}, salesTeam: {} };
  let all = values;
  if (!all) {
    const sh = spreadsheet_().getSheetByName(TARGET_SHEET);
    if (!sh) return out;
    all = sh.getDataRange().getValues();
  }
  all.slice(1).forEach(function (v) {
    if (normMonthKey_(v[0]) !== mKey) return;
    const ton = parseNumber_(v[3]);
    let amt = parseNumber_(v[4]);
    if (!isNaN(amt) && Math.abs(amt) < 1e5) amt *= 1e6; // กรอกเป็นล้านบาท เช่น 10.5
    if (isNaN(ton) && isNaN(amt)) return;
    const team = normZone_(v[1]);
    const sales = cleanText_(v[2]);
    const bucket = sales ? out.sales : out.team;
    const key = sales || team;
    if (!key) return;
    const cur = bucket[key] || (bucket[key] = { ton: 0, amt: 0 });
    if (!isNaN(ton)) cur.ton += ton;
    if (!isNaN(amt)) cur.amt += amt;
    if (sales && team) out.salesTeam[sales] = team;
  });
  return out;
}

function parseHolidays_(year) {
  return String(prop_('HOLIDAYS', '')).split(',').map(function (s) {
    const m = s.trim().match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?$/);
    if (!m) return null;
    let y = m[3] ? Number(m[3]) : year;
    if (y < 100) y += y >= 50 ? 2500 : 2000; // 69 → 2569 (พ.ศ.), 26 → 2026
    if (y > 2400) y -= 543;
    return new Date(y, Number(m[2]) - 1, Number(m[1])).getTime();
  }).filter(Boolean);
}

/** "5/12/2026" — ปี ค.ศ. ชัดเจน (ไม่ใส่ปี = ปีที่ใกล้ที่สุดข้างหน้า นับย้อนได้ 1 เดือน) */
function holidayDate_(token, now) {
  const m = String(token).trim().match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?$/);
  if (!m) return null;
  const day = Number(m[1]);
  const mon = Number(m[2]);
  let y;
  if (m[3]) {
    y = Number(m[3]);
    if (y < 100) y += y >= 50 ? 2500 : 2000;
    if (y > 2400) y -= 543;
  } else {
    y = now.getFullYear();
    if (new Date(y, mon - 1, day) < addDays_(startOfDay_(now), -31)) y++;
  }
  const d = new Date(y, mon - 1, day);
  return d.getMonth() === mon - 1 && d.getDate() === day ? d : null;
}

/** รายการใน HOLIDAYS: [{ text, d: วัน, m: เดือน, y: ปี ค.ศ. หรือ null (ทุกปี) }] */
function holidayEntries_() {
  return String(prop_('HOLIDAYS', '')).split(',').map(function (s) {
    const t = s.trim();
    const m = t.match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?$/);
    if (!m) return null;
    let y = m[3] ? Number(m[3]) : null;
    if (y !== null && y < 100) y += y >= 50 ? 2500 : 2000;
    if (y !== null && y > 2400) y -= 543;
    return { text: t, d: Number(m[1]), m: Number(m[2]), y: y };
  }).filter(Boolean);
}

/** วันทำงาน + วันหยุดของเดือนนี้และเดือนหน้า */
function holidaysText_(now) {
  const out = ['📅 วันทำงาน (นับ ' + workDaysLabel_() + ' ไม่นับวันหยุด)'];
  [0, 1].forEach(function (k) {
    const first = new Date(now.getFullYear(), now.getMonth() + k, 1);
    const last = new Date(first.getFullYear(), first.getMonth() + 1, 0);
    const wd = workingDays_(last);
    const hol = parseHolidays_(first.getFullYear()).map(function (t) { return new Date(t); })
      .filter(function (d) { return d.getMonth() === first.getMonth() && d.getFullYear() === first.getFullYear(); })
      .sort(function (a, b) { return a - b; });
    out.push('');
    out.push('🗓️ ' + TH_MONTHS_SHORT[first.getMonth()] + ' ' + String(first.getFullYear() + 543).slice(-2) + ': ทำงาน ' + wd.total + ' วัน');
    out.push(hol.length ? 'วันหยุด: ' + hol.map(function (d) { return fmtDate_(d); }).join(', ') : 'วันหยุด: - (ยังไม่ได้ใส่)');
  });
  out.push('');
  out.push('➕ เพิ่ม: วันหยุด 5/12 10/12 31/12');
  out.push('➖ ลบ: ลบวันหยุด 10/12');
  return out.join('\n');
}

function workDaysLabel_() {
  const days = String(prop_('WORK_DAYS', CONFIG.WORK_DAYS));
  const names = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'];
  if (days === '1,2,3,4,5,6') return 'จ.–ส.';
  if (days === '1,2,3,4,5') return 'จ.–ศ.';
  return days.split(',').map(function (d) { return names[Number(d)] || ''; }).filter(Boolean).join(' ');
}

/** "วันหยุด 5/12 10/12" → เพิ่ม · "ลบวันหยุด 10/12" → ลบ */
function editHolidays_(argText, now, remove) {
  const tokens = String(argText || '').split(/[\s,]+/).filter(Boolean);
  const dates = tokens.map(function (t) { return holidayDate_(t, now); });
  if (!tokens.length || dates.some(function (d) { return !d; })) {
    return 'พิมพ์วันที่แบบ วัน/เดือน เช่น ' + (remove ? 'ลบวันหยุด 10/12' : 'วันหยุด 5/12 10/12 31/12') + ' ค่ะ';
  }
  const entries = holidayEntries_();
  const same = function (e, d) { return e.d === d.getDate() && e.m === d.getMonth() + 1 && (e.y === null || e.y === d.getFullYear()); };
  let kept = entries;
  const changed = [];
  dates.forEach(function (d) {
    const hit = kept.some(function (e) { return same(e, d); });
    if (remove && hit) { kept = kept.filter(function (e) { return !same(e, d); }); changed.push(d); }
    if (!remove && !hit) { kept = kept.concat([{ text: d.getDate() + '/' + (d.getMonth() + 1) + '/' + d.getFullYear() }]); changed.push(d); }
  });
  setProp_('HOLIDAYS', kept.map(function (e) { return e.text; }).join(','));
  const what = changed.length
    ? (remove ? '➖ ลบวันหยุด ' : '➕ เพิ่มวันหยุด ') + changed.map(function (d) { return fmtDate_(d); }).join(', ') + ' แล้วค่ะ'
    : (remove ? 'ไม่มีวันนั้นในรายการวันหยุดค่ะ' : 'มีวันหยุดนี้อยู่แล้วค่ะ');
  return what + '\n\n' + holidaysText_(now);
}

/** วันทำงานทั้งเดือน และที่ผ่านไปถึง asOf (นับรวม asOf) */
function workingDays_(asOf) {
  const days = String(prop_('WORK_DAYS', CONFIG.WORK_DAYS)).split(',').map(Number);
  const holidays = parseHolidays_(asOf.getFullYear());
  const first = new Date(asOf.getFullYear(), asOf.getMonth(), 1);
  let total = 0;
  let passed = 0;
  for (let d = first; d.getMonth() === asOf.getMonth(); d = addDays_(d, 1)) {
    if (days.indexOf(d.getDay()) < 0 || holidays.indexOf(d.getTime()) >= 0) continue;
    total++;
    if (d <= asOf) passed++;
  }
  return { total: total, passed: Math.max(passed, 1) };
}

/** วันทำงานแรกของเดือน (หรือก่อนนั้น) — ไฟล์แรกของเดือนที่ลงวันนี้ = ยอดของวันนั้นทั้งหมด */
function isFirstWorkingDay_(d) {
  const days = String(prop_('WORK_DAYS', CONFIG.WORK_DAYS)).split(',').map(Number);
  const holidays = parseHolidays_(d.getFullYear());
  let n = 0;
  for (let x = new Date(d.getFullYear(), d.getMonth(), 1); x <= d; x = addDays_(x, 1)) {
    if (days.indexOf(x.getDay()) >= 0 && holidays.indexOf(x.getTime()) < 0) n++;
  }
  return n <= 1;
}

function sumBy_(rows, key, field) {
  const f = field || 'ton';
  const m = {};
  rows.forEach(function (r) {
    const k = r[key] || '(ไม่ระบุ)';
    const v = r[f];
    m[k] = (m[k] || 0) + (typeof v === 'number' && !isNaN(v) ? v : 0);
  });
  return m;
}

function sortedEntries_(m, amtMap) {
  return Object.keys(m).map(function (k) { return { name: k, ton: m[k], amt: amtMap ? amtMap[k] || 0 : null }; })
    .sort(function (a, b) { return b.ton - a.ton; });
}

function pctOrNull_(a, b) {
  return b ? (a / b) * 100 : null;
}

function sumField_(rows, f) {
  return rows.reduce(function (a, r) { return a + (typeof r[f] === 'number' && !isNaN(r[f]) ? r[f] : 0); }, 0);
}

/** Challenge และยอดปีก่อน (ถ้าไฟล์มี) */
function addZoneExtras_(m, zi) {
  if (!zi) return m;
  m.challengeTon = zi.challengeTon || null;
  m.challengeAmt = zi.challengeAmt || null;
  m.lastTon = zi.lastTon || null;
  m.lastAmt = zi.lastAmt || null;
  m.challengePct = pctOrNull_(m.forecastTon, m.challengeTon);
  m.challengePctAmt = pctOrNull_(m.forecastAmt, m.challengeAmt);
  return m;
}

/** ตัวเลขชุดเดียวกันสำหรับ รวม / เขต / เซลส์ */
function salesMetrics_(name, actualTon, actualAmt, budgetTon, budgetAmt, wd) {
  const remain = wd.total - wd.passed;
  const m = {
    name: name,
    actualTon: actualTon,
    budgetTon: budgetTon || null,
    achievement: pctOrNull_(actualTon, budgetTon),
    currentSpeed: actualTon / wd.passed,
    forecastTon: actualTon / wd.passed * wd.total,
    actualAmt: actualAmt,
    budgetAmt: budgetAmt || null,
    achievementAmt: pctOrNull_(actualAmt, budgetAmt),
    speedAmt: actualAmt / wd.passed,
    forecastAmt: actualAmt / wd.passed * wd.total,
  };
  m.forecastPct = pctOrNull_(m.forecastTon, budgetTon);
  m.forecastPctAmt = pctOrNull_(m.forecastAmt, budgetAmt);
  m.gapTon = budgetTon ? m.forecastTon - budgetTon : undefined;
  m.requiredSpeed = budgetTon ? (remain > 0 ? Math.max(0, (budgetTon - actualTon) / remain) : 0) : undefined;
  m.requiredAmt = budgetAmt ? (remain > 0 ? Math.max(0, (budgetAmt - actualAmt) / remain) : 0) : undefined;
  return m;
}

/** สร้าง snapshot (รวม + รายเขต + รายเซลส์) จากแถวยอดขาย */
function buildSalesSnapshot_(rows, now, targetsFn) {
  const today = startOfDay_(now);
  const meta = rows.meta || {};
  const usable = rows.filter(function (r) { return r.date <= today; });
  if (!usable.length && !meta.asOf) return null;
  const asOf = meta.asOf || usable.reduce(function (m, r) { return r.date > m ? r.date : m; }, usable[0].date);
  const mKey = monthKey_(asOf);
  const monthRows = usable.filter(function (r) { return monthKey_(r.date) === mKey; });
  // ยอดรวม/รายเขต ไม่นับแถวรายลูกค้าที่แยกเก็บไว้ (detailOnly) ซ้ำ
  const zoneRows = monthRows.filter(function (r) { return !r.detailOnly; });
  const lastAll = monthRows.filter(function (r) { return r.date.getTime() === asOf.getTime(); });
  const lastRows = lastAll.filter(function (r) { return !r.detailOnly; });
  const targets = (targetsFn || readTargets_)(mKey);
  // เป้าจากไฟล์รายเขต (Budget) ใช้เมื่อแท็บ Targets ไม่ได้กรอกเขตนั้น
  const zoneInfo = meta.zoneInfo || {};
  Object.keys(zoneInfo).forEach(function (z) {
    const zi = zoneInfo[z];
    if (!targets.team[z] && (zi.budgetTon || zi.budgetAmt)) targets.team[z] = { ton: zi.budgetTon || 0, amt: zi.budgetAmt || 0 };
  });
  const wd = workingDays_(asOf);
  const detailAsOf = meta.detailAsOf && monthKey_(meta.detailAsOf) === mKey ? meta.detailAsOf : null;
  const wdDetail = detailAsOf ? workingDays_(detailAsOf) : wd;
  const hasAmount = meta.hasAmount !== undefined ? meta.hasAmount
    : monthRows.some(function (r) { return typeof r.amount === 'number' && !isNaN(r.amount); });
  const tgt = function (o, k, f) { return o[k] && o[k][f] ? o[k][f] : null; };

  // ทีมของเซลส์: จากข้อมูลยอด ไม่มีก็จากแท็บ Targets
  const salesTeam = {};
  monthRows.forEach(function (r) { if (r.sales && r.team) salesTeam[r.sales] = r.team; });
  Object.keys(targets.salesTeam).forEach(function (s) { if (!salesTeam[s]) salesTeam[s] = targets.salesTeam[s]; });

  const salesRows = monthRows.filter(function (r) { return r.sales; });
  const bySales = sumBy_(salesRows, 'sales');
  const bySalesAmt = sumBy_(salesRows, 'sales', 'amount');
  Object.keys(targets.sales).forEach(function (s) { if (!(s in bySales)) { bySales[s] = 0; bySalesAmt[s] = 0; } });
  const salesList = sortedEntries_(bySales).map(function (e) {
    const m = salesMetrics_(e.name, e.ton, bySalesAmt[e.name] || 0,
      tgt(targets.sales, e.name, 'ton'), tgt(targets.sales, e.name, 'amt'), wdDetail);
    m.team = salesTeam[e.name] || '';
    return m;
  });

  const teamRows = zoneRows.filter(function (r) { return r.team; });
  const byTeam = sumBy_(teamRows, 'team');
  const byTeamAmt = sumBy_(teamRows, 'team', 'amount');
  Object.keys(targets.team).forEach(function (t) { if (!(t in byTeam)) { byTeam[t] = 0; byTeamAmt[t] = 0; } });
  const teamTarget = function (t, f) {
    const direct = tgt(targets.team, t, f);
    if (direct) return direct;
    const key = f === 'ton' ? 'budgetTon' : 'budgetAmt';
    return salesList.filter(function (s) { return s.team === t; })
      .reduce(function (a, s) { return a + (s[key] || 0); }, 0) || null;
  };
  const teams = Object.keys(byTeam)
    .sort(zoneCompare_)
    .map(function (t) {
      const m = salesMetrics_(t, byTeam[t], byTeamAmt[t] || 0, teamTarget(t, 'ton'), teamTarget(t, 'amt'), wd);
      return addZoneExtras_(m, zoneInfo[t]);
    });

  const sumTarget = function (list, key) { return list.reduce(function (a, x) { return a + (x[key] || 0); }, 0); };
  const budgetTon = sumTarget(teams, 'budgetTon') || sumTarget(salesList, 'budgetTon') || null;
  const budgetAmt = sumTarget(teams, 'budgetAmt') || sumTarget(salesList, 'budgetAmt') || null;
  const total = addZoneExtras_(
    salesMetrics_('รวมทุกเขต', sumField_(zoneRows, 'ton'), sumField_(zoneRows, 'amount'), budgetTon, budgetAmt, wd),
    Object.keys(zoneInfo).reduce(function (acc, z) {
      EXTRA_FIELDS.forEach(function (f) { if (zoneInfo[z][f]) acc[f] = (acc[f] || 0) + zoneInfo[z][f]; });
      return acc;
    }, {}));

  const lastTeamRows = lastRows.filter(function (r) { return r.team; });
  // ไฟล์รายลูกค้าไฟล์แรกของเดือน = ยอดสะสมทั้งก้อน ไม่ใช่ยอดของวันนั้น → ไม่นับเป็นยอดวันล่าสุด
  const lastDetail = lastAll.filter(function (r) { return !r.firstSnap; });
  const lastSalesRows = lastDetail.filter(function (r) { return r.sales; });
  const lastCustRows = lastDetail.filter(function (r) { return r.customer; });
  return {
    source: 'sheet',
    hasAmount: hasAmount,
    // ไฟล์ล่าสุดเป็นรายเขต: ข้อมูลลูกค้า/เซลส์ล่าสุดมาจากไฟล์รายลูกค้าวันที่นี้
    detailAsOf: detailAsOf,
    detailWd: wdDetail,
    date: pad2_(asOf.getDate()) + '/' + pad2_(asOf.getMonth() + 1) + '/' + asOf.getFullYear(),
    asOf: asOf,
    monthKey: mKey,
    workingDaysPassed: wd.passed,
    workingDaysTotal: wd.total,
    // ข้อมูลครบทุกวันทำงานของเดือน = ยอดปิดเดือนจริง (ไม่ใช่คาดการณ์)
    closed: wd.total > 0 && wd.passed >= wd.total,
    detailClosed: wdDetail.total > 0 && wdDetail.passed >= wdDetail.total,
    total: total,
    teams: teams,
    salesList: salesList,
    monthRows: monthRows,
    lastDay: {
      date: asOf,
      // ไฟล์ยอดสะสมไฟล์แรกของเดือน: ยังไม่มีไฟล์ก่อนหน้าให้หักลบ
      unavailable: !!(meta.firstOfMonth && meta.firstOfMonth[mKey] === asOf.getTime()) && !isFirstWorkingDay_(asOf),
      firstSnapshot: meta.firstOfMonth && meta.firstOfMonth[mKey] && !isFirstWorkingDay_(new Date(meta.firstOfMonth[mKey]))
        ? meta.firstOfMonth[mKey] : null,
      since: meta.since && monthKey_(meta.since) === mKey ? meta.since : null,
      amtUnknown: lastRows.some(function (r) { return r.amtLump || typeof r.amount !== 'number' || isNaN(r.amount); }),
      total: sumField_(lastRows, 'ton'),
      totalAmt: sumField_(lastRows, 'amount'),
      byTeam: sortedEntries_(sumBy_(lastTeamRows, 'team'), sumBy_(lastTeamRows, 'team', 'amount')),
      bySales: sortedEntries_(sumBy_(lastSalesRows, 'sales'), sumBy_(lastSalesRows, 'sales', 'amount')),
      byCustomer: sortedEntries_(sumBy_(lastCustRows, 'customer'), sumBy_(lastCustRows, 'customer', 'amount')),
    },
  };
}

// ---------------------------------------------------------------- ข้อความ

function timeGonePct_(snap) {
  return snap.workingDaysTotal ? (snap.workingDaysPassed / snap.workingDaysTotal) * 100 : null;
}

function paceIcon_(achievement, timeGone) {
  if (achievement === null || achievement === undefined || timeGone === null) return '';
  if (achievement >= timeGone) return ' 🟢';
  if (achievement >= timeGone - 10) return ' 🟡';
  return ' 🔴';
}

/** 45,600,000 → "45.60 ล้านบาท" (มูลค่าแสดงเป็นล้านบาทเสมอ) */
function fmtMoney_(n) {
  if (n === null || n === undefined || isNaN(n)) return '-';
  return fmtNum_(n / 1e6, 2) + ' ล้านบาท';
}



function pctText_(p) {
  return p === null || p === undefined ? '' : ' (' + fmtNum_(p, 1) + '%)';
}


/** "อา. 22 พ.ย. 69" */
function fmtDateShortYear_(d) {
  return fmtDate_(d) + ' ' + String(d.getFullYear() + 543).slice(-2);
}





/**
 * รายงานยอดจากไฟล์ — การ์ด (Flex)
 *  ไม่ระบุเขต: [ภาพรวมทุกเขต, ตารางรายเขต F1–F5]   ระบุเขต: [รายละเอียดเขตนั้น]
 *  opt.greeting = วันที่ (ข้อความเช้า)
 */
function salesSheetMessages_(snap, team, opt) {
  if (team) return [zoneDetailCard_(snap, team)];
  return [overviewCard_(snap, opt), zonesCard_(snap)];
}

/** รวมเป็นข้อความเดียว (ใช้ในที่ที่ต้องการ string) */
function formatSalesSheet_(snap, team) {
  return salesSheetMessages_(snap, team).map(function (m) { return m.type === 'flex' ? flexToText_(m.contents) : m.text || m; }).join('\n\n');
}

function tonVsTarget_(actual, budget, achievement) {
  return fmtNum_(actual) + (budget ? ' / ' + fmtNum_(budget) + ' ตัน (' + fmtNum_(achievement, 1) + '%)' : ' ตัน');
}


function formatSalesRank_(snap) {
  return rankCards_(snap);
}

/** "วันล่าสุด" หรือ "19–24 พ.ย." เมื่อไฟล์ก่อนหน้าห่างเกิน 1 วัน */
function lastDayLabel_(ld) {
  if (ld.since && dayDiff_(ld.date, ld.since) > 1) {
    return 'ยอด ' + addDays_(ld.since, 1).getDate() + '–' + fmtDate_(ld.date).replace(/^\S+ /, '');
  }
  return 'วันล่าสุด';
}


function formatLastDay_(snap) {
  return lastDayCard_(snap);
}

function formatTopBy_(snap, key, title, n) {
  return topCard_(snap, key, n);
}

// ---------------------------------------------------------------- ลูกค้า

const CUSTOMER_INDEX_KEY = 'cust_index_v1';
const SALES_INDEX_KEY = 'sales_index_v1';

/** ลูกค้าทุกรายในเขต เรียงตามตัน */
function formatZoneCustomers_(snap, zone) {
  return zoneCustomerCards_(snap, zone);
}

function uniq_(arr) {
  const seen = {};
  return arr.filter(function (x) { if (!x || seen[x]) return false; seen[x] = true; return true; });
}

function customerNames_(snap) {
  return uniq_(snap.monthRows.map(function (r) { return r.customer; }));
}

/** รายชื่อลูกค้าเดือนล่าสุด (cache 6 ชม. ล้างทุกครั้งที่นำเข้าไฟล์) — ใช้เช็กข้อความในกลุ่มแบบเร็ว */
function customerIndex_(force) {
  const cache = CacheService.getScriptCache();
  const hit = force ? null : cache.get(CUSTOMER_INDEX_KEY);
  if (hit) return JSON.parse(hit);
  let names = [];
  let sales = [];
  try {
    const rows = readSalesRows_();
    const snap = rows.length ? buildSalesSnapshot_(rows, now_(), function () { return { team: {}, sales: {}, salesTeam: {} }; }) : null;
    if (snap) {
      names = customerNames_(snap);
      sales = uniq_(snap.monthRows.map(function (r) { return r.sales; }));
    }
  } catch (e) {
    console.error(e);
  }
  const json = JSON.stringify(names);
  if (json.length < 90000) cache.put(CUSTOMER_INDEX_KEY, json, names.length ? 21600 : 600);
  cache.put(SALES_INDEX_KEY, JSON.stringify(sales), sales.length ? 21600 : 600);
  return names;
}

/** รายชื่อเซลส์ (จากไฟล์รายลูกค้า) */
function salesIndex_() {
  const hit = CacheService.getScriptCache().get(SALES_INDEX_KEY);
  if (hit) return JSON.parse(hit);
  customerIndex_(true); // รายชื่อลูกค้ายังอยู่ใน cache แต่รายชื่อเซลส์ไม่มี → สร้างใหม่ทั้งคู่
  const again = CacheService.getScriptCache().get(SALES_INDEX_KEY);
  return again ? JSON.parse(again) : [];
}

/** พิมพ์ชื่อเซลส์เฉย ๆ: ตรงทั้งชื่อ-นามสกุล หรือตรงชื่อต้น (ไม่ค้นแบบบางส่วน กันชนแชทปกติ) */
function findSalesName_(names, q) {
  const n = normName_(q);
  if (!n || n.length < 2) return null;
  const full = names.filter(function (x) { return normName_(x) === n; });
  if (full.length === 1) return full[0];
  const first = names.filter(function (x) { return normName_(String(x).split(/\s+/)[0]) === n; });
  return first.length === 1 ? first[0] : null;
}

// ---------------------------------------------------------------- เดาชื่อที่พิมพ์ผิด

/** ตัดคำนำหน้า/ท้ายที่ไม่ใช่ชื่อจริง: ร้าน, บจก., หจก., (2006), /สนญ. ... */
function coreName_(s) {
  return normName_(String(s || '')
    .replace(/\([^)]*\)/g, '')
    .replace(/\/.*$/, '')
    .replace(/^(ร้าน|บจก\.?|หจก\.?|บริษัท|ห้างหุ้นส่วนจำกัด|คุณ|นางสาว|นาย|นาง|น\.ส\.)\s*/, '')
    .replace(/\s*(จำกัด|ฟาร์ม)$/, ''));
}

/** คีย์เทียบเสียง: ตัดวรรณยุกต์/การันต์ และรวมพยัญชนะที่ออกเสียงคล้ายกัน (สะกดผิดบ่อย) */
function soundKey_(s) {
  return String(s || '')
    .replace(/[ก-ฮ][ิุ]?์/g, '') // ตัวการันต์ไม่ออกเสียง: ศักดิ์ → ศัก, ฟาร์ม → ฟาม
    .replace(/[็-๎]/g, '')
    .replace(/[ดตฏฎทธฑฒถจชซศษส]/g, 'ด')
    .replace(/[นณญรลฬ]/g, 'น')
    .replace(/[กขคฆ]/g, 'ก')
    .replace(/[บปพภ]/g, 'บ');
}

function editDistance_(a, b) {
  a = Array.from(a); b = Array.from(b);
  let prev = [];
  for (let j = 0; j <= b.length; j++) prev[j] = j;
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[b.length];
}

/**
 * ชื่อที่ใกล้เคียงกับที่พิมพ์ (เซลส์ + ลูกค้า) เรียงจากใกล้สุด
 * คืน [{ name, kind: 'sales'|'customer', d, ratio }]
 */
function similarNames_(q, sales, customers, maxRatio) {
  const nq = soundKey_(coreName_(q) || normName_(q));
  if (Array.from(nq).length < 2) return [];
  const out = [];
  const consider = function (name, kind, keys) {
    let best = null;
    keys.forEach(function (k) {
      if (!k) return;
      k = soundKey_(k);
      const d = editDistance_(nq, k);
      const ratio = d / Math.max(Array.from(nq).length, Array.from(k).length);
      if (!best || ratio < best.ratio) best = { name: name, kind: kind, d: d, ratio: ratio };
    });
    if (best && best.ratio <= maxRatio) out.push(best);
  };
  (sales || []).forEach(function (n) { consider(n, 'sales', [normName_(n), normName_(String(n).split(/\s+/)[0])]); });
  (customers || []).forEach(function (n) { consider(n, 'customer', [normName_(n), coreName_(n)]); });
  return out.sort(function (a, b) { return a.ratio - b.ratio || a.d - b.d; });
}

/** ถาม AI ให้เดาว่าหมายถึงชื่อไหน (เลือกจากรายชื่อจริงเท่านั้น) */
function aiGuessNames_(q, names) {
  if (!aiEnabled_() || !names.length) return [];
  let text = null;
  try {
    text = callAi_('คุณช่วยเดาชื่อที่ผู้ใช้พิมพ์ผิด/สะกดไม่ถูก โดยเลือกจากรายชื่อที่ให้เท่านั้น ' +
      'ตอบเป็นชื่อจากรายชื่อ ตรงตามตัวอักษรทุกตัว บรรทัดละ 1 ชื่อ ไม่เกิน 3 ชื่อ ถ้าไม่มีชื่อที่ใกล้เคียงให้ตอบว่า ไม่มี',
      'รายชื่อ:\n' + names.join('\n') + '\n\nผู้ใช้พิมพ์: ' + q);
  } catch (e) { console.error('AI guess: ' + e); }
  if (!text) return [];
  const set = {};
  names.forEach(function (n) { set[normName_(n)] = n; });
  return uniq_(String(text).split('\n').map(function (l) {
    return set[normName_(l.replace(/^[\s•\-*\d.)]+/, ''))];
  })).slice(0, 3);
}

/** ข้อความเมื่อหาชื่อไม่เจอ: บอกให้สะกดให้ถูก + ชื่อที่น่าจะใช่ */
function spellingHelpText_(q, guesses) {
  const lines = ['🔎 ไม่พบชื่อ "' + q + '" ค่ะ', 'ช่วยสะกดชื่อให้ถูกอีกครั้งนะคะ'];
  if (guesses.length) {
    lines.push('', 'หมายถึงชื่อนี้หรือเปล่าคะ');
    guesses.forEach(function (g) { lines.push('• ' + g); });
    lines.push('', '(พิมพ์ชื่อที่ถูกได้เลยค่ะ)');
  }
  return lines.join('\n');
}

function clearCustomerIndex_() {
  CacheService.getScriptCache().remove(CUSTOMER_INDEX_KEY);
  CacheService.getScriptCache().remove(SALES_INDEX_KEY);
}

/** exact: ชื่อตรงทั้งชื่อ (ไม่สนช่องว่าง/ตัวพิมพ์)  ไม่ exact: มีคำค้นอยู่ในชื่อ (อย่างน้อย 3 ตัวอักษร) */
function findCustomers_(names, q, exactOnly) {
  const n = normName_(q);
  if (!n) return [];
  const exact = names.filter(function (x) { return normName_(x) === n; });
  if (exact.length || exactOnly) return exact;
  if (n.length < 3) return [];
  return names.filter(function (x) { return normName_(x).indexOf(n) >= 0; });
}

/** ยอดลูกค้ารายเดียว */
function formatCustomerSales_(snap, name) {
  if (!snap || snap.source !== 'sheet') return null;
  return customerCard_(snap, name);
}

function findSalesPerson_(snap, q) {
  const n = normName_(q);
  if (!n || !snap.salesList) return null;
  return snap.salesList.find(function (s) { return normName_(s.name) === n; }) ||
    snap.salesList.find(function (s) { return normName_(s.name).indexOf(n) >= 0; }) || null;
}

function formatPersonSales_(snap, person) {
  return personCards_(snap, person);
}

// ---------- Cards.gs ----------
/**
 * การ์ดรายงานยอดขาย (Flex) — ตารางคอลัมน์ตรง อ่านง่ายบนมือถือ
 * ตัวเลข: ตันทศนิยม 1 ตำแหน่ง · มูลค่าเป็นล้านบาท 2 ตำแหน่ง · สีคาดปิด เขียว ≥100% ส้ม 95–99% แดง <95%
 */

const ROWS_PER_CARD = 30;
const PCT_LEGEND = 'สี: เขียว ≥100% · ส้ม 95–99% · แดง <95%';

/** ข้อมูลครบทุกวันทำงานของเดือน → แสดงเป็น "ปิดเดือน" (ยอดจริง ไม่ใช่คาดการณ์) · detail = วันของไฟล์รายลูกค้า */
function isClosed_(snap, detail) {
  if (snap.forceClosed) return true;
  return detail && snap.detailAsOf ? !!snap.detailClosed : !!snap.closed;
}

/** "พ.ย. 69" */
function monthLabel_(d) {
  return TH_MONTHS_SHORT[d.getMonth()] + ' ' + String(d.getFullYear() + 543).slice(-2);
}

/** +12.3% / −4.5% เทียบปีก่อน (มีสี) */
function growthCell_(cur, last) {
  if (!last) return '-';
  const g = (cur / last - 1) * 100;
  return { t: (g > 0 ? '+' : g < 0 ? '−' : '') + fmtNum_(Math.abs(g), 1) + '%', color: g >= 0 ? FX.green : FX.red };
}

function cardWd_(snap, detail) {
  return detail && snap.detailWd ? snap.detailWd : { passed: snap.workingDaysPassed, total: snap.workingDaysTotal };
}

/** บรรทัดรองใต้หัวการ์ด: วันที่ข้อมูล + วันทำงาน + Time gone */
function cardDateLines_(snap, detail) {
  const asOf = detail && snap.detailAsOf ? snap.detailAsOf : snap.asOf;
  const wd = cardWd_(snap, detail);
  if (isClosed_(snap, detail)) {
    return ['ข้อมูลถึง ' + fmtDateShortYear_(asOf),
      wd.passed >= wd.total ? 'ครบเดือน · วันทำงาน ' + wd.passed + '/' + wd.total : '⚠️ ข้อมูลยังไม่ครบเดือน · วันทำงาน ' + wd.passed + '/' + wd.total];
  }
  return ['ข้อมูลถึง ' + fmtDateShortYear_(asOf),
    'วันทำงาน ' + wd.passed + '/' + wd.total + ' · เหลือ ' + (wd.total - wd.passed) + ' วัน · Time gone ' + fmtPct_(wd.passed / wd.total * 100)];
}

/** ⚠️ ไฟล์ยอดเก่าเกิน 2 วัน (ลืมส่งไฟล์) */
function staleNote_(snap) {
  if (snap.past || snap.forceClosed) return null; // ดูย้อนหลัง — ไม่ใช่ยอดค้าง
  const age = Math.round((startOfDay_(now_()) - startOfDay_(snap.asOf)) / 86400000);
  return age > 2 ? fxText_('⚠️ ยอดยังไม่อัปเดต — ข้อมูลล่าสุด ' + age + ' วันก่อน', { size: 'sm', weight: 'bold', color: FX.red, wrap: true }) : null;
}

/** สถานะคาดปิดเดือน (ตัวใหญ่ มีสี) */
function statusRow_(m, closed) {
  const a = closed ? m.achievement : m.forecastPct;
  const b = closed ? m.achievementAmt : m.forecastPctAmt;
  const p = a !== null && a !== undefined ? a : b;
  if (p === null || p === undefined) return null;
  const word = p >= 100 ? 'ถึงเป้า' : p >= 95 ? 'ใกล้เป้า' : 'ต่ำกว่าเป้า';
  return fxBox_('horizontal', [
    fxText_(closed ? 'ปิดเดือน' : 'คาดปิดเดือน', { size: 'sm', color: FX.sub, flex: 4, gravity: 'center' }),
    fxText_(fmtPct_(p, 1) + ' · ' + word, { size: 'lg', weight: 'bold', color: pctColor_(p), flex: 7, align: 'end' }),
  ], { margin: 'sm' });
}

/** ตารางตัวเลขหลัก (ภาพรวม / เขต): ตัน | ล้านบาท */
function metricsTable_(m, snap, last, closed) {
  const amt = !!(snap.hasAmount || m.budgetAmt);
  const cols = [{ label: 'รายการ', flex: 6, wrap: true }, { label: 'ตัน', flex: 5, align: 'end' }];
  if (amt) cols.push({ label: 'ล้านบาท', flex: 4, align: 'end' });
  const rows = [];
  const add = function (label, ton, mb, bold) {
    const cells = [label, ton];
    if (amt) cells.push(mb);
    rows.push(bold ? { cells: cells, bold: true } : cells);
  };
  const hasBudget = !!(m.budgetTon || m.budgetAmt);
  if (closed) {
    // ปิดเดือน: ยอดจริงทั้งเดือน เทียบเป้า / Challenge / ปีก่อน (ไม่มีสปีด–คาดปิดแล้ว)
    add('ยอดปิดเดือน', fmtTon_(m.actualTon), fmtMB_(m.actualAmt), true);
    if (hasBudget) {
      add('เป้า', m.budgetTon ? fmtTon_(m.budgetTon) : '-', m.budgetAmt ? fmtMB_(m.budgetAmt) : '-');
      add('% เป้า', { t: fmtPct_(m.achievement, 1), color: pctColor_(m.achievement), bold: true },
        { t: fmtPct_(m.achievementAmt, 1), color: pctColor_(m.achievementAmt), bold: true });
    }
    if (flag_('SHOW_CHALLENGE', false) && (m.challengeTon || m.challengeAmt)) {
      rows.push('sep');
      add('Challenge', m.challengeTon ? fmtTon_(m.challengeTon) : '-', m.challengeAmt ? fmtMB_(m.challengeAmt) : '-');
      add('% Challenge', fmtPct_(pctOrNull_(m.actualTon, m.challengeTon), 1), fmtPct_(pctOrNull_(m.actualAmt, m.challengeAmt), 1));
    }
    if (m.lastTon || m.lastAmt) {
      rows.push('sep');
      add('ปีก่อน', m.lastTon ? fmtTon_(m.lastTon) : '-', m.lastAmt ? fmtMB_(m.lastAmt) : '-');
      add('เทียบปีก่อน', growthCell_(m.actualTon, m.lastTon), growthCell_(m.actualAmt, m.lastAmt));
    }
    if (last) {
      rows.push('sep');
      add(last.label, fmtSigned_(last.ton), last.amt === null ? '-' : fmtSigned_(last.amt, fmtMB_));
    }
    return fxTable_(cols, rows, { margin: 'lg' });
  }
  add('ทำได้', fmtTon_(m.actualTon), fmtMB_(m.actualAmt), true);
  if (hasBudget) {
    add('เป้า', m.budgetTon ? fmtTon_(m.budgetTon) : '-', m.budgetAmt ? fmtMB_(m.budgetAmt) : '-');
    add('สำเร็จ', fmtPct_(m.achievement, 1), fmtPct_(m.achievementAmt, 1));
  }
  rows.push('sep');
  add('สปีด / วัน', fmtTon_(m.currentSpeed), fmtMB_(m.speedAmt));
  if (hasBudget) {
    const gapT = m.requiredSpeed !== undefined ? m.currentSpeed - m.requiredSpeed : null;
    const gapA = m.requiredAmt !== undefined ? m.speedAmt - m.requiredAmt : null;
    const tone = function (g) { return g === null ? FX.text : g >= 0 ? FX.green : FX.red; };
    add('ต้องทำ / วัน', { t: m.requiredSpeed !== undefined ? fmtTon_(m.requiredSpeed) : '-', color: tone(gapT) },
      { t: m.requiredAmt !== undefined ? fmtMB_(m.requiredAmt) : '-', color: tone(gapA) });
    add('ส่วนต่าง / วัน', { t: gapT === null ? '-' : fmtSigned_(gapT), color: tone(gapT) },
      { t: gapA === null ? '-' : fmtSigned_(gapA, fmtMB_), color: tone(gapA) });
  }
  rows.push('sep');
  add('คาดปิดเดือน', fmtTon_(m.forecastTon), fmtMB_(m.forecastAmt), true);
  if (hasBudget) {
    add('คาดปิด % เป้า', { t: fmtPct_(m.forecastPct, 1), color: pctColor_(m.forecastPct), bold: true },
      { t: fmtPct_(m.forecastPctAmt, 1), color: pctColor_(m.forecastPctAmt), bold: true });
  }
  if (flag_('SHOW_CHALLENGE', false) && (m.challengeTon || m.challengeAmt)) {
    rows.push('sep');
    add('Challenge', m.challengeTon ? fmtTon_(m.challengeTon) : '-', m.challengeAmt ? fmtMB_(m.challengeAmt) : '-');
    add('คาดปิด % Challenge', fmtPct_(m.challengePct, 1), fmtPct_(m.challengePctAmt, 1));
  }
  if (m.lastTon || m.lastAmt) {
    rows.push('sep');
    add('ปีก่อน', m.lastTon ? fmtTon_(m.lastTon) : '-', m.lastAmt ? fmtMB_(m.lastAmt) : '-');
  }
  if (last) {
    rows.push('sep');
    add(last.label, fmtSigned_(last.ton), last.amt === null ? '-' : fmtSigned_(last.amt, fmtMB_));
  }
  return fxTable_(cols, rows, { margin: 'lg' });
}

/** ยอดวันล่าสุดของ รวม/เขต (null = ยังไม่มีไฟล์วันก่อนหน้า) */
function lastDayInfo_(snap, teamName) {
  const ld = snap.lastDay;
  if (ld.unavailable) return null;
  let ton = ld.total;
  let amt = ld.totalAmt;
  if (teamName) {
    const e = ld.byTeam.find(function (x) { return x.name === teamName; });
    ton = e ? e.ton : 0;
    amt = e ? e.amt : 0;
  }
  const day = fmtDate_(ld.date).replace(/^\S+ /, '');
  return { label: lastDayLabel_(ld) === 'วันล่าสุด' ? (snap.past ? 'ยอดวันที่ ' : 'วันล่าสุด ') + day : lastDayLabel_(ld),
    ton: ton, amt: snap.hasAmount && !ld.amtUnknown ? amt : null };
}

// ---------------------------------------------------------------- ภาพรวม + รายเขต

function overviewCard_(snap, opt) {
  const o = opt || {};
  const t = snap.total;
  const closed = isClosed_(snap);
  const body = [snap.forceClosed ? null : staleNote_(snap), statusRow_(t, closed), metricsTable_(t, snap, lastDayInfo_(snap, null), closed)];
  if (snap.lastDay.unavailable) body.push(fxNote_('ยอดรายวันจะเริ่มคิดเมื่อมีไฟล์ของวันถัดไป'));
  const lines = cardDateLines_(snap);
  const month = monthLabel_(snap.asOf);
  const title = o.greeting ? '☀️ สวัสดีตอนเช้าค่ะ' : closed ? '🏁 ปิดเดือน ' + month + ' · ทุกเขต'
    : snap.past ? '🕘 ยอดขายย้อนหลัง · ทุกเขต' : '📊 ยอดขายสะสม · ทุกเขต';
  if (o.greeting) lines.unshift(fmtDateLong_(o.greeting) + (closed ? ' · สรุปปิดเดือน ' + month : ' · ยอดขายสะสมทุกเขต'));
  const footer = snap.forceClosed ? 'ยอดเดือนนี้: พิมพ์ ยอดขาย · ปิดเดือน F3 ดูรายเขต\nทุกเดือน: ยอดขาย ย้อนหลัง'
    : snap.past ? 'ยอดล่าสุด: พิมพ์ ยอดขาย · รายเดือน: ยอดขาย ย้อนหลัง'
      : 'พิมพ์ F1–F5 ดูรายเขต · ชื่อเซลส์ / ชื่อลูกค้า ดูรายคน' +
      (!closed && snap.asOf.getDate() <= 7 ? '\nสรุปยอดเดือนก่อน: พิมพ์ ปิดเดือน' : '') +
      (o.greeting ? '' : '\nดูย้อนหลัง: ยอดขาย ย้อนหลัง · ยอดขาย ต.ค. · ยอดขาย 15/11');
  const alt = closed
    ? '🏁 ปิดเดือน ' + month + ': ' + fmtTon_(t.actualTon) + ' ตัน' + (t.budgetTon ? ' (' + fmtPct_(t.achievement, 1) + ' ของเป้า)' : '')
    : '📊 ยอดขายสะสม ถึง ' + fmtDate_(snap.asOf) + ': ' + fmtTon_(t.actualTon) + ' ตัน' +
      (t.budgetTon ? ' (' + fmtPct_(t.achievement, 1) + ') คาดปิด ' + fmtPct_(t.forecastPct, 1) : '');
  return fxMessage_(alt, fxBubble_({ title: title, lines: lines, body: body, footer: footer }));
}

function zonesCard_(snap) {
  const teams = snap.teams;
  const total = snap.total;
  const closed = isClosed_(snap);
  const tonB = teams.some(function (z) { return z.budgetTon; });
  const amtB = teams.some(function (z) { return z.budgetAmt; });
  const amt = !!(snap.hasAmount || amtB);
  const body = [snap.forceClosed ? null : staleNote_(snap)];
  // แถวของทุกเขต + แถวรวม (ตัวหนา)
  const all = function (fn) {
    return teams.map(function (z) { return fn(z, z.name); }).concat(['sep', { cells: fn(total, 'รวม'), bold: true }]);
  };
  const pctCell = function (p) { return { t: fmtPct_(p), color: pctColor_(p), bold: true }; };
  const share = function (v, sum) { return fmtShare_(sum ? v / sum * 100 : null); };
  const done = closed ? 'ปิดเดือน' : 'ทำได้';

  // ยอดทำได้ (ตัน / ล้านบาท): เทียบเป้า หรือ (ไม่มีเป้า) สปีด/สัดส่วน
  const actualTable = function (title, f, fmt, budgetKey, achKey, hasB, speedKey) {
    body.push(fxSection_(title));
    if (hasB) {
      body.push(fxTable_([{ label: 'เขต', flex: 2 }, { label: done, flex: 4, align: 'end' }, { label: 'เป้า', flex: 4, align: 'end' },
        { label: closed ? '% เป้า' : 'สำเร็จ', flex: 3, align: 'end' }], all(function (z, n) {
        return [n, fmt(z[f]), z[budgetKey] ? fmt(z[budgetKey]) : '-', closed ? pctCell(z[achKey]) : fmtPct_(z[achKey])];
      }), { margin: 'sm' }));
    } else {
      body.push(fxTable_([{ label: 'เขต', flex: 2 }, { label: done, flex: 4, align: 'end' },
        { label: closed ? 'สัดส่วน' : 'สปีด/วัน', flex: 3, align: 'end' }], all(function (z, n) {
        return [n, fmt(z[f]), closed ? share(z[f], total[f]) : fmt(z[speedKey])];
      }), { margin: 'sm' }));
    }
  };
  actualTable(closed ? '⚖️ ยอดปิดเดือน (ตัน)' : '⚖️ ยอด (ตัน)', 'actualTon', fmtTon_, 'budgetTon', 'achievement', tonB, 'currentSpeed');
  if (amt) actualTable(closed ? '💰 มูลค่าปิดเดือน (ล้านบาท)' : '💰 มูลค่า (ล้านบาท)', 'actualAmt', fmtMB_, 'budgetAmt', 'achievementAmt', amtB, 'speedAmt');

  if (closed) {
    if (teams.some(function (z) { return z.lastTon || z.lastAmt; })) {
      body.push(fxSection_('📈 เทียบปีก่อน'));
      const cols = [{ label: 'เขต', flex: 2 }, { label: 'ตัน', flex: 4, align: 'end' }];
      if (amt) cols.push({ label: 'ล้านบาท', flex: 4, align: 'end' });
      body.push(fxTable_(cols, all(function (z, n) {
        const c = [n, growthCell_(z.actualTon, z.lastTon)];
        if (amt) c.push(growthCell_(z.actualAmt, z.lastAmt));
        return c;
      }), { margin: 'sm' }));
    }
  } else {
    // 🏁 คาดปิดเดือน = ยอดที่จะได้ ณ สิ้นเดือนถ้าขายได้เท่าสปีดปัจจุบัน — ทั้งตันและมูลค่า
    body.push(fxSection_('🏁 คาดปิดเดือน'));
    const cols = [{ label: 'เขต', flex: 2 }, { label: 'ตัน', flex: 4, align: 'end' }];
    if (tonB) cols.push({ label: '% เป้า', flex: 3, align: 'end' });
    if (amt) cols.push({ label: 'ล้านบาท', flex: 4, align: 'end' });
    if (amt && amtB) cols.push({ label: '% เป้า', flex: 3, align: 'end' });
    body.push(fxTable_(cols, all(function (z, n) {
      const c = [n, fmtTon_(z.forecastTon)];
      if (tonB) c.push(pctCell(z.forecastPct));
      if (amt) c.push(fmtMB_(z.forecastAmt));
      if (amt && amtB) c.push(pctCell(z.forecastPctAmt));
      return c;
    }), { margin: 'sm' }));

    if (tonB) {
      const gapCell = function (z) {
        if (z.requiredSpeed === undefined) return '-';
        const g = z.currentSpeed - z.requiredSpeed;
        return { t: fmtSigned_(g), color: g >= 0 ? FX.green : FX.red };
      };
      body.push(fxSection_('🚀 สปีด (ตัน / วัน)'));
      body.push(fxTable_([{ label: 'เขต', flex: 2 }, { label: 'ทำได้', flex: 3, align: 'end' }, { label: 'ต้องทำ', flex: 3, align: 'end' },
        { label: 'ส่วนต่าง', flex: 3, align: 'end' }], all(function (z, n) {
        return [n, fmtTon_(z.currentSpeed), z.requiredSpeed !== undefined ? fmtTon_(z.requiredSpeed) : '-', gapCell(z)];
      }), { margin: 'sm' }));
    }
  }
  const month = monthLabel_(snap.asOf);
  const hasB = tonB || amtB;
  const alt = closed
    ? '🏁 ปิดเดือน ' + month + ' รายเขต: ' + teams.map(function (z) {
      return z.name + ' ' + (z.achievement !== null && z.achievement !== undefined ? fmtPct_(z.achievement) : fmtTon_(z.actualTon));
    }).join(' · ')
    : '📍 รายเขต F1–F5 ถึง ' + fmtDate_(snap.asOf) + ': ' + teams.map(function (z) {
      return z.name + ' ' + (z.forecastPct !== null && z.forecastPct !== undefined ? fmtPct_(z.forecastPct) : fmtTon_(z.actualTon));
    }).join(' · ');
  const footer = closed
    ? 'ปิดเดือน = ยอดสะสมทั้งเดือน' + (hasB ? '\n' + PCT_LEGEND : '') + '\n' + (snap.forceClosed ? 'ยอดเดือนนี้: พิมพ์ ยอดขาย' : 'พิมพ์ F1–F5 ดูละเอียดรายเขต')
    : 'คาดปิด = ยอดที่จะได้ ณ สิ้นเดือน ถ้าขายได้เท่าสปีดปัจจุบัน' + (hasB ? '\n' + PCT_LEGEND : '') +
      (snap.past ? '\nยอดล่าสุด: พิมพ์ ยอดขาย' : '\nพิมพ์ F1–F5 ดูละเอียดรายเขต');
  return fxMessage_(alt, fxBubble_({ title: closed ? '🏁 ปิดเดือน ' + month + ' · รายเขต' : '📍 รายเขต F1–F5',
    lines: cardDateLines_(snap), body: body, footer: footer }));
}

function zoneDetailCard_(snap, team) {
  const closed = isClosed_(snap);
  const body = [snap.forceClosed ? null : staleNote_(snap), statusRow_(team, closed), metricsTable_(team, snap, lastDayInfo_(snap, team.name), closed)];
  if (snap.lastDay.unavailable) body.push(fxNote_('ยอดรายวันจะเริ่มคิดเมื่อมีไฟล์ของวันถัดไป'));
  const members = snap.salesList.filter(function (s) { return s.team === team.name && Math.abs(s.actualTon) > 1e-9; });
  if (members.length) {
    const withBudget = members.some(function (s) { return s.budgetTon; });
    body.push(fxSection_('👥 เซลส์ในเขต ' + members.length + ' คน' + (snap.detailAsOf ? ' (ถึง ' + fmtDate_(snap.detailAsOf) + ')' : '')));
    const done = isClosed_(snap, true);
    const cols = [{ label: 'เซลส์', flex: 7, wrap: true }, { label: 'ตัน', flex: 3, align: 'end' }];
    if (!done) cols.push({ label: 'คาดปิด', flex: 3, align: 'end' });
    cols.push({ label: withBudget ? '% เป้า' : 'สัดส่วน', flex: 3, align: 'end' });
    body.push(fxTable_(cols, members.map(function (s) {
      const p = done ? s.achievement : s.forecastPct;
      const c = [s.name, fmtTon_(s.actualTon)];
      if (!done) c.push(fmtTon_(s.forecastTon));
      c.push(withBudget ? { t: fmtPct_(p), color: pctColor_(p) } : fmtShare_(team.actualTon ? s.actualTon / team.actualTon * 100 : null));
      return c;
    }), { margin: 'sm' }));
  }
  const month = monthLabel_(snap.asOf);
  if (closed) {
    return fxMessage_('🏁 ' + team.name + ' ปิดเดือน ' + month + ': ' + fmtTon_(team.actualTon) + ' ตัน' +
      (team.achievement !== null && team.achievement !== undefined ? ' (' + fmtPct_(team.achievement, 1) + ' ของเป้า)' : ''),
    fxBubble_({ title: '🏁 ' + team.name + ' · ปิดเดือน ' + month, lines: cardDateLines_(snap), body: body,
      footer: snap.forceClosed ? 'ยอดเดือนนี้: พิมพ์ ' + team.name : 'พิมพ์ชื่อเซลส์ ดูลูกค้ารายคน · ลูกค้า ' + team.name + ' ดูลูกค้าทั้งเขต' }));
  }
  return fxMessage_('📊 ' + team.name + ' ถึง ' + fmtDate_(snap.asOf) + ': ' + fmtTon_(team.actualTon) + ' ตัน' +
    (team.forecastPct !== null && team.forecastPct !== undefined ? ' คาดปิด ' + fmtPct_(team.forecastPct, 1) : ''),
  fxBubble_({ title: '📊 ' + team.name + (snap.past ? ' · ยอดย้อนหลัง' : ' · ยอดสะสม'), lines: cardDateLines_(snap), body: body,
    footer: snap.past ? 'ยอดล่าสุด: พิมพ์ ' + team.name + ' · รายเดือน: ยอดขาย ย้อนหลัง ' + team.name
      : 'พิมพ์ชื่อเซลส์ ดูลูกค้ารายคน · ลูกค้า ' + team.name + ' ดูลูกค้าทั้งเขต' }));
}

// ---------------------------------------------------------------- รายคน / ลูกค้า

/**
 * ตารางลูกค้าแบ่งหลายการ์ด (การ์ดละ 30 ราย)
 * rows = [{ name, ton, pct, extra }] · opts: { extraLabel, footer, startNo (เลขลำดับเริ่มต่อจาก), maxCards }
 */
function customerTableCards_(title, lines, rows, opts) {
  const o = opts || {};
  const start = o.startNo || 0;
  const totalCount = start + rows.length;
  const cols = [{ label: '#', flex: 1, align: 'end' }, { label: 'ลูกค้า', flex: o.extraLabel ? 7 : 9, wrap: true },
    { label: 'ตัน', flex: 3, align: 'end' }, { label: '%', flex: 2, align: 'end' }];
  if (o.extraLabel) cols.push({ label: o.extraLabel, flex: 3, wrap: true });
  const cells = rows.map(function (r, i) {
    const c = [String(start + i + 1), r.name, fmtTon_(r.ton), fmtShare_(r.pct)];
    if (o.extraLabel) c.push(r.extra || '-');
    return c;
  });
  const maxCards = o.maxCards || 5;
  const cards = [];
  for (let i = 0; i < cells.length && cards.length < maxCards; i += ROWS_PER_CARD) {
    const part = cells.slice(i, i + ROWS_PER_CARD);
    const cont = start + i > 0;
    const isLast = i + ROWS_PER_CARD >= cells.length || cards.length + 1 === maxCards;
    const more = cells.length - (i + part.length);
    const footer = isLast ? (more > 0 ? '…และอีก ' + more + ' ราย' : o.footer) : undefined;
    cards.push(fxMessage_(title + (cont ? ' (ต่อ)' : ''), fxBubble_({
      title: title + (cont ? ' (ต่อ)' : ''),
      lines: cont ? ['ลำดับ ' + (start + i + 1) + '–' + (start + i + part.length) + ' จาก ' + totalCount] : lines,
      body: [fxTable_(cols, part, { margin: 'none' })],
      footer: footer,
    })));
  }
  return cards;
}

function personCards_(snap, person) {
  const rows = snap.monthRows.filter(function (r) { return r.sales === person.name; });
  const zone = person.team ? snap.teams.find(function (t) { return t.name === person.team; }) : null;
  const wd = cardWd_(snap, true);
  const remain = wd.total - wd.passed;
  const closed = isClosed_(snap, true);
  // มูลค่ารายเซลส์: มีเมื่อไฟล์รายลูกค้ามีคอลัมน์มูลค่า (บาท)
  const amtKnown = Math.abs(person.actualAmt || 0) > 1e-9;
  const kv = [[closed ? 'ยอดปิดเดือน' : 'ยอดเดือนนี้', fmtTon_(person.actualTon) + ' ตัน', { bold: true }]];
  if (amtKnown) kv.push(['มูลค่า', fmtMB_(person.actualAmt) + ' ล้านบาท']);
  if (zone && zone.actualTon) kv.push(['สัดส่วนในเขต ' + zone.name, fmtPct_(person.actualTon / zone.actualTon * 100)]);
  if (!closed) {
    kv.push(['สปีด / วัน', fmtTon_(person.currentSpeed) + ' ตัน']);
    kv.push(['คาดปิดเดือน', fmtTon_(person.forecastTon) + ' ตัน', { bold: true }]);
    if (amtKnown) kv.push(['คาดปิด มูลค่า', fmtMB_(person.forecastAmt) + ' ล้านบาท', { bold: true }]);
  }
  if (person.budgetTon) {
    kv.push('sep');
    kv.push(['เป้า', fmtTon_(person.budgetTon) + ' ตัน']);
    if (closed) {
      kv.push(['% เป้า', fmtPct_(person.achievement, 1), { color: pctColor_(person.achievement), bold: true }]);
    } else {
      kv.push(['สำเร็จ', fmtPct_(person.achievement, 1)]);
      kv.push(['คาดปิด % เป้า', fmtPct_(person.forecastPct, 1), { color: pctColor_(person.forecastPct), bold: true }]);
    }
    if (!closed && remain > 0 && person.actualTon < person.budgetTon) {
      kv.push(['ต้องทำ / วัน', fmtTon_((person.budgetTon - person.actualTon) / remain) + ' ตัน', { color: FX.red }]);
    }
  }
  const lastRows = rows.filter(function (r) { return r.date.getTime() === snap.asOf.getTime(); });
  if (!snap.lastDay.unavailable && lastRows.length && !lastRows.some(function (r) { return r.firstSnap; })) {
    kv.push(['วันล่าสุด ' + fmtDate_(snap.asOf).replace(/^\S+ /, ''), fmtSigned_(lastRows.reduce(function (a, r) { return a + r.ton; }, 0)) + ' ตัน']);
  }
  const cust = sortedEntries_(sumBy_(rows.filter(function (r) { return r.customer; }), 'customer'))
    .filter(function (e) { return Math.abs(e.ton) > 1e-9; });
  const total = cust.reduce(function (a, e) { return a + e.ton; }, 0);
  const custRows = cust.map(function (e) { return { name: e.name, ton: e.ton, pct: total ? e.ton / total * 100 : null }; });
  const lines = [(person.team ? 'เขต ' + person.team + ' · ' : '') + 'ข้อมูลถึง ' + fmtDateShortYear_(snap.detailAsOf || snap.asOf),
    closed ? 'ปิดเดือน ' + monthLabel_(snap.detailAsOf || snap.asOf) + ' · วันทำงาน ' + wd.passed + '/' + wd.total
      : 'วันทำงาน ' + wd.passed + '/' + wd.total + ' · เหลือ ' + remain + ' วัน'];
  const body = [fxKV_(kv, { margin: 'none' })];
  const FIRST = 15;
  if (custRows.length) {
    body.push(fxSection_('👥 ลูกค้า ' + custRows.length + ' ราย'));
    body.push(fxTable_([{ label: '#', flex: 1, align: 'end' }, { label: 'ลูกค้า', flex: 9, wrap: true },
      { label: 'ตัน', flex: 3, align: 'end' }, { label: '%', flex: 2, align: 'end' }],
    custRows.slice(0, FIRST).map(function (r, i) { return [String(i + 1), r.name, fmtTon_(r.ton), fmtShare_(r.pct)]; }), { margin: 'sm' }));
  }
  const prod = sortedEntries_(sumBy_(rows.filter(function (r) { return r.product; }), 'product'));
  if (prod.length) {
    body.push(fxSection_('📦 สินค้า'));
    body.push(fxTable_([{ label: 'สินค้า', flex: 9, wrap: true }, { label: 'ตัน', flex: 3, align: 'end' }],
      prod.slice(0, 5).map(function (e) { return [e.name, fmtTon_(e.ton)]; }), { margin: 'sm' }));
  }
  const cards = [fxMessage_('👤 ' + person.name + ': ' + fmtTon_(person.actualTon) + ' ตัน · ลูกค้า ' + custRows.length + ' ราย',
    fxBubble_({ title: '👤 ' + person.name, lines: lines, body: body,
      footer: custRows.length > FIRST ? 'ลูกค้าลำดับ ' + (FIRST + 1) + ' เป็นต้นไป อยู่ในข้อความถัดไป' : '% = สัดส่วนในยอดของเซลส์คนนี้' }))];
  if (custRows.length > FIRST) {
    customerTableCards_('👥 ลูกค้าของ ' + person.name.split(' ')[0], [], custRows.slice(FIRST),
      { startNo: FIRST, maxCards: 4, footer: '% = สัดส่วนในยอดของเซลส์คนนี้' }).forEach(function (c) { cards.push(c); });
  }
  return cards.length === 1 ? cards[0] : cards;
}

function zoneCustomerCards_(snap, zone) {
  const cust = {};
  snap.monthRows.forEach(function (r) {
    if (!r.customer || r.team !== zone) return;
    const c = cust[r.customer] || (cust[r.customer] = { name: r.customer, sales: r.sales, ton: 0 });
    c.ton += r.ton;
  });
  const list = Object.keys(cust).map(function (k) { return cust[k]; })
    .filter(function (c) { return Math.abs(c.ton) > 1e-9; })
    .sort(function (a, b) { return b.ton - a.ton; });
  if (!list.length) return 'ยังไม่มียอดรายลูกค้าของ ' + zone + ' ค่ะ';
  const sum = list.reduce(function (a, c) { return a + c.ton; }, 0);
  const t = snap.teams.find(function (x) { return x.name === zone; });
  const zoneTon = t && t.actualTon ? t.actualTon : sum;
  const cards = customerTableCards_('👥 ลูกค้า ' + zone,
    [list.length + ' ราย · รวม ' + fmtTon_(sum) + ' ตัน', 'ข้อมูลถึง ' + fmtDateShortYear_(snap.detailAsOf || snap.asOf)],
    list.map(function (c) { return { name: c.name, ton: c.ton, pct: c.ton / zoneTon * 100 }; }),
    { footer: '% = สัดส่วนในยอดเขต ' + zone + ' · พิมพ์ชื่อลูกค้า หรือชื่อเซลส์ ดูรายละเอียด' });
  return cards.length === 1 ? cards[0] : cards;
}

function customerCard_(snap, name) {
  const rows = snap.monthRows.filter(function (r) { return r.customer === name; });
  if (!rows.length) return '🏪 ' + name + '\nยังไม่มียอดเดือนนี้ค่ะ';
  const ton = sumField_(rows, 'ton');
  const amt = sumField_(rows, 'amount');
  const wd = cardWd_(snap, true);
  const m = salesMetrics_(name, ton, amt, null, null, wd);
  const zones = uniq_(rows.map(function (r) { return r.team; }));
  const pics = sortedEntries_(sumBy_(rows.filter(function (r) { return r.sales; }), 'sales'))
    .filter(function (e) { return Math.abs(e.ton) > 1e-9; }).map(function (e) { return e.name; });
  const custHasAmt = snap.hasAmount && rows.some(function (r) { return typeof r.amount === 'number' && !isNaN(r.amount) && r.amount !== 0; });
  const closed = isClosed_(snap, true);
  const kv = [[closed ? 'ยอดปิดเดือน' : 'ยอดเดือนนี้', fmtTon_(ton) + ' ตัน', { bold: true }]];
  if (custHasAmt) kv.push(['มูลค่า', fmtMB_(amt) + ' ล้านบาท']);
  if (!closed) {
    kv.push(['สปีด / วัน', fmtTon_(m.currentSpeed) + ' ตัน']);
    kv.push(['คาดปิดเดือน', fmtTon_(m.forecastTon) + ' ตัน', { bold: true }]);
    if (custHasAmt) kv.push(['คาดปิด มูลค่า', fmtMB_(m.forecastAmt) + ' ล้านบาท']);
  }
  if (zones.length === 1) {
    const z = snap.teams.find(function (t) { return t.name === zones[0]; });
    if (z && z.actualTon) kv.push(['สัดส่วนในเขต ' + z.name, fmtPct_(ton / z.actualTon * 100, 1)]);
  }
  const body = [fxKV_(kv, { margin: 'none' })];
  // รายวัน (จากผลต่างยอดสะสม) — ไม่นับไฟล์รายลูกค้าไฟล์แรกของเดือน (เป็นยอดสะสมทั้งก้อน)
  const byDay = {};
  const firstDays = {};
  rows.forEach(function (r) {
    const k = r.date.getTime();
    if (r.firstSnap) firstDays[k] = true;
    const d = byDay[k] || (byDay[k] = { ton: 0, amt: 0, amtKnown: false });
    d.ton += r.ton;
    if (typeof r.amount === 'number' && !isNaN(r.amount) && !r.amtLump) { d.amt += r.amount; d.amtKnown = true; }
  });
  const days = Object.keys(byDay).map(Number).sort(function (a, b) { return b - a; })
    .filter(function (t) { return t !== snap.lastDay.firstSnapshot && !firstDays[t]; });
  if (days.length) {
    const showAmt = custHasAmt && days.some(function (t) { return byDay[t].amtKnown; });
    const cols = [{ label: 'วันที่', flex: 5 }, { label: 'ตัน', flex: 4, align: 'end' }];
    if (showAmt) cols.push({ label: 'ล้านบาท', flex: 4, align: 'end' });
    body.push(fxSection_('📅 รายวันล่าสุด'));
    body.push(fxTable_(cols, days.slice(0, 7).map(function (t) {
      const d = byDay[t];
      const c = [fmtDate_(new Date(t)), fmtSigned_(d.ton)];
      if (showAmt) c.push(d.amtKnown ? fmtSigned_(d.amt, fmtMB_) : '-');
      return c;
    }), { margin: 'sm' }));
  }
  return fxMessage_('🏪 ' + name + ': ' + fmtTon_(ton) + ' ตัน (ถึง ' + fmtDate_(snap.detailAsOf || snap.asOf) + ')',
    fxBubble_({ title: '🏪 ' + name,
      lines: [(zones.join(', ') || '-') + (pics.length ? ' · 👤 ' + pics.join(', ') : ''),
        'ข้อมูลถึง ' + fmtDateShortYear_(snap.detailAsOf || snap.asOf) + ' · วันทำงาน ' + wd.passed + '/' + wd.total],
      body: body }));
}

// ---------------------------------------------------------------- อันดับ / ท็อป / ยอดเมื่อวาน

function rankCards_(snap) {
  if (!snap.salesList || !snap.salesList.length) return 'ยังไม่มียอดรายเซลส์ค่ะ (ต้องใช้ไฟล์ยอดรายลูกค้า)';
  const list0 = snap.salesList.filter(function (s) { return Math.abs(s.actualTon) > 1e-9 || s.budgetTon; });
  const anyTarget = list0.some(function (s) { return s.budgetTon; });
  const list = anyTarget
    ? list0.slice().sort(function (a, b) { return (b.achievement || -1) - (a.achievement || -1) || b.actualTon - a.actualTon; })
    : list0;
  const tg = timeGonePct_(snap);
  const closed = isClosed_(snap, true);
  const sum = list.reduce(function (a, s) { return a + s.actualTon; }, 0);
  const cols = [{ label: '#', flex: 1, align: 'end' }, { label: 'เซลส์', flex: 9, wrap: true }, { label: 'เขต', flex: 2 },
    { label: 'ตัน', flex: 3, align: 'end' }, { label: anyTarget ? '% เป้า' : closed ? 'สัดส่วน' : 'คาดปิด', flex: 3, align: 'end' }];
  const rows = list.map(function (s, i) {
    const last = anyTarget
      ? { t: fmtPct_(s.achievement), color: closed ? pctColor_(s.achievement)
        : s.achievement === null ? FX.text : s.achievement >= tg ? FX.green : s.achievement >= tg - 10 ? FX.amber : FX.red }
      : closed ? fmtShare_(sum ? s.actualTon / sum * 100 : null) : fmtTon_(s.forecastTon);
    return [String(i + 1), s.name, s.team || '-', fmtTon_(s.actualTon), last];
  });
  const cards = [];
  for (let i = 0; i < rows.length && cards.length < 5; i += ROWS_PER_CARD) {
    cards.push(fxMessage_('🏆 อันดับเซลส์ ถึง ' + fmtDate_(snap.detailAsOf || snap.asOf), fxBubble_({
      title: '🏆 อันดับเซลส์' + (i ? ' (ต่อ)' : ''),
      lines: i ? [] : closed
        ? ['ปิดเดือน ' + monthLabel_(snap.detailAsOf || snap.asOf) + ' · ' + list.length + ' คน']
        : ['เดือนนี้ ถึง ' + fmtDateShortYear_(snap.detailAsOf || snap.asOf) + ' · ' + list.length + ' คน', 'Time gone ' + fmtPct_(tg)],
      body: [fxTable_(cols, rows.slice(i, i + ROWS_PER_CARD), { margin: 'none' })],
      footer: closed ? (anyTarget ? PCT_LEGEND : 'สัดส่วน = ส่วนของยอดรวมทุกเซลส์') + ' · พิมพ์ชื่อเซลส์ ดูลูกค้า'
        : anyTarget ? 'สี % เป้า: เขียว ทันเวลา · ส้ม ช้าไม่เกิน 10% · แดง ช้ากว่านั้น' : 'คาดปิด = ตันที่คาดว่าจะได้เมื่อสิ้นเดือน · พิมพ์ชื่อเซลส์ ดูลูกค้า',
    })));
  }
  return cards.length === 1 ? cards[0] : cards;
}

function topCard_(snap, key, n) {
  const rows = snap.monthRows.filter(function (r) { return r[key]; });
  if (!rows.length) return key === 'customer' ? 'ยังไม่มียอดรายลูกค้าค่ะ (ต้องใช้ไฟล์ยอดรายลูกค้า)' : 'ไฟล์ยอดยังไม่มีข้อมูลรายสินค้าค่ะ';
  const entries = sortedEntries_(sumBy_(rows, key)).filter(function (e) { return Math.abs(e.ton) > 1e-9; });
  const zoneOf = {};
  rows.forEach(function (r) { if (r.team && !zoneOf[r[key]]) zoneOf[r[key]] = r.team; });
  const isCust = key === 'customer';
  const top = entries.slice(0, n || 10);
  const title = (isCust ? '👥 ลูกค้าท็อป ' : '📦 สินค้าท็อป ') + top.length;
  const cols = [{ label: '#', flex: 1, align: 'end' }, { label: isCust ? 'ลูกค้า' : 'สินค้า', flex: 9, wrap: true }];
  if (isCust) cols.push({ label: 'เขต', flex: 2 });
  cols.push({ label: 'ตัน', flex: 3, align: 'end' });
  return fxMessage_(title + ' ถึง ' + fmtDate_(snap.detailAsOf || snap.asOf), fxBubble_({
    title: title,
    lines: ['เดือนนี้ ถึง ' + fmtDateShortYear_(snap.detailAsOf || snap.asOf) + ' · ทั้งหมด ' + entries.length + (isCust ? ' ราย' : ' รายการ')],
    body: [fxTable_(cols, top.map(function (e, i) {
      const c = [String(i + 1), e.name];
      if (isCust) c.push(zoneOf[e.name] || '-');
      c.push(fmtTon_(e.ton));
      return c;
    }), { margin: 'none' })],
    footer: isCust ? 'ดูลูกค้าทั้งเขต พิมพ์: ลูกค้า F3' : undefined,
  }));
}

function lastDayCard_(snap) {
  const ld = snap.lastDay;
  if (ld.unavailable) {
    return '📅 ยอดรายวันยังไม่มีค่ะ\nจะเริ่มคิดเมื่อมีไฟล์ของวันถัดไป (ยอดวันนี้ = ไฟล์วันนี้ − ไฟล์ก่อนหน้า)\n\n' +
      'สะสมเดือนนี้ ถึง ' + fmtDate_(ld.date) + ': ' + fmtTon_(snap.total.actualTon) + ' ตัน' +
      (snap.total.budgetTon ? ' (' + fmtPct_(snap.total.achievement, 1) + ' ของเป้า)' : '');
  }
  const amt = snap.hasAmount && !ld.amtUnknown;
  const label = lastDayLabel_(ld) === 'วันล่าสุด' ? 'ยอดขายวันที่ ' + fmtDate_(ld.date) : lastDayLabel_(ld);
  const body = [];
  const zoneCols = [{ label: 'เขต', flex: 3 }, { label: 'ตัน', flex: 4, align: 'end' }];
  if (amt) zoneCols.push({ label: 'ล้านบาท', flex: 4, align: 'end' });
  const zoneRows = ld.byTeam.slice().sort(function (a, b) { return zoneCompare_(a.name, b.name); }).map(function (t) {
    const c = [t.name, fmtSigned_(t.ton)];
    if (amt) c.push(fmtSigned_(t.amt, fmtMB_));
    return c;
  });
  const totalCells = ['รวม', fmtSigned_(ld.total)];
  if (amt) totalCells.push(fmtSigned_(ld.totalAmt, fmtMB_));
  body.push(fxTable_(zoneCols, zoneRows.concat(['sep', { cells: totalCells, bold: true }]), { margin: 'none' }));
  const top = function (entries, n, head) {
    body.push(fxSection_(head));
    body.push(fxTable_([{ label: '#', flex: 1, align: 'end' }, { label: 'ชื่อ', flex: 9, wrap: true }, { label: 'ตัน', flex: 3, align: 'end' }],
      entries.slice(0, n).map(function (e, i) { return [String(i + 1), e.name, fmtSigned_(e.ton)]; }), { margin: 'sm' }));
  };
  if (ld.bySales.length) top(ld.bySales, 10, '🏅 เซลส์ ' + Math.min(10, ld.bySales.length) + ' อันดับ');
  if (ld.byCustomer.length) top(ld.byCustomer, 5, '👥 ลูกค้า ' + Math.min(5, ld.byCustomer.length) + ' อันดับ');
  const t = snap.total;
  return fxMessage_('📅 ' + label + ': ' + fmtTon_(ld.total) + ' ตัน', fxBubble_({
    title: '📅 ' + label,
    lines: ['รวม ' + fmtSigned_(ld.total) + ' ตัน' + (amt ? ' · ' + fmtSigned_(ld.totalAmt, fmtMB_) + ' ล้านบาท' : '')],
    body: body,
    footer: 'สะสมเดือนนี้ ' + fmtTon_(t.actualTon) + (t.budgetTon ? ' / ' + fmtTon_(t.budgetTon) : '') + ' ตัน' +
      (t.budgetTon ? ' (' + fmtPct_(t.achievement, 1) + ')' : '') +
      (snap.hasAmount ? ' · ' + fmtMB_(t.actualAmt) + ' ล้านบาท' + (t.budgetAmt ? ' (' + fmtPct_(t.achievementAmt, 1) + ')' : '') : ''),
  }));
}

// ---------------------------------------------------------------- ปิดเดือน

/**
 * "ปิดเดือน" — สรุปยอดปิดเดือนล่าสุดที่ครบเดือน (ตัน + ล้านบาท เทียบเป้า/ปีก่อน)
 * "ปิดเดือน ต.ค." / "ปิดเดือน ต.ค. 68" / "ปิดเดือน เดือนก่อน" / "ปิดเดือน F3" / "ปิดเดือน ต.ค. F3" / "ปิดเดือน ย้อนหลัง"
 * คืน null เมื่อพิมพ์ต่อท้ายด้วยคำที่ไม่ใช่เดือน/เขต (แชทปกติ)
 */
function monthCloseCommand_(argText, now) {
  let zoneQ = '';
  const monthWords = [];
  String(argText || '').split(/\s+/).filter(Boolean).forEach(function (t) {
    if (/^(?:f|fish|เขต)\s*[1-9]$/i.test(t)) zoneQ = t;
    else monthWords.push(t);
  });
  const monthQ = monthWords.join(' ');
  if (/^(?:ย้อนหลัง|ทุกเดือน|รายเดือน|ทั้งหมด)$/.test(monthQ)) return salesHistoryMessages_(now, zoneQ);
  let h = null;
  if (monthQ) {
    h = parseMonthYear_(monthQ, now) ||
      (/^\d{1,2}$/.test(monthQ) && Number(monthQ) >= 1 && Number(monthQ) <= 12 ? { month: Number(monthQ), year: null } : null);
    if (!h) return null;
  }
  const latest = getSalesSnapshot_();
  if (!latest || latest.source !== 'sheet') return NO_SHEET_SALES_TEXT;
  let snap = latest;
  if (h || !latest.closed) {
    const end = salesMonthEnd_(h || { prev: true }, latest);
    if (monthKey_(end) === latest.monthKey && !latest.closed) {
      return '📊 เดือน ' + monthLabel_(end) + ' ยังไม่ปิดค่ะ (ข้อมูลถึง ' + fmtDate_(latest.asOf) + ' · วันทำงาน ' +
        latest.workingDaysPassed + '/' + latest.workingDaysTotal + ')\nดูยอดคาดปิดได้ที่: ยอดขาย';
    }
    snap = monthSnapshot_(end, latest);
    if (typeof snap === 'string') return snap;
  }
  return monthCloseCards_(snap, zoneQ);
}

/** การ์ดปิดเดือนของ snap (ทุกเขต หรือ เขตเดียว) + เตือนถ้าไฟล์สุดท้ายของเดือนยังไม่ครบวันทำงาน */
function monthCloseCards_(snap, zoneQ) {
  const out = [];
  if (snap.workingDaysPassed < snap.workingDaysTotal) {
    const last = new Date(snap.asOf.getFullYear(), snap.asOf.getMonth() + 1, 0);
    out.push('⚠️ ไฟล์ยอดสุดท้ายของเดือน ' + monthLabel_(snap.asOf) + ' ถึง ' + fmtDate_(snap.asOf) + ' (วันทำงาน ' +
      snap.workingDaysPassed + '/' + snap.workingDaysTotal + ') — ยังไม่ใช่ยอดปิดเดือนจริงค่ะ\n' +
      'ส่งไฟล์ยอดวันสุดท้ายของเดือนในห้องสั่งการ แล้วพิมพ์: อัปเดตยอด ' + last.getDate() + '/' + (last.getMonth() + 1));
  }
  if (zoneQ) {
    const team = findTeam_(snap, zoneQ);
    if (!team) return 'ไม่มียอดของ ' + zoneQ.toUpperCase() + ' ในเดือน ' + monthLabel_(snap.asOf) + ' ค่ะ';
    out.push(zoneDetailCard_(snap, team));
  } else {
    out.push(overviewCard_(snap));
    out.push(zonesCard_(snap));
  }
  return out;
}

// ---------------------------------------------------------------- ยอดย้อนหลังรายเดือน

/**
 * "ยอดขาย ย้อนหลัง" — ทุกเดือนที่เก็บไว้ (ใหม่ → เก่า): ตัน · % เป้า · ล้านบาท · เทียบปีก่อน + ตันรายเขต
 * "ยอดขาย ย้อนหลัง F3" — เขตเดียว
 */
function salesHistoryMessages_(now, zoneQ) {
  const months = salesMonthSnapshots_(now, 12);
  if (!months.length) return NO_SHEET_SALES_TEXT;
  const latest = months[0].snap;
  let teamName = '';
  if (zoneQ) {
    const k = teamKey_(zoneQ);
    const hit = months.map(function (x) { return x.snap.teams.find(function (t) { return teamKey_(t.name) === k; }); }).find(Boolean);
    if (!hit) return 'ไม่มียอดของ ' + String(zoneQ).toUpperCase() + ' ค่ะ — มีเขต ' + latest.teams.map(function (t) { return t.name; }).join(', ') + ' นะคะ';
    teamName = hit.name;
  }
  const pick = function (snap) {
    if (!teamName) return snap.total;
    return snap.teams.find(function (t) { return t.name === teamName; }) || null;
  };
  const open = function (snap) { return !snap.closed && snap.monthKey === latest.monthKey; };
  const short = function (snap) { return snap.workingDaysPassed < snap.workingDaysTotal && !open(snap); };
  const rowsOf = months.map(function (x) { return { snap: x.snap, m: pick(x.snap) }; }).filter(function (x) { return x.m; });
  const anyAmt = rowsOf.some(function (x) { return x.snap.hasAmount || x.m.budgetAmt; });
  const anyBudget = rowsOf.some(function (x) { return x.m.budgetTon; });
  const anyLast = rowsOf.some(function (x) { return x.m.lastTon && !open(x.snap); });
  const label = function (snap) { return monthLabel_(snap.asOf) + (open(snap) ? '*' : short(snap) ? '⚠️' : ''); };
  const cols = [{ label: 'เดือน', flex: 4 }, { label: 'ตัน', flex: 4, align: 'end' }];
  if (anyBudget) cols.push({ label: '% เป้า', flex: 3, align: 'end' });
  if (anyAmt) cols.push({ label: 'ล้านบาท', flex: 4, align: 'end' });
  if (anyLast) cols.push({ label: 'ปีก่อน', flex: 4, align: 'end' });
  const body = [fxTable_(cols, rowsOf.map(function (x) {
    const c = [label(x.snap), { t: fmtTon_(x.m.actualTon), bold: true }];
    if (anyBudget) c.push(x.m.budgetTon ? { t: fmtPct_(x.m.achievement), color: open(x.snap) ? FX.text : pctColor_(x.m.achievement) } : '-');
    if (anyAmt) c.push(fmtMB_(x.m.actualAmt));
    if (anyLast) c.push(open(x.snap) ? '-' : growthCell_(x.m.actualTon, x.m.lastTon));
    return c;
  }), { margin: 'none' })];
  if (!teamName) {
    // ตันรายเขต: แถว = เดือน · คอลัมน์ = เขต
    const zones = uniq_([].concat.apply([], months.map(function (x) { return x.snap.teams.map(function (t) { return t.name; }); })))
      .sort(zoneCompare_).slice(0, 6);
    if (zones.length > 1) {
      body.push(fxSection_('📍 ตันรายเขต'));
      body.push(fxTable_([{ label: 'เดือน', flex: 4 }].concat(zones.map(function (z) { return { label: z, flex: 3, align: 'end', size: 'xs' }; })),
        months.map(function (x) {
          return [label(x.snap)].concat(zones.map(function (z) {
            const t = x.snap.teams.find(function (y) { return y.name === z; });
            return t ? fmtTon_(t.actualTon) : '-';
          }));
        }), { margin: 'sm' }));
    }
  }
  const notes = [];
  if (open(latest)) {
    const lm = pick(latest);
    notes.push('* ' + monthLabel_(latest.asOf) + ' ยังไม่ปิด — ยอดถึง ' + fmtDate_(latest.asOf) +
      (lm && lm.forecastPct !== null && lm.forecastPct !== undefined ? ' · คาดปิด ' + fmtPct_(lm.forecastPct) + ' ของเป้า' : ''));
  }
  if (rowsOf.some(function (x) { return short(x.snap); })) notes.push('⚠️ ไฟล์สุดท้ายของเดือนยังไม่ครบวันทำงาน');
  if (anyBudget) notes.push('% เป้า = ตันที่ทำได้ ÷ เป้าตัน' + (anyLast ? ' · ปีก่อน = เทียบตันเดือนเดียวกันปีก่อน' : ''));
  if (notes.length) body.push(fxNote_(notes.join('\n')));
  const first = months[months.length - 1].snap;
  const title = teamName ? '📈 ' + teamName + ' · ยอดย้อนหลัง' : '📈 ยอดขายย้อนหลัง · ทุกเขต';
  const range = months.length > 1 ? monthLabel_(first.asOf) + ' – ' + monthLabel_(latest.asOf) : monthLabel_(latest.asOf);
  const alt = title + ': ' + rowsOf.slice(0, 4).map(function (x) { return monthLabel_(x.snap.asOf) + ' ' + fmtTon_(x.m.actualTon) + ' ตัน'; }).join(' · ');
  return fxMessage_(alt, fxBubble_({
    title: title,
    lines: ['รายเดือน ' + months.length + ' เดือน · ' + range, 'ข้อมูลล่าสุดถึง ' + fmtDateShortYear_(latest.asOf)],
    body: body,
    footer: 'ดูเดือนไหน: ยอดขาย ต.ค.' + (teamName ? ' ' + teamName : ' · ยอดขาย ต.ค. F3') +
      '\nยอด ณ วันที่: ยอดขาย 15/11' + (teamName ? ' ' + teamName : '') + (months.length < 2 ? '\nเดือนต่อ ๆ ไปจะต่อท้ายตารางนี้เองค่ะ' : ''),
  }));
}

// ---------- Ai.gs ----------
/**
 * วิเคราะห์ยอดขายด้วย Claude (ไม่บังคับ)
 *
 * เปิดใช้ (เลือกอย่างใดอย่างหนึ่ง):
 *   GEMINI_API_KEY    = คีย์จาก aistudio.google.com  (Google Gemini — มีแบบฟรี)
 *   ANTHROPIC_API_KEY = คีย์จาก console.anthropic.com (Claude)
 * มีทั้งสองคีย์: เลือกด้วย AI_PROVIDER = gemini | claude (ค่าเริ่มต้นใช้ Gemini ถ้ามีคีย์)
 * ไม่มีคีย์ = ข้ามส่วนนี้ บอทยังรายงานตัวเลขตามปกติ
 * ผลวิเคราะห์ถูก cache ตามวันที่ของข้อมูล — ไฟล์เดิมถามซ้ำไม่เสียเงินซ้ำ
 */

const AI_MODEL = 'claude-opus-5-5';
const AI_API_URL = 'https://api.anthropic.com/v1/messages';

// รูปแบบที่อ่านง่ายบนมือถือ: หัวข้อ emoji + bullet สั้น ๆ + เว้นบรรทัดระหว่างหัวข้อ
const AI_FORMAT_RULES = [
  'รูปแบบคำตอบ (สำคัญมาก — คนอ่านบนมือถือ ถ้าอ่านยากจะไม่อ่าน):',
  '- แบ่งเป็นหัวข้อ แต่ละหัวข้อขึ้นต้นด้วย emoji 1 ตัว + ชื่อหัวข้อสั้น ๆ',
  '- ใต้หัวข้อเป็นบรรทัด "• " หัวข้อละไม่เกิน 3 บรรทัด',
  '- 1 บรรทัด = 1 ประเด็น ไม่เกิน 35 ตัวอักษร ห้ามเขียนเป็นประโยคยาวหรือย่อหน้า',
  '- เว้นบรรทัดว่าง 1 บรรทัดระหว่างหัวข้อ',
  '- ตัวเลข: ตันทศนิยม 1 ตำแหน่ง, % ไม่มีทศนิยม, เงินเป็น "ล้าน" ทศนิยม 1 ตำแหน่ง',
  '- ห้ามใช้ markdown (**, #, ตาราง) ห้ามขึ้นต้นด้วยคำเกริ่น',
].join('\n');

const AI_SYSTEM_PROMPT = [
  'คุณคือ "น้องขุนศึก" ผู้ช่วยผู้จัดการฝ่ายขายอาหารปลา TFM (เขต F1–F5) พูดสุภาพแบบผู้หญิง (ค่ะ/คะ)',
  'อ่านยอดขายสะสมของเดือนที่ได้รับ แล้วเขียนบทวิเคราะห์สั้น ๆ ส่งในกลุ่ม LINE ของทีมขาย',
  'ใช้ตัวเลขจากข้อมูลเท่านั้น ห้ามสมมติตัวเลข ไม่ต้องทวนตัวเลขทุกตัว เลือกเฉพาะที่สำคัญ',
  AI_FORMAT_RULES,
  'เขียนตามแบบนี้ (ข้ามหัวข้อที่ไม่มีข้อมูล):',
  '📌 ภาพรวม',
  '• คาดปิด 86% ของเป้า (ยังไม่ถึง)',
  '• ต้องเพิ่มอีก 112.6 ตัน/วัน',
  '',
  '✅ เขตที่ทำได้ดี',
  '• F5 คาดปิด 105% เกินเป้า',
  '',
  '⚠️ เขตที่ต้องเร่ง',
  '• F1 คาดปิด 42% ต้องเพิ่ม +35.6 ตัน/วัน',
  '',
  '📅 ยอดวันล่าสุด',
  '• รวม +191.8 ตัน (F3 มากสุด)',
  '',
  '💡 ทำได้ทันที',
  '• ข้อแนะนำ 1–2 ข้อ สั้น ๆ ทำได้จริง',
].join('\n');

/**
 * จัดข้อความจาก AI ให้อ่านง่ายบน LINE (กันกรณีโมเดลไม่ทำตามรูปแบบ)
 *  - ตัด markdown, เปลี่ยน -, * เป็น •
 *  - บรรทัดยาวเกิน → ตัดเป็นหลายบรรทัด (ย่อหน้าต่อ)
 *  - เว้นบรรทัดก่อนหัวข้อ, ไม่เว้นซ้ำหลายบรรทัด
 */
function tidyAiText_(text) {
  const MAX = 40;
  const out = [];
  String(text || '').replace(/\r/g, '').split('\n').forEach(function (raw) {
    let line = raw.replace(/\*\*|__|`|^#+\s*/g, '').replace(/^\s*[-*・]\s+/, '• ').replace(/\s+$/, '');
    line = line.replace(/^\s+(•)/, '$1');
    if (!line.trim()) { if (out.length && out[out.length - 1] !== '') out.push(''); return; }
    const bullet = /^• /.test(line);
    const isHeader = !bullet && /^[^฀-๿a-zA-Z0-9(]/.test(line) && line.length <= 30;
    if (isHeader && out.length && out[out.length - 1] !== '') out.push('');
    // ตัดบรรทัดยาวที่ช่องว่าง
    const indent = bullet ? '   ' : '';
    let rest = line;
    let first = true;
    while (rest.length > MAX + 8) { // เศษท้ายสั้น ๆ ไม่ต้องขึ้นบรรทัดใหม่
      let cut = rest.lastIndexOf(' ', MAX);
      if (cut < MAX * 0.5) cut = rest.indexOf(' ', MAX);
      if (cut <= 0) break;
      out.push((first ? '' : indent) + rest.slice(0, cut).trim());
      rest = rest.slice(cut + 1).trim();
      first = false;
    }
    if (rest) out.push((first ? '' : indent) + rest);
  });
  while (out.length && out[out.length - 1] === '') out.pop();
  while (out.length && out[0] === '') out.shift();
  // มีข้อที่ยาวหลายบรรทัด → เว้นบรรทัดระหว่างทุกข้อ ให้แยกกันชัด
  if (!out.some(function (l) { return /^ {3}\S/.test(l); })) return out.join('\n');
  const spaced = [];
  out.forEach(function (l, i) {
    const prev = spaced[spaced.length - 1];
    if (/^• /.test(l) && i > 0 && prev !== '' && /^( {3}\S|• )/.test(prev)) spaced.push('');
    spaced.push(l);
  });
  return spaced.join('\n');
}

/** ตัวเลขย่อสำหรับส่งให้ AI (ไม่มีข้อมูลลูกค้ารายตัว) */
function aiSalesPayload_(snap) {
  const r = function (n) { return n === null || n === undefined || isNaN(n) ? null : Math.round(n * 100) / 100; };
  const m = function (x) {
    return {
      ton: r(x.actualTon), targetTon: r(x.budgetTon), achievementPct: r(x.achievement),
      speedTonPerDay: r(x.currentSpeed), forecastTon: r(x.forecastTon), forecastPct: r(x.forecastPct),
      requiredTonPerDay: r(x.requiredSpeed),
      valueMB: snap.hasAmount ? r(x.actualAmt / 1e6) : undefined,
      forecastValueMB: snap.hasAmount ? r(x.forecastAmt / 1e6) : undefined,
      forecastValuePct: snap.hasAmount ? r(x.forecastPctAmt) : undefined,
      challengeTon: r(x.challengeTon), forecastVsChallengePct: r(x.challengePct),
      lastYearSameMonthTon: r(x.lastTon),
      lastYearSameMonthValueMB: x.lastAmt ? r(x.lastAmt / 1e6) : undefined,
    };
  };
  const out = {
    asOf: fmtDateLong_(snap.asOf),
    workingDays: { passed: snap.workingDaysPassed, total: snap.workingDaysTotal },
    total: m(snap.total),
    zones: snap.teams.map(function (t) { return Object.assign({ zone: t.name }, m(t)); }),
  };
  if (!snap.lastDay.unavailable) {
    out.lastDay = {
      ton: r(snap.lastDay.total),
      byZone: snap.lastDay.byTeam.map(function (e) { return { zone: e.name, ton: r(e.ton) }; }),
    };
  }
  return out;
}

const GEMINI_MODEL = 'gemini-flash-latest';
const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/';

/** ตัวที่ใช้: 'gemini' | 'claude' | '' (ยังไม่เปิด) */
function aiProvider_() {
  const want = String(prop_('AI_PROVIDER', '')).toLowerCase();
  const hasGemini = !!prop_('GEMINI_API_KEY', '');
  const hasClaude = !!prop_('ANTHROPIC_API_KEY', '');
  if (want === 'claude' && hasClaude) return 'claude';
  if (want === 'gemini' && hasGemini) return 'gemini';
  if (hasGemini) return 'gemini';
  if (hasClaude) return 'claude';
  return '';
}

function aiEnabled_() {
  return !!aiProvider_();
}

/** ส่งคำถามให้ AI ที่เปิดใช้อยู่ — คืนข้อความ หรือ null */
function callAi_(system, userText) {
  const p = aiProvider_();
  if (!p) return null;
  const call = function (x) { return x === 'gemini' ? callGemini_(system, userText) : callClaude_(system, userText); };
  const text = call(p);
  if (text) return text;
  // ตัวหลักล่ม → ถ้ามีคีย์อีกเจ้า ใช้เป็นตัวสำรอง
  const other = p === 'gemini' ? 'claude' : 'gemini';
  if (!prop_(other === 'gemini' ? 'GEMINI_API_KEY' : 'ANTHROPIC_API_KEY', '')) return null;
  console.warn(p + ' ไม่สำเร็จ (' + AI_LAST_ERROR + ') → ลอง ' + other);
  return call(other);
}

/** สาเหตุที่เรียก AI ไม่สำเร็จครั้งล่าสุด (ไว้บอกผู้ใช้) */
let AI_LAST_ERROR = '';

function geminiErrorText_(code, body) {
  let msg = '';
  try { msg = (JSON.parse(body).error || {}).message || ''; } catch (e) { msg = String(body || ''); }
  const hint = code === 400 && /API key/i.test(msg) ? 'คีย์ไม่ถูกต้อง — ตรวจ GEMINI_API_KEY'
    : code === 403 ? 'คีย์ไม่มีสิทธิ์ใช้ Gemini API (สร้างคีย์ใหม่ใน AI Studio)'
    : code === 404 ? 'ไม่พบโมเดล'
    : code === 429 ? 'ใช้เกินโควตาฟรี รอสักครู่แล้วลองใหม่ค่ะ'
    : code >= 500 ? 'Gemini คนใช้เยอะชั่วคราว รอสักครู่แล้วลองใหม่ค่ะ'
    : '';
  return 'Gemini ' + code + (hint ? ': ' + hint : '') + (msg && code < 429 ? ' (' + truncate_(msg, 120) + ')' : '');
}

/**
 * รายชื่อรุ่น Gemini Flash ที่คีย์นี้ใช้ได้จริง (ถาม Google ตรง ๆ แล้วจำไว้ 6 ชม.)
 * Google เปลี่ยน/ปลดรุ่นบ่อย จึงไม่ฝังชื่อรุ่นตายตัว — เรียงรุ่นใหม่สุดก่อน, ตัวเต็มก่อน lite, ตัวจริงก่อน preview
 */
function geminiModels_(key, refresh) {
  const cache = CacheService.getScriptCache();
  if (!refresh) {
    const hit = cache.get('gemini_models');
    if (hit) return JSON.parse(hit);
  }
  let names = [];
  try {
    const res = UrlFetchApp.fetch(GEMINI_API_URL.replace(/\/$/, '') + '?pageSize=200', {
      method: 'get', headers: { 'x-goog-api-key': key }, muteHttpExceptions: true,
    });
    if (res.getResponseCode() === 200) {
      names = (JSON.parse(res.getContentText()).models || [])
        .filter(function (m) {
          const n = String(m.name || '').replace(/^models\//, '');
          return /^gemini-/.test(n) && /flash/.test(n) &&
            !/image|tts|audio|live|embed|vision|learnlm|computer|robotics|exp/.test(n) &&
            (m.supportedGenerationMethods || []).indexOf('generateContent') >= 0;
        })
        .map(function (m) { return String(m.name).replace(/^models\//, ''); });
    }
  } catch (e) { console.warn('list Gemini models: ' + e); }
  const ver = function (n) { const m = n.match(/gemini-(\d+(?:\.\d+)?)/); return m ? Number(m[1]) : 0; };
  const rank = function (n) { return (/latest/.test(n) ? 0 : ver(n) * 10) - (/lite/.test(n) ? 3 : 0) - (/preview/.test(n) ? 1 : 0); };
  names.sort(function (x, y) { return rank(y) - rank(x); });
  names = uniq_(names).slice(0, 4);
  cache.put('gemini_models', JSON.stringify(names), 6 * 3600);
  return names;
}

function geminiFetch_(key, model, system, userText) {
  return UrlFetchApp.fetch(GEMINI_API_URL + encodeURIComponent(model) + ':generateContent', {
    method: 'post',
    contentType: 'application/json',
    headers: { 'x-goog-api-key': key },
    payload: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: 'user', parts: [{ text: userText }] }],
      generationConfig: { maxOutputTokens: 8192, temperature: 0.3 },
    }),
    muteHttpExceptions: true,
  });
}

/**
 * เรียก Google Gemini (ตัวฟรี) — ลองรุ่นที่ใช้ได้ทีละตัว
 * 404 (รุ่นถูกปลด) / 429 (โควตารุ่นนี้หมด) / 5xx (คนใช้เยอะ) → ข้ามไปรุ่นถัดไป
 * รุ่นที่ตอบได้จะถูกจำไว้ใช้ก่อนในครั้งหน้า
 */
function callGemini_(system, userText) {
  const key = prop_('GEMINI_API_KEY', '');
  if (!key) return null;
  const cache = CacheService.getScriptCache();
  const userModel = prop_('GEMINI_MODEL', '');
  const queue = uniq_([cache.get('gemini_ok'), userModel].concat(geminiModels_(key), [GEMINI_MODEL, 'gemini-flash-lite-latest'])
    .filter(function (m) { return m; }));
  const tried = {};
  let err = '';
  let busy = [];
  let refreshed = false;
  for (let i = 0; i < queue.length && i < 8; i++) {
    const model = queue[i];
    if (tried[model]) continue;
    tried[model] = true;
    const res = geminiFetch_(key, model, system, userText);
    const code = res.getResponseCode();
    if (code !== 200) {
      const body = res.getContentText();
      console.warn('Gemini ' + model + ' → ' + code);
      if (code === 404) {
        // Google มักบอกชื่อรุ่นใหม่มาในข้อความ เช่น "use models/gemini-x.y-flash"
        const sug = String(body).match(/models\/(gemini-[\w.\-]+)/g) || [];
        sug.forEach(function (x) { const n = x.replace('models/', ''); if (!tried[n]) queue.splice(i + 1, 0, n); });
        if (!refreshed) { refreshed = true; geminiModels_(key, true).forEach(function (n) { if (!tried[n]) queue.push(n); }); }
        if (cache.get('gemini_ok') === model) cache.remove('gemini_ok');
        if (!err) err = geminiErrorText_(code, body);
        continue;
      }
      if (code === 429 || code >= 500) { busy.push(model); err = geminiErrorText_(code, body); continue; }
      AI_LAST_ERROR = geminiErrorText_(code, body); // คีย์ผิด/ไม่มีสิทธิ์ — ลองรุ่นอื่นก็ไม่ช่วย
      console.error(AI_LAST_ERROR);
      return null;
    }
    const text = geminiText_(res.getContentText());
    if (text) { cache.put('gemini_ok', model, 6 * 3600); return text; }
  }
  // ทุกรุ่นยุ่งพร้อมกัน → พักสั้น ๆ แล้วลองรุ่นแรกที่ยังมีอยู่อีกครั้ง
  if (busy.length) {
    Utilities.sleep(2000);
    const res = geminiFetch_(key, busy[0], system, userText);
    if (res.getResponseCode() === 200) {
      const text = geminiText_(res.getContentText());
      if (text) { cache.put('gemini_ok', busy[0], 6 * 3600); return text; }
    } else err = geminiErrorText_(res.getResponseCode(), res.getContentText());
  }
  AI_LAST_ERROR = AI_LAST_ERROR || err || 'Gemini ไม่ตอบ';
  console.error(AI_LAST_ERROR);
  return null;
}

/** ดึงข้อความคำตอบ (ตัดส่วน "คิด" ออก) — ไม่มีคำตอบ → null + เก็บสาเหตุ */
function geminiText_(raw) {
  const body = JSON.parse(raw);
  if (body.promptFeedback && body.promptFeedback.blockReason) {
    AI_LAST_ERROR = 'Gemini ปฏิเสธคำถาม (' + body.promptFeedback.blockReason + ')';
    return null;
  }
  const cand = (body.candidates || [])[0];
  const text = cand && cand.content ? (cand.content.parts || []).filter(function (p) { return p.text && !p.thought; })
    .map(function (p) { return p.text; }).join('').trim() : '';
  if (!text) AI_LAST_ERROR = 'Gemini ไม่ส่งคำตอบกลับ' + (cand && cand.finishReason ? ' (' + cand.finishReason + ')' : '');
  return text || null;
}

/** รันจาก Apps Script เพื่อทดสอบ AI — ดูผลใน "บันทึกการดำเนินการ" */
function testAi() {
  console.log('ตัว AI: ' + (aiProvider_() || 'ยังไม่ได้ใส่คีย์'));
  if (prop_('GEMINI_API_KEY', '')) console.log('รุ่น Gemini ที่ใช้ได้: ' + geminiModels_(prop_('GEMINI_API_KEY', ''), true).join(', '));
  AI_LAST_ERROR = '';
  const t = callAi_('ตอบสั้น ๆ ภาษาไทย', 'สวัสดี ทดสอบระบบ');
  console.log(t ? '✅ AI ตอบ: ' + t : '❌ ไม่สำเร็จ: ' + AI_LAST_ERROR);
}

/** เรียก Claude Messages API — คืนข้อความ หรือ null ถ้าไม่มีคีย์/เรียกไม่สำเร็จ */
function callClaude_(system, userText) {
  const key = prop_('ANTHROPIC_API_KEY', '');
  if (!key) return null;
  const res = UrlFetchApp.fetch(AI_API_URL, {
    method: 'post',
    contentType: 'application/json',
    headers: {
      'x-api-key': key,
      'anthropic-version': '2026-10-21',
      'anthropic-beta': 'server-side-fallback-2026-07-01',
    },
    payload: JSON.stringify({
      model: prop_('AI_MODEL', AI_MODEL),
      max_tokens: 16000,
      output_config: { effort: 'low' },
      fallbacks: 'default',
      system: system,
      messages: [{ role: 'user', content: userText }],
    }),
    muteHttpExceptions: true,
  });
  const code = res.getResponseCode();
  if (code !== 200) {
    AI_LAST_ERROR = 'Claude ' + code + ': ' + truncate_(res.getContentText(), 140);
    console.error(AI_LAST_ERROR);
    return null;
  }
  const body = JSON.parse(res.getContentText());
  if (body.stop_reason === 'refusal') {
    console.warn('Claude refused: ' + JSON.stringify(body.stop_details || {}));
    return null;
  }
  const text = (body.content || []).filter(function (b) { return b.type === 'text'; })
    .map(function (b) { return b.text; }).join('\n').trim();
  return text || null;
}

function hashString_(s) {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36) + '_' + s.length;
}

/**
 * บทวิเคราะห์ยอดจาก AI — ข้อมูลชุดเดียวกันใช้บทวิเคราะห์เดิม (เก็บใน cache 6 ชม. + Script Properties)
 * cachedOnly = true: ไม่เรียก AI ใหม่ (ใช้ตอนพิมพ์ "ยอดขาย" ให้ตอบไว ไม่ต้องรอ AI)
 */
/** บทวิเคราะห์ AI ท้ายรายงานยอด — ปิดไว้ (ตั้ง AI_ANALYSIS = true เพื่อเปิด) · ถาม AI ด้วยการแท็กยังใช้ได้ */
function aiAnalysisOn_() {
  return flag_('AI_ANALYSIS', false);
}

function aiSalesComment_(snap, cachedOnly) {
  if (!snap || snap.source !== 'sheet' || !aiEnabled_() || !aiAnalysisOn_()) return null;
  const payload = JSON.stringify(aiSalesPayload_(snap));
  const cache = CacheService.getScriptCache();
  const key = 'ai_sales_' + aiProvider_() + '_' + hashString_(payload);
  const hit = cache.get(key);
  if (hit) return hit;
  if (prop_('AI_SALES_KEY', '') === key) {
    const saved = prop_('AI_SALES_TEXT', '');
    if (saved) { cache.put(key, saved, 21600); return saved; }
  }
  if (cachedOnly) return null;
  let text = null;
  try {
    text = callAi_(AI_SYSTEM_PROMPT, 'ข้อมูลยอดขาย (JSON):\n' + payload);
  } catch (e) {
    console.error('AI: ' + (e && e.message || e));
  }
  if (!text) return null;
  const msg = '🤖 วิเคราะห์โดย AI\n\n' + truncate_(tidyAiText_(text), 3000);
  cache.put(key, msg, 21600);
  try { setProp_('AI_SALES_KEY', key); setProp_('AI_SALES_TEXT', msg); } catch (e) { /* ไม่เป็นไร */ }
  return msg;
}


// ---------------------------------------------------------------- ถามบอทเป็นภาษาธรรมดา

const AI_QA_SYSTEM_PROMPT = [
  'คุณคือ "น้องขุนศึก" ผู้ช่วยทีมขายอาหารปลา TFM (เขต F1–F5) ตอบในกลุ่ม LINE ของทีม',
  'พูดสุภาพแบบผู้หญิง ใช้ค่ะ/คะ ให้ถูกต้อง (ค่ะ = บอกเล่า, คะ = คำถาม)',
  'ตอบจากข้อมูล JSON ที่ให้เท่านั้น ถ้าข้อมูลไม่พอให้บอกตรง ๆ ว่าไม่มีข้อมูลนั้น ห้ามเดาตัวเลข คำนวณให้ถูก',
  'หน่วย: ตัน และมูลค่าเป็นล้านบาท (ฟิลด์ *MB) — วันทำงานนับ จ.–ส. · ราคาปลา (fishPricesLast3Months) เป็นบาท/กก. ราคาสุดท้ายของเดือน',
  'แบรนด์อาหาร (feedBrands.tonsByZoneSpeciesBrand) แต่ละบรรทัด = เขต|ชนิดปลา|แบรนด์|ตัน ของช่วง period · *ByCustomer* = ลูกค้า|เซลส์|เขต|ชนิดปลา|แบรนด์|(เบอร์)|ตัน',
  'นัดหมาย (appointmentsNext14Days) และแชทของทีม (teamChatLast3Days) จดอัตโนมัติจากข้อความในกลุ่ม — อ้างวันที่/ชื่อคนตามข้อมูล',
  AI_FORMAT_RULES,
  'บรรทัดแรก = คำตอบตรง ๆ 1 บรรทัด (เช่น "F5 น่าจะปิดได้ตามเป้าค่ะ ✅") แล้วเว้นบรรทัด ตามด้วยหัวข้อรายละเอียด',
  'ทั้งหมดไม่เกิน 12 บรรทัด',
].join('\n');

/** ข้อมูลที่ส่งให้ AI ตอบคำถาม: เขต, เซลส์, ลูกค้า (ยอดเดือนนี้), วันเกิด 30 วัน, เยี่ยมล่าสุด */
function aiQaPayload_(snap, now, source, question) {
  const r = function (n) { return n === null || n === undefined || isNaN(n) ? null : Math.round(n * 100) / 100; };
  const out = { today: fmtDateLong_(now) };
  if (snap && snap.source === 'sheet') {
    Object.assign(out, aiSalesPayload_(snap));
    out.salespeople = snap.salesList.slice(0, 60).map(function (s) {
      return { name: s.name, zone: s.team, ton: r(s.actualTon), forecastTon: r(s.forecastTon) };
    });
    const cust = {};
    snap.monthRows.forEach(function (x) {
      if (!x.customer) return;
      const c = cust[x.customer] || (cust[x.customer] = { name: x.customer, zone: x.team, sales: x.sales, ton: 0 });
      c.ton += x.ton;
    });
    out.customersThisMonth = Object.keys(cust).map(function (k) { return cust[k]; })
      .sort(function (a, b) { return b.ton - a.ton; }).slice(0, 250)
      .map(function (c) { return { name: c.name, zone: c.zone, sales: c.sales, ton: r(c.ton) }; });
    if (snap.detailAsOf) out.customerDataAsOf = fmtDateLong_(snap.detailAsOf);
  } else {
    out.sales = 'ยังไม่มีไฟล์ยอดขาย';
  }
  try {
    const today = startOfDay_(now);
    out.birthdaysNext30Days = upcomingBirthdays_(readBirthdays_(), today, 30).map(function (e) {
      return { customers: e.customers, owner: e.owner, zones: e.zones, date: fmtDate_(e.date) };
    });
  } catch (e) { /* ignore */ }
  try {
    const fp = aiPricePayload_();
    if (fp) out.fishPricesLast3Months = fp;
  } catch (e) { /* ignore */ }
  try {
    const brands = aiBrandPayload_(question || '');
    if (brands) out.feedBrands = brands;
  } catch (e) { /* ignore */ }
  try {
    const since = addDays_(startOfDay_(now), -30);
    out.visitsLast30Days = readVisits_().filter(function (v) { return v.at >= since; }).slice(-150).map(function (v) {
      return { date: fmtDate_(v.at), sales: v.sales, customer: v.customer, zone: v.zone, note: truncate_(v.note, 100) };
    });
  } catch (e) { /* ignore */ }
  try {
    const appts = aiApptPayload_(now, source);
    if (appts.length) out.appointmentsNext14Days = appts;
    const chat = aiNotesPayload_(now, source);
    if (chat.length) out.teamChatLast3Days = chat;
  } catch (e) { /* ignore */ }
  return out;
}

/** ตอบคำถามภาษาธรรมดา (ต้องมี GEMINI_API_KEY หรือ ANTHROPIC_API_KEY) */
function askBot_(question, now, source) {
  if (!aiEnabled_()) {
    return 'น้องขุนศึกยังตอบคำถามแบบนี้ไม่ได้ค่ะ\nพิมพ์ "เมนู" เพื่อดูคำสั่งที่ใช้ได้นะคะ';
  }
  let snap = null;
  try { snap = getSalesSnapshot_(); } catch (e) { /* ignore */ }
  const payload = JSON.stringify(aiQaPayload_(snap, now, source, question));
  let text = null;
  AI_LAST_ERROR = '';
  try {
    text = callAi_(AI_QA_SYSTEM_PROMPT, 'ข้อมูล (JSON):\n' + payload + '\n\nคำถาม: ' + question);
  } catch (e) {
    AI_LAST_ERROR = String(e && e.message || e);
    console.error('AI Q&A: ' + AI_LAST_ERROR);
  }
  return text ? '🤖 ' + truncate_(tidyAiText_(text), 3500)
    : 'ขออภัยค่ะ ตอนนี้น้องขุนศึกตอบไม่ได้ ลองใหม่อีกครั้งนะคะ' + (AI_LAST_ERROR ? '\n(สาเหตุ: ' + AI_LAST_ERROR + ')' : '');
}

// ---------- Birthdays.gs ----------
/**
 * แจ้งเตือนวันเกิดลูกค้า (เฉพาะวันเกิด ไม่มียอดขาย)
 *
 * ข้อมูล: Google Sheet ที่ Script Property BIRTHDAY_SHEET_ID (แท็บ "วันเกิด" หรือแท็บแรก)
 * คอลัมน์: เขต | รหัสลูกค้า | ชื่อลูกค้า | ชื่อเจ้าของ | วัน | เดือน | ปีเกิด (พ.ศ.) | วันเกิด | เบอร์โทร
 * (ถ้าช่อง วัน/เดือน ว่าง จะอ่านจากช่อง "วันเกิด" เช่น 23/11/2510, 3/ส.ค/2500, 24/10)
 *
 * ทุกเช้าบอทส่งรายการวันเกิดตั้งแต่วันนี้ไปอีก BIRTHDAY_DAYS_AHEAD วัน (ค่าเริ่มต้น 7)
 */

const BIRTHDAY_SHEET = 'วันเกิด';
const BIRTHDAY_DAYS_AHEAD = 7;

const TH_MONTH_ALIASES = {
  'มค': 1, 'มกราคม': 1, 'กพ': 2, 'กุมภาพันธ์': 2, 'มีค': 3, 'มีนาคม': 3, 'เมย': 4, 'เมษายน': 4,
  'พค': 5, 'พฤษภาคม': 5, 'มิย': 6, 'มิถุนายน': 6, 'กค': 7, 'กรกฎาคม': 7, 'สค': 8, 'สิงหาคม': 8,
  'กย': 9, 'กันยายน': 9, 'ตค': 10, 'ตุลาคม': 10, 'พย': 11, 'พฤศจิกายน': 11, 'ธค': 12, 'ธันวาคม': 12,
  // แบบพูด/พิมพ์สั้น: 5 ธันวา · ยอดขาย ตุลา
  'มกรา': 1, 'กุมภา': 2, 'มีนา': 3, 'เมษา': 4, 'พฤษภา': 5, 'มิถุนา': 6, 'กรกฎา': 7, 'สิงหา': 8, 'กันยา': 9, 'ตุลา': 10,
  'พฤศจิกา': 11, 'ธันวา': 12,
};

function thaiMonth_(s) {
  const k = String(s || '').replace(/[.\s]/g, '');
  return TH_MONTH_ALIASES[k] || null;
}

/** วันเกิดเป็น { day, month } — ใช้แค่วัน/เดือน */
function parseBirthday_(v) {
  if (v === null || v === undefined || v === '') return null;
  if (typeof v.getTime === 'function') return isNaN(v.getTime()) ? null : { day: v.getDate(), month: v.getMonth() + 1 };
  const s = String(v).replace(/ /g, ' ').trim();
  let m = s.match(/^(\d{1,2})\s*[\/\-. ]\s*([^\d\/\-]+?)\s*(?:[\/\-. ]\s*\d{2,4})?$/);
  if (m) {
    const mo = thaiMonth_(m[2]);
    if (mo) return validBirthday_(Number(m[1]), mo);
  }
  m = s.match(/^(\d{1,2})\s*[\/\-.]\s*(\d{1,2})(?:\s*[\/\-.]\s*\d{2,4})?$/);
  if (m) return validBirthday_(Number(m[1]), Number(m[2]));
  return null;
}

function validBirthday_(day, month) {
  if (month < 1 || month > 12 || day < 1) return null;
  const max = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
  return day <= max ? { day: day, month: month } : null;
}

/** อ่านรายชื่อ → รวมลูกค้าหลายรหัสที่เป็นเจ้าของคนเดียวกัน วันเกิดเดียวกัน */
function readBirthdays_() {
  const id = prop_('BIRTHDAY_SHEET_ID', '');
  const ss = id ? SpreadsheetApp.openById(id) : birthdaySpreadsheet_();
  if (!ss) return [];
  const sh = ss.getSheetByName(BIRTHDAY_SHEET) || (id && ss.getSheets ? ss.getSheets()[0] : null);
  if (!sh) return [];
  const values = sh.getDataRange().getValues();
  if (values.length < 2) return [];
  const h = values[0].map(function (x) { return cleanText_(x); });
  const col = function (names) {
    for (let i = 0; i < names.length; i++) {
      const idx = h.indexOf(names[i]);
      if (idx >= 0) return idx;
    }
    return -1;
  };
  const c = {
    zone: col(['เขต', 'ทีม']), customer: col(['ชื่อลูกค้า', 'Name', 'ลูกค้า']),
    owner: col(['ชื่อเจ้าของ', 'ชื่อ นามสกุลเจ้าของ']), day: col(['วัน']), month: col(['เดือน']),
    raw: col(['วันเกิด']), tel: col(['เบอร์โทร', 'Tel']),
  };
  const groups = {};
  const order = [];
  values.slice(1).forEach(function (v) {
    const get = function (k) { return c[k] >= 0 ? v[c[k]] : ''; };
    let bd = null;
    const d = Number(get('day'));
    const mo = Number(get('month'));
    if (d && mo) bd = validBirthday_(d, mo);
    if (!bd) bd = parseBirthday_(get('raw'));
    const customer = cleanText_(get('customer'));
    const owner = cleanText_(get('owner'));
    if (!bd || !customer) return;
    if (/non ?active|หยุดซื้อ/i.test(owner)) return;
    const key = (owner || customer) + '|' + bd.day + '/' + bd.month;
    if (!groups[key]) {
      groups[key] = { owner: owner, customers: [], zones: [], day: bd.day, month: bd.month, tel: cleanText_(get('tel')) };
      order.push(key);
    }
    const g = groups[key];
    if (g.customers.indexOf(customer) < 0) g.customers.push(customer);
    const z = normZone_(get('zone'));
    if (z && g.zones.indexOf(z) < 0) g.zones.push(z);
  });
  return order.map(function (k) { return groups[k]; });
}

function birthdaySpreadsheet_() {
  try { return spreadsheet_(); } catch (e) { return null; }
}

/** วันเกิดรอบถัดไป (ปีนี้ ถ้าผ่านไปแล้วเป็นปีหน้า) — 29 ก.พ. ปีที่ไม่มี = 28 ก.พ. */
function nextBirthday_(b, today) {
  const make = function (y) {
    let d = new Date(y, b.month - 1, b.day);
    if (d.getMonth() !== b.month - 1) d = new Date(y, b.month - 1, 28);
    return d;
  };
  let d = make(today.getFullYear());
  if (d < today) d = make(today.getFullYear() + 1);
  return d;
}

/** "วันจันทร์ที่ 23/11/69" */
function fmtBirthdayDate_(d) {
  return 'วัน' + TH_DAYS[d.getDay()] + 'ที่ ' + pad2_(d.getDate()) + '/' + pad2_(d.getMonth() + 1) + '/' +
    String(d.getFullYear() + 543).slice(-2);
}

// ---------------------------------------------------------------- การ์ดวันเกิด (แบบเดียวกับรายงานยอด)

const BIRTHDAYS_PER_CARD = 20;

/** วันนี้ / พรุ่งนี้ / อีก n วัน / ผ่านมาแล้ว */
function birthdayWhen_(diff) {
  if (diff === 0) return { t: '🎉 วันนี้', color: FX.red, bold: true };
  if (diff === 1) return { t: 'พรุ่งนี้', color: FX.amber, bold: true };
  if (diff < 0) return { t: 'ผ่านมาแล้ว', color: FX.muted };
  return { t: 'อีก ' + diff + ' วัน', color: FX.sub };
}

/** 1 แถว: [วันเกิด + อีกกี่วัน] [ลูกค้า + เจ้าของ] [เขต] — วันนี้ไฮไลต์สีชมพู */
function birthdayRow_(e, today) {
  const diff = dayDiff_(e.date, today);
  const when = birthdayWhen_(diff);
  const left = fxBox_('vertical', [
    fxText_(fmtDate_(e.date), { size: 'sm', weight: 'bold', color: FX.text, wrap: true }),
    fxText_(when.t, { size: 'xs', color: when.color, weight: when.bold ? 'bold' : undefined }),
  ], { flex: 5 });
  const mid = [fxText_(e.customers.join(', '), { size: 'sm', weight: 'bold', color: FX.text, wrap: true })];
  if (e.owner && e.customers.indexOf(e.owner) < 0) mid.push(fxText_('👤 ' + e.owner, { size: 'xs', color: FX.sub, wrap: true }));
  const today0 = diff === 0;
  return fxBox_('horizontal', [
    left,
    fxBox_('vertical', mid, { flex: 10 }),
    fxText_(e.zones.join(', ') || '-', { size: 'xs', color: FX.sub, flex: 2, align: 'end' }),
  ], { spacing: 'md', margin: 'md', paddingAll: today0 ? 'sm' : undefined,
    backgroundColor: today0 ? '#FFF1F2' : undefined, cornerRadius: today0 ? 'md' : undefined });
}

/**
 * การ์ดวันเกิด เรียงตามวัน แยกหัวข้อตามเดือน (การ์ดละ 20 ราย)
 * คืน null ถ้าไม่มีรายการและไม่ได้ส่ง emptyText
 */
function formatBirthdays_(title, entries, today, emptyText, lines) {
  if (!entries.length) return emptyText === undefined ? null : title + '\n' + emptyText;
  entries.sort(function (a, b) { return a.date - b.date || a.customers[0].localeCompare(b.customers[0], 'th'); });
  const todays = entries.filter(function (e) { return dayDiff_(e.date, today) === 0; });
  const alt = title + ' (' + entries.length + ' ราย)' +
    (todays.length ? ' · วันนี้: ' + todays.map(function (e) { return e.owner || e.customers[0]; }).join(', ') : '');
  const cards = [];
  for (let i = 0; i < entries.length && cards.length < 5; i += BIRTHDAYS_PER_CARD) {
    const part = entries.slice(i, i + BIRTHDAYS_PER_CARD);
    const body = [fxBox_('horizontal', [
      fxText_('วันเกิด', { size: 'xxs', color: FX.muted, weight: 'bold', flex: 5 }),
      fxText_('ลูกค้า · เจ้าของ', { size: 'xxs', color: FX.muted, weight: 'bold', flex: 10 }),
      fxText_('เขต', { size: 'xxs', color: FX.muted, weight: 'bold', flex: 2, align: 'end' }),
    ], { spacing: 'md' })];
    let month = -1;
    part.forEach(function (e) {
      if (e.date.getMonth() !== month) {
        month = e.date.getMonth();
        body.push(fxText_('📅 เดือน ' + TH_MONTHS_SHORT[month] + ' ' + String(e.date.getFullYear() + 543).slice(-2),
          { size: 'sm', weight: 'bold', color: FX.text, margin: 'lg' }));
        body.push(fxSep_('sm'));
      } else {
        body.push(fxSep_('md'));
      }
      body.push(birthdayRow_(e, today));
    });
    const more = entries.length - (i + part.length);
    const isLast = i + BIRTHDAYS_PER_CARD >= entries.length || cards.length === 4;
    cards.push(fxMessage_(alt, fxBubble_({
      title: title + (i ? ' (ต่อ)' : ''),
      lines: i ? ['ลำดับ ' + (i + 1) + '–' + (i + part.length) + ' จาก ' + entries.length]
        : [entries.length + ' ราย' + (lines && lines.length ? ' · ' + lines.join(' · ') : '')],
      body: body,
      footer: isLast ? (more > 0 ? '…และอีก ' + more + ' ราย'
        : 'พิมพ์ "วันเกิด" ดู 30 วันข้างหน้า · "วันเกิด ' + TH_MONTHS_SHORT[(today.getMonth() + 1) % 12] + '" ดูทั้งเดือน') : undefined,
    })));
  }
  return cards.length === 1 ? cards[0] : cards;
}

function upcomingBirthdays_(list, today, days) {
  const end = addDays_(today, days);
  return list.map(function (b) { return Object.assign({ date: nextBirthday_(b, today) }, b); })
    .filter(function (e) { return e.date < end; });
}

/** ข้อความแจ้งเตือนตอนเช้า (null = ไม่มีใครเกิดในช่วงนี้) */
function buildBirthdayAlert_(now) {
  const today = startOfDay_(now);
  const days = Number(prop_('BIRTHDAY_DAYS_AHEAD', BIRTHDAY_DAYS_AHEAD));
  const list = upcomingBirthdays_(readBirthdays_(), today, days);
  return formatBirthdays_('🎂 วันเกิดลูกค้า ' + days + ' วันข้างหน้า', list, today, undefined,
    [fmtDate_(today) + ' – ' + fmtDate_(addDays_(today, days - 1))]);
}

/** "พ.ย.", "พฤศจิกายน", "11", "เดือนนี้", "เดือนหน้า" → 1..12 */
function parseMonthArg_(s, now) {
  const t = String(s || '').trim();
  if (!t || t === 'เดือนนี้') return now.getMonth() + 1;
  if (t === 'เดือนหน้า') return (now.getMonth() + 1) % 12 + 1;
  if (/^\d{1,2}$/.test(t) && Number(t) >= 1 && Number(t) <= 12) return Number(t);
  return thaiMonth_(t.replace(/^เดือน/, ''));
}

/** คำสั่ง "วันเกิด" (30 วันข้างหน้า) / "วันเกิด ธ.ค." (ทั้งเดือน) */
function birthdayCommand_(arg, now) {
  const today = startOfDay_(now);
  const all = readBirthdays_();
  if (!all.length) return 'ยังไม่มีข้อมูลวันเกิดลูกค้าค่ะ';
  if (!arg) {
    return formatBirthdays_('🎂 วันเกิดลูกค้า 30 วันข้างหน้า', upcomingBirthdays_(all, today, 30), today, 'ไม่มีลูกค้าเกิดใน 30 วันนี้ค่ะ',
      [fmtDate_(today) + ' – ' + fmtDate_(addDays_(today, 29))]);
  }
  const month = parseMonthArg_(arg, now);
  if (!month) return null;
  // ทั้งเดือน (ปีนี้ ถ้าเดือนผ่านไปแล้วเป็นปีหน้า)
  const year = month - 1 < today.getMonth() ? today.getFullYear() + 1 : today.getFullYear();
  const entries = all.filter(function (b) { return b.month === month; }).map(function (b) {
    let d = new Date(year, b.month - 1, b.day);
    if (d.getMonth() !== b.month - 1) d = new Date(year, b.month - 1, 28);
    return Object.assign({ date: d }, b);
  });
  return formatBirthdays_('🎂 วันเกิดลูกค้า เดือน ' + TH_MONTHS_SHORT[month - 1], entries, today, 'ไม่มีลูกค้าเกิดในเดือนนี้ค่ะ');
}

// ---------------------------------------------------------------- เพิ่ม / ลบวันเกิดจากห้องสั่งการ

const BIRTHDAY_HEADERS = ['เขต', 'รหัสลูกค้า', 'ชื่อลูกค้า', 'ชื่อเจ้าของ', 'วัน', 'เดือน', 'ปีเกิด (พ.ศ.)', 'วันเกิด', 'เบอร์โทร'];

/** แท็บวันเกิดที่บอทอ่าน (BIRTHDAY_SHEET_ID หรือชีทบอท) — ไม่มีแท็บในชีทบอทจะสร้างให้ */
function birthdaySheetForWrite_() {
  const id = prop_('BIRTHDAY_SHEET_ID', '');
  const ss = id ? SpreadsheetApp.openById(id) : spreadsheet_();
  let sh = ss.getSheetByName(BIRTHDAY_SHEET) || (id && ss.getSheets ? ss.getSheets()[0] : null);
  if (!sh) {
    sh = ss.insertSheet(BIRTHDAY_SHEET);
    sh.appendRow(BIRTHDAY_HEADERS);
  }
  return sh;
}

/**
 * 1 บรรทัด: "F3 ร้านกุ้งทอง 5/12 คุณมะลิ 081-234-5678" (เขต/เจ้าของ/เบอร์ ไม่ใส่ก็ได้)
 * วันเกิด: 5/12 · 5/12/2520 · 5 ธ.ค. · 5 ธันวาคม → { zone, customer, owner, tel, day, month } | { error }
 */
function parseBirthdayLine_(line) {
  const tokens = String(line || '').replace(/ /g, ' ').trim().split(/\s+/).filter(Boolean);
  let zone = '';
  let tel = '';
  let bd = null;
  let at = -1;
  const rest = [];
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (!zone && /^(?:f|fish|เขต)\s*[1-5]$/i.test(t)) { zone = 'F' + t.slice(-1); continue; }
    if (/^0[\d-]{8,11}$/.test(t) && t.replace(/-/g, '').length >= 9) { tel = t; continue; }
    if (!bd && /^\d{1,2}[\/\-.]\d{1,2}([\/\-.]\d{2,4})?$/.test(t)) { bd = parseBirthday_(t); if (bd) { at = rest.length; continue; } }
    if (!bd && /^\d{1,2}$/.test(t) && i + 1 < tokens.length && thaiMonth_(tokens[i + 1])) {
      bd = validBirthday_(Number(t), thaiMonth_(tokens[i + 1]));
      if (bd) { at = rest.length; i++; if (i + 1 < tokens.length && /^\d{4}$/.test(tokens[i + 1])) i++; continue; }
    }
    rest.push(t);
  }
  if (!bd) return { error: 'ไม่พบวันเกิด (ใส่แบบ 5/12 หรือ 5 ธ.ค.)' };
  const customer = rest.slice(0, at).join(' ');
  const owner = rest.slice(at).join(' ');
  if (!customer) return { error: 'ไม่พบชื่อลูกค้า (ใส่ชื่อก่อนวันเกิด)' };
  return { zone: zone, customer: customer, owner: owner, tel: tel, day: bd.day, month: bd.month };
}

const ADD_BIRTHDAY_HELP = 'พิมพ์แบบนี้ค่ะ (เขต · ชื่อลูกค้า · วันเกิด · ชื่อเจ้าของ · เบอร์ — เขต/เจ้าของ/เบอร์ ไม่ใส่ก็ได้)\n' +
  'เพิ่มวันเกิด F3 ร้านกุ้งทอง 5/12 คุณมะลิ 0812345678\n\nหลายรายพิมพ์บรรทัดละราย:\nเพิ่มวันเกิด\nF3 ร้านกุ้งทอง 5/12\nF5 ฟาร์มปลาดี 10 ม.ค. คุณสมชาย';

/** "เพิ่มวันเกิด ..." (บรรทัดละราย) → เขียนลงแท็บวันเกิด */
function addBirthdays_(text, now) {
  const lines = String(text || '').split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean);
  if (!lines.length) return ADD_BIRTHDAY_HELP;
  let sh;
  try { sh = birthdaySheetForWrite_(); } catch (e) {
    return '⚠️ เปิดชีทวันเกิดไม่ได้ค่ะ (' + (e && e.message || e) + ')\nเช็กว่าบัญชีที่ติดตั้งบอทแก้ไขชีท BIRTHDAY_SHEET_ID ได้';
  }
  const values = sh.getDataRange().getValues();
  const h = (values[0] || []).map(function (x) { return cleanText_(x); });
  const col = function (names) { for (let i = 0; i < names.length; i++) { const k = h.indexOf(names[i]); if (k >= 0) return k; } return -1; };
  const c = { zone: col(['เขต', 'ทีม']), customer: col(['ชื่อลูกค้า', 'Name', 'ลูกค้า']), owner: col(['ชื่อเจ้าของ', 'ชื่อ นามสกุลเจ้าของ']),
    day: col(['วัน']), month: col(['เดือน']), raw: col(['วันเกิด']), tel: col(['เบอร์โทร', 'Tel']) };
  if (c.customer < 0 || (c.day < 0 && c.raw < 0)) return '⚠️ แท็บวันเกิดไม่มีคอลัมน์ "ชื่อลูกค้า" / "วัน" "เดือน" ค่ะ';
  const width = Math.max(h.length, 1);
  const existing = readBirthdays_();
  const today = startOfDay_(now);
  const added = [];
  const bad = [];
  lines.forEach(function (line) {
    const r = parseBirthdayLine_(line);
    if (r.error) { bad.push('• ' + line + ' — ' + r.error); return; }
    const dup = existing.some(function (b) {
      return b.day === r.day && b.month === r.month && b.customers.some(function (x) { return normName_(x) === normName_(r.customer); });
    });
    if (dup) { bad.push('• ' + r.customer + ' — มีวันเกิดนี้อยู่แล้ว'); return; }
    const row = [];
    for (let i = 0; i < width; i++) row.push('');
    const put = function (k, v) { if (c[k] >= 0) row[c[k]] = v; };
    put('zone', r.zone); put('customer', r.customer); put('owner', r.owner); put('tel', r.tel);
    if (c.day >= 0 && c.month >= 0) { put('day', r.day); put('month', r.month); }
    put('raw', r.day + '/' + r.month);
    sh.appendRow(row);
    const next = nextBirthday_({ day: r.day, month: r.month }, today);
    const days = Math.round((next - today) / 86400000);
    added.push('• ' + r.customer + (r.zone ? ' [' + r.zone + ']' : '') + ' · ' + r.day + ' ' + TH_MONTHS_SHORT[r.month - 1] +
      (r.owner ? ' · ' + r.owner : '') + (days === 0 ? ' 🎉 วันนี้!' : days <= BIRTHDAY_DAYS_AHEAD ? ' (อีก ' + days + ' วัน)' : ''));
  });
  const out = [];
  if (added.length) out.push('🎂 เพิ่มวันเกิดแล้ว ' + added.length + ' รายค่ะ', added.join('\n'));
  if (bad.length) out.push((added.length ? '\n' : '') + '⚠️ ไม่ได้เพิ่ม ' + bad.length + ' รายการ', bad.join('\n'));
  if (!added.length && bad.some(function (b) { return !/มีวันเกิดนี้อยู่แล้ว/.test(b); })) out.push('\n' + ADD_BIRTHDAY_HELP);
  if (added.length) out.push('\nน้องขุนศึกจะแจ้งในข้อความเช้าล่วงหน้า ' + BIRTHDAY_DAYS_AHEAD + ' วัน · ดูทั้งหมด: วันเกิด');
  return out.join('\n');
}

/** "ลบวันเกิด ร้านกุ้งทอง" → ลบทุกแถวของลูกค้าชื่อนี้ */
function deleteBirthdays_(name) {
  const q = normName_(name);
  if (!q) return 'พิมพ์ ลบวันเกิด <ชื่อลูกค้า> ค่ะ';
  let sh;
  try { sh = birthdaySheetForWrite_(); } catch (e) { return '⚠️ เปิดชีทวันเกิดไม่ได้ค่ะ (' + (e && e.message || e) + ')'; }
  const values = sh.getDataRange().getValues();
  const h = (values[0] || []).map(function (x) { return cleanText_(x); });
  let cc = -1;
  ['ชื่อลูกค้า', 'Name', 'ลูกค้า'].forEach(function (n) { if (cc < 0) cc = h.indexOf(n); });
  if (cc < 0) return '⚠️ แท็บวันเกิดไม่มีคอลัมน์ "ชื่อลูกค้า" ค่ะ';
  const rows = [];
  for (let i = values.length - 1; i >= 1; i--) if (normName_(cleanText_(values[i][cc])) === q) rows.push(i + 1);
  if (!rows.length) {
    const like = values.slice(1).map(function (v) { return cleanText_(v[cc]); })
      .filter(function (n) { return n && normName_(n).indexOf(q) >= 0; }).slice(0, 5);
    return 'ไม่พบลูกค้าชื่อ "' + name + '" ในวันเกิดค่ะ' + (like.length ? '\nหมายถึง: ' + like.join(', ') + ' ?' : '');
  }
  rows.forEach(function (r) { sh.deleteRow(r); });
  return '🗑️ ลบวันเกิด "' + cleanText_(values[rows[0] - 1][cc]) + '" แล้วค่ะ' + (rows.length > 1 ? ' (' + rows.length + ' แถว)' : '');
}

// ---------- Reminders.gs ----------
/**
 * ข้อความแจ้งเตือนตามวัน/เวลา (แก้ได้ในแท็บ "แจ้งเตือน" ของชีทบอท)
 *
 * คอลัมน์: วัน | เวลา | ข้อความ | ทุกกี่สัปดาห์ | เริ่มวันที่ | ใช้งาน | ส่งล่าสุด
 *  - วัน: จ อ พ พฤ ศ ส อา, หลายวันคั่นด้วย , (เช่น จ,พ,ศ), ช่วง จ-ส, หรือ ทุกวัน
 *  - เวลา: 16:00
 *  - ทุกกี่สัปดาห์: 1 = ทุกสัปดาห์, 2 = เว้นสัปดาห์ (นับจาก "เริ่มวันที่")
 *  - ใช้งาน: TRUE / FALSE
 * บอทเช็กทุก 5 นาที จึงส่งช้ากว่าเวลาที่ตั้งได้ไม่เกิน ~5 นาที และส่งวันละครั้งต่อแถว
 */

const REMINDER_SHEET = 'แจ้งเตือน';
const REMINDER_HEADERS = ['วัน', 'เวลา', 'ข้อความ', 'ทุกกี่สัปดาห์', 'เริ่มวันที่', 'ใช้งาน', 'ส่งล่าสุด'];
const REMINDER_PLACEHOLDER = '(ใส่ข้อความที่ต้องการให้บอทส่ง)';
const FRIDAY_MEETING_TEXT = '@All วันที่มีประชุม Perfomance ทีมขาย&วิชาการ มีใครนำเสนอ,อัพเดทอะไรบ้างคะ';
const SATURDAY_PLAN_TEXT = 'รบกวนทุกคนส่งแผนการทำงานในสัปดาห์หน้าด้วยนะคะ';
/** ข้อความเดิม (เสียงผู้ชาย) → ข้อความใหม่ — แก้ให้เองตอนรัน setupTriggers */
const REMINDER_TEXT_UPDATES = {
  '@All วันที่มีประชุม Perfomance ทีมขาย&วิชาการ มีใครนำเสนอ,อัพเดทอะไรบ้างครับ': FRIDAY_MEETING_TEXT,
  'รบกวนทุกคนส่งแผนการทำงานในสัปดาห์หน้าด้วยครับ': SATURDAY_PLAN_TEXT,
};
const REMINDER_DEFAULTS = [
  ['ส', '16:00', SATURDAY_PLAN_TEXT, 1, '', true, ''],
  ['ศ', '07:00', FRIDAY_MEETING_TEXT, 2, new Date(2026, 11, 4), true, ''],
];

function setupReminders() {
  const ss = spreadsheet_();
  if (!ss.getSheetByName(REMINDER_SHEET)) {
    const sh = sheet_(REMINDER_SHEET, REMINDER_HEADERS);
    REMINDER_DEFAULTS.forEach(function (r) { sh.appendRow(r); });
    return;
  }
  // แท็บที่สร้างไว้ก่อน: เติมข้อความวันศุกร์แทนข้อความตัวอย่าง และเปลี่ยนข้อความเดิมเป็นเสียงผู้หญิง
  const sh = ss.getSheetByName(REMINDER_SHEET);
  sh.getDataRange().getValues().forEach(function (v, i) {
    if (i === 0) return;
    const t = cleanText_(v[2]);
    if (t === REMINDER_PLACEHOLDER) sh.getRange(i + 1, 3).setValue(FRIDAY_MEETING_TEXT);
    else if (REMINDER_TEXT_UPDATES[t]) sh.getRange(i + 1, 3).setValue(REMINDER_TEXT_UPDATES[t]);
  });
}

/** "@All ..." → ข้อความที่แท็กทุกคนในกลุ่มจริง (LINE textV2) */
function reminderMessage_(text) {
  if (!/@all\b/i.test(text)) return text;
  return {
    type: 'textV2',
    text: text.replace(/@all\b/ig, '{everyone}'),
    substitution: { everyone: { type: 'mention', mentionee: { type: 'all' } } },
  };
}

/** "จ-ส", "จ,พ,ศ", "ทุกวัน", "ศุกร์" → [1,3,5] */
function parseReminderDays_(v) {
  const s = cleanText_(v).replace(/\s/g, '');
  if (!s || s === 'ทุกวัน' || /^daily$/i.test(s)) return [0, 1, 2, 3, 4, 5, 6];
  const out = [];
  s.split(/[,،、]/).forEach(function (part) {
    const range = part.split('-');
    if (range.length === 2) {
      const a = parseDayName_(range[0], true);
      const b = parseDayName_(range[1], true);
      if (a && b) {
        for (let d = a.dow; ; d = (d + 1) % 7) { out.push(d); if (d === b.dow) break; }
      }
      return;
    }
    const d = parseDayName_(part, true);
    if (d) out.push(d.dow);
  });
  return out;
}

function parseClock_(v) {
  if (v && typeof v.getTime === 'function') return { h: v.getHours(), m: v.getMinutes() };
  const t = parseTimeToken_(String(v || '').trim());
  return t ? { h: t.h, m: t.m } : null;
}

/** ส่งแจ้งเตือนที่ถึงเวลา (ภายใน 1 ชม. หลังเวลาที่ตั้ง และยังไม่ส่งวันนี้) */
function runReminders_(now) {
  const sh = morningTargets_().length ? spreadsheet_().getSheetByName(REMINDER_SHEET) : null;
  if (!sh) return 0;
  const today = startOfDay_(now);
  const todayKey = 'ส่งแล้ว ' + fmtDate_(today) + ' ' + (today.getFullYear() + 543);
  const values = sh.getDataRange().getValues();
  const due = [];
  for (let i = 1; i < values.length; i++) {
    const v = values[i];
    const text = cleanText_(v[2]);
    if (!text || text === REMINDER_PLACEHOLDER) continue;
    if (String(v[5]).toUpperCase() === 'FALSE' || v[5] === false) continue;
    if (parseReminderDays_(v[0]).indexOf(now.getDay()) < 0) continue;
    const clock = parseClock_(v[1]);
    if (!clock) continue;
    const at = new Date(today.getFullYear(), today.getMonth(), today.getDate(), clock.h, clock.m);
    if (now < at || now - at > 3600000) continue;
    const every = Math.max(1, Number(v[3]) || 1);
    const start = v[4] ? parseSheetDate_(v[4], 'DMY') : null;
    if (start && today < startOfDay_(start)) continue;
    if (every > 1) {
      const base = startOfWeek_(start || today);
      const weeks = Math.round((startOfWeek_(today) - base) / (7 * 86400000));
      if (weeks % every !== 0) continue;
    }
    if (cleanText_(v[6]) === todayKey) continue;
    sh.getRange(i + 1, 7).setValue(todayKey);
    // {ราคาปลาขาด} = สรุปเขตที่ยังไม่กรอกราคาปลาสัปดาห์นี้ (ครบแล้วไม่ส่ง)
    if (/^\{ราคาปลา(ขาด)?\}$/.test(text)) {
      const miss = priceMissingText_(now);
      if (miss) due.push(miss);
      continue;
    }
    due.push(text);
  }
  if (due.length) {
    // ส่งทุกกลุ่มเหมือนข้อความเช้า (กลุ่มหลักก่อน)
    const r = pushToGroups_(due.map(reminderMessage_), now, false);
    // ถ้า LINE ไม่รับแบบแท็กทุกคน ส่งเป็นข้อความธรรมดาแทน (ยกเว้นโควตาหมด)
    if (r.failed.length && !r.quota && due.some(function (t) { return /@all\b/i.test(t); })) {
      r.failed.forEach(function (id) { linePush_(id, due); });
    }
  }
  return due.length;
}

// ---------------------------------------------------------------- แผนงาน (กิจวัตร) จากห้องสั่งการ

const TH_DAY_SHORT_NAMES = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];

function daysLabel_(days) {
  if (days.length === 7) return 'ทุกวัน';
  if (days.join(',') === '1,2,3,4,5,6') return 'จ-ส';
  if (days.join(',') === '1,2,3,4,5') return 'จ-ศ';
  return days.map(function (d) { return TH_DAY_SHORT_NAMES[d]; }).join(',');
}

/**
 * แปลงข้อความแผน 1 บรรทัด → แถวแจ้งเตือน
 * "ส 16:00 รบกวนส่งแผน..."  "จ-ส 07:45 ..."  "ศ 07:00 ทุก2สัปดาห์ เริ่ม 4/12 @All ..."
 */
function parsePlanLine_(line, now) {
  const tokens = cleanText_(line).replace(/^[-•*]\s*/, '').split(' ').filter(Boolean);
  if (tokens.length < 3) return null;
  let i = 0;
  let dayTok = tokens[i++].replace(/^วัน/, '');
  // "ทุก วัน" / "จันทร์ - เสาร์"
  if (tokens[i] === '-' && tokens[i + 1]) { dayTok += '-' + tokens[i + 1]; i += 2; }
  const days = parseReminderDays_(dayTok);
  if (!days.length || (dayTok !== 'ทุกวัน' && !parseDayName_(dayTok.split(/[-,]/)[0], true))) return null;
  const clock = parseClock_(tokens[i++]);
  if (!clock) return null;
  let every = 1;
  let start = '';
  for (;;) {
    const t = tokens[i] || '';
    let m = t.match(/^ทุก(\d+)สัปดาห์$/);
    if (m) { every = Number(m[1]); i++; continue; }
    if (t === 'ทุก' && /^\d+$/.test(tokens[i + 1] || '') && tokens[i + 2] === 'สัปดาห์') { every = Number(tokens[i + 1]); i += 3; continue; }
    if (t === 'เว้นสัปดาห์' || t === 'เว้นศุกร์' || t === 'สัปดาห์เว้นสัปดาห์') { every = 2; i++; continue; }
    m = t.match(/^เริ่ม(.+)$/);
    if (m) { start = parseDateToken_(m[1], now) || ''; i++; continue; }
    if (t === 'เริ่ม' && tokens[i + 1]) { start = parseDateToken_(tokens[i + 1], now) || ''; i += 2; continue; }
    break;
  }
  const text = tokens.slice(i).join(' ');
  if (!text) return null;
  return [daysLabel_(days), pad2_(clock.h) + ':' + pad2_(clock.m), text, every, start, true, ''];
}

/** แทนที่กิจวัตรทั้งหมดด้วยแผนใหม่ — คืน { rows, skipped } */
function replacePlan_(text, now) {
  const rows = [];
  const skipped = [];
  String(text || '').split(/\r?\n/).forEach(function (line) {
    if (!cleanText_(line)) return;
    const r = parsePlanLine_(line, now);
    if (r) rows.push(r); else skipped.push(cleanText_(line));
  });
  if (!rows.length) return { rows: rows, skipped: skipped };
  withLock_(function () {
    const sh = sheet_(REMINDER_SHEET, REMINDER_HEADERS);
    const out = [REMINDER_HEADERS].concat(rows);
    sh.clearContents();
    sh.getRange(1, 1, out.length, REMINDER_HEADERS.length).setValues(out);
  });
  return { rows: rows, skipped: skipped };
}

function clearPlan_() {
  withLock_(function () {
    const sh = sheet_(REMINDER_SHEET, REMINDER_HEADERS);
    sh.clearContents();
    sh.getRange(1, 1, 1, REMINDER_HEADERS.length).setValues([REMINDER_HEADERS]);
  });
}

function planRowLabel_(v) {
  const every = Number(v[3]) || 1;
  const start = v[4] ? toDate_(v[4]) : null;
  const on = !(String(v[5]).toUpperCase() === 'FALSE' || v[5] === false);
  const clock = parseClock_(v[1]);
  return (on ? '' : '⏸️ ') + cleanText_(v[0]) + ' ' + (clock ? pad2_(clock.h) + ':' + pad2_(clock.m) : cleanText_(v[1])) +
    (every > 1 ? ' (ทุก ' + every + ' สัปดาห์' + (start ? ' เริ่ม ' + fmtDate_(start) : '') + ')' : '') +
    '\n   ' + truncate_(cleanText_(v[2]), 120);
}

function formatPlan_() {
  const sh = spreadsheet_().getSheetByName(REMINDER_SHEET);
  const rows = sh ? sh.getDataRange().getValues().slice(1).filter(function (v) { return cleanText_(v[2]); }) : [];
  if (!rows.length) return '📋 ยังไม่มีแผนงาน (กิจวัตร) ค่ะ\n\n' + PLAN_HELP;
  return '📋 แผนงานที่บอทส่งเข้ากลุ่มหลักเป็นกิจวัตร (' + rows.length + ' รายการ)\n\n' +
    rows.map(function (v, i) { return (i + 1) + '. ' + planRowLabel_(v); }).join('\n\n') +
    '\n\nเปลี่ยน: ส่ง "แผน" ใหม่ทั้งชุด · ยกเลิกทั้งหมด: "ยกเลิกแผน"';
}

const PLAN_HELP = [
  'ตั้งแผนงาน: พิมพ์ "แผน" แล้วขึ้นบรรทัดละ 1 รายการ เช่น',
  'แผน',
  'ส 16:00 รบกวนทุกคนส่งแผนการทำงานในสัปดาห์หน้าด้วยนะคะ',
  'ศ 07:00 ทุก2สัปดาห์ เริ่ม 4/12 @All วันที่มีประชุม Perfomance...',
  'จ-ส 08:00 อย่าลืมส่งยอดเมื่อวานนะคะ',
  '',
  'วัน: จ อ พ พฤ ศ ส อา · จ-ส · จ,พ,ศ · ทุกวัน',
].join('\n');

/** ห้องสั่งการ: "แผน ..." / "แผน" / "ยกเลิกแผน" */
function handlePlanCommand_(raw, now) {
  const t = String(raw || '').trim();
  if (/^ยกเลิกแผน(งาน)?$/.test(t)) {
    clearPlan_();
    return '🗑️ ยกเลิกแผนงานทั้งหมดแล้วค่ะ บอทจะไม่ส่งแจ้งเตือนตามวันจนกว่าจะส่งแผนใหม่นะคะ';
  }
  const m = t.match(/^แผน(?:งาน)?\s*([\s\S]*)$/);
  if (!m) return null;
  if (!m[1].trim()) return formatPlan_();
  const r = replacePlan_(m[1], now);
  if (!r.rows.length) return '⚠️ อ่านแผนไม่ได้ค่ะ\n\n' + PLAN_HELP;
  let s = '✅ บันทึกแผนงานแล้วค่ะ (' + r.rows.length + ' รายการ) บอทจะส่งเข้ากลุ่มหลักตามเวลาทุกสัปดาห์\n\n' +
    r.rows.map(function (v, i) { return (i + 1) + '. ' + planRowLabel_(v); }).join('\n\n');
  if (r.skipped.length) s += '\n\n⚠️ บรรทัดที่อ่านไม่ได้ (ไม่ได้บันทึก):\n' + r.skipped.map(function (x) { return '• ' + x; }).join('\n');
  return s;
}

// ---------- Visits.gs ----------
/**
 * บันทึกการเยี่ยมลูกค้า (แท็บ "บันทึกเยี่ยม")
 *  - ในกลุ่ม พิมพ์: เยี่ยม <ลูกค้า> <รายละเอียด>   (หรือ เยี่ยมลูกค้า / บันทึกเยี่ยม)
 *  - แชร์ตำแหน่งภายใน 30 นาทีหลังบันทึก → แนบตำแหน่งให้รายการล่าสุดของคนนั้น
 *  - ดูเยี่ยม [ชื่อลูกค้า/เซลส์/F1–F5]   ไม่ได้เยี่ยม [F1–F5]
 */

const VISIT_SHEET = 'บันทึกเยี่ยม';
const VISIT_HEADERS = ['วันที่เวลา', 'เซลส์', 'userId', 'ลูกค้า', 'เขต', 'รายละเอียด', 'ละติจูด', 'ลองจิจูด', 'สถานที่', 'ประเภท', 'ส่งรายงาน'];
/** คำที่ขึ้นต้นชื่อลูกค้าไม่ได้ (ใช้กับคำขึ้นต้นทั่วไป "ติดตาม"/"เยี่ยม") */
const VISIT_NOT_NAME = ['ทุก', 'ของ', 'กับ', 'และ', 'หรือ', 'ทั้ง', 'แล้ว'];
const VISIT_STOPWORDS = ['ด้วย', 'ต่อ', 'ให้', 'งาน', 'เรื่อง', 'มาก', 'มากๆ', 'มากเลย', 'เลย', 'จริง', 'จริงๆ', 'ครับ', 'ค่ะ', 'คะ', 'นะ', 'ไปเลย', 'สุด', 'สุดๆ', 'ที่สุด', 'มากมาก'];

/**
 * คำขึ้นต้นที่ใช้บันทึก (เรียงคำยาวก่อน) → ประเภท
 * strict = คำที่ใช้ในแชทปกติบ่อย (เช่น "ติดตาม", "เยี่ยม") ต้องตามด้วยชื่อลูกค้าที่รู้จัก หรือมีรายละเอียดต่อท้าย
 */
const VISIT_KEYWORDS = [
  { word: 'บันทึกเข้าพบ', type: 'เข้าพบ' }, { word: 'บันทึกติดตาม', type: 'ติดตาม' }, { word: 'บันทึกเยี่ยม', type: 'เข้าพบ' },
  { word: 'เข้าพบลูกค้า', type: 'เข้าพบ' }, { word: 'เข้าเยี่ยมลูกค้า', type: 'เข้าพบ' }, { word: 'ติดตามลูกค้า', type: 'ติดตาม' },
  { word: 'เยี่ยมลูกค้า', type: 'เข้าพบ' }, { word: 'พบลูกค้า', type: 'เข้าพบ' }, { word: 'เยี่ยมฟาร์ม', type: 'เข้าพบ' },
  { word: 'ลงพื้นที่', type: 'เข้าพบ' }, { word: 'เข้าเยี่ยม', type: 'เข้าพบ' }, { word: 'เข้าพบ', type: 'เข้าพบ' },
  { word: 'ติดตาม', type: 'ติดตาม', strict: true }, { word: 'เยี่ยม', type: 'เข้าพบ', strict: true },
];

/** คำต่อท้ายคำขึ้นต้นที่อนุญาต เช่น "ติดตามลูกค้าใหม่", "เข้าพบลูกค้าเก่า", "ติดตามผลการเลี้ยง", "ติดตามผล" (คำยาวก่อน) */
const VISIT_FILLERS = ['ลูกค้าใหม่', 'ลูกค้าเก่า', 'ลูกค้ารายใหม่', 'ลูกค้า', 'ผลการเลี้ยง', 'ผลเลี้ยง', 'ผล', 'งาน'];

/**
 * "เยี่ยม กบตัวอย่างฟาร์ม สนใจสูตรใหม่" → { customer, note, type, isNew }
 * ข้อความหลายบรรทัด: บรรทัดแรก = คำขึ้นต้น + ชื่อลูกค้า, บรรทัดต่อไป = รายละเอียด
 * คืน null ถ้าเป็นแชทปกติ ("เยี่ยมมาก", "ติดตาม งานนี้ด้วย")
 */
function parseVisitText_(text) {
  const full = String(text || '').trim();
  const nl = full.indexOf('\n');
  const firstLine = (nl >= 0 ? full.slice(0, nl) : full).trim();
  const body = nl >= 0 ? full.slice(nl + 1).trim() : '';
  let kw = null;
  let head = '';
  let filler = '';
  // รอบแรก: ต้องเว้นวรรคหลังคำขึ้นต้น · รอบสอง (ไม่เจอ): ไม่เว้นวรรคก็ได้ ("เข้าพบสมมติฟาร์ม")
  // รอบสองรับเฉพาะเมื่อมีรายละเอียดบรรทัดถัดไป หรือใส่เขตต่อท้ายเลย (F3…) และไม่ใช่คำสั้นที่ใช้แชทบ่อย ("ติดตาม" / "เยี่ยม")
  [false, true].forEach(function (allowGlued) {
    for (let k = 0; k < VISIT_KEYWORDS.length && !kw; k++) {
      const w = VISIT_KEYWORDS[k].word;
      if (firstLine.indexOf(w) !== 0) continue;
      let after = firstLine.slice(w.length);
      const f = VISIT_FILLERS.find(function (x) { return after.indexOf(x) === 0; });
      const fill = f || '';
      if (f) after = after.slice(f.length);
      if (after && !/^\s/.test(after)) {
        if (!allowGlued || VISIT_KEYWORDS[k].strict || !(body || /^(?:f|fish)\s*[1-5]/i.test(after))) continue;
      }
      kw = VISIT_KEYWORDS[k];
      filler = fill;
      head = after.trim();
    }
  });
  if (!kw) return null;
  // ระบุเขตต่อจากคำขึ้นต้นได้: "เข้าพบ F3 ร้าน…" / "เข้าพบ เขต 3 ร้าน…"
  let zoneTyped = '';
  const zm = head.match(/^(?:f|fish|เขต)\s*([1-5])(?=\s|$)\s*/i);
  if (zm) { zoneTyped = 'F' + zm[1]; head = head.slice(zm[0].length).trim(); }
  const isNew = /ใหม่/.test(filler) || /ใหม่/.test(kw.word);
  // "ติดตามผลการเลี้ยง ฟาร์ม… ปลาโตดี" → หมายเหตุขึ้นต้น "ผลการเลี้ยง: ปลาโตดี"
  const tag = /เลี้ยง/.test(filler) ? 'ผลการเลี้ยง' : '';
  const withTag = function (note) { return tag ? tag + (note ? ': ' + note : '') : note; };
  const type = kw.type + (isNew ? ' (ลูกค้าใหม่)' : '');
  if (!head) return null;
  const firstTok = head.split(/\s+/)[0];
  if (isChatFiller_(firstTok)) return null;
  // หาชื่อลูกค้าที่รู้จักที่ยาวที่สุดที่ขึ้นต้นบรรทัดแรก
  const known = knownCustomerNames_();
  const nHead = normName_(head);
  let best = '';
  known.forEach(function (name) {
    const n = normName_(name);
    if (n && nHead.indexOf(n) === 0 && n.length > normName_(best).length) best = name;
  });
  if (best) {
    let count = normName_(best).length;
    let i = 0;
    while (i < head.length && count > 0) { if (!/\s/.test(head[i])) count--; i++; }
    const rest = head.slice(i).trim();
    return { customer: best, note: withTag([rest, body].filter(Boolean).join('\n')), type: type, isNew: isNew, zone: zoneTyped };
  }
  // มีรายละเอียดบรรทัดถัดไป → ทั้งบรรทัดแรกคือชื่อลูกค้า
  if (body) return { customer: head, note: withTag(body), type: type, isNew: isNew, zone: zoneTyped };
  const parts = head.split(/\s+/);
  // คำทั่วไป ("ติดตาม", "เยี่ยม"): ลูกค้าที่ไม่รู้จักต้องมีรายละเอียดต่อท้าย (กันแชทปกติ เช่น "ติดตาม ด้วย",
  // "ติดตามผลการเลี้ยง ทุกฟาร์ม ด้วยนะ") — ยกเว้นพิมพ์ชัดว่า "ติดตามลูกค้า…"
  if (kw.strict && !/ลูกค้า/.test(filler) &&
      (parts.length < 2 || VISIT_NOT_NAME.some(function (w) { return parts[0].indexOf(w) === 0; }))) return null;
  return { customer: parts[0], note: withTag(parts.slice(1).join(' ')), type: type, isNew: isNew, zone: zoneTyped };
}

/** คำแชทล้วน ๆ เช่น "ด้วย", "ด้วยนะ", "ให้หน่อย", "เลยค่ะ" (ไม่ใช่ชื่อลูกค้า) */
function isChatFiller_(tok) {
  const words = VISIT_STOPWORDS.concat(['หน่อย', 'จ้า', 'จ้ะ', 'คับ', 'ค่า', 'ๆ', 'กัน', 'ไว้'])
    .sort(function (a, b) { return b.length - a.length; });
  let t = String(tok || '');
  for (let guard = 0; t && guard < 12; guard++) {
    const w = words.find(function (x) { return t.indexOf(x) === 0; });
    if (!w) return false;
    t = t.slice(w.length);
  }
  return !t;
}

function knownCustomerNames_() {
  let names = [];
  try { names = names.concat(customerIndex_()); } catch (e) { /* ignore */ }
  try { readBirthdays_().forEach(function (b) { names = names.concat(b.customers); }); } catch (e) { /* ignore */ }
  return uniq_(names);
}

function customerZone_(name) {
  try {
    const b = readBirthdays_().find(function (x) { return x.customers.indexOf(name) >= 0; });
    if (b && b.zones.length) return b.zones[0];
  } catch (e) { /* ignore */ }
  // จากไฟล์ยอด: ชื่อที่พิมพ์ "ทดลองสว่าง" = ลูกค้า "ร้านทดลองสว่าง (2006)"
  try {
    const snap = getSalesSnapshot_();
    if (snap && snap.source === 'sheet') {
      const k = visitKey_(name);
      const zones = uniq_(snap.monthRows.filter(function (r) { return r.customer && visitKey_(r.customer) === k; })
        .map(function (r) { return r.team; }));
      if (zones.length === 1) return zones[0];
    }
  } catch (e) { /* ignore */ }
  return '';
}

/** คีย์จับคู่ชื่อลูกค้าที่พิมพ์ตอนเยี่ยม กับชื่อในไฟล์ยอด (ตัด ร้าน/บจก./(2006)/ฟาร์ม) */
function visitKey_(name) {
  return coreName_(name) || normName_(name);
}

/**
 * บันทึก 1 รายการ — เขตหาจาก: พิมพ์ระบุเอง > ลูกค้าในไฟล์ยอด/วันเกิด > เขตประจำของคนบันทึก (บอทจำไว้)
 * ยังไม่รู้เขต → บอทถามเขต (ปุ่ม F1–F5) และยังไม่ส่งเข้ารายงานจนกว่าจะได้เขต (หรือครบ 30 นาที)
 */
function logVisit_(sender, visit, now) {
  const zone = visit.zone || customerZone_(visit.customer) || userZone_(sender.userId);
  withLock_(function () {
    sheet_(VISIT_SHEET, VISIT_HEADERS).appendRow([now, sender.name, sender.userId, visit.customer, zone, visit.note, '', '', '',
      visit.type || 'เข้าพบ', zone ? 'ส่งแล้ว' : 'รอเขต']);
  });
  if (zone) forwardVisit_(sender, visit, zone, now);
  if (visit.zone && sender.userId) rememberUserZone_(sender.userId, visit.zone);
  return zone;
}

/** เขตประจำของแต่ละคน (จำจากครั้งที่บอกเขต) */
function userZone_(userId) {
  if (!userId) return '';
  try { return JSON.parse(prop_('USER_ZONES', '{}'))[userId] || ''; } catch (e) { return ''; }
}

function rememberUserZone_(userId, zone) {
  let map = {};
  try { map = JSON.parse(prop_('USER_ZONES', '{}')); } catch (e) { map = {}; }
  if (map[userId] === zone) return;
  map[userId] = zone;
  setProp_('USER_ZONES', JSON.stringify(map));
}

/**
 * "เขต F3" หลังบันทึก → ใส่เขตให้รายการล่าสุดที่ยังไม่มีเขต (ภายใน 30 นาที), ส่งเข้ารายงาน และจำเป็นเขตประจำ
 * คืนข้อความตอบ หรือ null ถ้าไม่มีรายการรอเขต (= แชทปกติ ไม่ตอบ)
 */
function setVisitZone_(sender, zone, now) {
  const hit = withLock_(function () {
    const sh = spreadsheet_().getSheetByName(VISIT_SHEET);
    if (!sh) return null;
    const values = sh.getDataRange().getValues();
    for (let i = values.length - 1; i >= 1; i--) {
      const v = values[i];
      if (cleanText_(v[2]) !== sender.userId) continue;
      const at = toDate_(v[0]);
      if (!at || now - at > 30 * 60000) return null;
      if (cleanText_(v[4])) return null;
      sh.getRange(i + 1, 5).setValue(zone);
      sh.getRange(i + 1, 11).setValue('ส่งแล้ว');
      return { at: at, customer: cleanText_(v[3]), note: String(v[5] || '').trim(), type: cleanText_(v[9]) || 'เข้าพบ' };
    }
    return null;
  });
  if (!hit) return null;
  forwardVisit_(sender, { customer: hit.customer, note: hit.note, type: hit.type }, zone, hit.at);
  rememberUserZone_(sender.userId, zone);
  return '✅ ใส่เขต ' + zone + ' ให้ "' + hit.customer + '" แล้วค่ะ\n' +
    'ครั้งต่อไป ลูกค้าใหม่ที่คุณบันทึก น้องขุนศึกจะใส่ ' + zone + ' ให้อัตโนมัติ\n' +
    '(ถ้าเป็นเขตอื่น พิมพ์ระบุได้ เช่น เข้าพบ F2 ร้าน…)';
}

/** รายการที่รอเขตเกิน 30 นาที → ส่งเข้ารายงานโดยไม่มีเขต (เรียกจาก tick) */
function flushPendingVisits_(now) {
  const sh = spreadsheet_().getSheetByName(VISIT_SHEET);
  if (!sh) return 0;
  const values = sh.getDataRange().getValues();
  let n = 0;
  for (let i = 1; i < values.length; i++) {
    const v = values[i];
    if (cleanText_(v[10]) !== 'รอเขต') continue;
    const at = toDate_(v[0]);
    if (!at || now - at <= 30 * 60000) continue;
    sh.getRange(i + 1, 11).setValue('ส่งแล้ว');
    forwardVisit_({ name: cleanText_(v[1]), userId: cleanText_(v[2]) },
      { customer: cleanText_(v[3]), note: String(v[5] || '').trim(), type: cleanText_(v[9]) || 'เข้าพบ' }, '', at);
    n++;
  }
  return n;
}

/**
 * ส่งบันทึกเยี่ยมไปที่อีเมล VISIT_EMAIL (ถ้าตั้งไว้) — Power Automate รับอีเมลแล้วเพิ่มแถวในไฟล์ Excel บน OneDrive
 * เนื้อหาอีเมลเป็น JSON 1 บรรทัด: date, time, zone, customer, activity, detail, reporter
 */
function forwardVisit_(sender, visit, zone, now) {
  const to = prop_('VISIT_EMAIL', '');
  if (!to) return false;
  const rec = {
    date: pad2_(now.getDate()) + '/' + pad2_(now.getMonth() + 1) + '/' + now.getFullYear(),
    time: fmtTime_(now),
    zone: zone || '-',
    customer: visit.customer,
    activity: visit.type || 'เข้าพบ',
    detail: String(visit.note || '').replace(/\s*\n+\s*/g, ' / '),
    reporter: sender.name,
  };
  try {
    MailApp.sendEmail(to, 'NKS-VISIT ' + rec.zone + ' ' + rec.customer, JSON.stringify(rec));
    return true;
  } catch (e) {
    console.error('ส่งบันทึกเยี่ยมไปอีเมลไม่สำเร็จ: ' + (e && e.message || e));
    return false;
  }
}

/** คำอธิบายวิธีบันทึกเยี่ยม สำหรับทีม (คำสั่ง "วิธีบันทึก" / ห้องสั่งการ "ส่งวิธีบันทึก") */
const VISIT_HELP_TEXT = [
  '🤝 วิธีบันทึกการเข้าพบลูกค้า',
  'พิมพ์ในกลุ่มนี้ได้เลย น้องขุนศึกจะบันทึกลงรายงานรวมทุกเขตให้ค่ะ',
  '',
  '✍️ รูปแบบ',
  'คำขึ้นต้น + (เขต) + ชื่อลูกค้า + รายละเอียด',
  '',
  '🔑 คำขึ้นต้น (ต้องอยู่ต้นข้อความ)',
  '• เข้าพบ / พบลูกค้า / ลงพื้นที่',
  '• ติดตาม / ติดตามผล / ติดตามผลการเลี้ยง',
  '• ลูกค้าใหม่ ใส่ต่อท้ายได้ เช่น เข้าพบลูกค้าใหม่',
  '',
  '📝 ตัวอย่าง 1 (บรรทัดเดียว)',
  'เข้าพบ กบตัวอย่างฟาร์ม สนใจสูตรใหม่ จะสั่งเดือนหน้า',
  '',
  '📝 ตัวอย่าง 2 (หลายบรรทัด)',
  'ติดตามลูกค้าใหม่ ร้านกุ้งทอง 1',
  'สนใจอาหารปลานิล 2 ตัน',
  'นัดชิมสินค้าอาทิตย์หน้า',
  '→ บรรทัดแรก = ชื่อลูกค้า · บรรทัดต่อไป = รายละเอียด',
  '',
  '📍 ต้องใส่เขตไหม?',
  '• ลูกค้าเดิม (มีในไฟล์ยอด) ไม่ต้องใส่ น้องขุนศึกรู้เขตเอง',
  '• ลูกค้าใหม่ ใส่เขตต่อจากคำขึ้นต้น เช่น เข้าพบ F3 ร้านกุ้งทอง …',
  '• ลืมใส่ไม่เป็นไร น้องขุนศึกจะถามเขต ให้กดปุ่ม F1–F5',
  '  ครั้งต่อไปจะจำเขตของคุณไว้ให้อัตโนมัติค่ะ',
  '',
  '✅ บันทึกสำเร็จ น้องขุนศึกจะตอบ "บันทึกการเข้าพบ…แล้วค่ะ"',
  '📌 แชร์ตำแหน่งต่อได้ภายใน 30 นาที',
  '',
  '⚠️ ไม่บันทึกถ้า',
  '• คำขึ้นต้นไม่อยู่ต้นข้อความ (เช่น "วันนี้ไปเข้าพบ…")',
  '• ลูกค้าใหม่แต่ไม่มีรายละเอียดต่อท้าย',
  '',
  '🔎 ดูการเข้าพบ: ดูการเข้าพบ · ดูการเข้าพบ F3 · ยังไม่ได้เข้าพบ F3',
  '📂 ไฟล์รวมทุกเขต: พิมพ์ ดูรายงาน',
  '🔗 ไฟล์กรอกข้อมูล: พิมพ์ ผลการเลี้ยง · ข้อมูลลูกปลา (หรือ ลิงก์)',
].join('\n');


/** แชร์ตำแหน่ง → แนบกับรายการเยี่ยมล่าสุดของคนนั้น (ภายใน 30 นาที) */
function attachVisitLocation_(userId, loc, now) {
  if (!userId) return null;
  return withLock_(function () {
    const sh = spreadsheet_().getSheetByName(VISIT_SHEET);
    if (!sh) return null;
    const values = sh.getDataRange().getValues();
    for (let i = values.length - 1; i >= 1; i--) {
      const v = values[i];
      if (cleanText_(v[2]) !== userId) continue;
      const at = toDate_(v[0]);
      if (!at || now - at > 30 * 60000 || v[6] !== '') return null;
      sh.getRange(i + 1, 7).setValue(loc.latitude);
      sh.getRange(i + 1, 8).setValue(loc.longitude);
      sh.getRange(i + 1, 9).setValue(cleanText_(loc.address || loc.title || ''));
      return cleanText_(v[3]);
    }
    return null;
  });
}

function readVisits_() {
  const sh = spreadsheet_().getSheetByName(VISIT_SHEET);
  if (!sh) return [];
  return sh.getDataRange().getValues().slice(1).map(function (v) {
    return { at: toDate_(v[0]), sales: cleanText_(v[1]), customer: cleanText_(v[3]), zone: cleanText_(v[4]),
      note: cleanText_(v[5]), lat: v[6], lng: v[7], place: cleanText_(v[8]), type: (cleanText_(v[9]) || 'เข้าพบ').replace(/^เยี่ยม/, 'เข้าพบ') };
  }).filter(function (x) { return x.at && x.customer; });
}

function visitLine_(x) {
  const icon = x.type.indexOf('ติดตาม') === 0 ? '📞' : '🤝';
  return icon + ' ' + x.customer + (x.zone ? ' [' + x.zone + ']' : '') +
    '\n   ' + fmtDate_(x.at) + ' ' + fmtTime_(x.at) + ' · ' + x.type + ' · 👤 ' + x.sales +
    (x.note ? '\n   🗒️ ' + truncate_(x.note.replace(/\n+/g, ' '), 140) : '') +
    (x.lat !== '' && x.lat !== undefined ? '\n   📌 ' + (x.place ? truncate_(x.place, 60) : 'แชร์ตำแหน่งแล้ว') : '');
}

/** ดูเยี่ยม [คำค้น] — ไม่มีคำค้น = 7 วันล่าสุดสรุปรายคน; มีคำค้น = ลูกค้า/เซลส์/เขต ย้อน 90 วัน */
function formatVisits_(query, now) {
  const all = readVisits_();
  if (!all.length) return 'ยังไม่มีบันทึกการเข้าพบลูกค้าค่ะ\nพิมพ์ในกลุ่ม: เข้าพบ / ติดตาม <ลูกค้า> <รายละเอียด>\nดูวิธีละเอียด พิมพ์: วิธีบันทึก';
  const q = normName_(query || '');
  if (!q) {
    const since = addDays_(startOfDay_(now), -6);
    const recent = all.filter(function (x) { return x.at >= since; }).sort(function (a, b) { return b.at - a.at; });
    if (!recent.length) return '🤝 7 วันล่าสุดยังไม่มีบันทึกการเข้าพบลูกค้าค่ะ';
    const bySales = {};
    recent.forEach(function (x) { bySales[x.sales] = (bySales[x.sales] || 0) + 1; });
    const ranking = Object.keys(bySales).sort(function (a, b) { return bySales[b] - bySales[a]; })
      .map(function (s) { return '• ' + s + ' — ' + bySales[s] + ' ครั้ง'; });
    return '🤝 บันทึกการเข้าพบลูกค้า 7 วันล่าสุด (' + recent.length + ' ครั้ง)\n\n👤 รายคน\n' + ranking.join('\n') +
      '\n\n🗒️ ล่าสุด\n\n' + recent.slice(0, 15).map(visitLine_).join('\n\n') +
      (recent.length > 15 ? '\n\n…และอีก ' + (recent.length - 15) + ' ครั้ง' : '');
  }
  const since = addDays_(startOfDay_(now), -90);
  const zoneQ = /^(f|fish|เขต)\d$/.test(q) ? teamKey_(query).toUpperCase() : '';
  const hits = all.filter(function (x) {
    if (x.at < since) return false;
    if (zoneQ) return x.zone === zoneQ;
    if (normName_(x.customer).indexOf(q) >= 0 || normName_(x.sales).indexOf(q) >= 0) return true;
    // พิมพ์ชื่อเต็ม "ร้านทดลองสว่าง (2006)" แต่บันทึกไว้ว่า "ทดลองสว่าง" (หรือกลับกัน)
    const a = visitKey_(x.customer);
    const b = visitKey_(query);
    return a.length >= 3 && b.length >= 3 && (a.indexOf(b) >= 0 || b.indexOf(a) >= 0);
  }).sort(function (a, b) { return b.at - a.at; });
  if (!hits.length) return '🤝 ไม่พบบันทึกการเข้าพบลูกค้าของ "' + query + '" ใน 90 วันค่ะ';
  return '🤝 บันทึกการเข้าพบลูกค้า "' + query + '" (' + hits.length + ' ครั้ง ใน 90 วัน)\n\n' +
    hits.slice(0, 20).map(visitLine_).join('\n\n') + (hits.length > 20 ? '\n\n…และอีก ' + (hits.length - 20) + ' ครั้ง' : '');
}

/** ไม่ได้เยี่ยม [เขต] — ลูกค้าที่มียอดเดือนนี้ แต่ไม่ได้เยี่ยม 30 วันขึ้นไป */
function formatNotVisited_(zoneArg, now) {
  const snap = getSalesSnapshot_();
  if (snap.source !== 'sheet') return NO_SHEET_SALES_TEXT;
  const zone = zoneArg ? teamKey_(zoneArg).toUpperCase() : '';
  if (zone && !snap.teams.some(function (t) { return t.name === zone; })) {
    return /^F\d+$/.test(zone) ? 'ไม่มีเขต ' + zone + ' ค่ะ — มีเขต ' + snap.teams.map(function (t) { return t.name; }).join(', ') + ' นะคะ'
      : 'พิมพ์ "ยังไม่ได้เข้าพบ" หรือ "ยังไม่ได้เข้าพบ F3" นะคะ';
  }
  const last = {};
  readVisits_().forEach(function (x) {
    const k = visitKey_(x.customer);
    if (!last[k] || x.at > last[k]) last[k] = x.at;
  });
  const cust = {};
  snap.monthRows.forEach(function (r) {
    if (!r.customer || (zone && r.team !== zone)) return;
    const c = cust[r.customer] || (cust[r.customer] = { name: r.customer, team: r.team, ton: 0 });
    c.ton += r.ton;
  });
  if (!Object.keys(cust).length) return 'ยังไม่มีข้อมูลยอดรายลูกค้า' + (zone ? 'ของ ' + zone : '') + 'ค่ะ (ต้องใช้ไฟล์รายลูกค้า)';
  const cutoff = addDays_(startOfDay_(now), -30);
  const list = Object.keys(cust).map(function (k) { return cust[k]; })
    .filter(function (c) { const lv = last[visitKey_(c.name)]; return c.ton > 1e-9 && (!lv || lv < cutoff); })
    .sort(function (a, b) { return b.ton - a.ton; });
  if (!list.length) return '✅ ลูกค้าที่มียอดเดือนนี้' + (zone ? 'ของ ' + zone : '') + ' ได้เข้าพบครบใน 30 วันแล้วค่ะ';
  const SHOW = 30;
  const cols = [{ label: '#', flex: 1, align: 'end' }, { label: 'ลูกค้า', flex: 8, wrap: true }];
  if (!zone) cols.push({ label: 'เขต', flex: 2 });
  cols.push({ label: 'ตัน', flex: 3, align: 'end' }, { label: 'เข้าพบล่าสุด', flex: 4, align: 'end' });
  const rows = list.slice(0, SHOW).map(function (c, i) {
    const lv = last[visitKey_(c.name)];
    const r = [String(i + 1), c.name];
    if (!zone) r.push(c.team || '-');
    r.push(fmtTon_(c.ton), lv ? fmtDate_(lv).replace(/^\S+ /, '') : { t: 'ยังไม่เคย', color: FX.red });
    return r;
  });
  const title = '🤝 ยังไม่ได้เข้าพบ 30 วัน' + (zone ? ' · ' + zone : '');
  return fxMessage_(title + ' (' + list.length + ' ราย)', fxBubble_({
    title: title,
    lines: [list.length + ' ราย · เรียงตามยอดเดือนนี้ (ถึง ' + fmtDate_(snap.detailAsOf || snap.asOf) + ')'],
    body: [fxTable_(cols, rows, { margin: 'none' })],
    footer: (list.length > SHOW ? '…และอีก ' + (list.length - SHOW) + ' ราย · ' : '') + 'บันทึก: พิมพ์ เข้าพบ <ลูกค้า> <รายละเอียด>',
  }));
}

// ---------------------------------------------------------------- ลิงก์ไฟล์ทีม (OneDrive)
// 1 บันทึกการเข้าพบลูกค้า (REPORT_LINK) · 2 ผลการเลี้ยงปลา (RESULT_LINK) · 3 ข้อมูลลูกปลา (FRY_LINK) · 4 กำหนดการ (SCHEDULE_LINK)
// ห้องสั่งการตั้งลิงก์ผ่านแชทได้: ตั้งลิงก์ เข้าพบ https://… (เก็บใน Script Properties)

const TEAM_LINKS = [
  { key: 'report', group: 'notes', prop: 'REPORT_LINK', icon: '📂', label: 'บันทึกการเข้าพบลูกค้า', cmd: 'ดูรายงาน',
    note: 'รวมทุกเขต · บันทึกอัตโนมัติจากแชทในกลุ่ม', words: /เข้าพบ|เยี่ยม|รายงาน|report|visit/i },
  { key: 'result', group: 'submit', prop: 'RESULT_LINK', icon: '🐟', label: 'ผลการเลี้ยงปลา', cmd: 'ผลการเลี้ยง',
    note: 'ไฟล์กรอกผลการเลี้ยง ทุกเขต · กรอกได้ทุกคน', legacy: /ผลการเลี้ยง/, words: /ผลการเลี้ยง|เลี้ยง|result/i },
  { key: 'fry', group: 'submit', prop: 'FRY_LINK', icon: '🐠', label: 'ข้อมูลลูกปลา', cmd: 'ข้อมูลลูกปลา',
    note: 'ไฟล์กรอกการลงลูกปลา ทุกเขต · กรอกได้ทุกคน', legacy: /ลูกปลา/, words: /ลูกปลา|fry/i },
  { key: 'schedule', group: 'notes', prop: 'SCHEDULE_LINK', icon: '📅', label: 'จดบันทึกกำหนดการ', cmd: 'ไฟล์กำหนดการ',
    note: 'นัดหมาย/กำหนดการของทีม · นัดที่น้องขุนศึกจดจากแชทลงไฟล์นี้', words: /กำหนดการ|นัด|ตาราง|schedule/i },
];
const TEAM_LINK_KEYS = TEAM_LINKS.map(function (l) { return l.key; });
const LINK_URI_MAX = 1000; // LINE ปุ่มรับลิงก์ยาวไม่เกิน 1000 ตัวอักษร

/** ไฟล์ของแต่ละส่วน: ดูบันทึก (เข้าพบ · กำหนดการ · โฟลเดอร์บันทึก) · การส่งงาน (ลูกปลา · ผลการเลี้ยง) */
const NOTE_LINK_KEYS = ['report', 'schedule'];
const LINK_SHORT = { report: 'ไฟล์เข้าพบ', schedule: 'ไฟล์กำหนดการ', fry: 'ข้อมูลลูกปลา', result: 'ผลการเลี้ยงปลา' };
const SUBMIT_LINK_KEYS = ['fry', 'result'];

/** [{icon,label,url,cmd}] ของไฟล์ในส่วนนั้น · withFolder = รวมโฟลเดอร์บันทึก (NOTE_LINK) */
function sectionLinks_(keys, withFolder) {
  const out = keys.map(function (k) {
    const l = TEAM_LINKS.find(function (x) { return x.key === k; });
    return { icon: l.icon, label: l.label, short: LINK_SHORT[k] || l.cmd, url: teamLink_(l), cmd: l.cmd, prop: l.prop };
  });
  if (withFolder) out.push({ icon: '📒', label: 'โฟลเดอร์บันทึก', short: 'โฟลเดอร์บันทึก', url: noteLink_(), cmd: 'ดูบันทึก', prop: 'NOTE_LINK' });
  return out;
}

/** ปุ่มเปิดไฟล์ (Flex) · ไม่มีลิงก์ = บอกวิธีตั้ง · ลิงก์ยาวเกินปุ่ม = แสดงเป็นข้อความ */
function linkButtons_(links) {
  const out = [];
  links.forEach(function (l) {
    if (!l.url) {
      out.push(fxText_(l.icon + ' ' + l.label + ' — ยังไม่ได้ตั้งลิงก์', { size: 'xs', color: FX.muted, margin: 'sm', wrap: true }));
    } else if (l.url.length > LINK_URI_MAX) {
      out.push(fxText_(l.icon + ' ' + l.label + '\n' + l.url, { size: 'xs', color: FX.sub, margin: 'sm', wrap: true }));
    } else {
      out.push({ type: 'button', style: 'secondary', height: 'sm', margin: 'sm',
        action: { type: 'uri', label: Array.from(l.icon + ' ' + l.short).slice(0, 19).join(''), uri: l.url } });
    }
  });
  return out;
}

/** ลิงก์แบบข้อความ (ใส่ในข้อความ @All) */
function linkLines_(links) {
  return links.filter(function (l) { return l.url; }).map(function (l) { return l.icon + ' ' + l.label + ': ' + l.url; });
}

/** การ์ด "ลิงก์" — 3 ส่วน: ดูบันทึก · การส่งงาน · ติดตามงานค้างส่ง */
function teamLinkSectionsMessage_() {
  const notes = sectionLinks_(NOTE_LINK_KEYS, true);
  const submit = sectionLinks_(SUBMIT_LINK_KEYS, false);
  const pending = pendingOrders_();
  if (!notes.concat(submit).some(function (l) { return l.url; })) {
    return 'ยังไม่ได้ตั้งลิงก์ไฟล์ค่ะ\n(ห้องสั่งการพิมพ์ ตั้งลิงก์ เพื่อดูวิธีตั้ง)';
  }
  const body = [
    fxSection_('1. 📒 ดูบันทึก'),
    fxText_('การเข้าพบลูกค้า · กำหนดการ · โฟลเดอร์บันทึก', { size: 'xs', color: FX.sub, wrap: true }),
  ].concat(linkButtons_(notes)).concat([
    fxText_('พิมพ์: ดูบันทึก — บันทึกที่ผ่านมา + ลิงก์', { size: 'xxs', color: FX.muted, margin: 'sm', align: 'center' }),
    fxSep_('lg'),
    fxSection_('2. 📤 การส่งงาน'),
    fxText_(pending.length ? 'งานค้างส่ง ' + pending.length + ' งาน · กรอกข้อมูลในไฟล์ด้านล่าง' : 'ยังไม่มีงานค้างส่ง · กรอกข้อมูลในไฟล์ด้านล่าง', { size: 'xs', color: pending.length ? FX.red : FX.sub, wrap: true }),
  ]).concat(linkButtons_(submit)).concat([
    fxText_('พิมพ์: การส่งงาน — งานที่สั่ง + ลิงก์', { size: 'xxs', color: FX.muted, margin: 'sm', align: 'center' }),
    fxSep_('lg'),
    fxSection_('3. ⏰ ติดตามงานค้างส่ง'),
    fxText_('ห้องสั่งการพิมพ์ ติดตามงานค้างส่ง → น้องขุนศึกแจ้งทุกกลุ่ม + @All พร้อมลิงก์', { size: 'xs', color: FX.sub, wrap: true }),
  ]);
  return fxMessage_('🔗 ลิงก์ไฟล์ทีมปลา · ดูบันทึก · การส่งงาน · ติดตามงานค้างส่ง', fxBubble_({
    title: '🔗 ลิงก์ไฟล์ทีมปลา',
    lines: ['ไฟล์บน OneDrive บริษัท · ทีมปลา TFM'],
    body: body,
    footer: 'เปิดแล้วล็อกอินด้วยบัญชีบริษัท · กรอกในไฟล์เดิมได้เลย ไม่ต้องดาวน์โหลด',
  }));
}

/**
 * ลิงก์ให้กดได้ใน LINE — ภาษาไทย/ช่องว่าง → encode · %XX ที่ encode ไว้แล้ว (ลิงก์ที่คัดลอกจากเบราว์เซอร์) คงไว้ ไม่ encode ซ้ำ
 * % ผิดรูปแบบต้องไม่ทำให้บอทพัง · ลิงก์ตรงไปไฟล์ Office บน SharePoint/OneDrive (…/ไฟล์.xlsx) เติม web=1 ให้เปิดใน Excel บนเว็บ (ไม่ดาวน์โหลด)
 */
function safeLink_(url) {
  let u = String(url || '').trim().replace(/[\r\n\t]+/g, '').replace(/^https:/i, 'https:');
  if (!/^https:\/\/[^\s\/]/.test(u)) return '';
  try {
    u = Array.from(u.replace(/%(?![0-9A-Fa-f]{2})/g, '%25')).map(function (c) {
      return /[A-Za-z0-9\-._~:\/?#\[\]@!$&'()*+,;=%]/.test(c) ? c : encodeURIComponent(c);
    }).join('');
  } catch (e) {
    return '';
  }
  const cut = u.search(/[?#]/);
  const path = (cut >= 0 ? u.slice(0, cut) : u).replace(/\+/g, '%2B'); // "ผลการเลี้ยง+ลูกปลา" — + ใน path ต้อง encode
  let rest = cut >= 0 ? u.slice(cut) : '';
  if (/^https:\/\/[^\/]+\.sharepoint\.com\//i.test(path) && /\.(xlsx|xlsm|xlsb|xls|docx|doc|pptx|ppt)$/i.test(path) &&
      !/[?&]web=/i.test(rest.split('#')[0])) {
    const hash = rest.indexOf('#') >= 0 ? rest.slice(rest.indexOf('#')) : '';
    const query = rest.slice(0, rest.length - hash.length);
    rest = (query ? query + '&' : '?') + 'web=1' + hash;
  }
  return path + rest;
}

/**
 * ห้องสั่งการ: "ตั้งลิงก์ เข้าพบ https://…" · "ตั้งลิงก์ กำหนดการ https://…" · "ตั้งลิงก์ กำหนดการ ลบ"
 * ไม่ใส่อะไร = ดูว่าแต่ละไฟล์ตั้งลิงก์แล้วหรือยัง (ลิงก์เก็บใน Script Properties ไม่อยู่ในโค้ด)
 */
function setTeamLinkCommand_(ctx, argText) {
  if (!adminAllowed_(ctx)) return null;
  const q = String(argText || '').trim();
  const list = TEAM_LINKS.map(function (l, i) {
    return (i + 1) + '. ' + l.icon + ' ' + l.label + ' — ' + (teamLink_(l) ? '✅ ตั้งแล้ว' : 'ยังไม่ได้ตั้ง');
  }).concat([(TEAM_LINKS.length + 1) + '. 📒 โฟลเดอร์บันทึก — ' + (noteLink_() ? '✅ ตั้งแล้ว' : 'ยังไม่ได้ตั้ง')]);
  const how = 'ตั้ง: ตั้งลิงก์ <ชื่อไฟล์> <ลิงก์>\nชื่อไฟล์: เข้าพบ · ผลการเลี้ยง · ลูกปลา · กำหนดการ · บันทึก\nเอาออก: ตั้งลิงก์ <ชื่อไฟล์> ลบ';
  if (!q) return '🔗 ลิงก์ไฟล์ทีม\n' + list.join('\n') + '\n\n' + how;
  // แยกเป็นคู่ <ชื่อไฟล์> <ลิงก์|ลบ> — พิมพ์หลายบรรทัด/หลายไฟล์ในข้อความเดียวได้
  const pairs = [];
  let name = [];
  q.split(/\s+/).forEach(function (tk) {
    if (ALIAS_TO_CMD[tk.toLowerCase()] === 'setlink') return;
    if (/^(?:https?:\/\/|www\.)/i.test(tk) || /^(?:ลบ|ไม่ใช้)$/.test(tk)) {
      pairs.push({ which: name.join(' '), value: tk });
      name = [];
    } else {
      name.push(tk);
    }
  });
  if (!pairs.length || name.length || pairs.some(function (x) { return !x.which; })) return how;
  if (pairs.length === 1) return setOneTeamLink_(ctx, pairs[0].which, pairs[0].value, how);
  return pairs.map(function (x) { return setOneTeamLink_(ctx, x.which, x.value, how).split('\n')[0]; })
    .concat(['', 'ทุกกลุ่มพิมพ์ ลิงก์ หรือชื่อไฟล์ เพื่อเปิดไฟล์ได้เลย'])
    .concat(dupLinkWarning_()).join('\n').trim();
}

function setOneTeamLink_(ctx, which, value, how) {
  if (/^(?:บันทึก|โฟลเดอร์|folder|note)/i.test(which)) return setNoteLinkCommand_(ctx, value);
  const item = TEAM_LINKS.find(function (l) { return l.words.test(which); });
  if (!item) return 'ไม่รู้จักไฟล์ "' + which + '" ค่ะ\n' + how;
  if (/^(?:ลบ|ไม่ใช้)$/.test(value)) {
    setProp_(item.prop, '');
    return '🗑️ เอาลิงก์ "' + item.label + '" ออกแล้วค่ะ';
  }
  if (!/^https:\/\/\S+$/i.test(value) || !safeLink_(value)) return 'ลิงก์ "' + item.label + '" ต้องขึ้นต้นด้วย https:// และไม่มีเว้นวรรคค่ะ';
  setProp_(item.prop, value);
  return ['✅ ตั้งลิงก์ "' + item.label + '" แล้วค่ะ\nทุกกลุ่มพิมพ์ ' + item.cmd + ' หรือ ลิงก์ เพื่อเปิดไฟล์ได้เลย\n(คนที่เปิดได้ต้องมีสิทธิ์ไฟล์นั้นด้วย)']
    .concat(dupLinkWarning_()).join('\n');
}

/** เตือนเมื่อสองไฟล์ใช้ลิงก์เดียวกัน (มักคัดลอกลิงก์ผิดไฟล์) */
function dupLinkWarning_() {
  const seen = {};
  const dups = [];
  TEAM_LINKS.forEach(function (l) {
    const u = String(prop_(l.prop, '') || '').trim();
    if (!u) return;
    if (seen[u]) dups.push('"' + seen[u] + '" กับ "' + l.label + '"');
    else seen[u] = l.label;
  });
  return dups.length ? ['', '⚠️ ' + dups.join(', ') + ' ใช้ลิงก์เดียวกัน — ตรวจว่าคัดลอกลิงก์ถูกไฟล์ไหมคะ'] : [];
}

/** ลิงก์จาก Script Property ของแต่ละไฟล์ (รองรับ FORM_LINKS แบบเดิม "ชื่อ | รายละเอียด | ลิงก์ ;; …") */
function teamLink_(item) {
  const own = prop_(item.prop, '');
  if (own) return safeLink_(own);
  if (!item.legacy) return '';
  const hit = String(prop_('FORM_LINKS', '')).split(/\r?\n|;;/).map(function (line) {
    return line.split('|').map(function (x) { return x.trim(); });
  }).find(function (p) { return p.length >= 2 && item.legacy.test(p[0]); });
  return hit ? safeLink_(hit[hit.length - 1]) : '';
}

/**
 * การ์ดปุ่มเปิดไฟล์ — keys = ['report'] / ['result'] / ['fry'] / ['schedule'] / ทุกไฟล์
 * ไม่มีลิงก์เลย → ข้อความบอกผู้ดูแล · ลิงก์ยาวเกินปุ่ม → ส่งเป็นข้อความธรรมดา (LINE ทำเป็นลิงก์ให้)
 */
function teamLinksMessage_(keys) {
  const items = TEAM_LINKS.filter(function (l) { return keys.indexOf(l.key) >= 0; })
    .map(function (l) { return Object.assign({ url: teamLink_(l) }, l); });
  const multi = items.length > 1;
  if (!items.some(function (l) { return l.url; })) {
    return 'ยังไม่ได้ตั้งลิงก์' + (multi ? 'ไฟล์' : ' "' + items[0].label + '" ') + 'ค่ะ\n(ผู้ดูแลใส่ ' +
      items.map(function (l) { return l.prop; }).join(' / ') + ' ใน Script Properties)';
  }
  if (items.some(function (l) { return l.url.length > LINK_URI_MAX; })) {
    return items.map(function (l, i) {
      return (multi ? (i + 1) + '. ' : '') + l.icon + ' ' + l.label + '\n' + (l.url || '(ยังไม่ได้ตั้งลิงก์)');
    }).join('\n\n');
  }
  const body = [];
  items.forEach(function (l, i) {
    if (i) body.push(fxSep_('md'));
    const block = [];
    if (multi) block.push(fxText_((i + 1) + '. ' + l.icon + ' ' + l.label, { size: 'sm', weight: 'bold', color: FX.text, wrap: true }));
    block.push(fxText_(l.note, { size: multi ? 'xs' : 'sm', color: FX.sub, wrap: true }));
    if (l.url) {
      block.push({ type: 'button', style: 'primary', height: 'sm', color: FX.band, margin: 'md',
        action: { type: 'uri', label: 'เปิดไฟล์', uri: l.url } });
    } else {
      block.push(fxText_('ยังไม่ได้ตั้งลิงก์ (' + l.prop + ')', { size: 'xs', color: FX.muted, margin: 'sm' }));
    }
    if (multi) block.push(fxText_('หรือพิมพ์: ' + l.cmd, { size: 'xxs', color: FX.muted, margin: 'sm', align: 'center' }));
    body.push(fxBox_('vertical', block, { margin: i ? 'md' : 'none' }));
  });
  const title = multi ? '🔗 ลิงก์ไฟล์ทีมปลา' : items[0].icon + ' ' + items[0].label;
  const onlyReport = !multi && items[0].key === 'report';
  return fxMessage_(multi ? title + ' (' + items.length + ' ไฟล์)' : title, fxBubble_({
    title: title,
    lines: ['ไฟล์บน OneDrive บริษัท · ทีมปลา TFM'],
    body: body,
    footer: 'เปิดแล้วล็อกอินด้วยบัญชีบริษัท' + (multi ? '' : onlyReport
      ? ' · บันทึกเพิ่ม: พิมพ์ เข้าพบ / ติดตาม ในกลุ่ม'
      : items[0].key === 'schedule' ? ' · นัดใหม่: พิมพ์วัน/เวลาในกลุ่ม เช่น พรุ่งนี้ 10 โมง เข้าพบ…'
      : ' · กรอกในไฟล์เดิมได้เลย ไม่ต้องดาวน์โหลด'),
  }));
}

// ---------- Prices.gs ----------
/**
 * ราคาปลา — บันทึกจากแชท LINE · การ์ดดูราคา · เขตไหน/ปลาตัวไหนยังไม่กรอก
 *
 * เก็บในแท็บ "ราคาปลา" ของชีทบอท คอลัมน์เดียวกับไฟล์ Fish_Price_Record.xlsx
 *   Key | Fish | Year | Month Number | Month | Zone | Size | Week | Price | Updated At | Updated By
 * นำเข้าข้อมูลเดิม: ส่งไฟล์ Fish_Price_Record.xlsx ในห้องสั่งการ (บอทรู้เองว่าเป็นไฟล์ราคาปลา)
 *
 * พิมพ์บันทึก: ราคา ปลากะพงเป็น F5 แล้วบรรทัดละ ไซส์:ราคา เช่น 400-500:100 (ปลากะพงแยก เป็น / ตาย)   (บรรทัดละไซส์ก็ได้)
 * สัปดาห์ = สัปดาห์ที่ 1–4 ของเดือนตามวันที่ (1–7 = 1, 8–14 = 2, 15–21 = 3, 22 ขึ้นไป = 4)
 * ดู: ราคาปลา · ราคาปลา F5 · ราคาปลานิล
 * PRICE_EMAIL (ไม่บังคับ) = ส่งแถวที่บันทึกไปอีเมล (Power Automate อัปเดตไฟล์ Excel บน OneDrive)
 */

const PRICE_SHEET = 'ราคาปลา';
const PRICE_HEADERS = ['Key', 'Fish', 'Year', 'Month Number', 'Month', 'Zone', 'Size', 'Week', 'Price', 'Updated At', 'Updated By'];
const EN_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** ใช้ 8 รอบล่าสุดที่มีข้อมูล ดูว่าแต่ละเขตปกติกรอกปลาอะไร (ไว้เตือนว่าสัปดาห์นี้ขาดตัวไหน) */
const PRICE_WINDOW = 8;

const SIZE_G = ['400-500 g', '500-600 g', '600-700 g', '700-800 g', '800-900 g', '900-1000 g', '1.1-2 kg'];
const SIZE_KG = ['2 kg', '3 kg', '4 kg', '5 kg', '6 kg'];
const SIZE_PCS = ['2 p/kg', '3 p/kg', '4 p/kg', '5 p/kg'];

const PRICE_FISH = [
  // ปลากะพงแยก ปลาเป็น / ปลาตาย — ข้อมูลเดิมในไฟล์ (Seabass) นับเป็นปลาเป็น
  { key: 'Seabass', th: 'ปลากะพงเป็น', sizes: SIZE_G.concat(SIZE_KG),
    aliases: ['ปลากะพงขาวเป็น', 'กะพงขาวเป็น', 'ปลากะพงเป็น', 'กะพงเป็น', 'live seabass', 'seabass live'] },
  { key: 'Seabass Dead', th: 'ปลากะพงตาย', sizes: SIZE_G.concat(SIZE_KG),
    // พิมพ์ "นอน" (คำเดิม) ก็ยังรับได้
    aliases: ['ปลากะพงขาวตาย', 'กะพงขาวตาย', 'ปลากะพงตาย', 'กะพงตาย', 'ปลากะพงขาวนอน', 'กะพงขาวนอน', 'ปลากะพงนอน', 'กะพงนอน',
      'dead seabass', 'seabass dead'] },
  { key: 'Red-Tilapia', th: 'ปลาทับทิม', sizes: SIZE_G, aliases: ['ปลาทับทิม', 'ทับทิม', 'red-tilapia', 'red tilapia'] },
  { key: 'Tilapia', th: 'ปลานิล', sizes: SIZE_G, aliases: ['ปลานิลกระชัง', 'นิลกระชัง', 'ปลานิล', 'นิล', 'tilapia'] },
  { key: 'Pond Tilapia', th: 'ปลานิลบ่อดิน', sizes: SIZE_G,
    aliases: ['ปลานิลบ่อดิน', 'นิลบ่อดิน', 'ปลานิลบ่อ', 'นิลบ่อ', 'pond tilapia', 'pond-tilapia'] },
  { key: 'Snake Head', th: 'ปลาช่อน', sizes: SIZE_G, aliases: ['ปลาช่อน', 'ช่อน', 'snake head', 'snakehead'] },
  { key: 'Red Tailed Mystu', th: 'ปลากดคัง', sizes: ['900-1000 g', '1.1-2 kg'].concat(SIZE_KG),
    aliases: ['ปลากดคัง', 'กดคัง', 'ปลากดหางแดง', 'กดหางแดง', 'ปลากดแดง', 'กดแดง', 'red tailed mystus', 'red tailed mystu'] },
  { key: 'Frog', th: 'กบ', sizes: SIZE_PCS, aliases: ['กบ', 'frog'] },
  { key: 'Cat Fish', th: 'ปลาดุก', sizes: SIZE_PCS, aliases: ['ปลาดุก', 'ดุก', 'cat fish', 'catfish'] },
  { key: 'Gourami', th: 'ปลาสลิด', sizes: SIZE_PCS, aliases: ['ปลาสลิด', 'สลิด', 'gourami'] },
];

/** เขตในไฟล์ราคา (ภาค) ↔ เขตทีมขาย F1–F5 */
const PRICE_ZONES = [
  { key: 'North', f: 'F1', th: 'เหนือ', short: 'F1', aliases: ['f1', 'fish1', 'เหนือ', 'ภาคเหนือ', 'north'] },
  { key: 'Northeast', f: 'F2', th: 'อีสาน', short: 'F2',
    aliases: ['f2', 'fish2', 'อีสาน', 'ภาคอีสาน', 'ตะวันออกเฉียงเหนือ', 'ภาคตะวันออกเฉียงเหนือ', 'northeast', 'north east', 'north-east'] },
  { key: 'East', f: 'F3', th: 'ตะวันออก', short: 'F3', aliases: ['f3', 'fish3', 'ตะวันออก', 'ภาคตะวันออก', 'east'] },
  { key: 'Central', f: 'F4', th: 'กลาง', short: 'F4', aliases: ['f4', 'fish4', 'กลาง', 'ภาคกลาง', 'central'] },
  { key: 'South', f: 'F5', th: 'ใต้', short: 'F5', aliases: ['f5', 'fish5', 'ใต้', 'ภาคใต้', 'south'] },
];

/** เขตที่ทีมมีจริง (F1–F5) — แถวเขตอื่นในไฟล์เดิม เช่น West ไม่นำมาแสดง/ไม่นับว่ายังไม่กรอก */
function isPriceZone_(key) {
  return PRICE_ZONES.some(function (z) { return z.key === key; });
}

function priceFish_(key) {
  return PRICE_FISH.find(function (f) { return f.key === key; }) || { key: key, th: key, sizes: [], aliases: [] };
}

function priceZone_(key) {
  return PRICE_ZONES.find(function (z) { return z.key === key; }) || { key: key, f: '', th: key, short: truncate_(key, 4), aliases: [] };
}

function priceZoneLabel_(key) {
  const z = priceZone_(key);
  return z.f ? z.f + ' ' + z.th : z.th;
}

/** ลำดับแสดงผล: ตามรายการที่รู้จัก แล้วตามด้วยชื่ออื่นที่เจอในข้อมูล */
function orderBy_(keys, known) {
  const order = known.map(function (x) { return x.key; });
  return keys.slice().sort(function (a, b) {
    const ia = order.indexOf(a);
    const ib = order.indexOf(b);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || String(a).localeCompare(String(b));
  });
}

function sizeOrder_(fish, sizes) {
  const list = priceFish_(fish).sizes;
  const all = SIZE_G.concat(SIZE_KG, SIZE_PCS);
  const rank = function (s) {
    const i = list.indexOf(s);
    if (i >= 0) return i;
    const j = all.indexOf(s);
    return j >= 0 ? 50 + j : 99;
  };
  return sizes.slice().sort(function (a, b) { return rank(a) - rank(b) || String(a).localeCompare(String(b)); });
}

// ---------------------------------------------------------------- รอบ (ปี เดือน สัปดาห์)

function pricePeriodOf_(d) {
  const p = { y: d.getFullYear(), m: d.getMonth() + 1, w: Math.min(4, Math.ceil(d.getDate() / 7)) };
  p.id = p.y * 1000 + p.m * 10 + p.w;
  return p;
}

function pricePeriod_(y, m, w) {
  return { y: y, m: m, w: w, id: y * 1000 + m * 10 + w };
}

function pricePeriodLabel_(p) {
  return 'สัปดาห์ ' + p.w + ' · ' + TH_MONTHS_SHORT[p.m - 1] + ' ' + String(p.y + 543).slice(-2);
}

function fmtPrice_(p) {
  return p === null || p === undefined || isNaN(p) ? '-' : (Math.round(p) === p ? String(p) : fmtNum_(p, 1));
}

// ---------------------------------------------------------------- อ่าน / เขียนแท็บราคาปลา

function readPrices_() {
  const sh = spreadsheet_().getSheetByName(PRICE_SHEET);
  if (!sh) return [];
  const out = [];
  sh.getDataRange().getValues().slice(1).forEach(function (v) {
    const r = {
      fish: cleanText_(v[1]), y: Number(v[2]), m: Number(v[3]), zone: cleanText_(v[5]), size: cleanText_(v[6]),
      w: Number(v[7]), price: parseNumber_(v[8]), at: v[9] && typeof v[9].getTime === 'function' ? v[9] : null, by: cleanText_(v[10]),
    };
    if (!r.fish || !r.zone || !r.size || !(r.y > 2000) || !(r.m >= 1 && r.m <= 12) || !(r.w >= 1 && r.w <= 5) || isNaN(r.price)) return;
    if (!isPriceZone_(r.zone)) return;
    r.id = r.y * 1000 + r.m * 10 + r.w;
    out.push(r);
  });
  return out;
}

function priceKey_(r) {
  return [r.fish, r.y, r.m, r.zone, r.size, r.w].join('||');
}

function priceRowValues_(r, now) {
  return [priceKey_(r), r.fish, r.y, r.m, EN_MONTHS[r.m - 1], r.zone, r.size, r.w, r.price, r.at || now, r.by || ''];
}

/** เพิ่ม/แก้แถวตาม Key (ค่าเดิมของ key เดียวกันถูกแทน) → { added, updated } */
function upsertPrices_(list, now) {
  return withLock_(function () {
    const sh = sheet_(PRICE_SHEET, PRICE_HEADERS);
    const width = PRICE_HEADERS.length;
    const values = sh.getDataRange().getValues();
    const idx = {};
    for (let i = 1; i < values.length; i++) if (values[i][0]) idx[String(values[i][0])] = i;
    const last = {};
    list.forEach(function (r) { last[priceKey_(r)] = r; });
    const keys = Object.keys(last);
    const updates = keys.filter(function (k) { return idx[k] !== undefined; });
    const appends = keys.filter(function (k) { return idx[k] === undefined; })
      .map(function (k) { return priceRowValues_(last[k], now); });
    if (updates.length > 50) {
      // นำเข้าทั้งไฟล์ซ้ำ: เขียนทั้งตารางครั้งเดียว (เร็วกว่าแก้ทีละแถว)
      const all = values.map(function (r) { const x = r.slice(0, width); while (x.length < width) x.push(''); return x; });
      all[0] = PRICE_HEADERS.slice();
      updates.forEach(function (k) { all[idx[k]] = priceRowValues_(last[k], now); });
      const out = all.concat(appends);
      sh.clearContents();
      sh.getRange(1, 1, out.length, width).setValues(out);
    } else {
      updates.forEach(function (k) { sh.getRange(idx[k] + 1, 1, 1, width).setValues([priceRowValues_(last[k], now)]); });
      if (appends.length) sh.getRange(values.length + 1, 1, appends.length, width).setValues(appends);
    }
    return { added: appends.length, updated: updates.length };
  });
}

/** ส่งแถวที่บันทึกไปอีเมล (ถ้าตั้ง PRICE_EMAIL) — Power Automate นำไปอัปเดตไฟล์ Excel บน OneDrive */
function forwardPrices_(list, now) {
  const to = prop_('PRICE_EMAIL', '');
  if (!to || !list.length) return;
  try {
    const rows = list.map(function (r) {
      const v = priceRowValues_(r, now);
      const o = {};
      PRICE_HEADERS.forEach(function (h, i) { o[h.replace(/\s+/g, '')] = i === 9 ? fmtDateIso_(v[i]) : v[i]; });
      return o;
    });
    const r0 = list[0];
    MailApp.sendEmail(to, 'NKS-PRICE ' + r0.fish + ' ' + r0.zone + ' ' + r0.y + '-' + pad2_(r0.m) + ' W' + r0.w,
      JSON.stringify({ rows: rows }));
  } catch (e) {
    console.error('ส่งราคาปลาไปอีเมลไม่สำเร็จ: ' + (e && e.message || e));
  }
}

function fmtDateIso_(d) {
  if (!d || typeof d.getTime !== 'function') return String(d || '');
  return d.getFullYear() + '-' + pad2_(d.getMonth() + 1) + '-' + pad2_(d.getDate()) + ' ' + pad2_(d.getHours()) + ':' + pad2_(d.getMinutes());
}

// ---------------------------------------------------------------- นำเข้าไฟล์ Fish_Price_Record.xlsx

/** หาตารางราคาปลาในไฟล์ (ทุกชีต) → { table, header } หรือ null */
function findPriceTable_(tables) {
  for (let t = 0; t < tables.length; t++) {
    const table = tables[t] || [];
    for (let i = 0; i < Math.min(table.length, 5); i++) {
      const h = (table[i] || []).map(normHeader_);
      if (['fish', 'zone', 'size', 'week', 'price'].every(function (k) { return h.indexOf(k) >= 0; })) {
        return { rows: table.slice(i + 1), h: h };
      }
    }
  }
  return null;
}

function importPriceTable_(found, now) {
  const h = found.h;
  const col = function (k) { return h.indexOf(k); };
  const c = { fish: col('fish'), year: col('year'), mnum: col('monthnumber'), month: col('month'), zone: col('zone'), size: col('size'),
    week: col('week'), price: col('price'), at: col('updatedat'), by: col('updatedby') };
  const list = [];
  let skipped = 0;
  let otherZone = 0;
  found.rows.forEach(function (v) {
    let m = c.mnum >= 0 ? Number(v[c.mnum]) : NaN;
    if (!(m >= 1 && m <= 12) && c.month >= 0) m = EN_MONTHS.indexOf(String(v[c.month]).slice(0, 3)) + 1;
    const r = { fish: cleanText_(v[c.fish]), y: Number(v[c.year]), m: m, zone: cleanText_(v[c.zone]), size: cleanText_(v[c.size]),
      w: Number(v[c.week]), price: parseNumber_(v[c.price]),
      at: c.at >= 0 && v[c.at] && typeof v[c.at].getTime === 'function' ? v[c.at] : null, by: c.by >= 0 ? cleanText_(v[c.by]) : '' };
    if (!r.fish && !r.zone && !r.size) return;
    if (!r.fish || !r.zone || !r.size || !(r.y > 2000) || !(r.m >= 1 && r.m <= 12) || !(r.w >= 1 && r.w <= 5) || isNaN(r.price)) {
      skipped++;
      return;
    }
    if (!isPriceZone_(r.zone)) { otherZone++; return; }
    r.id = r.y * 1000 + r.m * 10 + r.w;
    list.push(r);
  });
  if (!list.length) return null;
  const res = upsertPrices_(list, now);
  const fish = uniq_(list.map(function (r) { return r.fish; }));
  const zones = uniq_(list.map(function (r) { return r.zone; }));
  const latest = list.reduce(function (a, r) { return r.id > a.id ? r : a; }, list[0]);
  return '✅ นำเข้าราคาปลาแล้วค่ะ\n📋 ' + fmtNum_(list.length, 0) + ' แถว (ใหม่ ' + fmtNum_(res.added, 0) + ' · อัปเดต ' + fmtNum_(res.updated, 0) + ')' +
    (skipped ? ' · ข้าม ' + skipped + ' แถวที่ข้อมูลไม่ครบ' : '') +
    (otherZone ? '\n⏭️ ข้าม ' + fmtNum_(otherZone, 0) + ' แถวของเขตที่ไม่ใช่ F1–F5 (เช่น ตะวันตก)' : '') +
    '\n🐟 ปลา ' + fish.length + ' ชนิด · 📍 ' + zones.length + ' เขต' +
    '\n📅 ข้อมูลล่าสุด ' + pricePeriodLabel_(latest) + '\n\nดูราคา: พิมพ์ ราคาปลา';
}

// ---------------------------------------------------------------- อ่านข้อความในแชท

function aliasList_(items) {
  const out = [];
  items.forEach(function (it) {
    it.aliases.forEach(function (a) { out.push({ a: a.toLowerCase(), item: it }); });
  });
  return out.sort(function (x, y) { return y.a.length - x.a.length; });
}

/** พิมพ์แค่ "ปลากะพง" → ต้องเลือกว่า ปลาเป็น หรือ ปลาตาย */
const PRICE_FISH_CHOICES = [
  { key: '', th: 'ปลากะพง', choices: ['Seabass', 'Seabass Dead'], sizes: SIZE_G.concat(SIZE_KG),
    aliases: ['ปลากะพงขาว', 'กะพงขาว', 'ปลากะพง', 'กะพง', 'seabass', 'sea bass', 'barramundi'] },
];
const PRICE_FISH_ALIASES = aliasList_(PRICE_FISH.concat(PRICE_FISH_CHOICES));
const PRICE_ZONE_ALIASES = aliasList_(PRICE_ZONES);

/** ชื่อปลาที่ขึ้นต้นข้อความ (ไม่สนช่องว่าง เช่น "ปลา กะพง") → { fish, used: จำนวนตัวอักษรที่ใช้ } */
function matchFishPrefix_(s) {
  const lower = String(s).toLowerCase();
  const compact = lower.replace(/\s+/g, '');
  const lead = lower.length - lower.replace(/^\s+/, '').length;
  for (let i = 0; i < PRICE_FISH_ALIASES.length; i++) {
    const a = PRICE_FISH_ALIASES[i].a.replace(/\s+/g, '');
    if (compact.indexOf(a) !== 0) continue;
    let n = a.length;
    let j = lead;
    while (j < lower.length && n > 0) { if (!/\s/.test(lower[j])) n--; j++; }
    // ชื่อต้องจบตรงคำ: ตามด้วยช่องว่าง/ตัวเลข/F/จบข้อความ (กัน "ราคานิลเริ่มลง" → "นิล"+"เริ่มลง")
    const next = lower.slice(j);
    if (next && !/^[\s\d]/.test(next) && !PRICE_ZONE_ALIASES.some(function (z) { return next.indexOf(z.a) === 0; }) &&
      !priceViewWordAt_(next)) continue;
    return { fish: PRICE_FISH_ALIASES[i].item, used: j };
  }
  return null;
}

/** คำดูย้อนหลังที่พิมพ์ต่อจาก "ราคา" ได้เลย: ราคาย้อนหลัง ปลานิล · ราคากราฟ นิล */
const PRICE_HIST_WORDS = 'ย้อนหลัง|กราฟ|แนวโน้ม|ประวัติ|รายสัปดาห์|รายอาทิตย์|รายเดือน';
const PRICE_HIST_LEAD = new RegExp('^(?:' + PRICE_HIST_WORDS + ')');

/** ข้อความขึ้นต้นด้วยคำดูย้อนหลัง/ชื่อเดือน (พิมพ์ติดชื่อปลาได้ เช่น ราคาปลานิลย้อนหลัง · ราคาปลานิลพ.ย.) */
function priceViewWordAt_(s) {
  const t = String(s || '');
  if (/^(?:ย้อนหลัง|รายสัปดาห์|รายอาทิตย์|รายเดือน|ประวัติ|แนวโน้ม|เทรนด์|กราฟ|เดือน|สัปดาห์|อาทิตย์)/.test(t)) return true;
  return !!thaiMonth_(t.split(/\s/)[0]);
}

const PRICE_NUM = '\\d+(?:\\.\\d+)?';
const PRICE_UNIT = '(?:g|กรัม|kg|กก\\.?|กิโลกรัม|กิโล|โล|ขีด|p\\/kg|ตัว\\s*\\/\\s*(?:กก\\.?|โล|กิโล)|ตัว(?:ต่อ)?(?:กก\\.?|โล|กิโล)?)';
const PRICE_SIZE = '(?:ทุกไซส์|ทุกไซซ์|ทุกขนาด|' + PRICE_NUM + '\\s*(?:-|–|ถึง)\\s*' + PRICE_NUM + '\\s*' + PRICE_UNIT + '?|' +
  PRICE_NUM + '\\s*' + PRICE_UNIT + '?)';

/** ไซส์ที่พิมพ์ → ชื่อไซส์ในไฟล์ ('400-500 g' / '1.1-2 kg' / '2 kg' / '3 p/kg') · 'ALL' = ทุกไซส์ · null = ไม่รู้จัก */
function canonPriceSize_(fish, raw) {
  const s = String(raw).toLowerCase().replace(/\s+/g, '').replace(/–|ถึง/g, '-');
  if (/^(ทุกไซส์|ทุกไซซ์|ทุกขนาด)$/.test(s)) return 'ALL';
  const pcsFish = priceFish_(fish).sizes === SIZE_PCS;
  let m = s.match(/^(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)(.*)$/);
  if (m) {
    let a = Number(m[1]);
    let b = Number(m[2]);
    const u = m[3];
    if (/ขีด/.test(u)) { a *= 100; b *= 100; }
    else if (/kg|กก|กิโล|โล/.test(u) || b <= 10) {
      if (b >= 1.5 && b <= 2 && a >= 1 && a < b) return '1.1-2 kg';
      if (b <= 1) { a *= 1000; b *= 1000; } else return null;
    }
    a = Math.round(a);
    b = Math.round(b);
    if (a >= 1000 && b <= 2000 && b > a) return '1.1-2 kg';
    // กรัม: ช่วงละ 100 กรัม เช่น 400-500 (ไม่ปัดเลขที่พิมพ์ไม่ตรงช่วง)
    return a % 100 === 0 && b - a === 100 && a >= 100 && b <= 1000 ? a + '-' + b + ' g' : null;
  }
  m = s.match(/^(\d+(?:\.\d+)?)(.*)$/);
  if (!m) return null;
  const n = Number(m[1]);
  const u = m[2];
  if (/ตัว|p\/kg/.test(u)) return Math.round(n) === n ? n + ' p/kg' : null;
  if (/kg|กก|กิโล|โล/.test(u)) return Math.round(n) === n ? n + ' kg' : null;
  if (u) return null;
  return Math.round(n) === n && n >= 1 && n <= 9 ? n + (pcsFish ? ' p/kg' : ' kg') : null;
}

/**
 * "ราคา ปลากะพง F5 400-500 100 …" → { fish, zone, week, month, year, pairs, bad, leftover }
 * คืน null ถ้าไม่ใช่ข้อความราคาปลา (แชทปกติ)
 */
function parsePriceText_(text) {
  let full = String(text || '').replace(/\u00a0/g, ' ')
    .replace(/[๐-๙]/g, function (c) { return String(c.charCodeAt(0) - 0x0E50); }).trim();
  // "กราฟปลานิล" · "กราฟราคาปลานิล F4" = ราคาปลานิล … กราฟ (ดูย้อนหลังพร้อมกราฟ)
  const graph = full.match(/^กราฟ\s*(?:ราคา)?([\s\S]*)$/);
  if (graph && !/\n/.test(full)) full = 'ราคา' + graph[1] + ' กราฟ';
  const head = full.match(/^ราคา([\s\S]*)$/);
  if (!head) return null;
  let rest = head[1];
  let fish = null;
  let afterFish = '';
  const f = matchFishPrefix_(rest);
  if (f) {
    fish = f.fish;
    rest = rest.slice(f.used);
    afterFish = rest;
  } else {
    const p = rest.match(/^\s*ปลา/);
    const after = p ? rest.slice(p[0].length) : '';
    const okAfter = p && (!after || /^\s/.test(after) || priceViewWordAt_(after) ||
      PRICE_ZONE_ALIASES.some(function (z) { return after.toLowerCase().indexOf(z.a) === 0; }));
    if (okAfter) rest = after;
    else if (!/^\s/.test(rest) && !PRICE_HIST_LEAD.test(rest)) return null; // "ราคาดี", "ราคาขึ้น", "ราคาปลาตก…" = แชท
  }
  // "ราคาย้อนหลังปลานิล" · "ราคาปลากราฟนิล" → แยกคำดูย้อนหลังออกจากคำที่ตามมา
  rest = rest.replace(new RegExp('^\\s*(' + PRICE_HIST_WORDS + ')(?=\\S)'), ' $1 ');
  // ตัวคั่นที่คนชอบพิมพ์: ไซส์:ราคา · ไซส์=ราคา · ไซส์→ราคา · คั่นด้วย , ; | · มี - • หน้าบรรทัด
  rest = rest.replace(/^[ \t]*[-•*·▪]+[ \t]+/gm, ' ').replace(/[,;|]/g, ' ');
  let body = ' ' + rest.replace(/[=:：→>]/g, ' ').replace(/\s+/g, ' ').replace(/(^|\s)((?:f|fish)[1-5])(?=[ก-๙])/gi, '$1$2 ') + ' ';
  const take = function (re) {
    const m = body.match(re);
    if (m) body = body.replace(m[0], ' ');
    return m;
  };
  // เขต
  let zone = null;
  for (let i = 0; i < PRICE_ZONE_ALIASES.length && !zone; i++) {
    const a = PRICE_ZONE_ALIASES[i].a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (take(new RegExp('\\s(?:เขต\\s*)?' + a + '(?=\\s)', 'i'))) zone = PRICE_ZONE_ALIASES[i].item;
  }
  // "ราคา ปลากะพง F5 เป็น …" → เลือกชนิดจากคำ เป็น / ตาย
  if (fish && fish.choices) {
    const pick = take(/\s(เป็น|นอน|ตาย|live|dead)(?=\s)/i);
    if (pick) fish = priceFish_(/เป็น|live/i.test(pick[1]) ? fish.choices[0] : fish.choices[1]);
  }
  // ดูย้อนหลัง: "ย้อนหลัง" = แนวโน้มรายเดือน · "รายสัปดาห์" · "6 เดือน" = กี่รอบ · "เดือนก่อน" / "สัปดาห์ที่แล้ว"
  let hist = null;
  while (take(/\s(?:ย้อนหลัง|ประวัติ|แนวโน้ม|เทรนด์|trend|history|รายเดือน|กราฟ|graph|chart)(?=\s)/i)) hist = hist || 'month';
  while (take(/\s(?:รายสัปดาห์|รายอาทิตย์|weekly)(?=\s)/i)) hist = 'week';
  let span = null;
  const sp = hist && take(/\s(\d{1,2})\s*(?:เดือน|สัปดาห์|อาทิตย์)(?=\s)/);
  if (sp) span = Number(sp[1]);
  let rel = null;
  const rp = take(/\s(เดือน|สัปดาห์|อาทิตย์)\s*(นี้|ก่อน|ที่แล้ว|ที่ผ่านมา)(?=\s)/);
  if (rp) rel = { unit: rp[1] === 'เดือน' ? 'month' : 'week', back: rp[2] === 'นี้' ? 0 : 1 };
  // สัปดาห์ / เดือน (บันทึกย้อนหลัง หรือดูราคาของรอบนั้น)
  let week = null;
  let badWeek = false;
  const wk = take(/\s(?:สัปดาห์(?:ที่)?|อาทิตย์(?:ที่)?|ส\.|week|wk|w)\s*(\d{1,2})(?=\s)/i);
  if (wk) {
    week = Number(wk[1]);
    if (week < 1 || week > 5) badWeek = true;
    week = Math.min(4, Math.max(1, week));
  }
  let month = null;
  let year = null;
  const mn = take(/\sเดือน(?:ที่)?\s*(\d{1,2})(?:\s*[\/\-]\s*(\d{2,4}))?(?=\s)/);
  if (mn && Number(mn[1]) >= 1 && Number(mn[1]) <= 12) {
    month = Number(mn[1]);
    if (mn[2]) year = normYear_(mn[2]);
  }
  if (!month) body.split(' ').some(function (t, i, arr) {
    if (!t || /^\d/.test(t)) return false;
    // "พ.ย." · "เดือนพ.ย." · "เดือน พ.ย." (+ ปี 69 / 2569)
    const j = t === 'เดือน' && arr[i + 1] ? i + 1 : i;
    const mo = thaiMonth_(arr[j].replace(/^เดือน/, ''));
    if (!mo) return false;
    month = mo;
    let re = (j > i ? 'เดือน\\s+' : '') + arr[j].replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const y = arr[j + 1];
    if (y && /^(\d{2}|\d{4})$/.test(y)) {
      year = normYear_(y);
      re += '\\s' + y;
    }
    take(new RegExp('\\s' + re + '(?=\\s)'));
    return true;
  });
  // ไซส์ + ราคา
  const pairs = [];
  const pairRe = new RegExp('(' + PRICE_SIZE + ')\\s+(' + PRICE_NUM + ')\\s*(?:บาท|บ\\.|฿)?(?=\\s)', 'gi');
  body = body.replace(pairRe, function (all, size, price) {
    pairs.push({ raw: size.trim(), price: Number(price) });
    return ' ';
  });
  let leftover = body.trim();
  // ดูย้อนหลัง/กราฟ: ชื่อปลาพิมพ์ตามหลังได้ เช่น "ราคาปลาย้อนหลัง ปลานิล" · "ราคาย้อนหลัง นิล 600-700"
  if (!fish && !pairs.length && (hist || month || week || rel) && leftover) {
    const lf = matchFishPrefix_(leftover);
    if (lf) {
      fish = lf.fish;
      leftover = leftover.slice(lf.used).trim();
    }
  }
  // มีชื่อปลา/เขตอื่นปนอยู่อีก = พิมพ์หลายปลาหรือหลายเขตในข้อความเดียว → ไม่บันทึก (กันราคาไปลงผิดเขต)
  const lo = ' ' + leftover.toLowerCase() + ' ';
  const other = PRICE_ZONE_ALIASES.concat(PRICE_FISH_ALIASES).some(function (x) {
    return lo.indexOf(' ' + x.a + ' ') >= 0 || lo.indexOf(' เขต' + x.a + ' ') >= 0;
  });
  return { fish: fish, afterFish: afterFish, zone: zone, week: week, badWeek: badWeek, month: month, year: year,
    hist: hist, span: span, rel: rel, pairs: pairs, leftover: leftover, multi: other };
}

// ---------------------------------------------------------------- สรุปสถานะ

/**
 * { cur: รอบปัจจุบัน, expected: {เขต: {ปลา: true}}, filled: {เขต: {ปลา: {ไซส์: row}}}, cells: {ปลา||เขต||ไซส์: {cur, last}} }
 * expected = ปลาที่เขตนั้นกรอกใน 8 รอบล่าสุดที่มีข้อมูล (ก่อนรอบนี้)
 */
function priceState_(rows, now) {
  const cur = pricePeriodOf_(now);
  const ids = uniq_(rows.map(function (r) { return r.id; }).filter(function (id) { return id < cur.id; }))
    .sort(function (a, b) { return b - a; }).slice(0, PRICE_WINDOW);
  const inWin = {};
  ids.forEach(function (id) { inWin[id] = true; });
  const expected = {};
  const filled = {};
  const cells = {};
  let lastAt = null;
  let latest = null;
  rows.forEach(function (r) {
    if (!latest || r.id > latest.id || (r.id === latest.id && r.at && (!latest.at || r.at > latest.at))) latest = r;
    // ช่องราคา: cur = ราคาล่าสุดที่มี · last = รอบก่อนหน้านั้น (ไว้เทียบ ▲▼)
    const k = r.fish + '||' + r.zone + '||' + r.size;
    const c = cells[k] || (cells[k] = { cur: null, last: null });
    if (!c.cur || r.id >= c.cur.id) {
      if (c.cur && c.cur.id !== r.id) c.last = c.cur;
      c.cur = r;
    } else if (!c.last || r.id >= c.last.id) c.last = r;
    if (r.id !== cur.id && !inWin[r.id]) return;
    if (inWin[r.id]) (expected[r.zone] = expected[r.zone] || {})[r.fish] = true;
    if (r.id === cur.id) {
      const z = filled[r.zone] = filled[r.zone] || {};
      (z[r.fish] = z[r.fish] || {})[r.size] = r;
      if (r.at && (!lastAt || r.at > lastAt)) lastAt = r.at;
    }
  });
  return { cur: cur, expected: expected, filled: filled, cells: cells, lastAt: lastAt, latest: latest, hasWindow: ids.length > 0 };
}

/** เขตนี้สัปดาห์นี้: { got: [ปลา], missing: [ปลา] } */
function zoneFillStatus_(st, zone) {
  const exp = Object.keys(st.expected[zone] || {});
  const got = Object.keys(st.filled[zone] || {});
  return { got: orderBy_(got, PRICE_FISH), missing: orderBy_(exp.filter(function (f) { return got.indexOf(f) < 0; }), PRICE_FISH) };
}

function fishNames_(list) {
  return list.map(function (f) { return priceFish_(f).th; }).join(', ');
}

/** "ส.3 ก.ย. 69" */
function pricePeriodShort_(p) {
  return 'ส.' + p.w + ' ' + TH_MONTHS_SHORT[p.m - 1] + ' ' + String(p.y + 543).slice(-2);
}

/** บรรทัดหัวการ์ด: ข้อมูลอัปเดตล่าสุดเมื่อไร */
function priceUpdatedLine_(st) {
  const r = st.latest;
  if (!r) return 'ราคาล่าสุด';
  return 'ราคาล่าสุด ' + pricePeriodLabel_(pricePeriod_(r.y, r.m, r.w)) + (r.at ? ' · อัปเดต ' + fmtDate_(r.at) : '');
}

/** ปลาชนิดนี้แต่ละเขตเป็นราคารอบไหน: "ส.3 ก.ย. 69: F4 F5 · ส.2 ก.ย. 69: F3" */
function priceAsOfText_(st, fish, zones) {
  const byId = {};
  Object.keys(st.cells).forEach(function (k) {
    const p = k.split('||');
    if (p[0] !== fish || (zones && zones.indexOf(p[1]) < 0)) return;
    const r = st.cells[k].cur;
    if (!r) return;
    const z = byId[r.id] || (byId[r.id] = { p: pricePeriod_(r.y, r.m, r.w), zones: {} });
    z.zones[p[1]] = true;
  });
  const ids = Object.keys(byId).sort(function (a, b) { return b - a; });
  if (!ids.length) return '';
  const top = 'ล่าสุด ' + pricePeriodShort_(byId[ids[0]].p);
  if (ids.length === 1) return top;
  // บางเขตยังเป็นราคารอบเก่า → บอกเขตนั้นกับรอบของมัน (รอบละบรรทัดสั้น ๆ)
  const older = {};
  ids.slice(1).forEach(function (id) {
    Object.keys(byId[id].zones).forEach(function (z) { if (!byId[ids[0]].zones[z] && !older[z]) older[z] = byId[id].p; });
  });
  if (!Object.keys(older).length) return top;
  return top + ' · เขตที่ยังเป็นราคาเก่า: ' + orderBy_(Object.keys(older), PRICE_ZONES).map(function (z) {
    return priceZone_(z).short + ' ' + pricePeriodShort_(older[z]);
  }).join(', ');
}

/** ช่องราคาในตาราง: ราคาล่าสุด (▲▼ เทียบรอบก่อน) · ไม่มี = - */
function priceCell_(c) {
  if (!c || !c.cur) return { t: '-', color: FX.muted };
  const p = c.cur.price;
  if (c.last && p > c.last.price) return { t: fmtPrice_(p) + '▲', color: FX.green, bold: true };
  if (c.last && p < c.last.price) return { t: fmtPrice_(p) + '▼', color: FX.red, bold: true };
  return { t: fmtPrice_(p), color: FX.text, bold: true };
}

/** ตารางปลา 1 ชนิด: แถว = ไซส์ · คอลัมน์ = เขต */
function fishPriceTable_(st, fish, zones) {
  const sizes = {};
  const zs = {};
  Object.keys(st.cells).forEach(function (k) {
    const p = k.split('||');
    if (p[0] !== fish || (zones && zones.indexOf(p[1]) < 0)) return;
    sizes[p[2]] = true;
    zs[p[1]] = true;
  });
  const zoneKeys = orderBy_(Object.keys(zs), PRICE_ZONES);
  if (!zoneKeys.length) return null;
  const cols = [{ label: 'ขนาด', flex: 4, size: 'xs' }].concat(zoneKeys.map(function (z) {
    return { label: priceZone_(z).short, flex: 2, align: 'end', size: 'xs' };
  }));
  const rows = sizeOrder_(fish, Object.keys(sizes)).map(function (s) {
    return [s].concat(zoneKeys.map(function (z) { return priceCell_(st.cells[fish + '||' + z + '||' + s]); }));
  });
  return fxTable_(cols, rows, { margin: 'sm' });
}

const PRICE_LEGEND = 'บาท/กก. · ราคาล่าสุดที่บันทึก (▲▼ เทียบรอบก่อน)\n' +
  'F1 เหนือ · F2 อีสาน · F3 ตะวันออก · F4 กลาง · F5 ใต้';

// ---------------------------------------------------------------- การ์ด

/** "ราคาปลา" → [ภาพรวมรายเขต (ใครยังไม่กรอก), ตารางราคาแยกชนิดปลา …] */
function priceBoardMessages_(now) {
  const rows = readPrices_();
  if (!rows.length) return [PRICE_EMPTY_TEXT];
  const st = priceState_(rows, now);
  const zones = orderBy_(uniq_(Object.keys(st.expected).concat(Object.keys(st.filled))), PRICE_ZONES);
  const statusRows = zones.map(function (z) {
    const s = zoneFillStatus_(st, z);
    const total = s.got.length + s.missing.length;
    const miss = !s.got.length ? { t: '❌ ยังไม่กรอก', color: FX.red }
      : s.missing.length ? { t: fishNames_(s.missing), color: FX.amber } : { t: '✅ ครบ', color: FX.green };
    return [priceZoneLabel_(z), s.got.length + '/' + total, miss];
  });
  const done = zones.filter(function (z) { const s = zoneFillStatus_(st, z); return s.got.length && !s.missing.length; }).length;
  const none = zones.filter(function (z) { return !zoneFillStatus_(st, z).got.length; });
  const body = [
    fxBox_('horizontal', [
      fxText_('กรอกครบ', { size: 'sm', color: FX.sub, flex: 4, gravity: 'center' }),
      fxText_(done + '/' + zones.length + ' เขต', { size: 'lg', weight: 'bold', color: done === zones.length ? FX.green : FX.red, flex: 6, align: 'end' }),
    ], { margin: 'sm' }),
    fxSection_('📍 สัปดาห์นี้แต่ละเขต'),
    fxTable_([{ label: 'เขต', flex: 4, wrap: true }, { label: 'ปลา', flex: 2, align: 'end' }, { label: 'ยังขาด', flex: 7, wrap: true }],
      statusRows, { margin: 'sm' }),
  ];
  if (none.length) body.push(fxNote_('❌ ยังไม่กรอกเลย: ' + none.map(priceZoneLabel_).join(', '), FX.red));
  body.push(fxNote_('"ปลา" = ชนิดที่กรอกแล้ว / ชนิดที่เขตนี้กรอกประจำ (ดูจาก ' + PRICE_WINDOW + ' รอบล่าสุด)'));
  const lines = [pricePeriodLabel_(st.cur) + (st.lastAt ? ' · กรอกล่าสุด ' + fmtDate_(st.lastAt) + ' ' + fmtTime_(st.lastAt) : ' · ยังไม่มีใครกรอก')];
  const status = fxMessage_('🐟 ส่งราคาปลา ' + pricePeriodLabel_(st.cur) + ': กรอกครบ ' + done + '/' + zones.length + ' เขต', fxBubble_({
    title: '📋 ส่งราคาสัปดาห์นี้', lines: lines, body: body,
    footer: 'บันทึก: ราคา ปลากะพงเป็น F5 แล้วบรรทัดละ ไซส์:ราคา เช่น 400-500:100\nวิธีพิมพ์: วิธีกรอกราคา · ดูรายเขต: ราคาปลา F5\n' +
      'ดูย้อนหลัง: ราคาปลา ย้อนหลัง · ราคาปลา ' + TH_MONTHS_SHORT[(st.cur.m + 10) % 12],
  }));
  // ราคาล่าสุด แยกชนิดปลา (รวมหลายชนิดต่อการ์ด ไม่เกินขนาดที่ LINE รับ) แล้วปิดท้ายด้วยสถานะการส่งราคา
  const out = packPriceCards_(priceFishSections_(st, null), 4, function (body) {
    return fxMessage_('🐟 ราคาปลาล่าสุด · ' + priceUpdatedLine_(st), fxBubble_({
      title: '🐟 ราคาปลาล่าสุด (บาท/กก.)', lines: [priceUpdatedLine_(st)], body: body, footer: PRICE_LEGEND,
    }));
  }, 'ดูทีละชนิด เช่น ราคาปลานิล');
  out.push(status);
  return out;
}

/** ตารางราคาแยกชนิดปลา (ไซส์ × เขต) → [{ name, body }] ไว้รวมใส่การ์ด */
function priceFishSections_(st, onlyFish) {
  return orderBy_(uniq_(Object.keys(st.cells).map(function (k) { return k.split('||')[0]; })), PRICE_FISH)
    .filter(function (f) { return !onlyFish || onlyFish.indexOf(f) >= 0; })
    .map(function (fish) {
      const table = fishPriceTable_(st, fish, null);
      return table && { name: priceFish_(fish).th, body: [fxSection_('🐟 ' + priceFish_(fish).th), fxNote_('📅 ' + priceAsOfText_(st, fish, null)), table] };
    }).filter(Boolean);
}

/**
 * รวม sections ใส่การ์ด ใบละไม่เกิน ~20KB (LINE รับการ์ดละ 30KB) · เกิน max ใบ = ตัดท้าย แล้วบอกในใบสุดท้ายว่ายังมีอะไรอีก
 * render(body, i, n) → ข้อความ 1 ใบ
 */
function packPriceCards_(sections, max, render, moreHint) {
  const pages = [];
  let part = null;
  sections.forEach(function (sec) {
    const n = utf8Bytes_(JSON.stringify(sec.body));
    if (!part || part.bytes + n > 20000) { part = { body: [], bytes: 0, names: [] }; pages.push(part); }
    sec.body.forEach(function (x) { part.body.push(x); });
    part.bytes += n;
    part.names.push(sec.name);
  });
  if (pages.length > max) {
    const dropped = [];
    pages.slice(max).forEach(function (pg) { pg.names.forEach(function (x) { dropped.push(x); }); });
    pages.length = max;
    pages[max - 1].body.push(fxNote_('…การ์ดไม่พอแสดงอีก ' + dropped.length + ' รายการ: ' + truncate_(dropped.join(', '), 160) +
      (moreHint ? '\n' + moreHint : ''), FX.amber));
  }
  return pages.map(function (pg, i) { return render(pg.body, i, pages.length); });
}

/** "ราคาปลา F5" → ราคาทุกปลาของเขตนั้น + ยังขาดตัวไหน · at = ราคา ณ เดือน/สัปดาห์ที่ขอดู ("ราคาปลา F5 พ.ย.") */
function priceZoneMessage_(now, zone, onlyFish, at) {
  // onlyFish = รายชื่อชนิด (เช่น ปลากะพงเป็น + ปลากะพงตาย) หรือ null = ทุกชนิด
  const rows = at ? null : readPrices_();
  if (rows && !rows.length) return PRICE_EMPTY_TEXT;
  const st = at || priceState_(rows, now);
  const body = [];
  if (!at) {
    const s = zoneFillStatus_(st, zone);
    body.push(fxText_(!s.got.length ? '❌ สัปดาห์นี้ยังไม่กรอก' : s.missing.length ? '⚠️ ยังขาด ' + s.missing.length + ' ชนิด' : '✅ กรอกครบแล้ว',
      { size: 'md', weight: 'bold', color: !s.got.length ? FX.red : s.missing.length ? FX.amber : FX.green }));
    if (s.missing.length) body.push(fxText_('ยังขาด: ' + fishNames_(s.missing), { size: 'sm', color: FX.amber, wrap: true, margin: 'xs' }));
  }
  const fishKeys = orderBy_(uniq_(Object.keys(st.cells).filter(function (k) { return k.split('||')[1] === zone; })
    .map(function (k) { return k.split('||')[0]; })), PRICE_FISH)
    .filter(function (f) { return !onlyFish || onlyFish.indexOf(f) >= 0; });
  fishKeys.forEach(function (fish) {
    const sizes = sizeOrder_(fish, Object.keys(st.cells).filter(function (k) {
      const p = k.split('||');
      return p[0] === fish && p[1] === zone;
    }).map(function (k) { return k.split('||')[2]; }));
    const filledFish = !at && !!(st.filled[zone] && st.filled[zone][fish]);
    body.push(fxSection_('🐟 ' + priceFish_(fish).th + (filledFish ? ' ✅' : '')));
    body.push(fxNote_('📅 ' + priceAsOfText_(st, fish, [zone]) + (filledFish || at ? '' : ' · สัปดาห์นี้ยังไม่อัปเดต')));
    body.push(fxTable_([{ label: 'ขนาด', flex: 5, size: 'xs' }, { label: at ? 'ราคา' : 'ล่าสุด', flex: 3, align: 'end', size: 'xs' },
      { label: at ? 'ก่อนหน้า' : 'รอบก่อน', flex: 3, align: 'end', size: 'xs' }], sizes.map(function (sz) {
      const c = st.cells[fish + '||' + zone + '||' + sz];
      return [sz, priceCell_(c), { t: c && c.last ? fmtPrice_(c.last.price) : '-', color: FX.muted }];
    }), { margin: 'sm' }));
  });
  const zf = priceZone_(zone).f || priceZone_(zone).th;
  const fishName = onlyFish ? onlyFish.map(function (x) { return priceFish_(x).th; }).join(' / ') : '';
  if (at && !fishKeys.length) return priceNoDataText_(at.view, (fishName || 'ปลา') + ' ' + priceZoneLabel_(zone));
  if (!fishKeys.length) body.push(fxNote_('ยังไม่มีราคา' + fishName + 'ของเขตนี้ค่ะ'));
  const what = 'ราคา' + (onlyFish && onlyFish.length === 1 ? priceFish_(onlyFish[0]).th : 'ปลา');
  if (at) {
    const t = '🕘 ' + what + ' · ' + priceZoneLabel_(zone) + ' · ' + at.view.label;
    return fxMessage_(t, fxBubble_({
      title: t, lines: [priceViewLine_(at, onlyFish, zone)], body: body,
      footer: priceAtLegend_(at.view).split('\n')[0] + '\nราคาล่าสุด: ' + what + ' ' + zf + ' · แนวโน้ม: ' + what + ' ' + zf + ' ย้อนหลัง',
    }));
  }
  const title = '🐟 ราคาปลา · ' + priceZoneLabel_(zone);
  return fxMessage_(title + ' ' + pricePeriodLabel_(st.cur), fxBubble_({
    title: title, lines: [priceUpdatedLine_(st) + ' · บาท/กก.'], body: body,
    footer: 'บันทึก: ราคา ' + (onlyFish ? priceFish_(onlyFish[0]).th : 'ปลากะพงเป็น') + ' ' + zf + ' แล้วบรรทัดละ ไซส์:ราคา\n▲▼ เทียบครั้งก่อน · ย้อนหลัง: ' + what + ' ' + zf + ' ย้อนหลัง',
  }));
}

/** "ราคาปลานิล" → ปลาชนิดนั้นทุกเขต + เขตไหนยังไม่กรอก · "ราคาปลากะพง" = ปลาเป็น + ปลาตาย · at = ราคา ณ เดือน/สัปดาห์ที่ขอดู */
function priceFishMessage_(now, fishKeys, name, at) {
  if (at) return priceFishAtMessage_(at, fishKeys, name);
  const rows = readPrices_();
  if (!rows.length) return PRICE_EMPTY_TEXT;
  const st = priceState_(rows, now);
  const body = [];
  fishKeys.forEach(function (fish) {
    const zones = orderBy_(Object.keys(st.expected).filter(function (z) { return st.expected[z][fish]; })
      .concat(Object.keys(st.filled).filter(function (z) { return st.filled[z][fish]; })), PRICE_ZONES)
      .filter(function (z, i, a) { return a.indexOf(z) === i; });
    const got = zones.filter(function (z) { return st.filled[z] && st.filled[z][fish]; });
    const wait = zones.filter(function (z) { return got.indexOf(z) < 0; });
    if (fishKeys.length > 1) body.push(fxSection_('🐟 ' + priceFish_(fish).th));
    if (zones.length || got.length) body.push(fxNote_('📅 ' + priceAsOfText_(st, fish, null)));
    body.push(fxText_(wait.length ? '⚠️ สัปดาห์นี้ยังไม่กรอก: ' + wait.map(priceZoneLabel_).join(', ') : zones.length ? '✅ ทุกเขตกรอกแล้ว' : 'ยังไม่มีเขตไหนกรอก',
      { size: 'sm', weight: 'bold', color: wait.length || !zones.length ? FX.amber : FX.green, wrap: true, margin: fishKeys.length > 1 ? 'xs' : undefined }));
    const table = fishPriceTable_(st, fish, null);
    if (table) body.push(table);
    else body.push(fxNote_('ยังไม่มีราคา' + priceFish_(fish).th + 'ค่ะ'));
  });
  const title = '🐟 ' + (name || priceFish_(fishKeys[0]).th) + ' · ราคาทุกเขต';
  return fxMessage_(title + ' ' + pricePeriodLabel_(st.cur), fxBubble_({
    title: title, lines: [priceUpdatedLine_(st) + ' · บาท/กก.'], body: body,
    footer: PRICE_LEGEND + '\nย้อนหลัง: ราคา' + (name || priceFish_(fishKeys[0]).th) + ' ย้อนหลัง',
  }));
}

// ---------------------------------------------------------------- ดูราคาย้อนหลัง
//  ราคาปลา พ.ย. / ส.2 พ.ย. / เดือนก่อน      = ราคา ณ เดือน/สัปดาห์นั้น (ใส่ F5 / ชื่อปลา ได้)
//  ราคาปลานิล ย้อนหลัง (F4) / รายสัปดาห์    = แนวโน้ม: ไซส์ × 4 รอบล่าสุดที่มีราคา แยกเขต
//  ราคาปลา F5 ย้อนหลัง                     = ทุกปลาในเขต
//  ราคาปลานิล 600-700 ย้อนหลัง              = ไซส์เดียว: เดือน × เขต 12 เดือน
//  ราคาปลา ย้อนหลัง                         = มีราคาเดือนไหนบ้าง + วิธีดู

/** แนวโน้ม: กี่รอบล่าสุด (คอลัมน์) — มือถือแสดงพอดี 4 */
const PRICE_TREND_COLS = 4;
const PRICE_HIST_HELP = [
  ['ราคาปลา พ.ย.', 'ทุกปลา เดือนนั้น'],
  ['ราคาปลา ส.2 พ.ย.', 'สัปดาห์นั้น'],
  ['ราคาปลา F5 เดือนก่อน', 'เขตเดียว'],
  ['ราคาปลานิล ย้อนหลัง', 'กราฟ + รายเดือน ทุกเขต'],
  ['ราคาปลานิล F4 รายสัปดาห์', 'กราฟ + รายสัปดาห์'],
  ['ราคาปลานิล 600-700 ย้อนหลัง', 'ไซส์เดียว 12 เดือน'],
  ['ราคาปลา F5 ย้อนหลัง', 'ทุกปลาในเขต'],
];

function priceYY_(y) {
  return String(y + 543).slice(-2);
}

/** รอบที่ขอดูจากข้อความ (เดือน / สัปดาห์ / เดือนก่อน …) → { kind, from, to, y, m, w, label } · ไม่ระบุ = null */
function priceViewPeriod_(pm, now) {
  const cur = pricePeriodOf_(now);
  const week = function (p) { return { kind: 'week', from: p.id, to: p.id, y: p.y, m: p.m, w: p.w, label: pricePeriodLabel_(p) }; };
  const month = function (y, m) {
    return { kind: 'month', from: y * 1000 + m * 10, to: y * 1000 + m * 10 + 9, y: y, m: m, label: TH_MONTHS_SHORT[m - 1] + ' ' + priceYY_(y) };
  };
  if (pm.rel && pm.rel.unit === 'week') {
    let p = cur;
    if (pm.rel.back) p = p.w > 1 ? pricePeriod_(p.y, p.m, p.w - 1) : p.m > 1 ? pricePeriod_(p.y, p.m - 1, 4) : pricePeriod_(p.y - 1, 12, 4);
    return week(p);
  }
  if (pm.rel) {
    const d = new Date(cur.y, cur.m - 1 - pm.rel.back, 1);
    return month(d.getFullYear(), d.getMonth() + 1);
  }
  if (!pm.month && !pm.week) return null;
  const m = pm.month || cur.m;
  // ไม่ใส่ปี = ครั้งล่าสุดที่ผ่านมา (ธ.ค. พิมพ์ ม.ค. = ม.ค. ปีนี้ · ม.ค. พิมพ์ ธ.ค. = ธ.ค. ปีที่แล้ว)
  const y = pm.year || (pm.month && m > cur.m ? cur.y - 1 : cur.y);
  return pm.week ? week(pricePeriod_(y, m, pm.week)) : month(y, m);
}

/**
 * ราคา ณ รอบที่ขอดู: เฉพาะช่องที่มีราคาในรอบนั้น
 * cur = ราคาสุดท้ายในรอบ · last = ราคาก่อนรอบนั้น (ดูทั้งเดือน = เทียบราคาก่อนเดือนนั้น ไม่ใช่สัปดาห์ก่อนในเดือนเดียวกัน)
 */
function priceStateAt_(rows, view) {
  const end = new Date(view.y, view.m - 1, view.kind === 'week' ? Math.min(28, view.w * 7) : 28, 12);
  const st = priceState_(rows.filter(function (r) { return r.id <= view.to; }), end);
  const before = {};
  rows.forEach(function (r) {
    if (r.id >= view.from) return;
    const k = r.fish + '||' + r.zone + '||' + r.size;
    if (!before[k] || r.id > before[k].id) before[k] = r;
  });
  st.latest = null;
  Object.keys(st.cells).forEach(function (k) {
    const c = st.cells[k];
    const r = c.cur;
    if (!r || r.id < view.from) { delete st.cells[k]; return; }
    c.last = before[k] || null;
    if (!st.latest || r.id > st.latest.id || (r.id === st.latest.id && r.at && (!st.latest.at || r.at > st.latest.at))) st.latest = r;
  });
  st.view = view;
  return st;
}

/** บรรทัดหัวการ์ดราคาย้อนหลัง: "ราคาสุดท้ายที่บันทึกในเดือน · 4 เขต · บาท/กก." (นับเฉพาะปลา/เขตที่แสดง) */
function priceViewLine_(st, fishKeys, zone) {
  const zones = uniq_(Object.keys(st.cells).map(function (k) { return k.split('||'); }).filter(function (p) {
    return (!fishKeys || fishKeys.indexOf(p[0]) >= 0) && (!zone || p[1] === zone);
  }).map(function (p) { return p[1]; }));
  return (st.view.kind === 'month' ? 'ราคาสุดท้ายที่บันทึกในเดือน' : 'ราคาที่บันทึกสัปดาห์นั้น') +
    (zone ? '' : ' · ' + zones.length + ' เขต') + ' · บาท/กก.';
}

/** คำอธิบาย ▲▼ ของการ์ดราคาย้อนหลัง */
function priceAtLegend_(view) {
  return (view.kind === 'month' ? '▲▼ เทียบราคาก่อนเดือน ' + view.label : '▲▼ เทียบราคาครั้งก่อนหน้า') +
    '\nF1 เหนือ · F2 อีสาน · F3 ตะวันออก · F4 กลาง · F5 ใต้';
}

function priceNoDataText_(view, what) {
  const w = what || 'ปลา';
  return 'ไม่มีราคา' + w + (/\s/.test(w) ? ' ' : '') + 'ใน' + (view.kind === 'month' ? 'เดือน ' : '') + view.label + ' ค่ะ\n' +
    'ราคาล่าสุด: ราคาปลา · เดือนที่มีราคา: ราคาปลา ย้อนหลัง';
}

/** "ราคาปลา พ.ย." → ราคาทุกปลา ณ เดือน/สัปดาห์นั้น (แยกชนิด ตาราง ไซส์ × เขต) */
function priceBoardAtMessages_(st) {
  const v = st.view;
  const sections = priceFishSections_(st, null);
  if (!sections.length) return priceNoDataText_(v, 'ปลา');
  const title = '🕘 ราคาปลา ' + v.label;
  return packPriceCards_(sections, 5, function (body, i, n) {
    return fxMessage_(title + ' (บาท/กก.)', fxBubble_({
      title: title + (n > 1 ? ' (' + (i + 1) + '/' + n + ')' : ''), lines: [priceViewLine_(st)], body: body,
      footer: i === n - 1 ? priceAtLegend_(v) + '\nราคาล่าสุด: ราคาปลา · แนวโน้ม: ราคาปลานิล ย้อนหลัง' : '',
    }));
  }, 'ดูทีละชนิด เช่น ราคาปลานิล ' + v.label);
}

/** "ราคาปลานิล พ.ย." → ปลาชนิดนั้นทุกเขต ณ เดือน/สัปดาห์นั้น */
function priceFishAtMessage_(st, fishKeys, name) {
  const label = name || priceFish_(fishKeys[0]).th;
  const body = [];
  fishKeys.forEach(function (fish) {
    const table = fishPriceTable_(st, fish, null);
    if (!table) return;
    if (fishKeys.length > 1) body.push(fxSection_('🐟 ' + priceFish_(fish).th));
    body.push(fxNote_('📅 ' + priceAsOfText_(st, fish, null)));
    body.push(table);
  });
  if (!body.length) return priceNoDataText_(st.view, label);
  const title = '🕘 ' + label + ' · ' + st.view.label;
  return fxMessage_(title + ' (บาท/กก.)', fxBubble_({
    title: title, lines: [priceViewLine_(st, fishKeys)], body: body,
    footer: priceAtLegend_(st.view) + '\nราคาล่าสุด: ราคา' + label + ' · แนวโน้ม: ราคา' + label + ' ย้อนหลัง',
  }));
}

/** รอบสำหรับจัดกลุ่ม: เดือน = y*100+m · สัปดาห์ = id */
function priceBucket_(r, kind) {
  return kind === 'week' ? r.id : Math.floor(r.id / 10);
}

/** หัวคอลัมน์สั้น: "ก.ย.69" · "ส.2 ก.ย." */
function priceBucketLabel_(k, kind) {
  if (kind === 'week') return 'ส.' + (k % 10) + ' ' + TH_MONTHS_SHORT[Math.floor(k / 10) % 100 - 1];
  return TH_MONTHS_SHORT[k % 100 - 1] + priceYY_(Math.floor(k / 100));
}

/** ชื่อรอบเต็ม: "ก.ย. 69" · "ส.2 ก.ย. 69" */
function priceBucketLong_(k, kind) {
  if (kind === 'week') return pricePeriodShort_(pricePeriod_(Math.floor(k / 1000), Math.floor(k / 10) % 100, k % 10));
  return TH_MONTHS_SHORT[k % 100 - 1] + ' ' + priceYY_(Math.floor(k / 100));
}

/** ราคาของปลา+เขต แยกรอบ → { keys: [รอบ เก่า→ใหม่], at: {ไซส์: {รอบ: แถวสุดท้ายในรอบ}}, latest } */
function priceTrend_(rows, fish, zone, kind, toId) {
  const at = {};
  const keys = {};
  let latest = null;
  rows.forEach(function (r) {
    if (r.fish !== fish || r.zone !== zone || r.id > toId) return;
    const k = priceBucket_(r, kind);
    keys[k] = true;
    const s = at[r.size] = at[r.size] || {};
    if (!s[k] || r.id > s[k].id) s[k] = r;
    if (!latest || r.id > latest.id) latest = r;
  });
  return { keys: Object.keys(keys).map(Number).sort(function (a, b) { return a - b; }), at: at, latest: latest };
}

/** ราคาในรอบนั้น + ▲▼ เทียบรอบก่อนหน้าที่มีราคา */
function priceTrendCell_(cur, prev, bold) {
  if (!cur) return { t: '-', color: FX.muted };
  const up = prev && cur.price > prev.price;
  const down = prev && cur.price < prev.price;
  return { t: fmtPrice_(cur.price) + (up ? '▲' : down ? '▼' : ''), color: up ? FX.green : down ? FX.red : FX.text, bold: bold };
}

/** ตาราง ไซส์ × รอบล่าสุด (เก่า → ใหม่ ซ้ายไปขวา) · รอบล่าสุดตัวหนา */
function priceTrendTable_(tr, fish, kind) {
  const keys = tr.keys.slice(-PRICE_TREND_COLS);
  const sizes = sizeOrder_(fish, Object.keys(tr.at).filter(function (sz) {
    return keys.some(function (k) { return tr.at[sz][k]; });
  }));
  if (!sizes.length) return null;
  const cols = [{ label: 'ขนาด', flex: 4, size: 'xs' }].concat(keys.map(function (k) {
    return { label: priceBucketLabel_(k, kind), flex: 3, align: 'end', size: 'xs' };
  }));
  return fxTable_(cols, sizes.map(function (sz) {
    const byK = tr.at[sz];
    return [sz].concat(keys.map(function (k, j) {
      let prev = null;
      for (let p = tr.keys.indexOf(k) - 1; p >= 0 && !prev; p--) prev = byK[tr.keys[p]] || null;
      return priceTrendCell_(byK[k], prev, j === keys.length - 1);
    }));
  }), { margin: 'sm' });
}

/**
 * แนวโน้มราคา: "ราคาปลานิล ย้อนหลัง" (ทุกเขต) · "ราคาปลานิล F4 ย้อนหลัง" · "ราคาปลา F5 ย้อนหลัง" (ทุกปลาในเขต)
 * o = { fishKeys | null, zone | null, kind: 'month' | 'week', toId, name }
 */
function priceTrendMessages_(rows, o) {
  const kind = o.kind;
  const fishList = o.fishKeys || orderBy_(uniq_(rows.filter(function (r) { return r.zone === o.zone; }).map(function (r) { return r.fish; })), PRICE_FISH);
  const sections = [];
  let latest = null;
  fishList.forEach(function (fish) {
    const zones = o.zone ? [o.zone]
      : orderBy_(uniq_(rows.filter(function (r) { return r.fish === fish; }).map(function (r) { return r.zone; })), PRICE_ZONES);
    zones.forEach(function (zone) {
      const tr = priceTrend_(rows, fish, zone, kind, o.toId);
      const table = tr.keys.length ? priceTrendTable_(tr, fish, kind) : null;
      if (!table) return;
      if (!latest || tr.latest.id > latest.id) latest = tr.latest;
      const oneFish = fishList.length === 1;
      const head = oneFish && !o.zone ? '📍 ' + priceZoneLabel_(zone)
        : o.zone ? '🐟 ' + priceFish_(fish).th : '🐟 ' + priceFish_(fish).th + ' · ' + priceZone_(zone).short;
      const note = '📅 ล่าสุด ' + pricePeriodShort_(pricePeriod_(tr.latest.y, tr.latest.m, tr.latest.w)) +
        ' · มีราคา ' + tr.keys.length + (kind === 'week' ? ' สัปดาห์' : ' เดือน') +
        (tr.keys.length > PRICE_TREND_COLS ? ' (ตั้งแต่ ' + priceBucketLong_(tr.keys[0], kind) + ')' : '');
      sections.push({ name: oneFish ? priceZone_(zone).short : priceFish_(fish).th + (o.zone ? '' : ' ' + priceZone_(zone).short),
        body: [fxSection_(head), fxText_(note, { size: 'xxs', color: FX.muted, wrap: true, margin: 'xs' }), table] });
    });
  });
  const what = o.name ? 'ราคา' + o.name + (o.zone ? ' ' + priceZoneLabel_(o.zone) : '') : 'ราคาปลา ' + priceZoneLabel_(o.zone);
  if (!sections.length) return 'ยังไม่มี' + what + 'ค่ะ\nดูเดือนที่มีราคา: ราคาปลา ย้อนหลัง';
  const unit = kind === 'week' ? 'สัปดาห์' : 'เดือน';
  const title = '📈 ' + what + (kind === 'week' ? ' · รายสัปดาห์' : ' · ย้อนหลัง');
  const exFish = o.fishKeys ? o.fishKeys[0] : fishList[0];
  const ex = 'ราคา' + (o.fishKeys && o.name ? o.name : priceFish_(exFish).th);
  const exSizes = sizeOrder_(exFish, uniq_(rows.filter(function (r) { return r.fish === exFish; }).map(function (r) { return r.size; })));
  const exSize = typedSize_(exSizes[0] || (priceFish_(exFish).sizes || SIZE_G)[0] || '600-700 g');
  const zf = o.zone ? ' ' + (priceZone_(o.zone).f || priceZone_(o.zone).th) : '';
  const footer = '▲▼ เทียบ' + unit + 'ก่อนหน้าที่มีราคา · ตัวหนา = ล่าสุด\n' +
    'ไซส์เดียว 12 เดือน: ' + ex + ' ' + exSize + ' ย้อนหลัง\n' +
    (kind === 'week' ? 'รายเดือน: ' + ex + zf + ' ย้อนหลัง' : 'รายสัปดาห์: ' + ex + zf + ' รายสัปดาห์') + ' · เดือนเดียว: ' + ex + zf + ' ' + TH_MONTHS_SHORT[latest.m - 1];
  // ดูปลาชนิดเดียว = มีกราฟนำหน้า (ปลากะพง = ปลาเป็น + ปลาตาย อย่างละใบ)
  const charts = o.fishKeys ? o.fishKeys.map(function (f) { return priceChartMessage_(rows, f, o); }).filter(Boolean).slice(0, 2) : [];
  const cards = packPriceCards_(sections, 5 - charts.length, function (body, i, n) {
    return fxMessage_(title + ' (บาท/กก.)', fxBubble_({
      title: title + (n > 1 ? ' (' + (i + 1) + '/' + n + ')' : ''),
      lines: ['ราคาสุดท้ายของแต่ละ' + unit + ' · ' + PRICE_TREND_COLS + ' ' + unit + 'ล่าสุดที่มีราคา · บาท/กก.',
        'ข้อมูลถึง ' + pricePeriodShort_(pricePeriod_(latest.y, latest.m, latest.w))],
      body: body, footer: i === n - 1 ? footer : '',
    }));
  }, o.zone ? 'ดูทีละปลา เช่น ราคาปลานิล' + zf + ' ย้อนหลัง' : 'ดูทีละเขต เช่น ' + ex + ' F5 ย้อนหลัง');
  return withPriceCharts_(charts, cards, charts.length ? priceChartQuickReply_(rows, o.fishKeys, o, o.name || priceFish_(o.fishKeys[0]).th) : null);
}

/** "ราคาปลานิล 600-700 ย้อนหลัง" → ไซส์เดียว: แถว = เดือน (ล่าสุดบนสุด) · คอลัมน์ = เขต */
function priceSizeTrendMessage_(rows, fishKeys, size, o) {
  const kind = o.kind;
  const max = Math.max(1, Math.min(o.span || 12, fishKeys.length > 1 ? 12 : 24));
  const body = [];
  let latest = null;
  let shownN = 0;
  fishKeys.forEach(function (fish) {
    const list = rows.filter(function (r) { return r.fish === fish && r.size === size && r.id <= o.toId && (!o.zone || r.zone === o.zone); });
    if (!list.length) return;
    const zones = orderBy_(uniq_(list.map(function (r) { return r.zone; })), PRICE_ZONES);
    const byZone = {};
    const keys = {};
    list.forEach(function (r) {
      const k = priceBucket_(r, kind);
      keys[k] = true;
      const z = byZone[r.zone] = byZone[r.zone] || {};
      if (!z[k] || r.id > z[k].id) z[k] = r;
      if (!latest || r.id > latest.id) latest = r;
    });
    const all = Object.keys(keys).map(Number).sort(function (a, b) { return b - a; });
    const shown = all.slice(0, max);
    shownN = Math.max(shownN, shown.length);
    if (fishKeys.length > 1) body.push(fxSection_('🐟 ' + priceFish_(fish).th));
    const cols = [{ label: kind === 'week' ? 'สัปดาห์' : 'เดือน', flex: 4, size: 'xs' }].concat(zones.map(function (z) {
      return { label: priceZone_(z).short, flex: 2, align: 'end', size: 'xs' };
    }));
    body.push(fxTable_(cols, shown.map(function (k, i) {
      return [{ t: priceBucketLong_(k, kind), bold: i === 0 }].concat(zones.map(function (z) {
        let prev = null;
        for (let p = all.indexOf(k) + 1; p < all.length && !prev; p++) prev = byZone[z][all[p]] || null;
        return priceTrendCell_(byZone[z][k], prev, i === 0);
      }));
    }), { margin: fishKeys.length > 1 ? 'sm' : 'md' }));
    if (all.length > shown.length) body.push(fxNote_('ยังมีอีก ' + (all.length - shown.length) + ' ' + (kind === 'week' ? 'สัปดาห์' : 'เดือน') + 'ก่อนหน้า (ตั้งแต่ ' + priceBucketLong_(all[all.length - 1], kind) + ')'));
  });
  const name = fishKeys.length > 1 ? 'ปลากะพง' : priceFish_(fishKeys[0]).th;
  const what = name + ' ' + size + (o.zone ? ' ' + priceZoneLabel_(o.zone) : '');
  if (!body.length) return 'ยังไม่มีราคา' + what + 'ค่ะ\nดูไซส์ทั้งหมด: ราคา' + (o.name || name) + ' ย้อนหลัง';
  const unit = kind === 'week' ? 'สัปดาห์' : 'เดือน';
  const so = { kind: kind, toId: o.toId, zone: o.zone, size: size };
  const charts = fishKeys.map(function (f) { return priceChartMessage_(rows, f, so); }).filter(Boolean).slice(0, 2);
  const table = fxMessage_('📈 ' + what + ' ย้อนหลัง', fxBubble_({
    title: '📈 ' + what,
    lines: ['ราคาสุดท้ายของแต่ละ' + unit + ' · ' + shownN + ' ' + unit + 'ล่าสุดที่มีราคา · บาท/กก.',
      'ข้อมูลถึง ' + pricePeriodShort_(pricePeriod_(latest.y, latest.m, latest.w))],
    body: body,
    footer: '▲▼ เทียบ' + unit + 'ก่อนหน้าของเขตนั้น\nทุกไซส์: ราคา' + (o.name || name) + ' ย้อนหลัง' +
      (kind === 'week' ? '' : ' · รายสัปดาห์: ราคา' + (o.name || name) + ' ' + typedSize_(size) + ' รายสัปดาห์'),
  }));
  return charts.length ? withPriceCharts_(charts, [table], priceChartQuickReply_(rows, fishKeys, so, o.name || name)) : table;
}

// ---------------------------------------------------------------- กราฟราคาย้อนหลัง
//  ราคาปลานิล ย้อนหลัง           = กราฟแท่ง สีละเขต (ไซส์ที่มีราคาครบที่สุด) + ปุ่มเลือกไซส์ · แล้วตามด้วยตารางเดิม
//  ราคาปลานิล 600-700 ย้อนหลัง    = กราฟไซส์นั้น สีละเขต
//  ราคาปลานิล F4 ย้อนหลัง        = กราฟเขตนั้น สีละไซส์ (ไซส์ที่มีราคามากสุด 5 ไซส์)
//  ราคาปลานิล 600-700 F4 ย้อนหลัง = แท่งสีเดียว มีตัวเลขบนแท่ง
//  กราฟปลานิล · ราคาปลานิล กราฟ   = เหมือน ย้อนหลัง
// วาดในการ์ด LINE (Flex) ไม่ใช้รูป/เว็บภายนอก — ข้อมูลราคาไม่ออกนอก LINE

/** กราฟ 1 ใบแสดงได้สูงสุดกี่สี */
const PRICE_CHART_SERIES = 5;

/** กราฟ 1 ใบแสดงได้สูงสุดกี่รอบ — ยิ่งหลายสี ยิ่งแสดงน้อยรอบ ให้แท่งไม่เบียดกันบนมือถือ */
function priceChartPoints_(series) {
  return series <= 1 ? 12 : series === 2 ? 8 : 6;
}

/** สีประจำเขต F1–F5 — ทุกกราฟใช้สีเดิม */
function priceZoneColor_(zone) {
  const i = PRICE_ZONES.map(function (z) { return z.key; }).indexOf(zone);
  return FX_SERIES[i >= 0 ? i : FX_SERIES.length - 1];
}

/** ราคาสุดท้ายของแต่ละรอบ → { รอบ: แถว } */
function priceLastBy_(list, kind) {
  const out = {};
  list.forEach(function (r) {
    const k = priceBucket_(r, kind);
    if (!out[k] || r.id > out[k].id) out[k] = r;
  });
  return out;
}

/** รอบที่มีราคา (เก่า → ใหม่) ไม่เกิน max รอบล่าสุด */
function priceRecentKeys_(list, kind, max) {
  return uniq_(list.map(function (r) { return priceBucket_(r, kind); })).sort(function (a, b) { return a - b; }).slice(-max);
}

/**
 * ข้อมูลกราฟของปลา 1 ชนิด · o = { kind, toId, zone, size }
 * ไม่ระบุเขต → สีละเขต (ไซส์ที่ระบุ หรือไซส์ที่มีราคาครบที่สุด) · ระบุเขต → สีละไซส์ · มีราคาไม่ถึง 2 รอบ → null
 */
function priceChartData_(rows, fish, o) {
  const base = rows.filter(function (r) { return r.fish === fish && r.id <= o.toId && (!o.zone || r.zone === o.zone); });
  if (!base.length) return null;
  const byZone = !o.zone;
  let size = o.size || null;
  if (byZone && !size) {
    // ไซส์ที่มีราคาครบสุด: นับจุด (เขต × รอบ) ในช่วงที่กราฟหลายสีแสดง
    const win = priceRecentKeys_(base, o.kind, priceChartPoints_(PRICE_CHART_SERIES));
    const score = {};
    base.forEach(function (r) {
      const k = priceBucket_(r, o.kind);
      if (win.indexOf(k) < 0) return;
      const sc = score[r.size] = score[r.size] || { pts: {}, zones: {}, n: 0 };
      sc.pts[r.zone + '|' + k] = true;
      sc.zones[r.zone] = true;
      sc.n++;
    });
    const order = sizeOrder_(fish, Object.keys(score));
    const n = function (x) { return Object.keys(x).length; };
    size = order.slice().sort(function (a, b) {
      return n(score[b].pts) - n(score[a].pts) || n(score[b].zones) - n(score[a].zones) || score[b].n - score[a].n ||
        order.indexOf(a) - order.indexOf(b);
    })[0];
  }
  const list = size ? base.filter(function (r) { return r.size === size; }) : base;
  if (!list.length) return null;
  // รายเดือนยังมีไม่ถึง 3 เดือน → ใช้รายสัปดาห์ ให้เห็นแนวโน้ม
  let kind = o.kind;
  const auto = kind === 'month' && priceRecentKeys_(list, 'month', 99).length < 3 && priceRecentKeys_(list, 'week', 99).length >= 3;
  if (auto) kind = 'week';
  // แบ่งสี (เขต หรือ ไซส์) ภายในช่วงรอบที่แสดง
  const split = function (keys) {
    const inWin = list.filter(function (r) { return keys.indexOf(priceBucket_(r, kind)) >= 0; });
    if (byZone) {
      return { inWin: inWin, hidden: 0, groups: orderBy_(uniq_(inWin.map(function (r) { return r.zone; })), PRICE_ZONES).map(function (z) {
        return { name: priceZoneLabel_(z), color: priceZoneColor_(z), rows: inWin.filter(function (r) { return r.zone === z; }) };
      }) };
    }
    const cnt = {};
    inWin.forEach(function (r) { cnt[r.size] = (cnt[r.size] || 0) + 1; });
    const order = sizeOrder_(fish, Object.keys(cnt));
    const top = order.slice().sort(function (a, b) { return cnt[b] - cnt[a] || order.indexOf(a) - order.indexOf(b); }).slice(0, PRICE_CHART_SERIES);
    return { inWin: inWin, hidden: order.length - top.length, groups: order.filter(function (sz) { return top.indexOf(sz) >= 0; }).map(function (sz, i) {
      return { name: sz, color: FX_SERIES[i % FX_SERIES.length], rows: inWin.filter(function (r) { return r.size === sz; }) };
    }) };
  };
  let keys = priceRecentKeys_(list, kind, priceChartPoints_(1));
  let sp = split(keys);
  const pts = priceChartPoints_(sp.groups.length);
  if (keys.length > pts) {
    keys = keys.slice(-pts);
    sp = split(keys);
  }
  if (keys.length < 2) return null;
  const inWin = sp.inWin;
  const groups = sp.groups;
  const hidden = sp.hidden;
  let latest = null;
  inWin.forEach(function (r) { if (!latest || r.id > latest.id) latest = r; });
  return {
    fish: fish, kind: kind, auto: auto, size: size, zone: o.zone || null, byZone: byZone, keys: keys, latest: latest, hidden: hidden,
    series: groups.map(function (g) {
      const at = priceLastBy_(g.rows, kind);
      return { name: g.name, color: g.color, values: keys.map(function (k) { return at[k] ? at[k].price : null; }) };
    }),
  };
}

/**
 * ชื่อรอบใต้กราฟ: "ก.ย." (+ ปี ที่ชื่อแรก/ขึ้นปีใหม่) · "ส.2" (+ เดือน ที่รอบแรก/ขึ้นเดือนใหม่ · + ปี เมื่อข้ามปี)
 * รายเดือนเกิน 8 เดือน: ใส่ชื่อเว้นเดือน (นับจากเดือนล่าสุด) ไม่ให้ชื่อชนกันบนมือถือ · '' = ไม่ใส่ชื่อ
 */
function priceChartLabels_(keys, kind) {
  const yearOf = function (k) { return kind === 'week' ? Math.floor(k / 1000) : Math.floor(k / 100); };
  const monthOf = function (k) { return kind === 'week' ? Math.floor(k / 10) % 100 : k % 100; };
  const multiYear = yearOf(keys[0]) !== yearOf(keys[keys.length - 1]);
  const every = kind === 'month' && keys.length > 8 ? 2 : 1;
  let prevY = null;
  let prevM = null;
  return keys.map(function (k, i) {
    if ((keys.length - 1 - i) % every) return '';
    const y = yearOf(k);
    const m = monthOf(k);
    const newYear = prevY === null ? kind === 'month' || multiYear : y !== prevY;
    const newMonth = prevM === null || m !== prevM || newYear;
    prevY = y;
    prevM = m;
    if (kind === 'week') return 'ส.' + (k % 10) + (newMonth ? '\n' + TH_MONTHS_SHORT[m - 1] + (newYear ? priceYY_(y) : '') : '');
    return TH_MONTHS_SHORT[m - 1] + (newYear ? '\n' + priceYY_(y) : '');
  });
}

/** ราคาล่าสุดของแต่ละสี + ▲▼ เทียบรอบก่อนหน้าที่มีราคา */
function priceChartLatest_(values, keys, kind) {
  const got = [];
  values.forEach(function (v, i) { if (v !== null) got.push(i); });
  if (!got.length) return null;
  const i = got[got.length - 1];
  const v = values[i];
  const p = got.length > 1 ? values[got[got.length - 2]] : null;
  const diff = p === null ? 0 : Math.round((v - p) * 10) / 10;
  return {
    text: fmtPrice_(v) + (diff > 0 ? ' ▲' + fmtPrice_(diff) : diff < 0 ? ' ▼' + fmtPrice_(-diff) : ''),
    color: diff > 0 ? FX.green : diff < 0 ? FX.red : FX.text,
    stale: i < keys.length - 1 ? priceBucketLabel_(keys[i], kind) : '',
  };
}

/** การ์ดกราฟราคาของปลา 1 ชนิด (null = ข้อมูลไม่พอ) · o = { kind, toId, zone, size } */
function priceChartMessage_(rows, fish, o) {
  const d = priceChartData_(rows, fish, o);
  if (!d) return null;
  const th = priceFish_(fish).th;
  const unit = d.kind === 'week' ? 'สัปดาห์' : 'เดือน';
  const what = th + (d.zone ? ' · ' + priceZoneLabel_(d.zone) : '');
  const word = o.kind === 'week' ? 'รายสัปดาห์' : 'ย้อนหลัง';
  const tips = [];
  if (d.byZone && !o.size) tips.push('ไซส์อื่น: กดปุ่มด้านล่าง');
  if (d.byZone) tips.push('เขตเดียว แยกสีตามไซส์: ราคา' + th + ' F4 ' + word);
  else tips.push('ทุกเขต: ราคา' + th + (d.size && o.size ? ' ' + typedSize_(d.size) : '') + ' ' + word);
  // ใหญ่เกินที่ LINE รับ → ลดจำนวนรอบ (ตัดรอบเก่าออก)
  for (let n = d.keys.length; n >= 2; n = n > 6 ? n - 2 : n - 1) {
    const from = d.keys.length - n;
    const keys = d.keys.slice(from);
    const shown = d.series.map(function (sr) { return { name: sr.name, color: sr.color, values: sr.values.slice(from) }; })
      .filter(function (sr) { return sr.values.some(function (v) { return v !== null; }); });
    const legend = shown.map(function (sr) {
      const l = priceChartLatest_(sr.values, keys, d.kind);
      return fxLegendRow_(sr.color, sr.name + (l.stale ? ' (ถึง ' + l.stale + ')' : ''), l.text, { color: l.color });
    });
    const body = [fxBarChart_(priceChartLabels_(keys, d.kind), shown, { height: 150, margin: 'sm', fmt: fmtPrice_ }),
      fxText_((shown.length < 2 ? '' : d.byZone ? 'สีตามเขต · ' : 'สีตามไซส์ · ') + 'ราคาล่าสุด (▲▼ เทียบ' + unit + 'ก่อนหน้า)',
        { size: 'xs', color: FX.sub, margin: 'lg', wrap: true })].concat(legend);
    if (d.hidden) body.push(fxNote_('แสดง ' + shown.length + ' ไซส์ที่มีราคามากสุด (ยังมีอีก ' + d.hidden + ' ไซส์)'));
    const msg = fxMessage_('📈 กราฟราคา' + what + (d.size ? ' ไซส์ ' + d.size : '') + ' (บาท/กก.)', fxBubble_({
      title: '📈 กราฟราคา' + what,
      lines: [(d.size ? 'ไซส์ ' + d.size + ' · ' : '') + 'บาท/กก. · ราคาสุดท้ายของแต่ละ' + unit,
        keys.length + ' ' + unit + 'ล่าสุดที่มีราคา · ถึง ' + pricePeriodShort_(pricePeriod_(d.latest.y, d.latest.m, d.latest.w)) +
        (d.auto ? ' (ราคามีไม่ถึง 3 เดือน จึงแสดงรายสัปดาห์)' : '')],
      body: body,
      footer: tips.join('\n'),
    }));
    if (msg.type === 'flex') return msg;
  }
  return null;
}

/** ปุ่มใต้กราฟ: เลือกไซส์ · ทุกไซส์ · สลับรายเดือน/รายสัปดาห์ (LINE แสดงได้ 13 ปุ่ม) */
function priceChartQuickReply_(rows, fishKeys, o, name) {
  const word = o.kind === 'week' ? 'รายสัปดาห์' : 'ย้อนหลัง';
  const zf = o.zone ? ' ' + (priceZone_(o.zone).f || priceZone_(o.zone).th) : '';
  const items = [];
  const add = function (label, text) {
    if (items.length < 13) items.push({ type: 'action', action: { type: 'message', label: truncate_(label, 20), text: text } });
  };
  if (o.size) add('📈 ทุกไซส์', 'ราคา' + name + zf + ' ' + word);
  add(o.kind === 'week' ? '📅 รายเดือน' : '📅 รายสัปดาห์',
    'ราคา' + name + (o.size ? ' ' + typedSize_(o.size) : '') + zf + ' ' + (o.kind === 'week' ? 'ย้อนหลัง' : 'รายสัปดาห์'));
  const sizes = sizeOrder_(fishKeys[0], uniq_(rows.filter(function (r) {
    return fishKeys.indexOf(r.fish) >= 0 && r.id <= o.toId && (!o.zone || r.zone === o.zone);
  }).map(function (r) { return r.size; })));
  sizes.forEach(function (sz) { if (sz !== o.size) add('📈 ' + typedSize_(sz), 'ราคา' + name + ' ' + typedSize_(sz) + zf + ' ' + word); });
  return items.length ? { items: items } : null;
}

/** กราฟ (ปลาละใบ) นำหน้าการ์ดตาราง + ปุ่มใต้ข้อความสุดท้าย · LINE ตอบได้ครั้งละ 5 ข้อความ */
function withPriceCharts_(charts, cards, quick) {
  const out = charts.concat(cards).slice(0, 5);
  if (quick && charts.length) {
    const last = out[out.length - 1];
    out[out.length - 1] = typeof last === 'string' ? { type: 'text', text: last, quickReply: quick } : Object.assign({}, last, { quickReply: quick });
  }
  return out;
}

/** "ราคาปลา ย้อนหลัง" → มีราคาเดือนไหนบ้าง (ชนิด/เขต/จำนวน) + วิธีดู + ปุ่มเลือกปลา */
function priceHistoryOverview_(rows, o) {
  const byM = {};
  let total = 0;
  rows.forEach(function (r) {
    if (r.id > o.toId) return;
    const k = priceBucket_(r, 'month');
    const b = byM[k] || (byM[k] = { n: 0, fish: {}, zones: {} });
    b.n++;
    b.fish[r.fish] = true;
    b.zones[r.zone] = true;
    total++;
  });
  const keys = Object.keys(byM).map(Number).sort(function (a, b) { return b - a; });
  if (!keys.length) return PRICE_EMPTY_TEXT;
  const shown = keys.slice(0, Math.max(1, Math.min(o.span || 12, 24)));
  const body = [
    fxSection_('📅 รายเดือน (ล่าสุดบนสุด)'),
    fxTable_([{ label: 'เดือน', flex: 3 }, { label: 'ชนิด', flex: 2, align: 'end' }, { label: 'เขต', flex: 6, wrap: true }, { label: 'ราคา', flex: 2, align: 'end' }],
      shown.map(function (k) {
        const b = byM[k];
        return [priceBucketLong_(k, 'month'), String(Object.keys(b.fish).length),
          orderBy_(Object.keys(b.zones), PRICE_ZONES).map(function (z) { return priceZone_(z).short; }).join(' '), fmtNum_(b.n, 0)];
      }), { margin: 'sm' }),
  ];
  if (keys.length > shown.length) body.push(fxNote_('ก่อนหน้านี้อีก ' + (keys.length - shown.length) + ' เดือน (ตั้งแต่ ' + priceBucketLong_(keys[keys.length - 1], 'month') + ')'));
  body.push(fxNote_('ชนิด = จำนวนชนิดปลา · ราคา = จำนวนราคาที่บันทึก (ไซส์ × สัปดาห์)'));
  body.push(fxSection_('🔎 พิมพ์ดูย้อนหลัง'));
  PRICE_HIST_HELP.forEach(function (h) {
    body.push(fxBox_('horizontal', [
      fxText_(h[0], { size: 'sm', color: FX.text, flex: 7, weight: 'bold', wrap: true }),
      fxText_(h[1], { size: 'xs', color: FX.sub, flex: 4, wrap: true, gravity: 'center' }),
    ], { margin: 'sm' }));
  });
  const fish = orderBy_(uniq_(rows.map(function (r) { return r.fish; })), PRICE_FISH).slice(0, 12);
  const msg = fxMessage_('🕘 ราคาปลาย้อนหลัง: มีราคา ' + keys.length + ' เดือน', fxBubble_({
    title: '🕘 ราคาปลาย้อนหลัง',
    lines: ['มีราคา ' + keys.length + ' เดือน · ' + priceBucketLong_(keys[keys.length - 1], 'month') + ' – ' + priceBucketLong_(keys[0], 'month'),
      'บันทึกทั้งหมด ' + fmtNum_(total, 0) + ' ราคา · บาท/กก.'],
    body: body,
    footer: 'กดปุ่มด้านล่าง = กราฟราคา + ตารางย้อนหลังของปลานั้นทุกเขต',
  }));
  msg.quickReply = { items: fish.map(function (f) {
    const th = priceFish_(f).th;
    return { type: 'action', action: { type: 'message', label: truncate_('📈 ' + th, 20), text: 'ราคา' + th + ' ย้อนหลัง' } };
  }).concat([{ type: 'action', action: { type: 'message', label: 'เดือนก่อน', text: 'ราคาปลา เดือนก่อน' } }]) };
  return msg;
}

/** ราคาปลา 3 เดือนล่าสุดที่มีราคา (ราคาสุดท้ายของเดือน) ให้ AI ตอบคำถาม เช่น "ราคาปลานิลเดือนที่แล้ว" */
function aiPricePayload_() {
  const rows = readPrices_();
  if (!rows.length) return null;
  const months = uniq_(rows.map(function (r) { return priceBucket_(r, 'month'); })).sort(function (a, b) { return b - a; }).slice(0, 3);
  const last = {};
  rows.forEach(function (r) {
    const k = priceBucket_(r, 'month');
    if (months.indexOf(k) < 0) return;
    const key = [k, r.fish, r.zone, r.size].join('||');
    if (!last[key] || r.id > last[key].id) last[key] = r;
  });
  const groups = {};
  Object.keys(last).forEach(function (key) {
    const g = key.split('||').slice(0, 3).join('||');
    (groups[g] = groups[g] || []).push(last[key]);
  });
  return Object.keys(groups).sort().map(function (g) {
    const list = groups[g];
    const r0 = list[0];
    return {
      month: priceBucketLong_(priceBucket_(r0, 'month'), 'month'), fish: priceFish_(r0.fish).th, zone: priceZoneLabel_(r0.zone),
      bahtPerKg: sizeOrder_(r0.fish, list.map(function (r) { return r.size; })).map(function (sz) {
        return sz + ' ' + fmtPrice_(list.filter(function (r) { return r.size === sz; })[0].price);
      }).join(', '),
    };
  });
}

/** ข้อความราคาที่ไม่มีไซส์:ราคา แต่มี ย้อนหลัง / เดือน / สัปดาห์ → ดูราคาย้อนหลัง · null = แชทปกติ */
function priceHistoryReply_(pm, now) {
  if (pm.badWeek) return 'สัปดาห์ใส่ได้ 1–4 ค่ะ (1 = วันที่ 1–7 · 2 = 8–14 · 3 = 15–21 · 4 = 22 ขึ้นไป)';
  const fishKeys = pm.fish ? (pm.fish.choices ? pm.fish.choices.slice() : [pm.fish.key]) : null;
  const name = pm.fish ? pm.fish.th : null;
  const cur = pricePeriodOf_(now);
  const view = priceViewPeriod_(pm, now);
  if (view && view.from > cur.id) return 'ยังไม่ถึง' + (view.kind === 'month' ? 'เดือน ' : '') + view.label + ' ค่ะ (ตอนนี้ ' + pricePeriodLabel_(cur) + ')';
  // คำที่เหลือ = ไซส์ (ดูไซส์เดียวย้อนหลัง) · คำอื่น = แชทปกติ
  let size = null;
  if (pm.leftover) {
    if (!fishKeys || !pm.hist || !/\d/.test(pm.leftover)) return null;
    size = canonPriceSize_(fishKeys[0], pm.leftover);
    if (!size || size === 'ALL' || (priceFish_(fishKeys[0]).sizes.length && priceFish_(fishKeys[0]).sizes.indexOf(size) < 0)) {
      return 'ไม่รู้จักไซส์ "' + pm.leftover + '" ค่ะ\nไซส์' + name + ': ' + (priceFish_(fishKeys[0]).sizes || []).map(typedSize_).join(' · ') +
        '\nเช่น ราคา' + name + ' ' + typedSize_((priceFish_(fishKeys[0]).sizes || SIZE_G)[0]) + ' ย้อนหลัง';
    }
  }
  const rows = readPrices_();
  if (!rows.length) return PRICE_EMPTY_TEXT;
  if (pm.hist) {
    const o = { kind: pm.hist, toId: view ? view.to : Infinity, zone: pm.zone ? pm.zone.key : null, span: pm.span, name: name };
    if (size) return priceSizeTrendMessage_(rows, fishKeys, size, o);
    if (!fishKeys && !o.zone) return priceHistoryOverview_(rows, o);
    o.fishKeys = fishKeys;
    return priceTrendMessages_(rows, o);
  }
  const st = priceStateAt_(rows, view);
  if (pm.zone) return priceZoneMessage_(now, pm.zone.key, fishKeys, st);
  if (fishKeys) return priceFishMessage_(now, fishKeys, name, st);
  return priceBoardAtMessages_(st);
}

/**
 * ข้อความเตือนสั้น ๆ ว่าเขตไหนยังไม่กรอก / ขาดปลาตัวไหน (สัปดาห์นี้) — ครบแล้วคืน ''
 * ใช้กับ "เตือนราคาปลา" ในห้องสั่งการ และแท็บแจ้งเตือน (ข้อความ = {ราคาปลาขาด})
 */
function priceMissingText_(now) {
  const rows = readPrices_();
  if (!rows.length) return '';
  const st = priceState_(rows, now);
  const zones = orderBy_(uniq_(Object.keys(st.expected).concat(Object.keys(st.filled))), PRICE_ZONES);
  const none = [];
  const partial = [];
  zones.forEach(function (z) {
    const s = zoneFillStatus_(st, z);
    if (!s.got.length) none.push(priceZoneLabel_(z));
    else if (s.missing.length) partial.push('• ' + priceZoneLabel_(z) + ' ขาด: ' + fishNames_(s.missing));
  });
  if (!none.length && !partial.length) return '';
  return ['🐟 ราคาปลา ' + pricePeriodLabel_(st.cur) + ' ยังไม่ครบค่ะ']
    .concat(none.length ? ['❌ ยังไม่กรอก: ' + none.join(', ')] : [])
    .concat(partial.length ? ['⚠️ กรอกแล้วแต่ยังขาด'].concat(partial) : [])
    .concat(['', 'กรอกแบบนี้ (บรรทัดละไซส์)', 'ราคา ปลากะพงเป็น F5', '400-500:100', '500-600:105', '',
      'ฟอร์มพร้อมราคาล่าสุด: วิธีกรอกราคา · ดูราคา: ราคาปลา']).join('\n');
}

/**
 * เตือนกลุ่มหลักทุกวันจันทร์ให้อัปเดตราคาปลา (tick ทุก 5 นาที เรียก)
 * PRICE_REMIND = off ปิด · PRICE_REMIND_TIME (09:00) · PRICE_REMIND_DAYS (1 = จันทร์, ใส่หลายวันได้ 1,4)
 * สัปดาห์นี้กรอกครบทุกเขตแล้ว = ไม่ส่ง (ประหยัดโควตา)
 */
function runPriceReminder_(now) {
  if (/^(off|0|false|ปิด)$/i.test(String(prop_('PRICE_REMIND', 'on')).trim())) return false;
  const days = String(prop_('PRICE_REMIND_DAYS', '1')).split(',').map(Number);
  if (days.indexOf(now.getDay()) < 0) return false;
  const clock = parseClock_(prop_('PRICE_REMIND_TIME', '09:00')) || { h: 9, m: 0 };
  const at = new Date(now.getFullYear(), now.getMonth(), now.getDate(), clock.h, clock.m);
  if (now < at || now - at > 3 * 3600000) return false;
  const groupId = prop_('GROUP_ID', '');
  if (!groupId || prop_('LAST_PRICE_REMIND', '') === isoDay_(now)) return false;
  setProp_('LAST_PRICE_REMIND', isoDay_(now));
  const text = priceMondayText_(now);
  if (!text) return false;
  linePush_(groupId, [{ type: 'text', text: text, quickReply: { items: ['วิธีกรอกราคา', 'ราคาปลา'].map(function (t) {
    return { type: 'action', action: { type: 'message', label: t, text: t } };
  }) } }]);
  return true;
}

function priceMondayText_(now) {
  const head = '📣 วัน' + TH_DAYS[now.getDay()] + 'แล้ว อัปเดตราคาปลาประจำสัปดาห์กันค่ะ 🙏';
  const rows = readPrices_();
  if (!rows.length) {
    return head + '\n\nกรอกแบบนี้ (บรรทัดละไซส์)\nราคา ปลากะพงเป็น F5\n400-500:100\n500-600:105\n\nวิธีพิมพ์: วิธีกรอกราคา';
  }
  const miss = priceMissingText_(now);
  if (!miss) return '';
  return head + '\n📅 ' + priceUpdatedLine_(priceState_(rows, now)) + '\n\n' + miss;
}

const PRICE_EMPTY_TEXT = 'ยังไม่มีข้อมูลราคาปลาค่ะ\n• ผู้ดูแลส่งไฟล์ Fish_Price_Record.xlsx ในห้องสั่งการเพื่อนำเข้าข้อมูลเดิม\n• หรือเริ่มบันทึกได้เลย พิมพ์ วิธีกรอกราคา ดูตัวอย่าง';

// ---------------------------------------------------------------- จัดการข้อความราคาปลา

/** ไซส์ในไฟล์ → แบบที่พิมพ์ใน LINE: '400-500 g' → 400-500 · '2 kg' → 2kg · '3 p/kg' → 3ตัว */
function typedSize_(size) {
  return String(size).replace(/ g$/, '').replace(/^(1\.1-2) kg$/, '$1').replace(/^(\d+) kg$/, '$1kg').replace(/^(\d+) p\/kg$/, '$1ตัว');
}

/** คืนข้อความตอบ หรือ null (ไม่ใช่เรื่องราคาปลา → เงียบ) */
function handlePriceMessage_(pm, sender, now) {
  const choices = pm.fish && pm.fish.choices ? pm.fish.choices.map(priceFish_) : null;
  if (!pm.pairs.length && (pm.hist || pm.month || pm.week || pm.rel || pm.badWeek)) return priceHistoryReply_(pm, now);
  if (!pm.pairs.length) {
    if (choices && !pm.leftover) {
      const keys = choices.map(function (f) { return f.key; });
      return pm.zone ? priceZoneMessage_(now, pm.zone.key, keys) : priceFishMessage_(now, keys, pm.fish.th);
    }
    if (pm.fish && /\d/.test(pm.leftover)) {
      return 'ระบุไซส์คู่กับราคาด้วยค่ะ เช่น\nราคา ' + (choices ? choices[0].th : pm.fish.th) + ' ' + (pm.zone ? pm.zone.f || pm.zone.th : 'F5') + '\n' +
        (pm.fish.sizes || SIZE_G).slice(0, 2).map(function (z, i) { return typedSize_(z) + ':' + (58 + 2 * i); }).join('\n') +
        '\n\nราคาเดียวทุกไซส์: ทุกไซส์:58\nดูตัวอย่าง: วิธีกรอกราคา';
    }
    if (pm.leftover) return null; // มีคำอื่นปน = แชทปกติ
    if (pm.zone) return priceZoneMessage_(now, pm.zone.key, pm.fish ? [pm.fish.key] : null);
    if (pm.fish) return priceFishMessage_(now, [pm.fish.key]);
    return priceBoardMessages_(now);
  }
  if (!pm.fish) return 'ระบุชนิดปลาด้วยค่ะ เช่น\nราคา ปลากะพงเป็น F5\n400-500:100\n\nชนิดปลา: ' + PRICE_FISH.map(function (f) { return f.th; }).join(' · ');
  if (pm.multi) {
    return '⚠️ ยังไม่ได้บันทึกค่ะ — 1 ข้อความ = 1 เขต\nหลายปลาในเขตเดียว พิมพ์แบบนี้\n' +
      'ราคา F1\nปลานิล\n600-700:58\nปลาทับทิม\n600-700:80\n\nขอฟอร์มพร้อมราคาล่าสุด: วิธีกรอกราคา';
  }
  if (pm.badWeek) return 'สัปดาห์ใส่ได้ 1–4 ค่ะ (1 = วันที่ 1–7 · 2 = 8–14 · 3 = 15–21 · 4 = 22 ขึ้นไป)';
  if (choices) {
    // "ราคา ปลากะพง …" → ถามว่าปลาเป็นหรือปลาตาย · ปุ่มส่งข้อความเดิมพร้อมชนิดที่เลือกให้เลย
    const ask = '❓ ' + choices.map(function (f) { return f.th; }).join(' หรือ ') + ' คะ?\n' +
      'กดปุ่มด้านล่างได้เลย (ส่งราคาเดิมให้) หรือพิมพ์ใหม่ เช่น\nราคา ' + choices[0].th + ' F5\n400-500:100';
    const items = choices.map(function (f) { return { label: f.th, text: 'ราคา ' + f.th + pm.afterFish }; });
    if (items.some(function (it) { return it.text.length > 300; })) return ask.replace('กดปุ่มด้านล่างได้เลย (ส่งราคาเดิมให้) หรือพิมพ์ใหม่', 'พิมพ์ใหม่ใส่ เป็น/ตาย ต่อจากชื่อปลา');
    return {
      type: 'text', text: ask,
      quickReply: { items: items.map(function (it) { return { type: 'action', action: { type: 'message', label: it.label, text: it.text } }; }) },
    };
  }
  let zone = pm.zone;
  let zoneNote = '';
  if (!zone) {
    const fz = userZone_(sender.userId);
    zone = PRICE_ZONES.find(function (z) { return z.f && z.f === fz; }) || null;
    if (zone) zoneNote = ' (เขตประจำของคุณ)';
  }
  if (!zone) {
    return '❓ ราคานี้ของเขตไหนคะ? พิมพ์ใหม่ใส่เขตด้วย เช่น\nราคา ' + pm.fish.th + ' F5\n' +
      pm.pairs.map(function (p) { return p.raw + ':' + fmtPrice_(p.price); }).join('\n') +
      '\n\nเขต: F1 เหนือ · F2 อีสาน · F3 ตะวันออก\nF4 กลาง · F5 ใต้';
  }
  // รอบที่บันทึก: สัปดาห์นี้ (หรือที่ระบุ)
  const cur = pricePeriodOf_(now);
  let y = cur.y;
  let m = cur.m;
  if (pm.month) {
    m = pm.month;
    y = pm.year || (m > cur.m ? cur.y - 1 : cur.y);
    if (!pm.week && !(y === cur.y && m === cur.m)) {
      return 'บันทึกย้อนหลังต้องระบุสัปดาห์ด้วยค่ะ เช่น\nราคา ' + pm.fish.th + ' F5 สัปดาห์ 4 ' + TH_MONTHS_SHORT[m - 1] + '\n400-500:100';
    }
  }
  const per = pricePeriod_(y, m, pm.week || (y === cur.y && m === cur.m ? cur.w : 4));
  if (per.id > cur.id) return 'ยังไม่ถึง' + pricePeriodLabel_(per) + 'ค่ะ (ตอนนี้ ' + pricePeriodLabel_(cur) + ')';

  const ok = [];
  const bad = [];
  pm.pairs.forEach(function (p) {
    const size = canonPriceSize_(pm.fish.key, p.raw);
    if (!size) { bad.push(p.raw + ' — ไม่รู้จักไซส์นี้'); return; }
    if (!(p.price > 0 && p.price < 2000)) { bad.push(p.raw + ' ' + p.price + ' — ราคาไม่ถูกต้อง'); return; }
    const sizes = size === 'ALL' ? pm.fish.sizes : [size];
    if (size !== 'ALL' && pm.fish.sizes.length && pm.fish.sizes.indexOf(size) < 0) {
      bad.push(p.raw + ' — ' + pm.fish.th + 'ไม่มีไซส์ ' + size);
      return;
    }
    sizes.forEach(function (sz) { ok.push({ fish: pm.fish.key, y: per.y, m: per.m, zone: zone.key, size: sz, w: per.w, price: p.price, by: sender.name }); });
  });
  if (!ok.length) {
    return '⚠️ ยังไม่ได้บันทึกค่ะ\n' + bad.map(function (b) { return '• ' + b; }).join('\n') +
      '\nไซส์' + pm.fish.th + ': ' + pm.fish.sizes.join(' · ') + '\nดูตัวอย่าง: วิธีกรอกราคา';
  }
  // ราคาครั้งก่อน (ไว้แสดง ▲▼)
  const before = readPrices_();
  const prevOf = function (size) {
    return before.filter(function (r) { return r.fish === pm.fish.key && r.zone === zone.key && r.size === size && r.id < per.id; })
      .reduce(function (a, r) { return !a || r.id > a.id ? r : a; }, null);
  };
  const latest = {};
  ok.forEach(function (r) { latest[r.size] = r; });
  const list = sizeOrder_(pm.fish.key, Object.keys(latest)).map(function (s) { return latest[s]; });
  upsertPrices_(list, now);
  forwardPrices_(list, now);

  const st = priceState_(readPrices_(), now);
  const s = per.id === st.cur.id ? zoneFillStatus_(st, zone.key) : null;
  const body = [fxTable_([{ label: 'ขนาด', flex: 5 }, { label: 'ราคา', flex: 3, align: 'end' }, { label: 'ครั้งก่อน', flex: 3, align: 'end' }],
    list.map(function (r) {
      const prev = prevOf(r.size);
      return [r.size, priceCell_({ cur: r, last: prev }), { t: prev ? fmtPrice_(prev.price) : '-', color: FX.muted }];
    }), { margin: 'none' })];
  if (bad.length) body.push(fxNote_('⚠️ ไม่ได้บันทึก: ' + bad.join(' · '), FX.red));
  if (pm.leftover) body.push(fxNote_('ไม่เข้าใจ: ' + truncate_(pm.leftover, 60) + ' (ไม่ได้บันทึก)', FX.amber));
  if (s) {
    body.push(fxNote_(s.missing.length ? '⚠️ ' + priceZoneLabel_(zone.key) + ' ยังขาดสัปดาห์นี้: ' + fishNames_(s.missing)
      : '✅ ' + priceZoneLabel_(zone.key) + ' กรอกครบทุกชนิดที่กรอกประจำแล้ว', s.missing.length ? FX.amber : FX.green));
  }
  return fxMessage_('✅ บันทึกราคา' + pm.fish.th + ' ' + priceZoneLabel_(zone.key) + ' ' + list.length + ' ไซส์', fxBubble_({
    title: '✅ บันทึกราคา' + pm.fish.th,
    lines: [priceZoneLabel_(zone.key) + zoneNote + ' · ' + pricePeriodLabel_(per), '👤 ' + sender.name + ' · บาท/กก.'],
    body: body,
    footer: 'พิมพ์ซ้ำ = แก้ราคาเดิม · ดูทั้งหมด: ราคาปลา',
  }));
}

// ---------------------------------------------------------------- ฟอร์มกรอกราคาเขตละข้อความ

const PRICE_FORM_MARK = '✏️';

function priceZoneFromText_(t) {
  const s = String(t).toLowerCase().replace(/^เขต\s*/, '').trim();
  return PRICE_ZONES.find(function (z) { return z.aliases.indexOf(s) >= 0 || z.key.toLowerCase() === s; }) || null;
}

/** ปลา + ไซส์ + ราคาล่าสุดของเขตนั้น → [{fish, sizes: [{size, price}]}] */
function priceZoneLatest_(st, zone) {
  const byFish = {};
  Object.keys(st.cells).forEach(function (k) {
    const p = k.split('||');
    if (p[1] !== zone || !st.cells[k].cur) return;
    (byFish[p[0]] = byFish[p[0]] || {})[p[2]] = st.cells[k].cur;
  });
  return orderBy_(Object.keys(byFish), PRICE_FISH).map(function (f) {
    return { fish: f, sizes: sizeOrder_(f, Object.keys(byFish[f])).map(function (sz) { return { size: sz, row: byFish[f][sz] }; }) };
  });
}

/** "วิธีกรอกราคา" → เขตละ 1 ข้อความ พร้อมราคาล่าสุด: คัดลอก แก้ตัวเลข แล้วส่ง = บันทึกราคาสัปดาห์นี้ */
function priceFormMessages_(now, zones) {
  const st = priceState_(readPrices_(), now);
  return (zones || PRICE_ZONES.map(function (z) { return z.key; })).map(function (zk) {
    const z = priceZone_(zk);
    const items = priceZoneLatest_(st, zk);
    const latest = items.reduce(function (a, it) {
      it.sizes.forEach(function (x) { if (!a || x.row.id > a.id) a = x.row; });
      return a;
    }, null);
    const lines = [PRICE_FORM_MARK + ' ' + priceZoneLabel_(zk) + ' · ' +
      (latest ? 'ราคาล่าสุด ' + pricePeriodShort_(pricePeriod_(latest.y, latest.m, latest.w)) : 'ยังไม่มีราคา (ตัวอย่าง)') +
      ' — คัดลอก แก้ตัวเลข แล้วส่ง', 'ราคา ' + z.f];
    if (items.length) {
      items.forEach(function (it, i) {
        if (i) lines.push(''); // เว้นบรรทัดระหว่างปลา อ่าน/แก้ง่าย
        lines.push(priceFish_(it.fish).th);
        it.sizes.forEach(function (x) { lines.push(typedSize_(x.size) + ':' + fmtPrice_(x.row.price)); });
      });
    } else {
      lines.push('ปลานิล', '600-700:58', '700-800:60');
    }
    return lines.join('\n');
  });
}

/**
 * ข้อความแบบฟอร์ม: บรรทัดแรก "ราคา F1" (เขตเดียว ไม่มีชื่อปลา) แล้วบรรทัดชื่อปลา ตามด้วย ไซส์:ราคา
 * คืน null ถ้าไม่ใช่แบบนี้ (ไปใช้แบบเดิม 1 ปลา 1 เขต)
 */
function parsePriceForm_(text) {
  const lines = String(text || '').split(/\r?\n/).map(function (l) { return l.trim(); })
    .filter(function (l) { return l && l.indexOf(PRICE_FORM_MARK) !== 0; });
  if (lines.length < 2) return null;
  const head = parsePriceText_(lines[0]);
  if (!head || head.fish || !head.zone || head.pairs.length || head.leftover) return null;
  const sections = [];
  let cur = null;
  let orphan = [];
  for (let i = 1; i < lines.length; i++) {
    const clean = lines[i].replace(/^[-•*·▪🐟\s]+/, '').replace(/[:：]\s*$/, '');
    const f = matchFishPrefix_(clean);
    if (f) {
      cur = { fish: f.fish, lines: [] };
      sections.push(cur);
      const rest = clean.slice(f.used).trim();
      if (rest) cur.lines.push(rest);
    } else if (cur) cur.lines.push(lines[i]);
    else orphan.push(lines[i]);
  }
  if (!sections.length) return null;
  return { zone: head.zone, headRest: lines[0].replace(/^ราคา/, ''), sections: sections, orphan: orphan.join(' ') };
}

/** บันทึกทั้งฟอร์ม (หลายปลา 1 เขต) → การ์ดสรุปใบเดียว */
function handlePriceForm_(form, sender, now) {
  const zone = form.zone;
  const per = pricePeriodOf_(now);
  const head = parsePriceText_(('ราคา ' + form.headRest).trim());
  let target = per;
  if (head && (head.week || head.month)) {
    if (head.badWeek) return 'สัปดาห์ใส่ได้ 1–4 ค่ะ (1 = วันที่ 1–7 · 2 = 8–14 · 3 = 15–21 · 4 = 22 ขึ้นไป)';
    const m = head.month || per.m;
    const y = head.year || (m > per.m ? per.y - 1 : per.y);
    if (!head.week && !(y === per.y && m === per.m)) return 'บันทึกย้อนหลังต้องระบุสัปดาห์ด้วยค่ะ เช่น\nราคา ' + zone.f + ' สัปดาห์ 4 ' + TH_MONTHS_SHORT[m - 1];
    target = pricePeriod_(y, m, head.week || per.w);
    if (target.id > per.id) return 'ยังไม่ถึง' + pricePeriodLabel_(target) + 'ค่ะ (ตอนนี้ ' + pricePeriodLabel_(per) + ')';
  }
  const before = readPrices_();
  const ok = [];
  const bad = [];
  const done = [];
  form.sections.forEach(function (sec) {
    let fish = sec.fish;
    if (fish.choices) {
      bad.push(fish.th + ' — ระบุ ' + fish.choices.map(function (k) { return priceFish_(k).th; }).join(' หรือ '));
      return;
    }
    const pm = parsePriceText_('ราคา ' + fish.th + ' ' + zone.f + '\n' + sec.lines.join('\n'));
    if (!pm || !pm.pairs.length) { bad.push(fish.th + ' — ไม่มีราคา'); return; }
    if (pm.multi) { bad.push(fish.th + ' — มีชื่อเขต/ปลาอื่นปน'); return; }
    const rows = [];
    pm.pairs.forEach(function (p) {
      const size = canonPriceSize_(fish.key, p.raw);
      if (!size) { bad.push(fish.th + ' ' + p.raw + ' — ไม่รู้จักไซส์นี้'); return; }
      if (!(p.price > 0 && p.price < 2000)) { bad.push(fish.th + ' ' + p.raw + ' — ราคาไม่ถูกต้อง'); return; }
      if (size !== 'ALL' && fish.sizes.length && fish.sizes.indexOf(size) < 0) { bad.push(fish.th + ' ' + p.raw + ' — ไม่มีไซส์นี้'); return; }
      (size === 'ALL' ? fish.sizes : [size]).forEach(function (sz) {
        rows.push({ fish: fish.key, y: target.y, m: target.m, zone: zone.key, size: sz, w: target.w, price: p.price, by: sender.name });
      });
    });
    if (pm.leftover) bad.push(fish.th + ' ไม่เข้าใจ: ' + truncate_(pm.leftover, 40));
    const latest = {};
    rows.forEach(function (r) { latest[r.size] = r; });
    const list = sizeOrder_(fish.key, Object.keys(latest)).map(function (sz) { return latest[sz]; });
    if (list.length) { done.push({ fish: fish, list: list }); list.forEach(function (r) { ok.push(r); }); }
  });
  if (form.orphan) bad.push('ไม่เข้าใจ: ' + truncate_(form.orphan, 40) + ' (ใส่ชื่อปลาไว้บรรทัดก่อนไซส์)');
  if (!ok.length) {
    return '⚠️ ยังไม่ได้บันทึกค่ะ\n' + bad.map(function (b) { return '• ' + b; }).join('\n') +
      '\n\nรูปแบบ: บรรทัดแรก ราคา ' + zone.f + ' แล้วชื่อปลา ตามด้วย ไซส์:ราคา\nขอฟอร์มพร้อมราคาล่าสุด: วิธีกรอกราคา ' + zone.f;
  }
  upsertPrices_(ok, now);
  forwardPrices_(ok, now);
  const prevOf = function (fish, size) {
    return before.filter(function (r) { return r.fish === fish && r.zone === zone.key && r.size === size && r.id < target.id; })
      .reduce(function (a, r) { return !a || r.id > a.id ? r : a; }, null);
  };
  const body = [];
  let up = 0;
  let down = 0;
  done.forEach(function (d) {
    body.push(fxSection_('🐟 ' + d.fish.th));
    body.push(fxTable_([{ label: 'ขนาด', flex: 5, size: 'xs' }, { label: 'ราคา', flex: 3, align: 'end', size: 'xs' }, { label: 'ครั้งก่อน', flex: 3, align: 'end', size: 'xs' }],
      d.list.map(function (r) {
        const prev = prevOf(r.fish, r.size);
        if (prev && r.price > prev.price) up++;
        if (prev && r.price < prev.price) down++;
        return [r.size, priceCell_({ cur: r, last: prev }), { t: prev ? fmtPrice_(prev.price) : '-', color: FX.muted }];
      }), { margin: 'sm' }));
  });
  if (bad.length) body.push(fxNote_('⚠️ ไม่ได้บันทึก: ' + bad.join(' · '), FX.red));
  const st = priceState_(readPrices_(), now);
  if (target.id === st.cur.id) {
    const s = zoneFillStatus_(st, zone.key);
    body.push(fxNote_(s.missing.length ? '⚠️ ยังขาดสัปดาห์นี้: ' + fishNames_(s.missing) : '✅ ' + priceZoneLabel_(zone.key) + ' กรอกครบทุกชนิดที่กรอกประจำแล้ว',
      s.missing.length ? FX.amber : FX.green));
  }
  const title = '✅ บันทึกราคา ' + priceZoneLabel_(zone.key);
  return fxMessage_(title + ' ' + done.length + ' ชนิด ' + ok.length + ' ไซส์', fxBubble_({
    title: title,
    lines: [pricePeriodLabel_(target) + ' · ' + done.length + ' ชนิด · ' + ok.length + ' ไซส์' + (up || down ? ' · ▲' + up + ' ▼' + down : ''),
      '👤 ' + sender.name + ' · บาท/กก.'],
    body: body,
    footer: 'ส่งฟอร์มซ้ำ = แก้ราคาเดิม · ดูทั้งหมด: ราคาปลา',
  }));
}

/** "คู่มือราคาปลา" — การ์ด: บรรทัดสั้น ไม่ตกขอบ · ตัวเลขในการ์ดไม่กลายเป็นลิงก์เบอร์โทร */
// ต่อคำด้วยตัวคั่น แต่ตัดขึ้นบรรทัดใหม่ก่อนยาวเกิน max ตัวอักษร (ไม่ตัดกลางคำ)
function chunkJoin_(items, sep, max) {
  const out = [];
  items.forEach(function (it) {
    const last = out.length ? out[out.length - 1] : null;
    if (last !== null && (last + sep + it).length <= max) out[out.length - 1] = last + sep + it;
    else out.push(it);
  });
  return out;
}

function priceHelpMessage_() {
  const line = function (t, o) { return fxText_(t, Object.assign({ size: 'sm', color: FX.text, wrap: true, margin: 'xs' }, o || {})); };
  const example = function (lines) {
    return fxBox_('vertical', lines.map(function (l, i) {
      return fxText_(l, { size: 'sm', color: i ? FX.text : FX.band, weight: i ? undefined : 'bold' });
    }), { backgroundColor: '#F3F4F6', cornerRadius: 'md', paddingAll: 'md', margin: 'sm' });
  };
  const body = [
    fxSection_('✍️ รูปแบบ'),
    line('บรรทัดแรก: ราคา + ชนิดปลา + เขต'),
    line('บรรทัดต่อไป: ไซส์:ราคา (บรรทัดละไซส์)'),
    fxSection_('📝 ตัวอย่าง'),
    example(['ราคา ปลากะพงเป็น F5', '400-500:100', '500-600:105', '1.1-2:120', '2kg:135']),
    example(['ราคา ปลากะพงตาย F5', '400-500:85', '500-600:90']),
    example(['ราคา กบ F3', '3ตัว:55', '4ตัว:55']),
    line('หลายปลาในเขตเดียว: บรรทัดแรก ราคา + เขต', { color: FX.sub, margin: 'md' }),
    example(['ราคา F5', 'ปลากะพงเป็น', '400-500:100', 'กบ', '3ตัว:55']),
    line('ราคาเดียวทุกไซส์: ราคา ปลาทับทิม F4 ทุกไซส์:85', { color: FX.sub, margin: 'md' }),
    fxSection_('🐟 ชนิดปลา'),
  ].concat(chunkJoin_(PRICE_FISH.map(function (f) { return f.th; }), ' · ', 36).map(function (t) { return line(t); })).concat([
    line('ปลากะพงต้องบอก เป็น หรือ ตาย ทุกครั้ง', { color: FX.amber, margin: 'sm' }),
    fxSection_('📏 ไซส์'),
    line('กะพงเป็น · กะพงตาย', { color: FX.sub }),
    line('400-500 … 900-1000 · 1.1-2 · 2kg … 6kg', { margin: 'none' }),
    line('นิล · ทับทิม · นิลบ่อดิน · ช่อน', { color: FX.sub }),
    line('400-500 … 900-1000 · 1.1-2', { margin: 'none' }),
    line('กดคัง', { color: FX.sub }),
    line('900-1000 · 1.1-2 · 2kg … 6kg', { margin: 'none' }),
    line('กบ · ดุก · สลิด (ตัวต่อกก.)', { color: FX.sub }),
    line('2ตัว · 3ตัว · 4ตัว · 5ตัว', { margin: 'none' }),
    fxSection_('📍 เขต'),
    line('F1 เหนือ · F2 อีสาน · F3 ตะวันออก'),
    line('F4 กลาง · F5 ใต้'),
    fxSection_('📅 สัปดาห์ (นับจากวันที่พิมพ์)'),
    line('วันที่ 1–7 = สัปดาห์ 1 · 8–14 = สัปดาห์ 2'),
    line('วันที่ 15–21 = สัปดาห์ 3 · 22 ขึ้นไป = สัปดาห์ 4'),
    line('ย้อนหลัง: ใส่ สัปดาห์ 4 พ.ย. ต่อจากเขต', { color: FX.sub }),
  ]);
  return fxMessage_('🐟 วิธีบันทึกราคาปลา: ราคา + ชนิดปลา + เขต แล้วบรรทัดละ ไซส์:ราคา', fxBubble_({
    title: '🐟 วิธีบันทึกราคาปลา',
    lines: ['พิมพ์ในกลุ่มทีม'],
    body: body,
    footer: '1 ข้อความ = 1 เขต · พิมพ์ซ้ำ = แก้ราคา\nฟอร์มพร้อมราคาล่าสุด: วิธีกรอกราคา · ดูราคา: ราคาปลา',
  }));
}

// ---------- Notes.gs ----------
/**
 * สมุดบันทึกทีมปลา + นัดหมาย — จดเองจากแชท ไม่ต้องพิมพ์คำสั่ง
 *
 *  - จดเฉพาะกลุ่มที่ห้องสั่งการเลือก (เปิดบันทึก / ปิดบันทึก · ยังไม่ตั้ง = กลุ่มหลัก · ห้องสั่งการจดเสมอ)
 *  - จดเฉพาะการเข้าพบ/ติดตามลูกค้า (บันทึกเข้าพบ / ข้อความที่เล่าเรื่องลูกค้า — คำไม่ชัดให้ AI ช่วยดู / ตำแหน่งที่แนบ)
 *    และนัดหมาย → แท็บ "บันทึกทีม"
 *      เวลา | กลุ่ม | ผู้ส่ง | ข้อความ | ประเภท | นัดหมาย | groupId | userId
 *    แชททั่วไป คำสั่ง รูป สติกเกอร์ ไม่จด
 *  - ข้อความที่มีวัน/เวลาข้างหน้า (พรุ่งนี้ · ศุกร์นี้ · 5/12 · 5 ธ.ค. · 10 โมง · บ่าย 2 …) → แท็บ "นัดหมาย"
 *    แล้วเตือนเช้าวันนั้นในกลุ่มที่พิมพ์ (รวมไปกับข้อความเช้า ไม่เสียโควตาเพิ่ม)
 *    ประกาศจากห้องสั่งการที่มีวันนัด = เตือนทุกกลุ่ม · คำถาม (…ไหม / กี่โมง / ?) และเรื่องที่ผ่านมาแล้วไม่นับ
 *  - ดู: นัดหมาย [พรุ่งนี้ | 5/12 | สัปดาห์นี้ | ทั้งหมด | ย้อนหลัง] · บันทึกทีม [เมื่อวาน | 3/12 | คำค้น]
 *        ยกเลิกนัด 12 · เลื่อนนัด 12 10/12 บ่าย 2
 *    ในกลุ่ม = เฉพาะของกลุ่มนั้น · ห้องสั่งการ = ทุกกลุ่ม
 *
 * Script Properties (ไม่บังคับ):
 *  NOTE_GROUPS      (บอทจัดการเอง) กลุ่มที่จดบันทึก — สั่งด้วย เปิดบันทึก / ปิดบันทึก ในห้องสั่งการ
 *  NOTE_LOG = off   ไม่จดข้อความลงบันทึกทีม
 *  NOTE_AI = off    ไม่ให้ AI ช่วยดูข้อความที่เขียนไม่ตรงคำ (ใช้แค่คำที่ตั้งไว้)
 *  NOTE_APPT = off  ไม่จับนัดจากแชท (และไม่เตือน)
 *  NOTE_ACK = off   จดนัดเงียบ ๆ ไม่ตอบในกลุ่ม
 *  NOTE_SHEET_ID    เก็บบันทึกทีม/นัดหมายในไฟล์ Google Sheet แยก (ว่าง = ชีทบอท)
 */

const NOTE_SHEET = 'บันทึกทีม';
const NOTE_HEADERS = ['เวลา', 'กลุ่ม', 'ผู้ส่ง', 'ข้อความ', 'ประเภท', 'นัดหมาย', 'groupId', 'userId'];
const APPT_SHEET = 'นัดหมาย';
const APPT_HEADERS = ['ID', 'วันนัด', 'เวลา', 'เรื่อง', 'กลุ่ม', 'ผู้บันทึก', 'สถานะ', 'เตือนแล้ว', 'บันทึกเมื่อ', 'ข้อความเต็ม', 'groupId', 'userId'];
const APPT_OPEN = 'นัด';
const APPT_CANCEL = 'ยกเลิก';
/** groupId ของนัดจากประกาศห้องสั่งการ = เตือนทุกกลุ่ม */
const APPT_ALL = '*';
/** ไกลกว่านี้ (วัน) ไม่นับเป็นนัด — กันตัวเลขอื่นที่บังเอิญเหมือนวันที่ */
const APPT_MAX_DAYS = 180;
const APPT_MAX_ITEMS = 15;

function noteOn_(key) {
  return !/^(off|0|false|no|ปิด)$/i.test(String(prop_(key, 'on')).trim());
}

function noteBook_() {
  const id = prop_('NOTE_SHEET_ID', '');
  return id ? SpreadsheetApp.openById(id) : spreadsheet_();
}

function noteSheet_(name, headers) {
  const ss = noteBook_();
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.appendRow(headers);
    sh.setFrozenRows(1);
  }
  return sh;
}

/** ข้อความลงชีท: กันสูตร (=…) และกันชีทแปลงเป็นตัวเลข/วันที่เอง (0812…, 5/12) */
function sheetText_(s) {
  const t = String(s === null || s === undefined ? '' : s);
  return /^[=+\-@']/.test(t) || /^[\d\s.,:\/\-]+$/.test(t) ? "'" + t : t;
}

function sheetTextBack_(v) {
  return typeof v === 'string' ? v.replace(/^'(?=[=+\-@'\d\s.,:\/])/, '') : v === null || v === undefined ? '' : String(v);
}

// ---------------------------------------------------------------- กลุ่มที่จดบันทึก

/** กลุ่มที่ห้องสั่งการเลือกให้จด · ยังไม่เคยตั้ง = กลุ่มหลัก */
function noteGroups_() {
  if (prop_('NOTE_GROUPS', '')) return jsonListProp_('NOTE_GROUPS');
  const main = prop_('GROUP_ID', '');
  return main ? [main] : [];
}

/** กลุ่มนี้จดบันทึก/นัดไหม (ห้องสั่งการจดเสมอ) */
function noteGroupOn_(id) {
  if (!id) return false;
  if (id === prop_('UPLOAD_GROUP_ID', '')) return true;
  return noteGroups_().indexOf(id) >= 0;
}

const NOTE_OFF_TEXT = 'กลุ่มนี้ยังไม่ได้เปิดให้น้องขุนศึกจดนัด/การเข้าพบค่ะ\nห้องสั่งการเปิดได้: เปิดบันทึก <ชื่อกลุ่ม>';

/** ห้องสั่งการ: "บันทึกกลุ่ม" — กลุ่มไหนจด/ไม่จด */
function noteGroupsCard_(headline) {
  const list = groupList_();
  const on = noteGroups_();
  const rows = list.map(function (g, i) {
    const denied = !g.main && !g.control && !isAllowedChat_(g.id);
    const yes = g.control || on.indexOf(g.id) >= 0;
    const status = g.control ? '🛠️ จดเสมอ' : denied ? '⛔ ไม่อนุญาต' : yes ? '✅ จด' : '— ไม่จด';
    return [String(i + 1), { t: groupLabel_(g.id) + (g.main ? ' ⭐' : '') }, { t: status, color: yes ? FX.green : FX.sub }];
  });
  const count = list.filter(function (g) { return !g.control && on.indexOf(g.id) >= 0; }).length;
  return fxMessage_('📒 กลุ่มที่จดบันทึก ' + count + ' กลุ่ม', fxBubble_({
    title: '📒 กลุ่มที่จดบันทึก',
    lines: (headline ? [headline] : []).concat(['จดเฉพาะการเข้าพบ/ติดตามลูกค้า + นัดหมาย (แชททั่วไปไม่จด)']),
    body: list.length ? [fxTable_([{ label: '#', flex: 1 }, { label: 'กลุ่ม', flex: 8, wrap: true }, { label: 'บันทึก', flex: 4, align: 'end' }], rows, { margin: 'none' })]
      : [fxNote_('ยังไม่รู้จักกลุ่มไหน — พิมพ์อะไรก็ได้ในกลุ่มนั้น 1 ครั้งก่อนค่ะ')],
    footer: 'เปิด/ปิด: เปิดบันทึก 2 · ปิดบันทึก 2 (ใส่หลายเลข หรือชื่อกลุ่มได้)\nเปิดบันทึก ทุกกลุ่ม · ปิดบันทึก ทุกกลุ่ม',
  }));
}

/** ห้องสั่งการ: "เปิดบันทึก 2 3" / "ปิดบันทึก <ชื่อกลุ่ม>" / "… ทุกกลุ่ม" */
function setNoteGroups_(ctx, argText, on) {
  const q = String(argText || '').trim();
  if (!adminAllowed_(ctx)) {
    const inGroup = ctx.source.type === 'group' || ctx.source.type === 'room';
    return !q && inGroup ? 'ห้องสั่งการเป็นผู้เลือกว่าน้องขุนศึกจดบันทึกกลุ่มไหนค่ะ' : null;
  }
  const verb = on ? 'เปิดบันทึก' : 'ปิดบันทึก';
  if (!q) return noteGroupsCard_('พิมพ์ ' + verb + ' <เลข หรือชื่อกลุ่ม> ค่ะ');
  const list = groupList_();
  let targets = [];
  if (/^(?:ทุกกลุ่ม|ทั้งหมด|all)$/i.test(q)) {
    targets = list.filter(function (g) { return !g.control && (!on || g.main || isAllowedChat_(g.id)); });
  } else if (/^\d{1,2}(?:[\s,]+\d{1,2})*$/.test(q)) {
    const nums = q.split(/[\s,]+/);
    for (let i = 0; i < nums.length; i++) {
      const f = findGroupArg_(nums[i]);
      if (f.error !== undefined) return f.error || null;
      targets.push(f.g);
    }
  } else {
    const f = findGroupArg_(q);
    if (f.error !== undefined) return f.error || null;
    targets = [f.g];
  }
  if (targets.length && targets.every(function (g) { return g.control; })) return 'ห้องสั่งการจดบันทึกเสมอค่ะ';
  targets = targets.filter(function (g) { return !g.control; });
  if (on) {
    const denied = targets.filter(function (g) { return !g.main && !isAllowedChat_(g.id); });
    if (denied.length) return '⛔ "' + groupLabel_(denied[0].id) + '" ยังไม่ได้รับอนุญาตค่ะ — อนุญาตก่อน: อนุญาตกลุ่ม ' + groupLabel_(denied[0].id);
  }
  const ids = targets.map(function (g) { return g.id; });
  let cur = noteGroups_();
  cur = on ? cur.concat(ids.filter(function (id) { return cur.indexOf(id) < 0; })) : cur.filter(function (id) { return ids.indexOf(id) < 0; });
  setProp_('NOTE_GROUPS', JSON.stringify(cur));
  const names = targets.map(function (g) { return '"' + groupLabel_(g.id) + '"'; });
  const who = names.length > 3 ? names.length + ' กลุ่ม' : names.join(' ');
  return noteGroupsCard_(on ? '✅ ' + who + ' จดการเข้าพบ/นัดหมายแล้วค่ะ' : '🔕 ' + who + ' ไม่จดแล้วค่ะ (ของที่จดไว้ก่อนยังอยู่)');
}

// ---------------------------------------------------------------- จดเฉพาะการเข้าพบ + นัดหมาย

/** ข้อความรายงานการเข้าพบที่ไม่ได้พิมพ์ตามรูปแบบบันทึกเข้าพบ เช่น "วันนี้เข้าพบสมมติฟาร์ม ปลาโตดี" */
// + มอบกระเช้า/แจกปฏิทินปีใหม่ · ทีมเข้าตรวจน้ำ/สุขภาพปลาที่ฟาร์ม
const VISIT_REPORT_RE = /เข้าพบ|เยี่ยม(?:ลูกค้า|ฟาร์ม|บ่อ|ร้าน)|(?:เข้า|ลง|ไป|แวะ)(?:ฟาร์ม|บ่อ|พื้นที่|ร้าน)|พบลูกค้า|รายงาน(?:การ)?(?:เข้าพบ|เยี่ยม)|มอบ\S{0,4}(?:กระเช้า|กรเช้า|ปฏิทิน|ของขวัญ|ของที่ระลึก|ของปีใหม่)|แจก(?:ปฏิทิน|ของขวัญ|ของที่ระลึก)|เข้า(?:มอบ|ตรวจ|ไปตรวจ)|ตรวจ(?:คุณภาพ)?น้ำ|ตรวจสุขภาพปลา/;
/** ข้อความติดตามลูกค้า (ไม่ได้ไปพบ) เช่น "โทรหาลูกค้าสมมติฟาร์ม ตกลงสั่ง 2 ตัน" · "ลูกค้าใหม่ทดลองใช้อาหาร" · "ติดตามสมมติฟาร์ม" */
const FOLLOW_REPORT_RE = /ติดตามลูกค้า|ติดตาม\S{0,20}(?:ฟาร์ม|ร้าน|การเข้ากิน|การกิน)|ลูกค้า(?:ราย)?ใหม่|ทดลองใช้|ลูกค้า\S{0,30}(?:เลี้ยง|ใช้อาหาร)|ปลาตาย|ปลาป่วย|โทร(?:หา|คุย)|คุยกับ(?:ลูกค้า|ร้าน|ฟาร์ม|เจ้าของ|คุณ)|ลูกค้า\S{0,30}(?:สั่ง|ตกลง|สนใจ|ขอ|แจ้ง|บอก|ร้องเรียน|ติดปัญหา|ยกเลิก|เปลี่ยน)|ส่งของ(?:ให้)?(?:ลูกค้า|ร้าน|ฟาร์ม)|(?:ใบ)?เสนอราคา|ปิดการขาย|(?:ได้|รับ)ออเดอร์|จับปลา|ปล่อยลูกปลา|เก็บเงิน|วางบิล/;
/** คำที่อาจเป็นเรื่องลูกค้า — ผ่านด่านนี้ก่อนถึงจะถาม AI (ประหยัดโควตา ไม่ส่งแชททั่วไปออกไป) */
const CUSTOMER_HINT_RE = /ลูกค้า|ฟาร์ม|บ่อ|ร้าน|ตัวแทน|เอเย่น|ดีลเลอร์|เกษตรกร|เจ้าของ|แวะ|เข้าพบ|เยี่ยม|ติดตาม|พื้นที่|โทร|คุยกับ|ราคา|ออเดอร์|สั่ง|ส่งของ|ส่งอาหาร|สูตร|อาหาร|ลูกปลา|ปล่อยปลา|จับปลา|ปลาตาย|ปลาป่วย|fcr|อัตรารอด|เก็บเงิน|วางบิล|ทวง|เครดิต|ตัวอย่าง|ใบเสนอ/i;

/** สั่งงาน/เตือนกันในทีม ("ติดตามลูกค้าทุกรายด้วยนะ") — ไม่ใช่รายงาน ให้ AI ตัดสินแทนคำ */
const TEAM_ORDER_RE = /ด้วยนะ|ด้วย(?:ครับ|ค่ะ|คะ|จ้า)|กันด้วย|ให้หน่อย|ช่วย|อย่าลืม|ฝาก|ทุก(?:ราย|ฟาร์ม|ร้าน|คน|เขต)|ต้อง(?:ไป|โทร|ติดตาม)/;

/** 'เยี่ยม' = ไปพบลูกค้า · 'ติดตาม' = ติดตามลูกค้าทางอื่น · '' = ไม่ใช่/ไม่แน่ใจ (ดูจากคำ ไม่ใช้ AI) */
function customerReportKind_(text) {
  const t = String(text || '').trim();
  if (Array.from(t).length < 15 || WHEN_QUESTION.test(t) || TEAM_ORDER_RE.test(t)) return '';
  if (VISIT_REPORT_RE.test(t)) return 'เยี่ยม';
  if (FOLLOW_REPORT_RE.test(t)) return 'ติดตาม';
  return '';
}

function isVisitReport_(text) {
  return customerReportKind_(text) === 'เยี่ยม';
}

const NOTE_AI_PROMPT = [
  'คุณคัดข้อความแชทในกลุ่ม LINE ของทีมขายอาหารปลา ว่าเป็นรายงานเรื่องลูกค้าหรือไม่',
  'ตอบคำเดียวเท่านั้น:',
  'VISIT = เล่าว่าได้ไปพบ/เยี่ยม/เข้าฟาร์ม/เข้าร้าน/ลงพื้นที่หาลูกค้า (ฟาร์ม ร้าน ตัวแทน เกษตรกร)',
  'FOLLOW = รายงานการติดตามลูกค้าโดยไม่ได้ไปพบ เช่น โทร/ไลน์คุยกับลูกค้า ลูกค้าสั่งซื้อ/ขอราคา/แจ้งปัญหา ผลการเลี้ยงของลูกค้า ส่งของ เสนอราคา เก็บเงิน',
  'NO = แชททั่วไป ทักทาย คำถามในทีม เรื่องภายใน เรื่องส่วนตัว หรือไม่แน่ใจ',
].join('\n');

/** ให้ AI ช่วยดูว่าข้อความที่พิมพ์อิสระเป็นการเข้าพบ/ติดตามลูกค้าไหม · ปิด: NOTE_AI = off */
function aiCustomerReportKind_(text) {
  const t = String(text || '').trim();
  if (!noteOn_('NOTE_AI') || !aiEnabled_() || Array.from(t).length < 12 || !CUSTOMER_HINT_RE.test(t)) return '';
  let out = null;
  try { out = callAi_(NOTE_AI_PROMPT, truncate_(t, 800)); } catch (e) { console.error('AI คัดบันทึก: ' + (e && e.message || e)); }
  const a = String(out || '').toUpperCase();
  return /VISIT/.test(a) ? 'เยี่ยม' : /FOLLOW/.test(a) ? 'ติดตาม' : '';
}

/** ประเภทที่จดลงบันทึกทีม */
const NOTE_KEEP = ['เยี่ยม', 'ติดตาม', 'นัดหมาย', 'บันทึก'];

const NOTE_KIND_OF = { image: 'รูป', video: 'วิดีโอ', audio: 'เสียง', file: 'ไฟล์', location: 'ตำแหน่ง', text: 'ข้อความ' };

/** ข้อความที่จด (null = ไม่จด เช่น สติกเกอร์) */
function noteTextOf_(m) {
  switch (m && m.type) {
    case 'text': return m.text || '';
    case 'image': return '[รูปภาพ]';
    case 'video': return '[วิดีโอ]';
    case 'audio': return '[เสียง]';
    case 'file': return '[ไฟล์] ' + (m.fileName || '');
    case 'location':
      return '[ตำแหน่ง] ' + [m.title, m.address].filter(Boolean).join(' · ') +
        (m.latitude !== undefined ? ' (' + m.latitude + ', ' + m.longitude + ')' : '');
    default: return null;
  }
}

/**
 * จดลงบันทึกทีม — เรียกหลังตอบเสร็จ (note = { kind, appts } จากตอนจัดการข้อความ)
 * จดเฉพาะกลุ่มที่เปิดบันทึก และเฉพาะการเข้าพบ / นัดหมาย / ขอให้จด (แชททั่วไป คำสั่ง รูป ไม่จด)
 */
function saveTeamNote_(ev, note) {
  if (!noteOn_('NOTE_LOG')) return false;
  const source = ev.source || {};
  if (source.type !== 'group' && source.type !== 'room') return false;
  const id = chatId_(source);
  if (!noteGroupOn_(id)) return false;
  const text = noteTextOf_(ev.message);
  if (text === null) return false;
  let kind = (note && note.kind) || '';
  const appts = (note && note.appts) || [];
  if (appts.length && NOTE_KEEP.indexOf(kind) < 0) kind = 'นัดหมาย';
  // พิมพ์อิสระ: คำชัด ๆ (เข้าพบ… / โทรหาลูกค้า…) → จดเลย · ไม่ชัด แต่มีคำเรื่องลูกค้า → ให้ AI ช่วยดู
  const free = !kind && ev.message.type === 'text';
  if (free) kind = customerReportKind_(text) || aiCustomerReportKind_(text);
  if (NOTE_KEEP.indexOf(kind) < 0) return false;
  const name = lineDisplayName_(source);
  noteSheet_(NOTE_SHEET, NOTE_HEADERS).appendRow([
    now_(), groupLabel_(id), name, sheetText_(truncate_(text, 5000)),
    kind,
    (note && note.appts || []).map(function (n) { return '#' + n; }).join(' '), id, source.userId || '',
  ]);
  // ข้อความที่พิมพ์อิสระ (ยังไม่มีใครตอบ) → แจ้งว่าบันทึกแล้ว + ลิงก์โฟลเดอร์บันทึก · NOTE_ACK = off จดเงียบ ๆ
  if (free && ev.replyToken && noteOn_('NOTE_ACK')) {
    try { lineReply_(ev.replyToken, noteSavedReply_(kind, name, text)); } catch (e) { console.error('แจ้งบันทึก: ' + (e && e.message || e)); }
  }
  return true;
}

/** ลิงก์โฟลเดอร์/ไฟล์ที่เก็บบันทึก: ตั้งด้วย "ตั้งลิงก์บันทึก <ลิงก์>" (NOTE_LINK) · ไม่ตั้ง + มี NOTE_SHEET_ID = ลิงก์ชีทนั้น */
function noteLink_() {
  const link = String(prop_('NOTE_LINK', '')).trim();
  if (/^https:\/\/\S+$/.test(link)) return link;
  const id = String(prop_('NOTE_SHEET_ID', '')).trim();
  return id ? 'https://docs.google.com/spreadsheets/d/' + id + '/edit' : '';
}

/** ตอบหลังจดข้อความที่พิมพ์อิสระ */
function noteSavedReply_(kind, name, text) {
  const link = noteLink_();
  return withQuickReply_([
    '📒 บันทึก' + (kind === 'ติดตาม' ? 'การติดตามลูกค้า' : kind === 'เยี่ยม' ? 'การเข้าพบลูกค้า' : '') + 'แล้วค่ะ',
    (NOTE_ICON[kind] || '') + truncate_(String(text).replace(/\s*\n\s*/g, ' '), 80),
    '👤 ' + name + ' · ' + fmtTime_(now_()),
    link ? '📂 โฟลเดอร์บันทึก: ' + link : 'ดูที่จดไว้: บันทึกทีม',
    'ไม่ใช่ พิมพ์: ยกเลิกบันทึก',
  ].join('\n'), ['บันทึกทีม', 'ยกเลิกบันทึก']);
}

/** "ยกเลิกบันทึก" — ลบบันทึกล่าสุดของคนพิมพ์ในกลุ่มนี้ (ภายใน 1 ชม.) ที่บอทจดจากข้อความพิมพ์อิสระ */
function cancelNoteCommand_(ctx) {
  const source = ctx.source;
  if (source.type !== 'group' && source.type !== 'room') return null;
  const sh = noteBook_().getSheetByName(NOTE_SHEET);
  const chat = chatId_(source);
  const since = ctx.now.getTime() - 3600 * 1000;
  if (sh) {
    const last = sh.getLastRow();
    const start = Math.max(2, last - 299);
    if (last >= 2) {
      const vals = sh.getRange(start, 1, last - start + 1, NOTE_HEADERS.length).getValues();
      for (let i = vals.length - 1; i >= 0; i--) {
        const v = vals[i];
        const at = toDate_(v[0]);
        if (!at || at.getTime() < since) break;
        const text = sheetTextBack_(v[3]);
        if (String(v[6]) !== chat || String(v[7]) !== (source.userId || '') || ['เยี่ยม', 'ติดตาม'].indexOf(String(v[4])) < 0) continue;
        if (parseVisitText_(text)) continue; // บันทึกเข้าพบด้วยคำสั่ง อยู่ในรายงานการเข้าพบด้วย — ไม่ลบที่นี่
        sh.deleteRow(start + i);
        return '🗑️ ลบบันทึกแล้วค่ะ\n' + truncate_(text.replace(/\s*\n\s*/g, ' '), 80);
      }
    }
  }
  return 'ไม่พบบันทึกที่น้องขุนศึกจดจากข้อความของคุณใน 1 ชั่วโมงนี้ค่ะ';
}

/** ห้องสั่งการ: "ตั้งลิงก์บันทึก <ลิงก์โฟลเดอร์>" · "ตั้งลิงก์บันทึก ลบ" · ไม่ใส่ = ดูลิงก์ปัจจุบัน */
function setNoteLinkCommand_(ctx, argText) {
  if (!adminAllowed_(ctx)) return null;
  const q = String(argText || '').trim();
  if (!q) {
    const link = noteLink_();
    return link ? '📂 ลิงก์โฟลเดอร์บันทึก:\n' + link + '\nเปลี่ยน: ตั้งลิงก์บันทึก <ลิงก์> · เอาออก: ตั้งลิงก์บันทึก ลบ'
      : 'ยังไม่ได้ตั้งลิงก์โฟลเดอร์บันทึกค่ะ\nพิมพ์: ตั้งลิงก์บันทึก https://… (ลิงก์โฟลเดอร์ OneDrive/Google Drive)';
  }
  if (/^(?:ลบ|ไม่ใช้|ปิด|off)$/i.test(q)) {
    setProp_('NOTE_LINK', '');
    return '🗑️ เอาลิงก์โฟลเดอร์บันทึกออกแล้วค่ะ (ข้อความแจ้งจะบอกให้พิมพ์ บันทึกทีม แทน)';
  }
  if (!/^https:\/\/\S+$/.test(q)) return 'ลิงก์ต้องขึ้นต้นด้วย https:// และไม่มีเว้นวรรคค่ะ';
  setProp_('NOTE_LINK', q);
  return '✅ ตั้งลิงก์โฟลเดอร์บันทึกแล้วค่ะ\nข้อความ "บันทึกแล้ว" ในกลุ่มจะมีลิงก์นี้\n' + q +
    '\n(คนที่เปิดได้ต้องได้รับสิทธิ์โฟลเดอร์นั้นด้วย)';
}

/** อ่านบันทึกทีมจากท้ายชีท (ใหม่ → เก่า) ทีละก้อน · fn(แถว) คืน false = พอแล้ว */
function scanNotes_(fn, maxRows) {
  const sh = noteBook_().getSheetByName(NOTE_SHEET);
  if (!sh) return;
  const last = sh.getLastRow();
  const stopAt = Math.max(2, last - (maxRows || 20000) + 1);
  for (let end = last; end >= stopAt; end -= 2000) {
    const start = Math.max(stopAt, end - 1999);
    const vals = sh.getRange(start, 1, end - start + 1, NOTE_HEADERS.length).getValues();
    for (let i = vals.length - 1; i >= 0; i--) {
      const v = vals[i];
      const at = toDate_(v[0]);
      if (!at) continue;
      const r = { at: at, group: String(v[1] || ''), by: String(v[2] || ''), text: sheetTextBack_(v[3]), kind: String(v[4] || ''),
        appts: String(v[5] || ''), groupId: String(v[6] || ''), userId: String(v[7] || '') };
      if (fn(r) === false) return;
    }
  }
}

// ---------------------------------------------------------------- อ่านวัน/เวลาในข้อความ

const TH_NUM_WORDS = { 'หนึ่ง': 1, 'นึง': 1, 'สอง': 2, 'สาม': 3, 'สี่': 4, 'ห้า': 5, 'หก': 6, 'เจ็ด': 7, 'แปด': 8, 'เก้า': 9,
  'สิบ': 10, 'สิบเอ็ด': 11, 'สิบสอง': 12 };
const WHEN_NUM = '(\\d{1,2}|สิบเอ็ด|สิบสอง|หนึ่ง|นึง|สอง|สาม|สี่|ห้า|หก|เจ็ด|แปด|เก้า|สิบ)';
/** ชื่อเดือน: ม.ค. / มค (ต้องจบคำ) / มกรา / มกราคม … */
const WHEN_MONTH = '(' + [['ม', 'ค'], ['ก', 'พ'], ['มี', 'ค'], ['เม', 'ย'], ['พ', 'ค'], ['มิ', 'ย'], ['ก', 'ค'], ['ส', 'ค'], ['ก', 'ย'],
  ['ต', 'ค'], ['พ', 'ย'], ['ธ', 'ค']].map(function (p) { return p[0] + '\\.\\s?' + p[1] + '\\.?|' + p[0] + p[1] + '(?![ก-๙])'; })
  .concat(['มกรา(?:คม)?', 'กุมภา(?:พันธ์)?', 'มีนา(?:คม)?', 'เมษา(?:ยน)?', 'พฤษภา(?:คม)?', 'มิถุนา(?:ยน)?', 'กรกฎา(?:คม)?',
    'สิงหา(?:คม)?', 'กันยา(?:ยน)?', 'ตุลา(?:คม)?', 'พฤศจิกา(?:ยน)?', 'ธันวา(?:คม)?']).join('|') + ')';
const WHEN_DOW = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัส', 'ศุกร์', 'เสาร์'];
/** คำถาม — ไม่จดเป็นนัด ("พรุ่งนี้ประชุมกี่โมงคะ" · "พรุ่งนี้ใครว่าง") */
const WHEN_QUESTION = /[?？]|ไหม|มั้ย|มั๊ย|หรือเปล่า|รึเปล่า|หรือยัง|รึยัง|หรือไม่|กี่|เมื่อไร|เมื่อไหร่|ที่ไหน|ไปไหน|ยังไง|อย่างไร|อะไร|ทำไม|ใคร|เท่าไร|เท่าไหร่|เหรอ|หรอ|ป่ะ|มั้ง/;
/** ข้อความถึงบอท (แท็ก/ห้องสั่งการ): ขอให้จด = จดนัด · ขอให้บอททำอะไร (สรุปยอด/ช่วยดู) = ถาม AI */
const NOTE_ASK_RE = /จด|บันทึก|เตือน|โน้ต|โน๊ต|นัด/;
const BOT_REQUEST_RE = /หน่อย|ช่วย|ขอ|สรุป|วิเคราะห์|บอก|แนะนำ|คำนวณ|คาดการณ์|ทำนาย|เทียบ|ยอด|ราคา/;

function thNum_(s) {
  return /^\d+$/.test(s) ? Number(s) : TH_NUM_WORDS[s] || null;
}

/** ตัวเลขที่ตามด้วยหน่วยเหล่านี้ไม่ใช่วัน/เวลา (ราคา 10.30 บาท · 1/2 กระสอบ) */
const WHEN_UNIT_AFTER = /^\s*(?:บาท|บ\.|฿|กก|กิโล|kg|ก\.|กรัม|ตัน|ตัว|ลิตร|ถุง|กระสอบ|ชิ้น|ลัง|แพ็ค|ไร่|บ่อ|%|เปอร์|ต่อ)/i;
/**
 * เรื่องที่ไม่ใช่นัด: คำทักทาย/ตอบรับ ("พรุ่งนี้เจอกันค่ะ") · หัวข้อรวม ("แผนพรุ่งนี้" → บรรทัดต่อไปคือรายการ)
 * → ถือเป็นบรรทัดหัวข้อ (ไม่จดเอง)
 */
const TRIVIAL_TITLE_RE = /^(?:เจอกัน|ไปกัน|ว่าง|ไม่ว่าง|ได้|ได้เลย|โอเค|ok|okay|รับทราบ|ทราบ|ขอบคุณ\S*|เช่นกัน|เหมือนกัน|ด้วย|เลย|ก่อน|แล้วกัน|ละกัน|อีกที|สวัสดี\S*|แผน\S*|ตาราง\S*|กำหนดการ\S*|โปรแกรม\S*|งาน|นัด|นัดหมาย|รายการ\S*|to ?do)(?:\s*(?:นะ|กัน|เลย|ด้วย|ครับผม|จ้า|มี|ดังนี้|ค่ะ|ครับ|:))*$/i;

/** เวลาในบรรทัด → { h, m, end ('12:00' ถ้าเป็นช่วง), raw } หรือ null (เลือกอันแรกที่เจอ) */
function whenTime_(line) {
  const found = [];
  let m;
  // 10:00 · 9.30 น. · 13.00 · 10:00-12:00 (จุด = ต้องมี น. หรือเป็นนาทีกลม ๆ ช่วงเวลาทำงาน กันราคา 58.50 / ยอด 12.30)
  const clock = /(\d{1,2})\s*([:.])\s*(\d{2})(\s*(?:น\.?|นาฬิกา))?/g;
  while ((m = clock.exec(line))) {
    const pre = line.charAt(m.index - 1);
    const before = line.slice(Math.max(0, m.index - 12), m.index);
    const post = line.slice(m.index + m[0].length);
    const h = Number(m[1]);
    const mi = Number(m[3]);
    if (/[\d.:\/]/.test(pre) || /^[\d%\/]/.test(post) || h > 23 || mi > 59 || WHEN_UNIT_AFTER.test(post)) continue;
    if (m[2] === '.' && !m[4] && (!(mi % 15 === 0 && h >= 6 && h <= 21) ||
      /(?:ราคา|ยอด|ขนาด|ไซส์|น้ำหนัก|อัตรา|fcr|ละ|ได้|เหลือ|รวม|เฉลี่ย)\s*$/i.test(before))) continue;
    let raw = m[0];
    let end = '';
    const r = /^\s*(?:-|–|ถึง)\s*(\d{1,2})\s*[:.]\s*(\d{2})(\s*(?:น\.?|นาฬิกา))?/.exec(post);
    if (r && Number(r[1]) <= 23 && Number(r[2]) <= 59) { raw += r[0]; end = pad2_(Number(r[1])) + ':' + r[2]; }
    found.push({ h: h, m: mi, end: end, index: m.index, raw: raw });
    break;
  }
  const rules = [
    // บ่าย 2 · บ่ายสอง · บ่ายโมงครึ่ง · บ่าย 3 โมง
    [new RegExp('บ่าย\\s*(?:' + WHEN_NUM + '\\s*(?:โมง)?|โมง)\\s*(ครึ่ง)?'), function (x) {
      const n = x[1] ? thNum_(x[1]) : 1;
      return n >= 1 && n <= 6 ? [n + 12, x[2] ? 30 : 0] : null;
    }],
    // 9 โมง · สิบโมงครึ่ง · 7 โมงเช้า · 5 โมงเย็น
    [new RegExp(WHEN_NUM + '\\s*โมง\\s*(เช้า|เย็น|ตรง)?\\s*(ครึ่ง)?'), function (x) {
      const n = thNum_(x[1]);
      if (!n || n > 12) return null;
      const h = x[2] === 'เช้า' ? (n <= 5 ? n + 6 : n) : x[2] === 'เย็น' ? (n < 12 ? n + 12 : n) : (n === 12 ? 12 : n <= 5 ? n + 12 : n);
      return [h, x[3] ? 30 : 0];
    }],
    [/เที่ยง(?!คืน)(?:วัน|ตรง)?\s*(ครึ่ง)?/, function (x) { return [12, x[1] ? 30 : 0]; }],
    // 2 ทุ่ม · ทุ่มนึง · ทุ่มครึ่ง
    [new RegExp('(?:' + WHEN_NUM + '\\s*ทุ่ม|ทุ่ม\\s*(นึง|หนึ่ง)?)\\s*(ครึ่ง)?'), function (x) {
      const n = x[1] ? thNum_(x[1]) : 1;
      return n >= 1 && n <= 5 ? [n + 18, x[3] ? 30 : 0] : null;
    }],
    [new RegExp('ตี\\s*' + WHEN_NUM + '\\s*(ครึ่ง)?'), function (x) {
      const n = thNum_(x[1]);
      return n >= 1 && n <= 5 ? [n, x[2] ? 30 : 0] : null;
    }],
    // 14 น. · 9-12 น.
    [/(\d{1,2})(?:\s*[-–]\s*(\d{1,2}))?\s*(?:น\.|นาฬิกา)/, function (x) {
      const h = Number(x[1]);
      const e = x[2] ? Number(x[2]) : null;
      return h <= 23 && (e === null || e <= 23) ? [h, 0, e === null ? '' : pad2_(e) + ':00'] : null;
    }],
  ];
  rules.forEach(function (r) {
    const x = r[0].exec(line);
    if (!x || /\d/.test(line.charAt(x.index - 1))) return;
    const hm = r[1](x);
    if (hm) found.push({ h: hm[0], m: hm[1], end: hm[2] || '', index: x.index, raw: x[0] });
  });
  if (!found.length) return null;
  return found.sort(function (a, b) { return a.index - b.index; })[0];
}

/**
 * วันในบรรทัด → [{ pr (ยิ่งน้อยยิ่งชัด), index, raw, keep, past, d/m/y | rel | dow+nextWeek | dayOnly | nextMonth | monthEnd }]
 * keep = ข้อความที่เหลือไว้ในเรื่อง (เช่น ช่วงวันที่ "ถึง 12 ธ.ค.")
 */
function whenDates_(line, now) {
  const today = startOfDay_(now);
  const found = [];
  const add = function (m, o) {
    const before = line.slice(Math.max(0, m.index - 10), m.index);
    const after = line.slice(m.index + o.raw.length, m.index + o.raw.length + 12);
    o.index = m.index;
    if (/เมื่อ\s*(?:วัน)?\s*(?:ที่)?\s*$/.test(before) || /^\s*(?:ที่แล้ว|ที่ผ่านมา)/.test(after)) o.past = true;
    found.push(o);
  };
  let m;
  // 5/12 · 5/12/69 · 8-12/12 (ไม่ใช่ 1/2 กก. · 24/7)
  const num = /(?:(?:วัน)?ที่\s*)?(?:(\d{1,2})\s*[-–]\s*)?(\d{1,2})\s*\/\s*(\d{1,2})(?:\s*\/\s*(\d{4}|\d{2}))?/g;
  while ((m = num.exec(line))) {
    const pre = line.charAt(m.index - 1);
    const post = line.slice(m.index + m[0].length);
    if (/[\d\/.\-–]/.test(pre) || /^[\d\/]/.test(post) || WHEN_UNIT_AFTER.test(post)) continue;
    const d = Number(m[1] || m[2]);
    const mo = Number(m[3]);
    if (d < 1 || d > 31 || mo < 1 || mo > 12 || Number(m[2]) > 31) continue;
    add(m, { pr: 1, d: d, m: mo, y: m[4] ? normYear_(m[4]) : null, raw: m[0], keep: m[1] ? 'ถึง ' + Number(m[2]) + '/' + mo : '' });
  }
  // 5 ธ.ค. · 5-6 ธันวาคม 69 · วันที่ 5 ธ.ค.
  const mon = new RegExp('(?:(?:วัน)?ที่\\s*)?(\\d{1,2})(?:\\s*[-–]\\s*(\\d{1,2}))?\\s*' + WHEN_MONTH + '(?:\\s*(\\d{4}|\\d{2})(?![\\d:.]))?', 'g');
  while ((m = mon.exec(line))) {
    if (/[\d.]/.test(line.charAt(m.index - 1))) continue;
    const mo = thaiMonth_(m[3]);
    const d = Number(m[1]);
    if (!mo || d < 1 || d > 31) continue;
    let y = m[4] ? normYear_(m[4]) : null;
    let raw = m[0];
    if (y && Math.abs(y - today.getFullYear()) > 2) { y = null; raw = raw.replace(/\s*\d+$/, ''); } // "5 ธ.ค. 10 โมง": 10 ไม่ใช่ปี
    add(m, { pr: 1, d: d, m: mo, y: y, raw: raw, keep: m[2] ? 'ถึง ' + Number(m[2]) + ' ' + TH_MONTHS_SHORT[mo - 1] : '' });
  }
  // วันที่ 5 (ไม่มีเดือน = เดือนนี้ ถ้าผ่านแล้ว = เดือนหน้า)
  const day = new RegExp('วันที่\\s*(\\d{1,2})(?![\\d/])(?!\\s*\\/)(?!\\s*(?:[-–]\\s*\\d{1,2}\\s*)?' + WHEN_MONTH + ')', 'g');
  while ((m = day.exec(line))) {
    const d = Number(m[1]);
    if (d >= 1 && d <= 31) add(m, { pr: 1, d: d, dayOnly: true, raw: m[0] });
  }
  // พรุ่งนี้ · มะรืน · วันนี้ · เย็นนี้ · อีก 3 วัน · เมื่อวาน (= เรื่องที่ผ่านมา)
  [[/มะรืน(?:นี้)?/g, 2], [/พรุ่งนี้/g, 1], [/วันนี้|(?:เช้า|บ่าย|เย็น|ค่ำ|คืน)นี้/g, 0]].forEach(function (r) {
    let x;
    while ((x = r[0].exec(line))) add(x, { pr: 2, rel: r[1], raw: x[0] });
  });
  const inDays = new RegExp('อีก\\s*' + WHEN_NUM + '\\s*วัน', 'g');
  while ((m = inDays.exec(line))) {
    const n = thNum_(m[1]);
    if (n) add(m, { pr: 2, rel: n, raw: m[0] });
  }
  const ago = /เมื่อวาน(?:นี้|ซืน)?|วานนี้|เมื่อวันก่อน|เมื่อ(?:เช้า|คืน|กี้|สักครู่|ตอนเช้า|ตอนบ่าย)/g;
  while ((m = ago.exec(line))) add(m, { pr: 2, rel: -1, raw: m[0], past: true });
  // วันศุกร์ · ศุกร์นี้ · ศุกร์หน้า · ศุกร์สัปดาห์หน้า (อาทิตย์ต้องมี "วัน" นำหน้า · จันทร์เพ็ญ = ชื่อคน · จันทร์-ศุกร์ = ช่วงวันทำงาน)
  const dow = /(วัน)?(จันทร์|อังคาร|พุธ|พฤหัสบดี|พฤหัส|ศุกร์|เสาร์|อาทิตย์)(\s*(?:นี้|หน้า|ที่จะถึง|ถัดไป|(?:สัปดาห์|อาทิตย์)หน้า|ที่แล้ว|ที่ผ่านมา|ก่อน))?/g;
  const dowName = /^\s*(?:[-–]|ถึง)\s*(?:วัน)?(?:จันทร์|อังคาร|พุธ|พฤหัส|ศุกร์|เสาร์|อาทิตย์)/;
  while ((m = dow.exec(line))) {
    if (m[2] === 'อาทิตย์' && !m[1]) continue;
    const pre = line.charAt(m.index - 1);
    const next = line.charAt(m.index + m[0].length);
    if (!m[1] && /[ก-๙]/.test(pre)) continue;
    if (!m[1] && !m[3] && next && /[ก-๙a-z]/i.test(next)) continue;
    if (dowName.test(line.slice(m.index + m[0].length)) || /(?:[-–]|ถึง)\s*$/.test(line.slice(Math.max(0, m.index - 4), m.index))) continue;
    const suf = (m[3] || '').trim();
    const o = { pr: 3, dow: WHEN_DOW.indexOf(m[2].replace('บดี', '')), nextWeek: /หน้า/.test(suf), raw: m[0] };
    add(m, o);
    if (/ที่แล้ว|ที่ผ่านมา|ก่อน/.test(suf)) o.past = true;
  }
  // สัปดาห์หน้า = จันทร์หน้า · เดือนหน้า = วันที่ 1 · สิ้นเดือน = วันสุดท้ายของเดือน
  let x = /(?:สัปดาห์|อาทิตย์)หน้า/.exec(line);
  if (x) add(x, { pr: 4, rel: dayDiff_(addDays_(startOfWeek_(today), 7), today), raw: x[0] });
  x = /(?:สิ้น|ปลาย)เดือน(นี้|หน้า)?/.exec(line);
  if (x) add(x, { pr: 4, monthEnd: x[1] === 'หน้า' ? 1 : 0, raw: x[0] });
  else if ((x = /(?:ต้น)?เดือนหน้า/.exec(line))) add(x, { pr: 4, nextMonth: true, raw: x[0] });
  return found;
}

/** วันจริงของวันที่เจอ */
function whenResolve_(c, now) {
  const today = startOfDay_(now);
  if (c.rel !== undefined) return addDays_(today, c.rel);
  if (c.dow !== undefined) {
    if (c.nextWeek) return addDays_(startOfWeek_(today), 7 + (c.dow + 6) % 7);
    return addDays_(today, (c.dow - today.getDay() + 7) % 7);
  }
  if (c.nextMonth) return new Date(today.getFullYear(), today.getMonth() + 1, 1);
  if (c.monthEnd !== undefined) return new Date(today.getFullYear(), today.getMonth() + 1 + c.monthEnd, 0);
  if (c.dayOnly) {
    let d = new Date(today.getFullYear(), today.getMonth(), c.d);
    if (d < today) d = new Date(today.getFullYear(), today.getMonth() + 1, c.d);
    return d.getDate() === c.d ? d : null;
  }
  const y = c.y || today.getFullYear();
  let d = new Date(y, c.m - 1, c.d);
  if (d.getMonth() !== c.m - 1) return null; // 31/11
  // ไม่ใส่ปี: ผ่านมาไม่เกิน 2 เดือน = เรื่องที่ผ่านมา · ไกลกว่านั้น = ปีหน้า (ธ.ค. พิมพ์ 5/1)
  if (!c.y && d < today && dayDiff_(today, d) > 60) d = new Date(y + 1, c.m - 1, c.d);
  return d;
}

/** เรื่องของนัด: ตัดวัน/เวลา คำเชื่อม หัวข้อย่อย คำลงท้าย ออก · cuts = [{ raw, keep }] */
function apptTitle_(line, cuts) {
  let t = ' ' + line + ' ';
  cuts.slice().sort(function (a, b) { return b.raw.length - a.raw.length; }).forEach(function (c) {
    if (c.raw) t = t.split(c.raw).join(' ' + (c.keep || '') + ' ');
  });
  t = t.replace(/(^|\s)(?:ตอน|เวลา|ช่วง|วันที่|นัดวันที่|ณ|ตั้งแต่)(?=\s|$)/g, ' ')
    .replace(/^\s*(?:[-•*·▪]+|\d{1,2}[.)])\s*/, '')
    .replace(/^\s*(?:ช่วย)?(?:จด|บันทึก|โน้ต|โน๊ต|เตือน)(?:นัด)?(?:ไว้)?(?:ด้วย)?(?:นะ)?(?:หน่อย)?(?=\s|$)/, '')
    .replace(/^\s*(?:นัดหมาย|เพิ่มนัด|นัด\s*\+|\+\s*นัด|งาน\s*\+|\+\s*งาน)\s*[:：]?(?=\s|$)/, '')
    .replace(/\s+(?:ไปเป็น|เป็น|ไป)\s*$/, '')
    .replace(/\s+/g, ' ').trim()
    .replace(/^[,.:;\-–—]+|[,.:;\-–—]+$/g, '').trim()
    .replace(/(?:\s*(?:นะคะ|นะครับ|นะค่ะ|ค่ะ|คะ|ครับ|คับ|ค้าบ|จ้า|จ้ะ|จ๊ะ)|\s+(?:นะ|น้า))+$/, '').replace(/([^\sช])นะ$/, '$1').trim()
    .replace(/[,.:;\-–—]+$/, '').trim();
  if (TRIVIAL_TITLE_RE.test(t)) return '';
  return t.replace(/[\s.,:;\-–—]/g, '').length >= 2 ? truncate_(t, 150) : '';
}

/** บรรทัดเดียว → { date, time ('10:00' / '10:00–12:00'), title, past } */
function whenLine_(line, now) {
  const dates = whenDates_(line, now);
  const time = whenTime_(line);
  const live = dates.filter(function (c) { return !c.past; });
  const best = live.slice().sort(function (a, b) { return a.pr - b.pr || a.index - b.index; })[0] || null;
  const date = best ? whenResolve_(best, now) : null;
  // ตัดออกจากเรื่อง: วันที่ใช้ + คำบอกวันอื่นที่หมายถึงวันเดียวกัน (วันศุกร์ที่ 4 ธ.ค.) + เวลา
  const cuts = live.filter(function (c) { return c === best || (date && sameDay_(whenResolve_(c, now), date)); })
    .map(function (c) { return { raw: c.raw, keep: c.keep }; });
  if (time) cuts.push({ raw: time.raw });
  return {
    date: date,
    time: time ? pad2_(time.h) + ':' + pad2_(time.m) + (time.end ? '–' + time.end : '') : '',
    past: !best && dates.length > 0,
    title: apptTitle_(line, cuts),
  };
}

/**
 * ข้อความ → นัดที่ต้องเตือน [{ date, time, title }]
 *  - บรรทัดที่มีแค่วัน (เช่น "พรุ่งนี้") = หัวข้อ → บรรทัดต่อไปเป็นรายการของวันนั้น
 *  - บรรทัดที่ไม่มีวัน/เวลาต่อจากรายการ = รายละเอียดของรายการนั้น · มีแค่เวลา = รายการใหม่วันเดียวกัน
 *  - นับเฉพาะวันข้างหน้า (วันนี้ต้องมีเวลาหลังจากนี้) · คำถาม/เรื่องที่ผ่านมาไม่นับ
 */
function findAppointments_(text, now, opt) {
  const o = opt || {};
  const today = startOfDay_(now);
  const lines = String(text || '').replace(/[๐-๙]/g, function (c) { return String(c.charCodeAt(0) - 0x0E50); })
    .split(/\r?\n/).map(function (l) { return l.replace(/\s+/g, ' ').trim(); }).filter(Boolean);
  const items = [];
  const loose = []; // บรรทัดที่ไม่มีวันและยังไม่ได้ต่อกับนัดไหน
  const orphans = []; // หัวข้อวันที่ไม่มีรายการตาม
  let header = null;
  let last = null;
  const closeHeader = function () { if (header && !header.used) orphans.push(header); header = null; };
  lines.forEach(function (line) {
    if (items.length >= APPT_MAX_ITEMS) return;
    if (WHEN_QUESTION.test(line)) { last = null; return; }
    const w = whenLine_(line, now);
    if (w.past) { header = null; last = null; return; }
    if (w.date) {
      closeHeader();
      if (!w.title) { header = { date: w.date, time: w.time }; last = null; return; }
      last = { date: w.date, time: w.time, title: w.title, dated: true };
      items.push(last);
    } else if (w.time && w.title) {
      // มีแค่เวลา: วันเดียวกับหัวข้อ/รายการก่อนหน้า (ไม่มี = วันนี้)
      const base = header || last;
      if (header) header.used = true;
      last = { date: base ? base.date : today, time: w.time, title: w.title, dated: !!base };
      items.push(last);
    } else if (w.title && header) {
      header.used = true;
      last = { date: header.date, time: header.time, title: w.title, dated: true };
      items.push(last);
    } else if (w.title && last && last.title.length < 120) {
      last.title = truncate_(last.title + ' · ' + w.title, 150);
    } else if (w.title) {
      loose.push(w.title);
    }
  });
  closeHeader();
  // บันทึกเข้าพบ: "สนใจอาหารปลา ⏎ นัดสัปดาห์หน้า" = นัดกับลูกค้ารายนั้น (เรื่อง = รายละเอียดที่เหลือ)
  if (o.prefix && !items.length && orphans.length) {
    const ob = orphans[orphans.length - 1];
    items.push({ date: ob.date, time: ob.time, title: truncate_(loose.join(' · '), 120) || 'นัด', dated: true });
  }
  return items.filter(function (it) {
    if (o.needDate && !it.dated) return false; // บันทึกเยี่ยม: เวลาเฉย ๆ มักเป็นเวลาที่ไปพบ ไม่ใช่นัด
    const diff = dayDiff_(it.date, today);
    if (diff < 0 || diff > APPT_MAX_DAYS) return false;
    if (diff > 0) return true;
    if (!it.time) return false;
    const p = it.time.slice(0, 5).split(':');
    return new Date(today.getFullYear(), today.getMonth(), today.getDate(), Number(p[0]), Number(p[1])) > now;
  }).map(function (it) {
    return { date: it.date, time: it.time, title: o.prefix ? truncate_(o.prefix + ': ' + it.title, 150) : it.title };
  });
}

// ---------------------------------------------------------------- แท็บนัดหมาย

function readAppts_() {
  const sh = noteBook_().getSheetByName(APPT_SHEET);
  if (!sh) return [];
  return rows_(sh).map(function (r) {
    const v = r.v;
    const date = toDate_(v[1]);
    const t = v[2] && typeof v[2].getTime === 'function' ? fmtTime_(v[2]) : String(v[2] || '').replace(/\s*น\.?\s*$/, '').trim();
    return {
      row: r.row, id: Number(v[0]), date: date ? startOfDay_(date) : null, time: t, title: sheetTextBack_(v[3]),
      group: String(v[4] || ''), by: String(v[5] || ''), status: String(v[6] || APPT_OPEN), reminded: String(v[7] || ''),
      at: toDate_(v[8]), full: sheetTextBack_(v[9]), groupId: String(v[10] || ''), userId: String(v[11] || ''),
    };
  }).filter(function (a) { return a.id && a.date; });
}

/** บันทึกนัด (ล็อกกันเลขซ้ำ) → คืนรายการพร้อม id */
function saveAppointments_(items, o) {
  if (!items.length) return [];
  return withLock_(function () {
    const sh = noteSheet_(APPT_SHEET, APPT_HEADERS);
    let id = nextId_(sh);
    return items.map(function (it) {
      const a = { id: id++, date: it.date, time: it.time, title: it.title, group: o.groupName, by: o.by, groupId: o.groupId };
      sh.appendRow([a.id, it.date, it.time ? it.time + ' น.' : '', sheetText_(it.title), o.groupName, o.by, APPT_OPEN, '', o.now,
        sheetText_(truncate_(o.full || '', 1000)), o.groupId, o.userId || '']);
      forwardAppt_(a, o);
      return a;
    });
  });
}

/**
 * ส่งนัดใหม่ไปที่อีเมล APPT_EMAIL (ถ้าตั้งไว้) — Power Automate รับอีเมลหัวข้อ NKS-APPT แล้วเพิ่มแถวในไฟล์กำหนดการบน OneDrive
 * เนื้อหาอีเมลเป็น JSON 1 บรรทัด: id, date, time, title, group, by, status, recorded
 */
function forwardAppt_(a, o) {
  const to = prop_('APPT_EMAIL', '');
  if (!to) return false;
  const d = a.date;
  const rec = {
    id: a.id,
    date: pad2_(d.getDate()) + '/' + pad2_(d.getMonth() + 1) + '/' + d.getFullYear(),
    time: a.time || '',
    title: a.title,
    group: a.group || '',
    by: a.by || '',
    status: APPT_OPEN,
    recorded: pad2_(o.now.getDate()) + '/' + pad2_(o.now.getMonth() + 1) + '/' + o.now.getFullYear() + ' ' + fmtTime_(o.now),
  };
  try {
    MailApp.sendEmail(to, 'NKS-APPT #' + a.id + ' ' + rec.date, JSON.stringify(rec));
    return true;
  } catch (e) {
    console.error('ส่งนัดไปอีเมลไม่สำเร็จ: ' + (e && e.message || e));
    return false;
  }
}

function apptSet_(row, col, value) {
  noteBook_().getSheetByName(APPT_SHEET).getRange(row, col).setValue(value);
}

function markApptsReminded_(appts, iso) {
  if (!appts.length) return;
  withLock_(function () { appts.forEach(function (a) { apptSet_(a.row, 8, iso); }); });
}

/** นัดที่กลุ่มนี้เห็น: ของกลุ่มนี้ + ประกาศ (ห้องสั่งการ = ทุกกลุ่ม) */
function apptsForChat_(list, chatId, all) {
  return list.filter(function (a) { return a.status !== APPT_CANCEL && (all || a.groupId === chatId || a.groupId === APPT_ALL); });
}

function sameDay_(a, b) {
  return !!a && !!b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

/**
 * ข้อความทั่วไป/บันทึกเยี่ยม/ประกาศ: มีวัน/เวลาข้างหน้า → จดนัด
 * o = { chatId ('*' = ทุกกลุ่ม), source, now, prefix, needDate, full } · คืนรายการนัดที่จด (ว่าง = ไม่มีนัด)
 */
function noteAppointments_(text, o) {
  if (!noteOn_('NOTE_APPT')) return [];
  const items = findAppointments_(text, o.now, { prefix: o.prefix, needDate: o.needDate });
  if (!items.length) return [];
  const source = o.source || {};
  return saveAppointments_(items, {
    now: o.now, groupId: o.chatId, groupName: o.chatId === APPT_ALL ? 'ทุกกลุ่ม (ประกาศ)' : groupLabel_(o.chatId),
    by: lineDisplayName_(source), userId: source.userId || '', full: o.full || text,
  });
}

/** "ศ. 4 ธ.ค. 10:00" */
function apptWhen_(a) {
  return fmtDate_(a.date) + (a.time ? ' ' + a.time : '');
}

function apptIds_(list) {
  return (list || []).map(function (a) { return a.id; });
}

/**
 * บรรทัดตอบรับหลังจดนัด — ว่าง = ไม่ต้องตอบ
 * ปกติตอบเฉพาะนัดวันข้างหน้า (ที่จะได้เตือนตอนเช้า) · o.today = รวมนัดวันนี้ด้วย · o.all = ประกาศ (เตือนทุกกลุ่ม)
 */
function apptAckLines_(saved, now, o) {
  const opt = o || {};
  const today = startOfDay_(now);
  const list = saved.filter(function (a) { return opt.today || dayDiff_(a.date, today) > 0; });
  if (!list.length) return [];
  const ahead = list.some(function (a) { return dayDiff_(a.date, today) > 0; });
  return ['📌 จดนัดไว้แล้วค่ะ' + (ahead ? ' · เตือนเช้าวันนัด' + (opt.all ? 'ทุกกลุ่ม' : 'ในกลุ่มนี้') : '')]
    .concat(list.slice(0, 8).map(function (a) {
      const d = dayDiff_(a.date, today);
      return '#' + a.id + ' ' + (d === 0 ? 'วันนี้ ' : d === 1 ? 'พรุ่งนี้ ' : '') + apptWhen_(a) + (a.time ? ' น.' : '') + ' · ' + truncate_(a.title, 60);
    }))
    .concat(list.length > 8 ? ['…และอีก ' + (list.length - 8) + ' นัด (ดู: นัดหมาย)'] : [])
    .concat(['ไม่ใช่นัด พิมพ์: ยกเลิกนัด ' + apptIds_(list.slice(0, 5)).join(' ')]);
}

/**
 * แชท (ไม่ใช่คำสั่ง): มีวัน/เวลาข้างหน้า → จดนัด
 *  - แชทในกลุ่ม: ตอบรับเฉพาะนัดวันข้างหน้า ไม่เกิน 1 ครั้ง/2 นาที/กลุ่ม (กันรก · NOTE_ACK = off ไม่ตอบ)
 *  - ถึงบอท (แท็ก/ห้องสั่งการ, o.toBot): ตอบทุกครั้ง · ขอให้บอททำอะไร (สรุปยอด…) ไม่จด → ให้ AI ตอบ
 * o = { source, now, replyToken, toBot, note } · คืน true = จดนัดแล้ว/ตอบแล้ว (ไม่ต้องถาม AI)
 */
function noteChat_(text, o) {
  if (o.toBot && !NOTE_ASK_RE.test(text) && BOT_REQUEST_RE.test(text)) return false;
  const id = chatId_(o.source);
  if (!noteGroupOn_(id)) {
    // กลุ่มที่ไม่ได้เปิดบันทึก: ไม่จด · แท็กบอทขอให้จดนัด → บอกว่ายังไม่เปิด
    if (!o.toBot || !noteOn_('NOTE_APPT') || !(NOTE_ASK_RE.test(text) && findAppointments_(text, o.now).length)) return false;
    lineReply_(o.replyToken, NOTE_OFF_TEXT);
    return true;
  }
  const saved = noteAppointments_(text, { chatId: id, source: o.source, now: o.now });
  if (!saved.length) {
    // ขอให้จดแต่ไม่มีวัน/เวลา → ข้อความอยู่ในบันทึกทีมแล้ว บอกวิธีให้เตือน
    if (o.toBot && noteOn_('NOTE_LOG') && /^(?:ช่วย)?(?:จด|บันทึก|โน้ต|โน๊ต)|(?:จด|บันทึก|โน้ต|โน๊ต)ไว้/.test(text)) {
      if (o.note) o.note.kind = 'บันทึก';
      lineReply_(o.replyToken, withQuickReply_('📒 จดไว้ในบันทึกทีมแล้วค่ะ\nอยากให้เตือน ใส่วัน/เวลาด้วยนะคะ เช่น พรุ่งนี้ 10 โมง · ศุกร์นี้ · 15/12',
        ['บันทึกทีม', 'นัดหมาย']));
      return true;
    }
    return false;
  }
  if (o.note) { o.note.kind = 'นัดหมาย'; o.note.appts = apptIds_(saved); }
  const lines = apptAckLines_(saved, o.now, { today: o.toBot });
  if (!lines.length || (!o.toBot && !noteOn_('NOTE_ACK'))) return true;
  if (!o.toBot) {
    const cache = CacheService.getScriptCache();
    if (cache.get('apptack_' + id)) return true;
    cache.put('apptack_' + id, '1', 120);
  }
  const acked = saved.filter(function (a) { return o.toBot || dayDiff_(a.date, startOfDay_(o.now)) > 0; });
  lineReply_(o.replyToken, withQuickReply_(lines.join('\n'), acked.length === 1 ? ['นัดหมาย', 'ยกเลิกนัด ' + acked[0].id] : ['นัดหมาย']));
  return true;
}

// ---------------------------------------------------------------- การ์ดนัดหมาย

function apptDayLabel_(d, now) {
  const diff = dayDiff_(d, now);
  return diff === 0 ? 'วันนี้' : diff === 1 ? 'พรุ่งนี้' : diff > 1 ? 'อีก ' + diff + ' วัน' : 'ผ่านมาแล้ว ' + (-diff) + ' วัน';
}

/** รายการนัดแยกตามวัน · แถว = เวลา | เรื่อง (+ผู้บันทึก/กลุ่ม) | #เลข */
function apptBody_(list, now, showGroup) {
  const byDay = {};
  list.forEach(function (a) { (byDay[isoDay_(a.date)] = byDay[isoDay_(a.date)] || []).push(a); });
  const body = [];
  Object.keys(byDay).sort().forEach(function (k) {
    const items = byDay[k].sort(function (x, y) { return (x.time || '99') < (y.time || '99') ? -1 : (x.time || '99') > (y.time || '99') ? 1 : x.id - y.id; });
    body.push(fxSection_('📆 ' + fmtDate_(items[0].date) + ' · ' + apptDayLabel_(items[0].date, now)));
    items.forEach(function (a) {
      const who = [a.by, showGroup && a.group ? '👥 ' + truncate_(a.group, 20) : ''].filter(Boolean).join(' · ');
      body.push(fxBox_('horizontal', [
        fxText_(a.time || 'ทั้งวัน', { size: 'sm', color: a.time ? FX.text : FX.muted, flex: 2, weight: a.time ? 'bold' : undefined }),
        fxBox_('vertical', [
          fxText_(a.title, { size: 'sm', color: FX.text, wrap: true }),
          who ? fxText_('👤 ' + who, { size: 'xxs', color: FX.muted, wrap: true }) : null,
        ], { flex: 7 }),
        fxText_('#' + a.id, { size: 'xs', color: FX.muted, flex: 1, align: 'end' }),
      ], { margin: 'md', spacing: 'sm' }));
    });
  });
  return body;
}

/** การ์ดเตือนนัดตอนเช้า: วันนี้ + พรุ่งนี้ ของกลุ่มนั้น */
function apptMorningMessage_(list, now, showGroup) {
  const today = startOfDay_(now);
  const todays = list.filter(function (a) { return sameDay_(a.date, today); });
  const body = todays.length ? [] : [fxText_('วันนี้ไม่มีนัดค่ะ', { size: 'sm', color: FX.sub, margin: 'sm' })];
  apptBody_(list, now, showGroup).forEach(function (x) { body.push(x); });
  const n = todays.length;
  return fxMessage_('📅 นัดหมายวันนี้ ' + n + ' นัด' + (list.length > n ? ' · พรุ่งนี้ ' + (list.length - n) + ' นัด' : ''), fxBubble_({
    title: '📅 นัดหมายวันนี้' + (n ? ' · ' + n + ' นัด' : ''),
    lines: [fmtDateLong_(now) + ' · จดจากแชทของทีม'],
    body: body,
    footer: 'ดูทั้งหมด: นัดหมาย · ยกเลิก: ยกเลิกนัด <เลข>\nจดนัดเพิ่ม: พิมพ์ในกลุ่มได้เลย เช่น พรุ่งนี้ 10 โมง เข้าพบฟาร์ม',
  }));
}

/**
 * ข้อความเช้า: เตรียมนัดของแต่ละกลุ่ม (วันนี้ + พรุ่งนี้) ไปรวมกับข้อความเช้า (ส่งครั้งเดียว ไม่เสียโควตาเพิ่ม)
 * forGroup(id) → ข้อความ หรือ null · markSent(กลุ่มที่ส่งสำเร็จ) → จดว่าเตือนนัดวันนี้แล้ว
 */
function apptMorningPlan_(now) {
  const today = startOfDay_(now);
  const tomorrow = addDays_(today, 1);
  let list = [];
  if (noteOn_('NOTE_APPT')) {
    try {
      list = readAppts_().filter(function (a) { return a.status !== APPT_CANCEL && (sameDay_(a.date, today) || sameDay_(a.date, tomorrow)); });
    } catch (e) { console.error('อ่านนัดหมาย: ' + (e && e.message || e)); }
  }
  const used = {};
  return {
    any: list.length > 0,
    forGroup: function (id) {
      const mine = apptsForChat_(list, id, false);
      if (!mine.length) return null;
      used[id] = mine;
      return apptMorningMessage_(mine, now, false);
    },
    markSent: function (ids) {
      const done = {};
      ids.forEach(function (id) {
        (used[id] || []).forEach(function (a) { if (sameDay_(a.date, today)) done[a.row] = a; });
      });
      markApptsReminded_(Object.keys(done).map(function (k) { return done[k]; }), isoDay_(now));
    },
  };
}

/**
 * tick: เตือนนัดวันนี้ที่ข้อความเช้ายังไม่ได้เตือน (วันอาทิตย์ · กลุ่มที่ปิดข้อความเช้า · ห้องสั่งการ · ข้อความเช้าส่งไม่สำเร็จ)
 * วันละครั้งหลังเวลาข้อความเช้า (ภายใน 3 ชม.) · ส่งแยกเฉพาะกลุ่มที่มีนัด · ประกาศ (ทุกกลุ่ม) ส่งเฉพาะกลุ่มหลัก
 */
function runApptReminder_(now) {
  if (!noteOn_('NOTE_APPT')) return false;
  const clock = parseClock_(prop_('MORNING_TIME', '07:30')) || { h: 7, m: 30 };
  const at = new Date(now.getFullYear(), now.getMonth(), now.getDate(), clock.h, clock.m);
  if (now < at || now - at > 3 * 3600000) return false;
  const iso = isoDay_(now);
  if (prop_('LAST_APPT_REMIND', '') === iso) return false;
  setProp_('LAST_APPT_REMIND', iso);
  const today = startOfDay_(now);
  const all = readAppts_().filter(function (a) { return a.status !== APPT_CANCEL; });
  const due = all.filter(function (a) { return sameDay_(a.date, today) && a.reminded !== iso; });
  if (!due.length) return false;
  const main = prop_('GROUP_ID', '');
  const byGroup = {};
  due.forEach(function (a) {
    const g = a.groupId === APPT_ALL ? main : a.groupId;
    if (g) (byGroup[g] = byGroup[g] || []).push(a);
  });
  const sent = [];
  Object.keys(byGroup).forEach(function (g) {
    if (!isAllowedChat_(g)) return;
    const tomorrow = all.filter(function (a) {
      return sameDay_(a.date, addDays_(today, 1)) && (a.groupId === g || (a.groupId === APPT_ALL && g === main));
    });
    const res = linePush_(g, [apptMorningMessage_(byGroup[g].concat(tomorrow), now, isControlRoom_({ groupId: g }))]);
    if (res && res.code < 300) byGroup[g].forEach(function (a) { sent.push(a); });
  });
  markApptsReminded_(sent, iso);
  return sent.length > 0;
}

// ---------------------------------------------------------------- คำสั่ง: นัดหมาย / ยกเลิกนัด / เลื่อนนัด

/** "นัดหมาย [วันนี้ | พรุ่งนี้ | 5/12 | สัปดาห์นี้ | สัปดาห์หน้า | ทั้งหมด | ย้อนหลัง]" · null = ไม่ใช่คำดูนัด (ให้จดเป็นนัดแทน) */
function apptsCommand_(argText, ctx) {
  const now = ctx.now;
  const today = startOfDay_(now);
  const q = String(argText || '').trim();
  const all = isControlRoom_(ctx.source);
  let from = today;
  let to = addDays_(today, APPT_MAX_DAYS);
  let label = 'ล่วงหน้า';
  let max = 25;
  let past = false;
  if (q === 'วันนี้') { to = today; label = 'วันนี้'; }
  else if (q === 'พรุ่งนี้') { from = to = addDays_(today, 1); label = 'พรุ่งนี้'; }
  else if (q === 'สัปดาห์นี้' || q === 'อาทิตย์นี้') { to = addDays_(startOfWeek_(today), 6); label = 'สัปดาห์นี้'; }
  else if (q === 'สัปดาห์หน้า' || q === 'อาทิตย์หน้า') {
    from = addDays_(startOfWeek_(today), 7); to = addDays_(from, 6); label = 'สัปดาห์หน้า';
  } else if (q === 'ทั้งหมด') { max = 40; label = 'ทั้งหมด'; }
  else if (q === 'ย้อนหลัง' || q === 'ที่ผ่านมา') { from = addDays_(today, -30); to = addDays_(today, -1); past = true; label = '30 วันที่ผ่านมา'; }
  else if (q) {
    const w = whenDates_(q, now).filter(function (c) { return !c.past; })[0];
    const d = w && w.raw.replace(/\s+/g, '') === q.replace(/\s+/g, '') ? whenResolve_(w, now) : null;
    if (!d) return null;
    from = to = d;
    label = fmtDate_(d);
  }
  const list = apptsForChat_(readAppts_(), chatId_(ctx.source), all).filter(function (a) {
    return dayDiff_(a.date, from) >= 0 && dayDiff_(a.date, to) <= 0;
  }).sort(function (a, b) { return past ? b.date - a.date : a.date - b.date || (a.time || '99').localeCompare(b.time || '99'); });
  const where = all ? 'ทุกกลุ่ม' : 'กลุ่มนี้';
  if (!list.length) {
    return withQuickReply_('📅 ไม่มีนัด' + (label === 'ล่วงหน้า' ? 'ล่วงหน้า' : label === 'ทั้งหมด' ? '' : label) + 'ของ' + where + 'ค่ะ\n' +
      'จดนัด: พิมพ์ในกลุ่มได้เลย เช่น\nพรุ่งนี้ 10 โมง เข้าพบฟาร์มสมมติ\nศุกร์นี้ บ่าย 2 ประชุมทีม\n15/12 ส่งแผนเดือนหน้า\n' +
      '(น้องขุนศึกจดเองแล้วเตือนเช้าวันนัด)', ['นัดหมาย ย้อนหลัง', 'บันทึกทีม']);
  }
  const shown = list.slice(0, max);
  return fxMessage_('📅 นัดหมาย' + label + ' ' + list.length + ' นัด', fxBubble_({
    title: '📅 นัดหมาย · ' + label,
    lines: [where + ' · ' + list.length + ' นัด' + (list.length > shown.length ? ' (แสดง ' + shown.length + ')' : '') + ' · จดอัตโนมัติจากแชท'],
    body: apptBody_(shown, now, all),
    footer: (past ? '' : 'ยกเลิก: ยกเลิกนัด ' + shown[0].id + ' · เลื่อน: เลื่อนนัด ' + shown[0].id + ' ' + dmOf_(addDays_(shown[0].date, 1)) + ' บ่าย 2\n') +
      'วันอื่น: นัดหมาย พรุ่งนี้ · นัดหมาย สัปดาห์หน้า · นัดหมาย ย้อนหลัง',
  }));
}

/** "4/12" — ใช้เป็นตัวอย่างคำสั่งที่พิมพ์ตามได้ */
function dmOf_(d) { return d.getDate() + '/' + (d.getMonth() + 1); }

/** หานัดตามเลขที่กลุ่มนี้แก้ได้ */
function findApptFor_(id, ctx) {
  const a = readAppts_().filter(function (x) { return x.id === id; })[0];
  if (!a) return { error: 'ไม่พบนัด #' + id + ' ค่ะ (ดูเลข: นัดหมาย)' };
  if (!isControlRoom_(ctx.source) && a.groupId !== chatId_(ctx.source) && a.groupId !== APPT_ALL) return { error: 'ไม่พบนัด #' + id + ' ในกลุ่มนี้ค่ะ' };
  if (a.groupId === APPT_ALL && !isControlRoom_(ctx.source)) return { error: 'นัด #' + id + ' เป็นประกาศจากห้องสั่งการ — แก้ได้ที่ห้องสั่งการค่ะ' };
  return { a: a };
}

/** "ยกเลิกนัด 12 13" */
function cancelApptCommand_(args, ctx) {
  const out = [];
  args.map(function (x) { return Number(String(x).replace('#', '')); }).forEach(function (id) {
    const f = findApptFor_(id, ctx);
    if (f.error) { out.push('⚠️ ' + f.error); return; }
    if (f.a.status === APPT_CANCEL) { out.push('ℹ️ นัด #' + id + ' ยกเลิกไปแล้วค่ะ'); return; }
    withLock_(function () { apptSet_(f.a.row, 7, APPT_CANCEL); });
    out.push('🗑️ ยกเลิกนัด #' + id + ' แล้วค่ะ · ' + apptWhen_(f.a) + ' ' + truncate_(f.a.title, 60));
  });
  return out.join('\n');
}

/** "เลื่อนนัด 12 10/12 บ่าย 2" · "เลื่อนนัด 12 15:00" (วันเดิม เปลี่ยนเวลา) */
function moveApptCommand_(args, ctx) {
  const id = Number(String(args[0]).replace('#', ''));
  const f = findApptFor_(id, ctx);
  if (f.error) return f.error;
  if (f.a.status === APPT_CANCEL) return 'นัด #' + id + ' ยกเลิกไปแล้วค่ะ';
  const rest = args.slice(1).join(' ');
  const w = whenLine_(rest, ctx.now);
  if (!w.date && !w.time) return 'บอกวัน/เวลาใหม่ด้วยค่ะ เช่น\nเลื่อนนัด ' + id + ' 10/12 บ่าย 2\nเลื่อนนัด ' + id + ' พรุ่งนี้ 10 โมง';
  const date = w.date || f.a.date;
  const time = w.time || (w.date ? '' : f.a.time);
  const today = startOfDay_(ctx.now);
  if (dayDiff_(date, today) < 0) return 'วันใหม่ผ่านไปแล้วค่ะ (' + fmtDate_(date) + ')';
  withLock_(function () {
    apptSet_(f.a.row, 2, date);
    apptSet_(f.a.row, 3, time ? time + ' น.' : '');
    apptSet_(f.a.row, 8, '');
  });
  const moved = Object.assign({}, f.a, { date: date, time: time });
  return '🔁 เลื่อนนัด #' + id + ' แล้วค่ะ\n' + apptWhen_(f.a) + ' → ' + apptWhen_(moved) + '\n' + truncate_(f.a.title, 80) +
    (dayDiff_(date, today) > 0 ? '\n⏰ เตือนเช้าวันนัด' : '');
}

// ---------------------------------------------------------------- คำสั่ง: บันทึกทีม

const NOTE_ICON = { 'นัดหมาย': '📌 ', 'บันทึก': '📝 ', 'เยี่ยม': '🤝 ', 'ติดตาม': '📞 ', 'ราคา': '🐟 ', 'ไฟล์': '📎 ', 'รูป': '🖼️ ', 'ตำแหน่ง': '📍 ', 'ประกาศ': '📣 ', 'ถามบอท': '🤖 ' };

/** "บันทึกทีม" = วันนี้ · "บันทึกทีม เมื่อวาน / 3/12" = วันนั้น · "บันทึกทีม <คำ>" = ค้นข้อความ/ชื่อคน */
function notesCommand_(argText, ctx, opt) {
  const o = opt || {};
  const now = ctx.now;
  const q = String(argText || '').trim();
  const all = isControlRoom_(ctx.source);
  const chat = chatId_(ctx.source);
  // ดูบันทึก (ไม่ใส่วัน) = 7 วันล่าสุด + ลิงก์ไฟล์บันทึก
  const recent = !q && o.recent ? addDays_(startOfDay_(now), -(o.recent - 1)) : null;
  const day = recent ? null : !q ? startOfDay_(now) : parsePastDate_(q, now);
  const cmdName = o.links ? 'ดูบันทึก' : 'บันทึกทีม';
  const linkBody = o.links ? [fxSep_('lg'), fxSection_('📂 ลิงก์ไฟล์บันทึก')].concat(linkButtons_(sectionLinks_(NOTE_LINK_KEYS, true))) : [];
  // "บันทึกทีม พรุ่งนี้ประชุม 9 โมง" = จดนัด ไม่ใช่ค้น (คืน null → Main จดเป็นนัด)
  if (q && !day && findAppointments_(q, now).length) return null;
  if (!all && !noteGroupOn_(chat)) return withQuickReply_('📒 ' + NOTE_OFF_TEXT, ['นัดหมาย', 'ดูการเข้าพบ']);
  const mine = function (r) { return (all || r.groupId === chat) && r.kind !== 'คำสั่ง'; };
  const rows = [];
  let total = 0;
  if (recent) {
    scanNotes_(function (r) {
      if (r.at < recent) return false;
      if (mine(r)) { total++; if (rows.length < 25) rows.push(r); }
      return true;
    });
  } else if (day) {
    const end = addDays_(day, 1);
    scanNotes_(function (r) {
      if (r.at >= end) return true;
      if (r.at < day) return false;
      if (mine(r)) { total++; if (rows.length < 25) rows.push(r); }
      return true;
    });
  } else {
    const key = q.toLowerCase();
    scanNotes_(function (r) {
      if (!mine(r) || (r.text.toLowerCase().indexOf(key) < 0 && r.by.toLowerCase().indexOf(key) < 0)) return true;
      rows.push(r);
      return rows.length < 20;
    });
    total = rows.length;
  }
  const where = all ? 'ทุกกลุ่ม' : 'กลุ่มนี้';
  const what = recent ? o.recent + ' วันล่าสุด' : day ? (q ? fmtDateLong_(day) : 'วันนี้') : 'ค้น "' + truncate_(q, 30) + '"';
  if (!rows.length && o.links) {
    return fxMessage_('📒 ดูบันทึก · ' + what, fxBubble_({
      title: '📒 ดูบันทึก · ' + what,
      lines: [where + ' · ยังไม่มีการเข้าพบ/นัดที่จดไว้'],
      body: [fxNote_('ยังไม่มีบันทึก' + (recent ? ' ' + o.recent + ' วันล่าสุด' : '') + 'ค่ะ · เล่าการเข้าพบลูกค้าในกลุ่มได้เลย น้องขุนศึกจดให้', FX.sub)].concat(linkBody),
      footer: 'วันอื่น: ดูบันทึก เมื่อวาน · ดูบันทึก 3/12 · ค้น: ดูบันทึก <คำ>',
    }));
  }
  if (!rows.length) {
    return withQuickReply_('📒 ' + (day ? 'ไม่มีข้อความ' + (q ? 'วันที่ ' + fmtDate_(day) : 'วันนี้') : 'ไม่พบข้อความที่มี "' + truncate_(q, 30) + '" ') +
      'ใน' + where + 'ค่ะ\nดูวันอื่น: บันทึกทีม เมื่อวาน · บันทึกทีม 3/12\nค้นคำ: บันทึกทีม <คำที่ต้องการ>', ['บันทึกทีม เมื่อวาน', 'นัดหมาย']);
  }
  const list = day && !recent ? rows.slice().reverse() : rows;
  const body = list.map(function (r) {
    const sub = [r.by, all && r.group ? '👥 ' + truncate_(r.group, 18) : ''].filter(Boolean).join(' · ');
    return fxBox_('horizontal', [
      fxText_(day && !recent ? fmtTime_(r.at) : r.at.getDate() + '/' + (r.at.getMonth() + 1) + '\n' + fmtTime_(r.at),
        { size: 'xs', color: FX.sub, flex: 2, wrap: true }),
      fxBox_('vertical', [
        fxText_((NOTE_ICON[r.kind] || '') + truncate_(r.text.replace(/\s*\n\s*/g, ' ⏎ '), 160), { size: 'sm', color: FX.text, wrap: true }),
        fxText_('👤 ' + sub, { size: 'xxs', color: FX.muted, wrap: true }),
      ], { flex: 8 }),
    ], { margin: 'md', spacing: 'sm' });
  });
  return fxMessage_('📒 ' + cmdName + ' · ' + what, fxBubble_({
    title: '📒 ' + cmdName + ' · ' + what,
    lines: [where + ' · ' + (day || recent ? total + ' ข้อความ' + (total > rows.length ? ' (แสดง ' + rows.length + ' ล่าสุด)' : '') : 'พบ ' + total + (total >= 20 ? '+ (ล่าสุด 20)' : '') + ' ข้อความ')],
    body: body.concat(linkBody),
    footer: 'จดเฉพาะการเข้าพบ/ติดตามลูกค้า + นัดหมาย ไว้ที่ชีท "บันทึกทีม"' + (noteLink_() && !o.links ? '\n📂 ' + noteLink_() : '') +
      '\nวันอื่น: ' + cmdName + ' เมื่อวาน · ' + cmdName + ' 3/12 · ค้น: ' + cmdName + ' <คำ>',
  }));
}

/** นัด 14 วันข้างหน้าของกลุ่มที่ถาม (ห้องสั่งการ = ทุกกลุ่ม) ให้ AI ตอบ เช่น "พรุ่งนี้มีนัดอะไร" */
function aiApptPayload_(now, source) {
  const today = startOfDay_(now);
  const all = isControlRoom_(source || {});
  return apptsForChat_(readAppts_(), source ? chatId_(source) : '', all || !source).filter(function (a) {
    const d = dayDiff_(a.date, today);
    return d >= 0 && d <= 14;
  }).sort(function (a, b) { return a.date - b.date; }).slice(0, 40).map(function (a) {
    return { id: a.id, date: fmtDateLong_(a.date), time: a.time || '', title: a.title, by: a.by, group: all ? a.group : undefined };
  });
}

/** แชท 3 วันล่าสุดของกลุ่มที่ถาม (ห้องสั่งการ = ทุกกลุ่ม) ไม่รวมคำสั่ง — ให้ AI ตอบเรื่องที่ทีมคุยกัน เช่น "เมื่อวานใครไปฟาร์มไหน" */
function aiNotesPayload_(now, source) {
  if (!noteOn_('NOTE_LOG')) return [];
  const all = !source || isControlRoom_(source);
  const chat = source ? chatId_(source) : '';
  const since = addDays_(startOfDay_(now), -2);
  const out = [];
  scanNotes_(function (r) {
    if (r.at < since) return false;
    if ((all || r.groupId === chat) && r.kind !== 'คำสั่ง' && r.kind !== 'ถามบอท') {
      out.push({ at: fmtDate_(r.at) + ' ' + fmtTime_(r.at), by: r.by, group: all ? r.group : undefined, text: truncate_(r.text.replace(/\s+/g, ' '), 160) });
    }
    return out.length < 120;
  }, 4000);
  return out.reverse();
}

// ---------- Groups.gs ----------
/**
 * กลุ่มที่น้องขุนศึกอยู่ + ข้อความเช้าส่งทุกกลุ่ม
 *  - LINE ไม่มี API ให้ดูว่าบอทอยู่กลุ่มไหนบ้าง → จำกลุ่มเองเมื่อถูกเชิญเข้า หรือมีคนพิมพ์ในกลุ่ม (ออกจากกลุ่ม = ลืม)
 *  - ข้อความเช้า: กลุ่มหลัก (GROUP_ID) + ทุกกลุ่มที่จำได้ ยกเว้นห้องสั่งการและกลุ่มที่พิมพ์ "ไม่รับข้อความเช้า"
 *  - LINE นับโควตาข้อความ push เข้ากลุ่มตามจำนวนสมาชิก → ถ้าโควตามีจำกัดและใกล้หมด
 *    จะเก็บโควตาไว้ให้กลุ่มหลักใช้ถึงสิ้นเดือนก่อน แล้วงดส่งกลุ่มอื่น (ดูได้ด้วยคำสั่ง "กลุ่ม" ในห้องสั่งการ)
 * Script Properties: KNOWN_GROUPS (บอทจัดการเอง) · MORNING_ALL_GROUPS = false → ส่งเฉพาะกลุ่มหลัก
 */

function knownGroups_() {
  try {
    const g = JSON.parse(prop_('KNOWN_GROUPS', '{}'));
    return g && typeof g === 'object' && !Array.isArray(g) ? g : {};
  } catch (e) {
    return {};
  }
}

function saveKnownGroups_(groups) {
  setProp_('KNOWN_GROUPS', JSON.stringify(groups));
}

/**
 * แก้รายการกลุ่มแบบปลอดภัย: ล็อก → อ่านค่าล่าสุด → แก้ → บันทึก
 * (หลายข้อความเข้ามาพร้อมกันจากหลายกลุ่ม ต้องไม่เขียนทับกันจนกลุ่มหายจากรายการ)
 */
function updateKnownGroups_(fn) {
  return withLock_(function () {
    const groups = knownGroups_();
    const r = fn(groups);
    saveKnownGroups_(groups);
    return r;
  });
}

/** จำกลุ่ม/ห้องแชทที่บอทอยู่ (เรียกทุก event — เขียนเฉพาะกลุ่มใหม่) */
function rememberGroup_(source) {
  if (!source || (source.type !== 'group' && source.type !== 'room')) return;
  const id = chatId_(source);
  if (!id || knownGroups_()[id]) return;
  updateKnownGroups_(function (groups) {
    if (!groups[id]) groups[id] = { type: source.type, since: isoDay_(now_()) };
  });
}

function isoDay_(d) {
  return d.getFullYear() + '-' + pad2_(d.getMonth() + 1) + '-' + pad2_(d.getDate());
}

function forgetGroup_(id) {
  if (!knownGroups_()[id]) return;
  updateKnownGroups_(function (groups) { delete groups[id]; });
}

/**
 * ข้อความที่น้องขุนศึกส่งเอง (ข้อความเช้า · ส่งยอด/ประกาศจากห้องสั่งการ · แจ้งเตือน) ส่งทุกกลุ่มไหม
 * ALL_GROUPS / MORNING_ALL_GROUPS = false หรือ LOCK_GROUPS = true → เฉพาะกลุ่มหลัก
 */
function morningToAllGroups_() {
  return prop_('LOCK_GROUPS', '') !== 'true' && flag_('ALL_GROUPS') && flag_('MORNING_ALL_GROUPS');
}

/** กลุ่มที่ได้ข้อความเช้า: กลุ่มหลักก่อน แล้วกลุ่มอื่นตามลำดับที่น้องขุนศึกรู้จัก */
function morningTargets_() {
  const main = prop_('GROUP_ID', '');
  const upload = prop_('UPLOAD_GROUP_ID', '');
  const out = main ? [main] : [];
  if (!morningToAllGroups_()) return out;
  const groups = knownGroups_();
  Object.keys(groups).forEach(function (id) {
    if (id === main || id === upload || groups[id].off || out.indexOf(id) >= 0 || !isAllowedChat_(id)) return;
    out.push(id);
  });
  return out;
}

/** "7:30 (จ.–ส.)" ตาม MORNING_TIME / MORNING_DAYS */
function morningWhenText_() {
  const c = parseClock_(prop_('MORNING_TIME', '07:30')) || { h: 7, m: 30 };
  const days = String(prop_('MORNING_DAYS', '1,2,3,4,5,6'));
  const names = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'];
  const label = days === '1,2,3,4,5,6' ? 'จ.–ส.' : days === '1,2,3,4,5' ? 'จ.–ศ.' : days === '0,1,2,3,4,5,6' ? 'ทุกวัน'
    : days.split(',').map(function (d) { return names[Number(d)] || ''; }).filter(Boolean).join(' ');
  return c.h + ':' + ('0' + c.m).slice(-2) + ' (' + label + ')';
}

// ---------------------------------------------------------------- โควตาข้อความ LINE

/** { limit, used, unlimited } — ไม่ทราบ = null (เช่น เรียก API ไม่ได้) */
function lineQuota_() {
  const out = { limit: null, used: null, unlimited: false };
  try {
    const q = lineFetch_('/message/quota', 'get');
    if (q.code === 200) {
      const j = JSON.parse(q.body);
      if (j.type === 'none') out.unlimited = true;
      else if (j.type === 'limited' && isFinite(Number(j.value))) out.limit = Number(j.value);
    }
    const u = lineFetch_('/message/quota/consumption', 'get');
    if (u.code === 200) {
      const n = Number(JSON.parse(u.body).totalUsage);
      if (isFinite(n)) out.used = n;
    }
  } catch (e) {
    console.error('ดูโควตา LINE ไม่ได้: ' + (e && e.message || e));
  }
  return out;
}

/** จำนวนสมาชิกในกลุ่ม (ไม่นับบอท) — null = ดูไม่ได้ (เช่น น้องขุนศึกไม่ได้อยู่ในกลุ่มแล้ว) */
function groupMemberCount_(id) {
  const kind = /^R/.test(id) ? 'room' : 'group';
  const res = lineFetch_('/' + kind + '/' + id + '/members/count', 'get', null, true);
  if (res.code !== 200) return null;
  try {
    const n = Number(JSON.parse(res.body).count);
    return isFinite(n) ? n : null;
  } catch (e) {
    return null;
  }
}

function groupName_(id) {
  if (/^R/.test(id)) return 'ห้องแชท (ไม่มีชื่อ)';
  const res = lineFetch_('/group/' + id + '/summary', 'get', null, true);
  if (res.code !== 200) return '';
  try { return cleanText_(JSON.parse(res.body).groupName); } catch (e) { return ''; }
}

/** วันที่ยังต้องส่งข้อความเช้าหลังวันนี้ จนถึงสิ้นเดือน */
function morningDaysLeft_(now) {
  const days = String(prop_('MORNING_DAYS', '1,2,3,4,5,6')).split(',').map(Number);
  const last = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  let n = 0;
  for (let d = now.getDate() + 1; d <= last; d++) {
    if (days.indexOf(new Date(now.getFullYear(), now.getMonth(), d).getDay()) >= 0) n++;
  }
  return n;
}

/**
 * ส่งข้อความเช้าเข้าทุกกลุ่ม — กลุ่มหลักก่อนเสมอ
 * โควตาจำกัด: กันโควตาไว้ให้กลุ่มหลักถึงสิ้นเดือน ที่เหลือจึงส่งกลุ่มอื่น · LINE ตอบ 429 (โควตาหมด) → หยุด
 * คืน { sent, skipped, failed } (รายการ id) และเก็บผลล่าสุดไว้ดูใน "กลุ่ม"
 */
function pushToMorningGroups_(messages, now, perGroup) {
  return pushToGroups_(messages, now, true, { perGroup: perGroup });
}

/**
 * ส่งเข้าทุกกลุ่ม (กลุ่มหลักก่อน + กันโควตา) — record = เก็บผลไว้เป็น "ข้อความเช้าล่าสุด"
 * opt.noReserve = ห้องสั่งการสั่งส่งเอง: ไม่กันโควตาไว้ให้ข้อความเช้าวันหลัง (ใช้แค่โควตาที่เหลือจริง)
 * opt.perGroup(id) = ข้อความเพิ่มเฉพาะกลุ่ม (การ์ดนัดหมายวันนี้) ส่งรวมในครั้งเดียวกัน · กลุ่มที่ไม่มีอะไรให้ส่ง = ข้าม
 * คืน { sent, skipped, failed, quota, why: { id: { code } | { quota, left, cost } } }
 */
function pushToGroups_(messages, now, record, opt) {
  const o = opt || {};
  const main = prop_('GROUP_ID', '');
  const report = { date: fmtDate_(now), sent: [], skipped: [], failed: [], quota: false, why: {} };
  let stop = false;
  const listFor = function (id) {
    let extra = null;
    if (o.perGroup) {
      try { extra = o.perGroup(id); } catch (e) { console.error('ข้อความเฉพาะกลุ่ม: ' + (e && e.message || e)); }
    }
    return extra ? mergeMorning_(messages, extra) : messages;
  };
  const push = function (id, list) {
    const res = linePush_(id, list);
    if (res && res.code < 300) { report.sent.push(id); return true; }
    report.failed.push(id);
    report.why[id] = { code: res ? res.code : 0 };
    if (res && res.code === 429) { stop = true; report.quota = true; }
    return false;
  };
  const skip = function (id, why) {
    report.skipped.push(id);
    report.why[id] = why;
    report.quota = true;
  };
  const targets = o.only ? onlyTargets_(o.only) : morningTargets_();
  if (main && targets[0] === main) {
    const first = listFor(main);
    if (first.length) push(main, first);
  }
  const extras = targets.filter(function (id) { return id !== main; });
  if (stop) extras.forEach(function (id) { skip(id, { quota: true }); });
  if (extras.length && !stop) {
    const q = lineQuota_();
    let left = Infinity;
    if (!q.unlimited && q.limit !== null && q.used !== null) {
      const reserve = !o.noReserve && main ? (groupMemberCount_(main) || 0) * morningDaysLeft_(now) : 0;
      left = q.limit - q.used - reserve;
    }
    extras.forEach(function (id) {
      if (stop) { skip(id, { quota: true }); return; }
      const list = listFor(id);
      if (!list.length) return;
      if (left === Infinity) { push(id, list); return; }
      // นับคนไม่ได้ (LINE ไม่ตอบ) → ยังส่ง ถ้ายังมีโควตาเหลือ (ไม่งดเพราะแค่ไม่รู้จำนวน)
      const cost = groupMemberCount_(id);
      if (cost === null ? left <= 0 : cost > left) {
        skip(id, cost === null ? { quota: true } : { quota: true, left: Math.max(0, Math.floor(left)), cost: cost });
        return;
      }
      if (push(id, list) && cost !== null) left -= cost;
    });
  }
  if (record) setProp_('LAST_MORNING_REPORT', JSON.stringify(report));
  if (report.skipped.length || report.failed.length) {
    console.warn('ส่งทุกกลุ่ม: ส่ง ' + report.sent.length + ' กลุ่ม · งดส่ง ' + report.skipped.length + ' · ไม่สำเร็จ ' + report.failed.length);
  }
  return report;
}

/** ชื่อกลุ่มสำหรับแสดง (จำไว้ใน KNOWN_GROUPS) */
function groupLabel_(id) {
  const known = knownGroups_()[id];
  if (known && known.name) return known.name;
  const name = groupName_(id);
  if (name && known) updateKnownGroups_(function (groups) { if (groups[id]) groups[id].name = truncate_(name, 40); });
  return name || (/^R/.test(id) ? 'ห้องแชท (ไม่มีชื่อ)' : 'กลุ่มไม่มีชื่อ');
}

function normGroupName_(s) {
  return String(s || '').toLowerCase().replace(/[\s\u200b-\u200d\ufeff"'“”]+/g, '');
}

/** "2" หรือชื่อกลุ่ม (บางส่วนก็ได้) → { g, n } · ไม่เจอ/เจอหลายกลุ่ม → { error } */
function findGroupArg_(argText) {
  const q = String(argText || '').trim();
  const list = groupList_();
  if (/^\d{1,2}$/.test(q)) {
    const n = Number(q);
    return list[n - 1] ? { g: list[n - 1], n: n } : { error: 'ไม่มีกลุ่มเลข ' + n + ' ค่ะ (พิมพ์ "กลุ่ม" เพื่อดูรายการ)' };
  }
  const key = normGroupName_(q);
  if (!key) return { error: '' };
  const named = list.map(function (g, i) { return { g: g, n: i + 1, name: normGroupName_(groupLabel_(g.id)) }; });
  let hits = named.filter(function (x) { return x.name === key; });
  if (!hits.length && Array.from(key).length >= 3) hits = named.filter(function (x) { return x.name.indexOf(key) >= 0; });
  if (hits.length === 1) return { g: hits[0].g, n: hits[0].n };
  if (!hits.length) return { error: 'ไม่พบกลุ่มชื่อ "' + q + '" ค่ะ\nพิมพ์ "กลุ่ม" ดูรายชื่อ — ถ้าไม่มีในรายการ ให้พิมพ์อะไรก็ได้ในกลุ่มนั้น 1 ครั้งก่อนนะคะ' };
  return { error: 'มีหลายกลุ่มที่ชื่อมีคำว่า "' + q + '" ค่ะ ระบุเลขแทนนะคะ\n' +
    hits.map(function (x) { return x.n + '. ' + groupLabel_(x.g.id); }).join('\n') };
}

function groupNotFoundText_(q) {
  return 'ไม่พบกลุ่มชื่อ "' + q + '" ค่ะ\nพิมพ์ "กลุ่ม" ดูรายชื่อ — ถ้าไม่มีในรายการ ให้พิมพ์อะไรก็ได้ในกลุ่มนั้น 1 ครั้งก่อนนะคะ';
}

/**
 * "ส่งยอด F5 ตัวตึงด้ามขวาน" → แยกชื่อกลุ่มที่ท้ายคำสั่ง: { rest: 'F5', group }
 * หาจากท้ายข้อความ (ยาวสุดก่อน) · "กลุ่ม 3" = เลขในรายการ · isOwnArg = คำที่เป็นของคำสั่งเอง (เขต/เดือน) ไม่ใช่ชื่อกลุ่ม
 * ไม่พบกลุ่ม → { rest: ทั้งหมด } · ชื่อซ้ำหลายกลุ่ม → { error }
 */
function splitGroupArg_(argText, isOwnArg) {
  const tokens = String(argText || '').trim().split(/\s+/).filter(Boolean);
  for (let i = 0; i < tokens.length; i++) {
    let cand = tokens.slice(i).join(' ');
    const no = cand.match(/^กลุ่ม\s*(\d{1,2})$/);
    if (no) cand = no[1];
    else if (/^\d+$/.test(cand) || (isOwnArg && isOwnArg(cand))) continue;
    const f = findGroupArg_(cand);
    if (f.g) return { rest: tokens.slice(0, i).join(' '), group: f.g };
    if (f.error && /^มีหลายกลุ่ม/.test(f.error)) return { rest: tokens.slice(0, i).join(' '), error: f.error };
  }
  return { rest: tokens.join(' ') };
}

/** ส่งเข้ากลุ่มเดียวที่ห้องสั่งการระบุ — ส่งได้แม้กลุ่มนั้นปิดรับข้อความอัตโนมัติไว้ */
function sendToGroup_(g, messages, what) {
  if (g.control) return 'ส่งเข้าห้องสั่งการไม่ได้ค่ะ (ดูในห้องนี้ได้เลย เช่น พิมพ์ ยอดขาย)';
  const label = /[A-Za-z0-9]$/.test(what) ? what + ' ' : what;
  const name = groupLabel_(g.id);
  const res = linePush_(g.id, messages);
  if (res && res.code < 300) return '✅ ส่ง' + label + 'เข้ากลุ่ม "' + name + '" แล้วค่ะ';
  if (res && res.code === 429) return '⚠️ ส่ง' + label + 'เข้า "' + name + '" ไม่สำเร็จค่ะ — โควตาข้อความ LINE เดือนนี้หมด';
  return '⚠️ ส่ง' + label + 'เข้า "' + name + '" ไม่สำเร็จค่ะ — LINE ไม่รับ' +
    (res && [400, 403, 404].indexOf(res.code) >= 0 ? ' (น้องขุนศึกอาจถูกเชิญออกจากกลุ่มนี้แล้ว)' : res ? ' (' + res.code + ')' : '');
}

/** ห้องสั่งการ: ใส่ชื่อกลุ่มต่อท้าย = ส่งกลุ่มเดียว · ไม่ใส่ = ทุกกลุ่ม */
function sendOrBroadcast_(sp, messages, what) {
  return sp.group ? sendToGroup_(sp.group, messages, what) : broadcast_(messages, what);
}

/**
 * ห้องสั่งการสั่งให้น้องขุนศึกพูด (ประกาศ / ส่งยอด / ส่งวันเกิด / ส่งลิงก์ / ส่งวิธีบันทึก)
 * → ส่งทุกกลุ่มที่ได้ข้อความเช้า (กลุ่มหลักก่อน ยกเว้นห้องสั่งการและกลุ่มที่ปิดไว้)
 * แล้วตอบว่าส่งเข้ากลุ่มไหนบ้าง และกลุ่มไหนไม่ได้ เพราะอะไร
 */
function broadcast_(messages, what, opt) {
  const o = opt || {};
  const targets = o.only ? onlyTargets_(o.only) : morningTargets_();
  if (!targets.length) return o.only ? 'ไม่มีกลุ่มที่เลือกให้ส่งค่ะ (กลุ่มที่เลือกอาจยังไม่ได้รับอนุญาต)' : 'ยังไม่มีกลุ่มให้ส่งค่ะ (พิมพ์ "ลงทะเบียน" ในกลุ่มใหญ่ก่อนนะคะ)';
  const r = pushToGroups_(messages, now_(), false, { noReserve: true, only: o.only });
  const label = /[A-Za-z0-9]$/.test(what) ? what + ' ' : what;
  const main = prop_('GROUP_ID', '');
  const all = o.only ? true : morningToAllGroups_();
  const list = groupList_();
  const off = all && !o.only ? list.filter(function (g) { return g.off && !g.main && !g.control; }) : [];
  const total = r.sent.length + r.skipped.length + r.failed.length + off.length;
  const lines = [r.sent.length
    ? '✅ ส่ง' + label + 'เข้า ' + r.sent.length + (total > r.sent.length ? ' จาก ' + total : '') + ' กลุ่มแล้วค่ะ'
    : '⚠️ ส่ง' + label + 'ไม่สำเร็จค่ะ'];
  r.sent.forEach(function (id) { lines.push((id === main ? '⭐ ' : '• ') + groupLabel_(id)); });
  const notSent = [];
  // เรียงตามลำดับการส่ง (กลุ่มหลักก่อน)
  targets.filter(function (id) { return r.skipped.indexOf(id) >= 0 || r.failed.indexOf(id) >= 0; }).forEach(function (id) {
    const w = r.why[id] || {};
    if (w.quota || w.code === 429) {
      notSent.push('⏸️ ' + groupLabel_(id) + ' — โควตาข้อความ LINE ' + (w.cost ? 'ไม่พอ (เหลือ ' + w.left + ' · กลุ่มนี้ ' + w.cost + ' คน)' : 'หมด'));
    } else {
      notSent.push('⚠️ ' + groupLabel_(id) + ' — LINE ไม่รับ' +
        (w.code === 400 || w.code === 403 || w.code === 404 ? ' (น้องขุนศึกอาจถูกเชิญออกจากกลุ่มนี้แล้ว)' : w.code ? ' (' + w.code + ')' : ''));
    }
  });
  off.forEach(function (g) {
    notSent.push('🔕 ' + groupLabel_(g.id) + ' — ปิดรับไว้ (เปิด: เปิดข้อความเช้า ' + (list.indexOf(g) + 1) + ')');
  });
  if (notSent.length) { lines.push(''); lines.push('ยังไม่ได้ส่ง:'); notSent.forEach(function (l) { lines.push(l); }); }
  if (!all) { lines.push(''); lines.push('ℹ️ ตอนนี้ตั้งให้ส่งเฉพาะกลุ่มหลัก (LOCK_GROUPS / ALL_GROUPS)'); }
  lines.push('');
  lines.push('กลุ่มที่ไม่มีในรายการนี้ = น้องขุนศึกยังไม่รู้จัก → พิมพ์อะไรก็ได้ในกลุ่มนั้น 1 ครั้ง แล้วสั่งใหม่');
  lines.push(o.hint || 'ส่งเฉพาะกลุ่ม: ใส่ชื่อกลุ่มต่อท้าย เช่น ส่งยอด <ชื่อกลุ่ม>');
  return lines.join('\n');
}

/** กลุ่มที่เลือกเอง (เรียงตามรายการ กลุ่มหลักก่อน) — ไม่รวมห้องสั่งการ/กลุ่มที่ไม่อนุญาต · ส่งได้แม้ปิดข้อความเช้าไว้ */
function onlyTargets_(ids) {
  return groupList_().filter(function (g) {
    return ids.indexOf(g.id) >= 0 && !g.control && (g.main || isAllowedChat_(g.id));
  }).map(function (g) { return g.id; });
}

/**
 * "2 3" / "2,3" / "ทีม F3" / "ทีม F3, ทีมใต้" → { ids } · "ทุกกลุ่ม" → { all: true } · ไม่พบ → { error }
 */
function resolveGroupList_(q) {
  const t = String(q || '').trim();
  if (/^(?:ทุกกลุ่ม|ทั้งหมด|ทุกคน|all)$/i.test(t)) return { all: true };
  const parts = /^\d{1,2}(?:[\s,]+\d{1,2})*$/.test(t) ? t.split(/[\s,]+/) : t.split(/\s*,\s*/);
  const ids = [];
  for (let i = 0; i < parts.length; i++) {
    if (!parts[i]) continue;
    const f = findGroupArg_(parts[i].replace(/^กลุ่ม\s*(?=\d)/, ''));
    if (f.error !== undefined) return { error: f.error || 'ไม่พบกลุ่ม "' + parts[i] + '" ค่ะ' };
    if (f.g.control) return { error: 'ส่งเข้าห้องสั่งการไม่ได้ค่ะ' };
    if (!f.g.main && !isAllowedChat_(f.g.id)) return { error: '⛔ "' + groupLabel_(f.g.id) + '" ยังไม่ได้รับอนุญาตค่ะ — อนุญาตก่อน: อนุญาตกลุ่ม ' + groupLabel_(f.g.id) };
    if (ids.indexOf(f.g.id) < 0) ids.push(f.g.id);
  }
  return ids.length ? { ids: ids } : { error: 'บอกกลุ่มด้วยค่ะ เช่น ถึง 2 3 ข้อความ (พิมพ์ "กลุ่ม" ดูเลข)' };
}

/** กลุ่มที่ประกาศ/ข้อความจากห้องสั่งการส่งไป (ไม่ตั้ง = ทุกกลุ่มที่เปิดรับ) */
function announceGroups_() {
  const known = groupList_().map(function (g) { return g.id; });
  return jsonListProp_('ANNOUNCE_GROUPS').filter(function (id) { return known.indexOf(id) >= 0; });
}

/** ห้องสั่งการ: "กลุ่มประกาศ" ดู · "กลุ่มประกาศ 2 3" เลือก · "กลุ่มประกาศ ทุกกลุ่ม" กลับเป็นทุกกลุ่ม */
function announceGroupsCommand_(ctx, argText) {
  if (!adminAllowed_(ctx)) return null;
  const q = String(argText || '').trim();
  let head = '';
  if (q) {
    const r = resolveGroupList_(q);
    if (r.error) return r.error;
    setProp_('ANNOUNCE_GROUPS', r.all ? '' : JSON.stringify(r.ids));
    head = r.all ? '✅ ประกาศส่งทุกกลุ่มแล้วค่ะ\n\n' : '✅ เลือกกลุ่มที่รับประกาศแล้วค่ะ\n\n';
  }
  const on = announceGroups_();
  const list = groupList_().filter(function (g) { return !g.control; });
  const rows = list.map(function (g, i) {
    const yes = on.length ? on.indexOf(g.id) >= 0 : !g.off && (g.main || isAllowedChat_(g.id));
    return (i + 1) + '. ' + (yes ? '✅ ' : '— ') + groupLabel_(g.id) + (g.main ? ' ⭐' : '');
  });
  return head + '📣 กลุ่มที่รับประกาศ' + (on.length ? ' (เลือกไว้ ' + on.length + ' กลุ่ม)' : ' (ทุกกลุ่มที่เปิดรับ)') + '\n' +
    (rows.length ? rows.join('\n') : 'ยังไม่รู้จักกลุ่มไหน — พิมพ์อะไรก็ได้ในกลุ่มนั้น 1 ครั้งก่อนค่ะ') +
    '\n\nเลือก: กลุ่มประกาศ 2 3 · ทุกกลุ่ม: กลุ่มประกาศ ทุกกลุ่ม\nครั้งเดียว: ถึง 2 3 ข้อความ · ถึง <ชื่อกลุ่ม>: ข้อความ';
}

/** ห้องสั่งการ: "ตั้งกลุ่มหลัก 2" / "ตั้งกลุ่มหลัก ทีมขาย" — กลุ่มหลักได้ข้อความก่อนเสมอ (ปิดไม่ได้) */
function setMainGroup_(argText) {
  if (!String(argText || '').trim()) return 'พิมพ์ "กลุ่ม" เพื่อดูรายชื่อ แล้วพิมพ์ ตั้งกลุ่มหลัก <เลข หรือชื่อกลุ่ม> ค่ะ';
  const f = findGroupArg_(argText);
  if (f.error !== undefined) return f.error || null;
  const g = f.g;
  if (g.control) return 'ห้องสั่งการเป็นกลุ่มหลักไม่ได้ค่ะ';
  if (g.main) return '⭐ "' + groupLabel_(g.id) + '" เป็นกลุ่มหลักอยู่แล้วค่ะ';
  const old = prop_('GROUP_ID', '');
  updateKnownGroups_(function (groups) {
    // กลุ่มหลักเดิมยังอยู่ในรายการ (ยังได้ข้อความจนกว่าจะปิด)
    if (old && !groups[old]) groups[old] = { type: /^R/.test(old) ? 'room' : 'group', since: isoDay_(now_()) };
    if (groups[g.id]) delete groups[g.id].off;
  });
  setProp_('GROUP_ID', g.id);
  return '⭐ ตั้ง "' + groupLabel_(g.id) + '" เป็นกลุ่มหลักแล้วค่ะ' +
    (old ? '\nกลุ่มเดิม "' + groupLabel_(old) + '" ยังได้รับข้อความอยู่ — ถ้าไม่ต้องการ พิมพ์: ปิดข้อความเช้า ' + groupLabel_(old) : '');
}

// ---------------------------------------------------------------- คำสั่ง

/** ลำดับกลุ่มในรายการ (เลขที่ใช้กับ "ปิดข้อความเช้า 2") */
function groupList_() {
  const main = prop_('GROUP_ID', '');
  const upload = prop_('UPLOAD_GROUP_ID', '');
  const groups = knownGroups_();
  const ids = [];
  if (main) ids.push(main);
  Object.keys(groups).forEach(function (id) { if (id !== main && id !== upload) ids.push(id); });
  if (upload) ids.push(upload);
  return ids.map(function (id) {
    return { id: id, main: id === main, control: id === upload, off: !!(groups[id] && groups[id].off) };
  });
}

/** ห้องสั่งการ: "กลุ่ม" — รายชื่อกลุ่ม จำนวนคน ใครได้ข้อความเช้า + โควตาเดือนนี้ */
function groupsCard_(now) {
  const list = groupList_();
  if (!list.length) return 'ยังไม่รู้จักกลุ่มไหนเลยค่ะ — พิมพ์อะไรก็ได้ในกลุ่มที่มีน้องขุนศึก 1 ครั้ง เช่น เมนู';
  const all = morningToAllGroups_();
  const groups = knownGroups_();
  const names = {};
  let cost = 0;
  let unknownCost = false;
  const rows = list.map(function (g, i) {
    const count = groupMemberCount_(g.id);
    let name = groupName_(g.id);
    if (name && groups[g.id] && groups[g.id].name !== truncate_(name, 40)) names[g.id] = truncate_(name, 40);
    if (!name) name = (groups[g.id] && groups[g.id].name) || (count === null ? '(น้องขุนศึกไม่ได้อยู่ในกลุ่มนี้แล้ว?)' : 'กลุ่มไม่มีชื่อ');
    const gets = g.main || (!g.control && !g.off && all && isAllowedChat_(g.id));
    if (gets) { if (count === null) unknownCost = true; else cost += count; }
    const denied = !g.main && !g.control && !isAllowedChat_(g.id);
    const status = g.main ? '⭐ หลัก' : g.control ? '🛠️ สั่งการ' : denied ? '⛔ ไม่อนุญาต' : !all ? '—' : g.off ? '🔕 ปิด' : '✅ รับ';
    return [String(i + 1), { t: name }, count === null ? '-' : fmtNum_(count, 0), { t: status, color: gets ? FX.green : FX.sub }];
  });
  if (Object.keys(names).length) {
    updateKnownGroups_(function (gs) { Object.keys(names).forEach(function (id) { if (gs[id]) gs[id].name = names[id]; }); });
  }
  const body = [fxTable_([
    { label: '#', flex: 1 }, { label: 'กลุ่ม', flex: 7, wrap: true }, { label: 'คน', flex: 2, align: 'end' }, { label: 'ข้อความเช้า', flex: 4, align: 'end' },
  ], rows, { margin: 'none' })];
  const q = lineQuota_();
  const days = morningDaysLeft_(now);
  const pairs = [
    ['โควตาข้อความเดือนนี้', q.unlimited ? 'ไม่จำกัด' : q.limit !== null ? fmtNum_(q.used || 0, 0) + ' / ' + fmtNum_(q.limit, 0) : 'ดูไม่ได้'],
    ['ข้อความเช้า 1 ครั้งใช้', (unknownCost ? '≥ ' : '≈ ') + fmtNum_(cost, 0) + ' ข้อความ'],
    ['ถึงสิ้นเดือน (' + days + ' วัน)', '≈ ' + fmtNum_(cost * days, 0) + ' ข้อความ'],
  ];
  if (q.limit !== null && q.used !== null) {
    const left = q.limit - q.used;
    pairs.push(['คงเหลือ', fmtNum_(left, 0), { color: left < cost * days ? FX.red : FX.green, bold: true }]);
  }
  body.push(fxSection_('📨 โควตาข้อความ LINE'));
  body.push(fxKV_(pairs, { margin: 'sm' }));
  body.push(fxNote_('LINE นับข้อความที่ส่งเข้ากลุ่มตามจำนวนสมาชิก (ตอบกลับคำสั่งไม่นับ)'));
  let last = null;
  try { last = JSON.parse(prop_('LAST_MORNING_REPORT', 'null')); } catch (e) { /* ignore */ }
  if (last && last.sent) {
    const extra = (last.skipped.length ? ' · งดส่ง ' + last.skipped.length + ' กลุ่ม' : '') +
      (last.failed.length ? ' · ส่งไม่สำเร็จ ' + last.failed.length + ' กลุ่ม' : '') + (last.quota ? ' (โควตาใกล้หมด/หมด)' : '');
    body.push(fxNote_('☀️ ข้อความเช้าล่าสุด ' + last.date + ': ส่ง ' + last.sent.length + ' กลุ่ม' + extra,
      last.skipped.length || last.failed.length ? FX.red : FX.sub));
  }
  return fxMessage_('👥 กลุ่มที่มีน้องขุนศึก ' + list.length + ' กลุ่ม', fxBubble_({
    title: '👥 กลุ่มที่มีน้องขุนศึก',
    lines: [all ? 'ข้อความเช้า ' + morningWhenText_() + ' · ส่งยอด · ประกาศ · แจ้งเตือน → ทุกกลุ่มที่ ✅'
      : 'ข้อความที่น้องขุนศึกส่งเอง ส่งเฉพาะกลุ่มหลัก (ALL_GROUPS / LOCK_GROUPS)'],
    body: body,
    footer: 'ปิด/เปิด: ปิดข้อความเช้า 2 · เปิดข้อความเช้า 2 (ใช้ชื่อกลุ่มแทนเลขได้)\nเปลี่ยนกลุ่มหลัก: ตั้งกลุ่มหลัก 2\n🔒 อนุญาตกลุ่ม <ชื่อ> · ยกเลิกกลุ่ม <ชื่อ/เลข> (กลุ่มอื่นบอทออกเอง)\n📒 กลุ่มที่จดเข้าพบ/นัด: บันทึกกลุ่ม',
  }));
}

/** ปิด/เปิดข้อความเช้า — ในกลุ่ม = กลุ่มนั้น · ห้องสั่งการ + เลข = กลุ่มตามรายการ "กลุ่ม" */
function setMorningOff_(ctx, argText, off) {
  const control = isControlRoom_(ctx.source);
  let id = '';
  let which = 'กลุ่มนี้';
  if (control) {
    if (!String(argText || '').trim()) return 'พิมพ์ "กลุ่ม" เพื่อดูรายชื่อ แล้วพิมพ์ ' + (off ? 'ปิด' : 'เปิด') + 'ข้อความเช้า <เลข หรือชื่อกลุ่ม> ค่ะ';
    const f = findGroupArg_(argText);
    if (f.error !== undefined) return f.error || null;
    if (f.g.control) return 'ห้องสั่งการไม่ได้รับข้อความเช้าอยู่แล้วค่ะ';
    id = f.g.id;
    which = /^\d{1,2}$/.test(String(argText).trim()) ? 'กลุ่มเลข ' + f.n + ' ' : 'กลุ่ม "' + groupLabel_(id) + '" ';
  } else {
    if (argText) return null;
    if (ctx.source.type !== 'group' && ctx.source.type !== 'room') return null;
    id = chatId_(ctx.source);
  }
  if (id === prop_('GROUP_ID', '')) {
    return 'กลุ่มหลักได้รับข้อความเช้าเสมอค่ะ (ถ้าจะปิดทั้งหมด ให้ผู้ดูแลตั้ง BRIEF_ENABLED / BIRTHDAY_ENABLED = false)';
  }
  updateKnownGroups_(function (groups) {
    groups[id] = Object.assign(groups[id] || { type: /^R/.test(id) ? 'room' : 'group', since: isoDay_(now_()) }, { off: off });
  });
  if (off) return '🔕 ' + which + 'จะไม่ได้รับข้อความที่น้องขุนศึกส่งเองแล้วค่ะ (ข้อความเช้า · ส่งยอด · ประกาศ · แจ้งเตือน)' +
    (control ? '' : '\n(อยากได้อีก พิมพ์: รับข้อความเช้า)') + '\nคำสั่งต่าง ๆ ยังใช้ได้ตามปกตินะคะ';
  if (!morningToAllGroups_()) return 'ตอนนี้ข้อความที่น้องขุนศึกส่งเอง ตั้งให้ส่งเฉพาะกลุ่มหลักค่ะ (ผู้ดูแลเปิดได้ที่ ALL_GROUPS / LOCK_GROUPS)';
  return '☀️ ' + which + 'จะได้รับข้อความเช้าทุก ' + morningWhenText_() + ' และประกาศจากห้องสั่งการค่ะ';
}

// ---------------------------------------------------------------- แชทส่วนตัว (1:1) + ผู้ดูแล

function jsonListProp_(key) {
  try {
    const v = JSON.parse(prop_(key, '[]'));
    return Array.isArray(v) ? v : [];
  } catch (e) {
    return [];
  }
}

/** คนที่พิมพ์ในห้องสั่งการ = ผู้ดูแล (ห้องสั่งการมีแค่ผู้ดูแลกับบอท) — ใช้คำสั่งผู้ดูแลในแชทส่วนตัวได้ */
function rememberAdmin_(userId) {
  if (!userId) return;
  const list = jsonListProp_('ADMIN_USERS');
  if (list.indexOf(userId) >= 0) return;
  list.push(userId);
  setProp_('ADMIN_USERS', JSON.stringify(list.slice(-50)));
}

/** ผู้ดูแล: เคยพิมพ์ในห้องสั่งการ หรืออยู่ใน ADMIN_USER_IDS (ใส่เอง คั่นด้วย ,) */
function isAdminUser_(userId) {
  if (!userId) return false;
  const manual = String(prop_('ADMIN_USER_IDS', '')).split(/[\s,]+/).filter(Boolean);
  return manual.indexOf(userId) >= 0 || jsonListProp_('ADMIN_USERS').indexOf(userId) >= 0;
}

/** กลุ่มที่ใช้ตรวจว่าเป็นคนในทีม: กลุ่มหลัก → ห้องสั่งการ → กลุ่มอื่นที่น้องขุนศึกอยู่ (สูงสุด 10 กลุ่ม) */
function teamGroupIds_() {
  const ids = [prop_('GROUP_ID', ''), prop_('UPLOAD_GROUP_ID', '')].filter(Boolean);
  Object.keys(knownGroups_()).forEach(function (id) { if (ids.indexOf(id) < 0) ids.push(id); });
  return ids.slice(0, 10);
}

/**
 * แชทส่วนตัวได้ไหม — ยอดขาย/ลูกค้าเป็นข้อมูลบริษัท จึงให้คุยได้เฉพาะคนที่อยู่ในกลุ่มที่มีน้องขุนศึก
 * (เช็กผ่าน LINE ว่าเป็นสมาชิกกลุ่ม · จำผล 6 ชม. / ไม่ใช่สมาชิก 10 นาที) · DM_MEMBERS_ONLY = false → ใครแอดก็คุยได้
 */
function dmAllowed_(userId) {
  if (!userId) return false;
  if (!flag_('DM_MEMBERS_ONLY', true) || isAdminUser_(userId)) return true;
  const groups = teamGroupIds_();
  if (!groups.length) return true; // ยังไม่ได้ตั้งกลุ่ม (ช่วงติดตั้ง)
  const cache = CacheService.getScriptCache();
  const key = 'dm_ok_' + userId;
  const hit = cache.get(key);
  if (hit) return hit === '1';
  const ok = groups.some(function (g) {
    return lineFetch_('/' + (/^R/.test(g) ? 'room' : 'group') + '/' + g + '/member/' + userId, 'get', null, true).code === 200;
  });
  cache.put(key, ok ? '1' : '0', ok ? 21600 : 600);
  return ok;
}

const DM_QUICK = ['ยอดขาย', 'ยอดเซลส์', 'ปิดเดือน', 'วันเกิด', 'ลิงก์', 'เมนู'];

function dmWelcomeText_() {
  return [
    '👋 สวัสดีค่ะ น้องขุนศึกเป็นผู้ช่วยทีมขายค่ะ',
    'คุยส่วนตัวกับน้องขุนศึกได้เหมือนในกลุ่มเลย เช่น',
    '',
    '• ยอดขาย · F3 · ยอดเซลส์ · ปิดเดือน',
    '• พิมพ์ชื่อเซลส์ / ชื่อลูกค้า ดูยอด',
    '• เข้าพบ / ติดตาม <ลูกค้า> <รายละเอียด>',
    '  บันทึกการเข้าพบลงรายงานทีมเหมือนพิมพ์ในกลุ่ม',
    '• ลิงก์ — ไฟล์ทีมบน OneDrive',
  ].concat(aiEnabled_() ? ['• ถามได้เลย เช่น F5 จะถึงเป้าไหม'] : [])
    .concat(['', 'พิมพ์ "เมนู" ดูคำสั่งทั้งหมดค่ะ']).join('\n');
}

const DM_LOCKED_TEXT = '🔒 น้องขุนศึกคุยส่วนตัวได้เฉพาะสมาชิกกลุ่มทีมขายค่ะ\n' +
  'ถ้าอยู่ทีมขาย ให้ผู้ดูแลเชิญเข้ากลุ่มทีมก่อน แล้วทักมาใหม่นะคะ';

const DM_UNKNOWN_TEXT = '🙏 น้องขุนศึกยังไม่เข้าใจคำนี้ค่ะ\n' +
  'ลองพิมพ์ เช่น ยอดขาย · F3 · ชื่อเซลส์ · ชื่อลูกค้า\nหรือพิมพ์ เมนู ดูคำสั่งทั้งหมด';

/** คำสั่งผู้ดูแล — แชทส่วนตัวที่ใช้ไม่ได้ บอกให้รู้แทนการเงียบ */
const ADMIN_ONLY_CMDS = ['mapbrand', 'addorder', 'noteorder', 'followorders', 'orderdone', 'ordercancel', 'announcegroups', 'autoannounce', 'setlink', 'notelink', 'notegroups', 'noteon', 'noteoff', 'sendsales', 'sendbirthday', 'sendvisithelp', 'sendformlinks', 'importsales', 'brief', 'groups',
  'holidays', 'delholiday', 'whoami', 'registerupload', 'setmain', 'sendprices', 'remindprices'];

// ---------------------------------------------------------------- ควบคุมการเข้าถึง (ข้อมูลองค์กร)
//
// • ไม่คุยส่วนตัว (1:1) — ใครแอดเป็นเพื่อน/ทักมา ตอบว่าไม่อนุญาต ไม่ส่งข้อมูลใด ๆ
// • ใช้ได้เฉพาะกลุ่มหลัก + ห้องสั่งการ + กลุ่มที่ห้องสั่งการอนุญาต (ALLOWED_GROUPS)
//   ถูกเพิ่มเข้ากลุ่มอื่น → แจ้งในกลุ่มนั้นว่าไม่อนุญาต · ออกจากกลุ่มทันที · แจ้งห้องสั่งการ

const ACCESS_DENIED_GROUP_TEXT = '⛔ ไม่อนุญาตให้ใช้น้องขุนศึกในกลุ่มนี้ค่ะ\n' +
  'น้องขุนศึกเป็นบอทข้อมูลองค์กร ใช้ได้เฉพาะกลุ่มที่ผู้สั่งการอนุญาตเท่านั้น\n' +
  'น้องขุนศึกขอออกจากกลุ่มนะคะ 🙏';

const ACCESS_DENIED_DM_TEXT = '⛔ น้องขุนศึกไม่เปิดให้คุยส่วนตัวค่ะ\n' +
  'น้องขุนศึกเป็นบอทข้อมูลองค์กร ใช้ได้เฉพาะในกลุ่มที่ผู้สั่งการอนุญาตเท่านั้น';

/** กลุ่มที่ห้องสั่งการอนุญาต (นอกจากกลุ่มหลัก + ห้องสั่งการ) — ครั้งแรกตั้งจากกลุ่มที่ใช้อยู่ (ไม่รวมที่ปิดไว้) */
function allowedGroups_() {
  const raw = prop_('ALLOWED_GROUPS', '');
  if (raw) return jsonListProp_('ALLOWED_GROUPS');
  const groups = knownGroups_();
  const seed = Object.keys(groups).filter(function (id) { return !groups[id].off; });
  setProp_('ALLOWED_GROUPS', JSON.stringify(seed));
  return seed;
}

/** ยังไม่ได้ตั้งห้องสั่งการ = ช่วงติดตั้ง (ใช้ได้ทุกกลุ่มเพื่อ ลงทะเบียน / กลุ่มอัปโหลด) */
function isAllowedChat_(id) {
  const main = prop_('GROUP_ID', '');
  const upload = prop_('UPLOAD_GROUP_ID', '');
  if (!upload) return true;
  return id === main || id === upload || allowedGroups_().indexOf(id) >= 0;
}

function setAllowedGroup_(id, allow) {
  withLock_(function () {
    const list = allowedGroups_().filter(function (x) { return x !== id; });
    if (allow) list.push(id);
    setProp_('ALLOWED_GROUPS', JSON.stringify(list));
  });
}

/** กลุ่มที่ถูกปฏิเสธล่าสุด (ไว้อนุญาตย้อนหลังด้วยชื่อ) */
function deniedGroups_() {
  try { return JSON.parse(prop_('DENIED_GROUPS', '{}')) || {}; } catch (e) { return {}; }
}

function leaveChat_(id) {
  const kind = /^R/.test(id) ? 'room' : 'group';
  return lineFetch_('/' + kind + '/' + id + '/leave', 'post', null, true).code === 200;
}

/**
 * ตรวจก่อนทำอะไรทั้งหมด — คืน true = จัดการแล้ว (ไม่อนุญาต) ไม่ต้องทำต่อ
 */
function guardAccess_(ev) {
  const source = ev.source || {};
  if (source.type === 'user') {
    // จดว่าใครแอด/บล็อก/ทักมา (ห้องสั่งการดูด้วย "ใครแอดบอท")
    if (ev.type === 'follow' || ev.type === 'unfollow' || ev.type === 'message') {
      try { recordFriend_(ev); } catch (e) { console.error('บันทึกเพื่อนไม่ได้: ' + (e && e.message || e)); }
    }
    // แชทส่วนตัว: ไม่ตอบข้อมูลใด ๆ (ตอบกลับไม่เสียโควตา)
    if (ev.replyToken && (ev.type === 'follow' || (ev.type === 'message' && ev.message))) lineReply_(ev.replyToken, ACCESS_DENIED_DM_TEXT);
    return true;
  }
  if (source.type !== 'group' && source.type !== 'room') return true;
  const id = chatId_(source);
  if (ev.type === 'leave') return false;
  if (isAllowedChat_(id)) return false;
  // กลุ่มที่ไม่ได้รับอนุญาต: แจ้ง → ออก → บอกห้องสั่งการ
  if (ev.replyToken) lineReply_(ev.replyToken, ACCESS_DENIED_GROUP_TEXT);
  const name = groupName_(id) || (/^R/.test(id) ? 'ห้องแชท (ไม่มีชื่อ)' : 'กลุ่มไม่มีชื่อ');
  const count = groupMemberCount_(id);
  const who = ev.type === 'message' && source.userId ? lineDisplayName_(source) : '';
  const left = leaveChat_(id);
  withLock_(function () {
    const d = deniedGroups_();
    d[id] = { name: truncate_(name, 40), at: isoDay_(now_()) };
    const ids = Object.keys(d).sort(function (a, b) { return d[a].at < d[b].at ? 1 : -1; }).slice(0, 20);
    const out = {};
    ids.forEach(function (k) { out[k] = d[k]; });
    setProp_('DENIED_GROUPS', JSON.stringify(out));
    const kg = knownGroups_();
    if (kg[id]) { delete kg[id]; saveKnownGroups_(kg); }
  });
  const upload = prop_('UPLOAD_GROUP_ID', '');
  const cache = CacheService.getScriptCache();
  if (upload && !cache.get('denied_' + id)) {
    cache.put('denied_' + id, '1', 21600);
    linePush_(upload, '🚨 มีการเพิ่มน้องขุนศึกเข้ากลุ่มที่ไม่ได้รับอนุญาต\n' +
      '👥 ' + name + (count !== null ? ' (' + count + ' คน)' : '') + (who ? '\n👤 ข้อความจาก: ' + who : '') + '\n' +
      (left ? '✅ แจ้งไม่อนุญาตและออกจากกลุ่มแล้ว' : '⚠️ ออกจากกลุ่มไม่สำเร็จ — ลบน้องขุนศึกออกจากกลุ่มนั้นเองด้วยนะคะ') +
      '\n\nถ้าอนุญาตกลุ่มนี้: พิมพ์ อนุญาตกลุ่ม ' + name + '\nแล้วเชิญน้องขุนศึกเข้ากลุ่มใหม่');
  }
  return true;
}

/** ห้องสั่งการ: "อนุญาตกลุ่ม <ชื่อ/เลข>" · "ยกเลิกกลุ่ม <ชื่อ/เลข>" (ยกเลิก = ออกจากกลุ่มนั้นด้วย) */
function allowGroupCommand_(argText, allow) {
  const arg = String(argText || '').trim();
  if (!arg) return 'พิมพ์ ' + (allow ? 'อนุญาตกลุ่ม' : 'ยกเลิกกลุ่ม') + ' <ชื่อกลุ่ม หรือเลขจากคำสั่ง "กลุ่ม"> ค่ะ';
  let id = '';
  let name = '';
  const f = findGroupArg_(arg);
  if (f.error === undefined) {
    id = f.g.id;
    name = groupLabel_(id);
  } else if (allow) {
    const d = deniedGroups_();
    const key = normGroupName_(arg);
    id = Object.keys(d).find(function (k) { return normGroupName_(d[k].name) === key; }) ||
      (key.length >= 3 ? Object.keys(d).find(function (k) { return normGroupName_(d[k].name).indexOf(key) >= 0; }) : '') || '';
    if (!id) return f.error || ('ไม่พบกลุ่ม "' + arg + '" ค่ะ (ดูรายชื่อ: กลุ่ม)');
    name = d[id].name;
  } else {
    return f.error || null;
  }
  if (id === prop_('GROUP_ID', '') || id === prop_('UPLOAD_GROUP_ID', '')) {
    return allow ? '✅ กลุ่ม "' + name + '" ใช้ได้อยู่แล้วค่ะ (กลุ่มหลัก/ห้องสั่งการ)' : '⚠️ ยกเลิกกลุ่มหลักหรือห้องสั่งการไม่ได้ค่ะ (เปลี่ยนกลุ่มหลัก: ตั้งกลุ่มหลัก <เลข>)';
  }
  if (allow) {
    setAllowedGroup_(id, true);
    const inGroup = groupMemberCount_(id) !== null;
    return '✅ อนุญาตกลุ่ม "' + name + '" แล้วค่ะ' + (inGroup ? '' : '\nเชิญน้องขุนศึกเข้ากลุ่มนั้นได้เลย');
  }
  setAllowedGroup_(id, false);
  const left = leaveChat_(id);
  forgetGroup_(id);
  return '⛔ ยกเลิกกลุ่ม "' + name + '" แล้วค่ะ' + (left ? ' — น้องขุนศึกออกจากกลุ่มแล้ว' : '') +
    '\n(ถ้ามีคนเชิญกลับ น้องขุนศึกจะแจ้งไม่อนุญาตและออกเอง)';
}

// ---------------------------------------------------------------- ใครแอดน้องขุนศึกเป็นเพื่อน (บันทึกไว้ให้ห้องสั่งการดู)

const FRIEND_SHEET = 'เพื่อนบอท';
const FRIEND_HEADERS = ['แอดครั้งแรก', 'userId', 'ชื่อ LINE', 'สถานะ', 'ทักส่วนตัว (ครั้ง)', 'ล่าสุด'];

/** แอดเพื่อน / บล็อก / ทักส่วนตัว → เก็บในแท็บ "เพื่อนบอท" (1 แถวต่อคน) */
function recordFriend_(ev, found) {
  const uid = ev.source && ev.source.userId;
  if (!uid) return;
  const now = now_();
  const name = ev.type === 'unfollow' ? '' : lineDisplayName_(ev.source);
  withLock_(function () {
    const sh = sheet_(FRIEND_SHEET, FRIEND_HEADERS);
    const data = sh.getDataRange().getValues();
    let i = -1;
    for (let r = 1; r < data.length; r++) if (data[r][1] === uid) { i = r; break; }
    const row = i > 0 ? data[i].slice(0, FRIEND_HEADERS.length) : [found ? 'ก่อนเริ่มบันทึก' : now, uid, '', 'เป็นเพื่อน', 0, now];
    if (name && name !== 'สมาชิก') row[2] = name;
    if (ev.type === 'follow') row[3] = 'เป็นเพื่อน';
    if (ev.type === 'unfollow') row[3] = 'บล็อก/ลบเพื่อน';
    if (ev.type === 'message') row[4] = (Number(row[4]) || 0) + 1;
    row[5] = now;
    if (i > 0) sh.getRange(i + 1, 1, 1, FRIEND_HEADERS.length).setValues([row]);
    else sh.appendRow(row);
  });
}

/** คนที่พิมพ์ในกลุ่มที่อนุญาต — ไว้ตรวจว่าใครแอดน้องขุนศึกเป็นเพื่อน (บัญชีไม่ยืนยันดึงรายชื่อเพื่อนจาก LINE ไม่ได้) */
function rememberSeenUser_(source) {
  const uid = source && source.userId;
  if (!uid) return;
  const cache = CacheService.getScriptCache();
  if (cache.get('seen_' + uid)) return;
  cache.put('seen_' + uid, '1', 21600);
  const list = jsonListProp_('SEEN_USERS');
  if (list.indexOf(uid) >= 0) return;
  list.push(uid);
  setProp_('SEEN_USERS', JSON.stringify(list.slice(-400)));
}

/** userId ทุกคนที่น้องขุนศึกเคยเห็น: คนพิมพ์ในกลุ่ม · ผู้ดูแล · บันทึกเข้าพบ · งาน */
function knownUserIds_() {
  const ids = jsonListProp_('SEEN_USERS').concat(jsonListProp_('ADMIN_USERS'));
  const ss = spreadsheet_();
  const col = function (name, header) {
    const sh = ss.getSheetByName(name);
    if (!sh) return;
    const v = sh.getDataRange().getValues();
    const c = v.length ? v[0].indexOf(header) : -1;
    if (c < 0) return;
    v.slice(1).forEach(function (r) { String(r[c] || '').split(/[\s,]+/).forEach(function (x) { if (/^U[0-9a-f]{32}$/i.test(x) || /^U\w+$/.test(x)) ids.push(x); }); });
  };
  try { col(VISIT_SHEET, 'userId'); } catch (e) { /* ignore */ }
  try { col(TASK_SHEET, 'userIds'); } catch (e) { /* ignore */ }
  return uniq_(ids.filter(Boolean));
}

/** ตรวจคนที่เคยเห็นว่าเป็นเพื่อนไหม: /profile ตอบ 200 เฉพาะคนที่แอดเพื่อนไว้ (ไม่บล็อก) */
function discoverFriends_() {
  const sh = spreadsheet_().getSheetByName(FRIEND_SHEET);
  const have = sh ? sh.getDataRange().getValues().map(function (r) { return r[1]; }) : [];
  const cache = CacheService.getScriptCache();
  const all = knownUserIds_();
  let checked = 0;
  let found = 0;
  all.filter(function (id) { return have.indexOf(id) < 0 && !cache.get('notfriend_' + id); }).slice(0, 60).forEach(function (id) {
    checked++;
    const res = lineFetch_('/profile/' + id, 'get', null, true);
    if (res.code === 200) {
      found++;
      recordFriend_({ type: 'follow', source: { type: 'user', userId: id } }, true);
    } else {
      cache.put('notfriend_' + id, '1', 21600);
    }
  });
  return { known: all.length, checked: checked, found: found };
}

function fmtDayTime_(d) {
  return d && typeof d.getTime === 'function' ? d.getDate() + ' ' + TH_MONTHS_SHORT[d.getMonth()] + ' ' + String(d.getFullYear() + 543).slice(-2) + ' ' + fmtTime_(d) : '-';
}

/** ห้องสั่งการ: "ใครแอดบอท" — รายชื่อคนที่แอดน้องขุนศึก + จำนวนเพื่อนทั้งหมดจาก LINE */
function friendsCard_(now) {
  // บัญชีที่ยืนยันแล้ว (Verified/Premium) ดึงรายชื่อเพื่อนทั้งหมดจาก LINE ได้ → เติมคนที่แอดก่อนเริ่มบันทึก
  try {
    const res = lineFetch_('/followers/ids?limit=300', 'get', null, true);
    if (res.code === 200) {
      const ids = JSON.parse(res.body).userIds || [];
      const sh0 = spreadsheet_().getSheetByName(FRIEND_SHEET);
      const have = sh0 ? sh0.getDataRange().getValues().map(function (r) { return r[1]; }) : [];
      ids.filter(function (id) { return have.indexOf(id) < 0; }).slice(0, 30).forEach(function (id) {
        recordFriend_({ type: 'follow', source: { type: 'user', userId: id } });
      });
    }
  } catch (e) { console.error('ดึงรายชื่อเพื่อนไม่ได้: ' + (e && e.message || e)); }
  let disc = { known: 0 };
  try { disc = discoverFriends_(); } catch (e) { console.error('ตรวจเพื่อนไม่ได้: ' + (e && e.message || e)); }
  // จำนวนเพื่อนทั้งหมด (ทุกบัญชีดูได้ · ข้อมูลถึงเมื่อวาน)
  let stat = null;
  try {
    const y = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
    const res = lineFetch_('/insight/followers?date=' + y.getFullYear() + pad2_(y.getMonth() + 1) + pad2_(y.getDate()), 'get', null, true);
    if (res.code === 200) {
      const j = JSON.parse(res.body);
      if (j.status === 'ready') stat = j;
    }
  } catch (e) { /* ignore */ }
  const sh = spreadsheet_().getSheetByName(FRIEND_SHEET);
  const rows = sh ? sh.getDataRange().getValues().slice(1).filter(function (r) { return r[1]; }) : [];
  rows.sort(function (a, b) { return (b[5] && b[5].getTime ? b[5].getTime() : 0) - (a[5] && a[5].getTime ? a[5].getTime() : 0); });
  const body = [];
  if (stat) {
    body.push(fxKV_([
      ['เพื่อนทั้งหมด (LINE นับ)', fmtNum_(Number(stat.followers) || 0, 0) + ' คน', { bold: true }],
      ['บล็อกแล้ว', fmtNum_(Number(stat.blocks) || 0, 0) + ' คน'],
    ], { margin: 'none' }));
  }
  if (rows.length) {
    body.push(fxSection_('👤 คนที่แอด / ทักส่วนตัว (' + rows.length + ' คน)'));
    body.push(fxTable_([{ label: 'ชื่อ', flex: 5, wrap: true }, { label: 'แอดเมื่อ', flex: 4 }, { label: 'ทัก', flex: 1, align: 'end' }, { label: 'สถานะ', flex: 3, align: 'end' }],
      rows.slice(0, 40).map(function (r) {
        const active = r[3] !== 'บล็อก/ลบเพื่อน';
        return [{ t: r[2] || '(ไม่ทราบชื่อ)' }, typeof r[0] === 'string' ? { t: r[0], color: FX.muted } : fmtDayTime_(r[0]),
          String(Number(r[4]) || 0), { t: active ? 'เพื่อน' : 'บล็อก', color: active ? FX.text : FX.muted }];
      }), { margin: 'sm' }));
    if (rows.length > 40) body.push(fxNote_('แสดง 40 คนล่าสุด · ทั้งหมดดูในแท็บ "' + FRIEND_SHEET + '" ของชีทบอท'));
  } else {
    body.push(fxNote_('ยังไม่มีใครแอด/ทักส่วนตัว หลังเริ่มบันทึก'));
  }
  const active = rows.filter(function (r) { return r[3] !== 'บล็อก/ลบเพื่อน'; }).length;
  const unknown = stat ? Math.max(0, (Number(stat.followers) || 0) - (Number(stat.blocks) || 0) - active) : 0;
  if (unknown) {
    body.push(fxNote_('❓ ยังไม่ทราบชื่ออีก ' + unknown + ' คน — เป็นคนที่ไม่เคยพิมพ์ในกลุ่มทีมเลย ' +
      'น้องขุนศึกจะรู้ชื่อเมื่อคนนั้นพิมพ์ในกลุ่ม หรือทักส่วนตัวมา', FX.amber));
  }
  body.push(fxNote_('ตรวจจากคนที่เคยพิมพ์ในกลุ่มทีม ' + disc.known + ' คน · "ก่อนเริ่มบันทึก" = แอดไว้ก่อนอัปเดตนี้ (ไม่ทราบวันที่)'));
  body.push(fxNote_('🔒 ทุกคนที่ทักส่วนตัว ได้แค่ข้อความ "ไม่อนุญาต" — ไม่เห็นข้อมูลใด ๆ'));
  return fxMessage_('👤 คนที่แอดน้องขุนศึก ' + rows.length + ' คน', fxBubble_({
    title: '👤 ใครแอดน้องขุนศึกบ้าง', lines: ['ข้อมูล ณ ' + fmtDayTime_(now)], body: body,
    footer: 'แท็บ "' + FRIEND_SHEET + '" ในชีทบอท = รายชื่อเต็ม + userId',
  }));
}

// ---------- Orders.gs ----------
/**
 * งานที่ต้องส่ง (สั่งจากห้องสั่งการ / ห้องขุนศึก)
 *  - ห้องสั่งการ: สั่งงาน <งาน> [กำหนดส่ง]  (หลายงานพิมพ์บรรทัดละงาน) → จด + แจ้งทุกกลุ่ม @All พร้อมลิงก์
 *  - ทุกกลุ่ม:    การส่งงาน → งานค้างส่ง + กำหนดส่ง + ปุ่มไฟล์ข้อมูลลูกปลา / ผลการเลี้ยง
 *  - ห้องสั่งการ: ติดตามงานค้างส่ง [เลขกลุ่ม] → แจ้งซ้ำทุกกลุ่ม @All · ส่งครบ 2 / ยกเลิกงาน 2
 * เก็บที่ชีท "งานสั่งการ" ในสเปรดชีตของบอท
 */

const ORDER_SHEET = 'งานสั่งการ';
const ORDER_HEADERS = ['ID', 'งาน', 'กำหนดส่ง', 'สถานะ', 'สั่งโดย', 'สั่งเมื่อ', 'ปิดเมื่อ', 'ปิดโดย'];
const ORDER_OPEN = 'ค้างส่ง';
const ORDER_DONE = 'ส่งครบ';
const ORDER_CANCEL = 'ยกเลิก';

function readOrders_() {
  return rows_(sheet_(ORDER_SHEET, ORDER_HEADERS)).map(function (r) {
    const v = r.v;
    return { row: r.row, id: Number(v[0]), text: String(v[1] || ''), due: toDate_(v[2]), status: String(v[3] || ORDER_OPEN),
      by: String(v[4] || ''), at: toDate_(v[5]) };
  });
}

/** งานค้างส่ง เรียงตามกำหนดส่ง (ไม่มีกำหนด ไว้ท้าย) */
function pendingOrders_() {
  try {
    return readOrders_().filter(function (o) { return o.status === ORDER_OPEN; }).sort(function (a, b) {
      return (a.due ? a.due.getTime() : Infinity) - (b.due ? b.due.getTime() : Infinity) || a.id - b.id;
    });
  } catch (e) {
    console.error('อ่านงานสั่งการ: ' + (e && e.message || e));
    return [];
  }
}

/** "ส่งลูกปลา ภายในศุกร์นี้" → กำหนดส่ง = วันที่อ่านได้ (ไม่มี = ไม่กำหนด) */
function orderDue_(text, now) {
  const w = whenLine_(String(text || '').replace(/[๐-๙]/g, function (c) { return String(c.charCodeAt(0) - 0x0E50); })
    .replace(/(ภายใน|ก่อน|ไม่เกิน)(?=\S)/g, '$1 ').replace(/\s+/g, ' ').trim(), now);
  return w.date && !w.past ? startOfDay_(w.date) : null;
}

/** "กำหนดส่ง ศ. 11 ธ.ค. · อีก 7 วัน" / "เลยกำหนด 2 วัน" */
function orderDueText_(o, now) {
  if (!o.due) return 'ไม่กำหนดวันส่ง';
  const d = dayDiff_(o.due, now);
  return 'กำหนดส่ง ' + fmtDate_(o.due) + ' · ' + (d > 1 ? 'อีก ' + d + ' วัน' : d === 1 ? 'พรุ่งนี้' : d === 0 ? 'วันนี้' : 'เลยกำหนด ' + (-d) + ' วัน');
}

/** ห้องสั่งการ: สั่งงาน <งาน> — จด แล้วแจ้งทุกกลุ่ม @All */
function addOrdersCommand_(ctx, text, quiet) {
  if (!adminAllowed_(ctx)) return null;
  const lines = String(text || '').split(/\r?\n/).map(function (l) { return l.replace(/^\s*(?:[-•*]|\d{1,2}[.)])\s*/, '').trim(); }).filter(Boolean);
  if (!lines.length) {
    const w = quiet ? 'จดงาน' : 'สั่งงาน';
    return 'พิมพ์ ' + w + ' ตามด้วยงานที่ต้องส่งค่ะ เช่น\n' + w + ' ส่งข้อมูลลูกปลา ภายในศุกร์นี้\n(หลายงานพิมพ์บรรทัดละงาน · ใส่วันที่ = กำหนดส่ง' +
      (quiet ? ' · จดไว้ก่อน ยังไม่แจ้งกลุ่ม)' : ' · แจ้งกลุ่ม @All ทันที)');
  }
  const by = ctx.senderInfo().name;
  const added = withLock_(function () {
    const sh = sheet_(ORDER_SHEET, ORDER_HEADERS);
    let id = nextId_(sh);
    return lines.slice(0, 10).map(function (line) {
      const o = { id: id++, text: truncate_(line, 300), due: orderDue_(line, ctx.now), status: ORDER_OPEN, by: by, at: ctx.now };
      sh.appendRow([o.id, sheetText_(o.text), o.due || '', o.status, o.by, o.at, '', '']);
      return o;
    });
  });
  const list = added.map(function (o) { return '#' + o.id + ' ' + truncate_(o.text, 80) + '\n   ' + orderDueText_(o, ctx.now); }).join('\n');
  // จดงาน = จำไว้ก่อน ยังไม่แจ้งกลุ่ม → พร้อมแล้วพิมพ์ ติดตามงานค้างส่ง
  if (quiet) {
    return '📝 จดงานไว้แล้วค่ะ (ยังไม่แจ้งกลุ่ม)\n' + list +
      '\n\nพร้อมแจ้งทีม: ติดตามงานค้างส่ง (ส่งทุกงานค้าง + @All)\nดูงาน: การส่งงาน · ยกเลิก: ยกเลิกงาน ' + added[0].id;
  }
  const sent = broadcastOrders_(added, ctx, '📤 งานที่ต้องส่ง');
  return '✅ จดงานที่ต้องส่งแล้วค่ะ\n' + added.map(function (o) { return '#' + o.id + ' ' + truncate_(o.text, 80) + '\n   ' + orderDueText_(o, ctx.now); }).join('\n') +
    '\n\n' + sent + '\n\nดูงาน: การส่งงาน · แจ้งซ้ำ: ติดตามงานค้างส่ง · ส่งครบแล้ว: ส่งครบ ' + added[0].id;
}

/** ข้อความ @All รายการงาน + ลิงก์ไฟล์ลูกปลา/ผลการเลี้ยง → กลุ่มประกาศ (หรือทุกกลุ่ม / เฉพาะกลุ่มที่ระบุ) */
function broadcastOrders_(list, ctx, head, only) {
  const now = ctx.now;
  const text = ['@All ' + head].concat(list.map(function (o, i) {
    const late = o.due && dayDiff_(o.due, now) < 0;
    return (i + 1) + ') ' + o.text + '\n   ' + (late ? '⚠️ ' : '🗓️ ') + orderDueText_(o, now);
  })).concat([''], linkLines_(sectionLinks_(SUBMIT_LINK_KEYS, false)), ['ดูงานทั้งหมด พิมพ์: การส่งงาน']).join('\n');
  const groups = only || (announceGroups_().length ? announceGroups_() : null);
  return broadcast_([reminderMessage_(text.replace(/\n{3,}/g, '\n\n'))], 'แจ้งงาน', { only: groups, hint: 'ส่งเฉพาะกลุ่ม: ติดตามงานค้างส่ง 2 3' });
}

/** ทุกกลุ่ม: การส่งงาน — งานค้างส่ง + ปุ่มไฟล์ */
function ordersCard_(now, control) {
  const list = pendingOrders_();
  const body = [];
  if (!list.length) body.push(fxNote_('ยังไม่มีงานค้างส่งค่ะ 🎉', FX.green));
  list.slice(0, 15).forEach(function (o, i) {
    const d = o.due ? dayDiff_(o.due, now) : null;
    const color = d === null ? FX.sub : d < 0 ? FX.red : d <= 1 ? '#B45309' : FX.green;
    body.push(fxBox_('horizontal', [
      fxText_('#' + o.id, { size: 'xs', color: FX.muted, flex: 1 }),
      fxBox_('vertical', [
        fxText_(o.text, { size: 'sm', color: FX.text, wrap: true }),
        fxText_((d !== null && d < 0 ? '⚠️ ' : '🗓️ ') + orderDueText_(o, now), { size: 'xs', color: color, wrap: true }),
      ], { flex: 8 }),
    ], { margin: i ? 'md' : 'none', spacing: 'sm' }));
  });
  if (list.length > 15) body.push(fxNote_('และอีก ' + (list.length - 15) + ' งาน'));
  body.push(fxSep_('lg'));
  body.push(fxSection_('ไฟล์สำหรับส่งงาน'));
  linkButtons_(sectionLinks_(SUBMIT_LINK_KEYS, false)).forEach(function (b) { body.push(b); });
  return fxMessage_('📤 การส่งงาน · ค้างส่ง ' + list.length + ' งาน', fxBubble_({
    title: '📤 การส่งงาน',
    lines: [list.length ? 'งานค้างส่ง ' + list.length + ' งาน · ตามที่หัวหน้าสั่งไว้' : 'งานที่หัวหน้าสั่งไว้'],
    body: body,
    footer: control
      ? 'สั่งงานเพิ่ม: สั่งงาน <งาน> ภายใน 10/12 · ปิดงาน: ส่งครบ 2 · ยกเลิกงาน 2\nแจ้งทุกกลุ่ม + @All: ติดตามงานค้างส่ง'
      : 'กรอกข้อมูลในไฟล์ด้านบน (ล็อกอินบัญชีบริษัท) · ดูบันทึก: ดูบันทึก',
  }));
}

/** ห้องสั่งการ: ติดตามงานค้างส่ง [เลข/ชื่อกลุ่ม] */
function followOrdersCommand_(ctx, argText) {
  if (!adminAllowed_(ctx)) return null;
  const list = pendingOrders_();
  if (!list.length) return '🎉 ไม่มีงานค้างส่งค่ะ\nสั่งงานใหม่: สั่งงาน <งาน> ภายใน 10/12';
  let only = null;
  const q = String(argText || '').trim();
  if (q) {
    const r = resolveGroupList_(q);
    if (r.error) return r.error + '\n\nยังไม่ได้ส่งค่ะ · รูปแบบ: ติดตามงานค้างส่ง 2 3';
    only = r.all ? null : r.ids;
  }
  return broadcastOrders_(list.slice(0, 15), ctx, '⏰ ติดตามงานค้างส่ง ' + list.length + ' งาน', only);
}

/** ห้องสั่งการ: ส่งครบ 2 3 / ยกเลิกงาน 2 */
function closeOrdersCommand_(ctx, args, status) {
  if (!adminAllowed_(ctx)) return null;
  const ids = parseIds_(args);
  if (!ids.length) return 'ใส่เลขงานด้วยค่ะ เช่น ' + (status === ORDER_DONE ? 'ส่งครบ 2' : 'ยกเลิกงาน 2') + ' (ดูเลข: การส่งงาน)';
  const by = ctx.senderInfo().name;
  const done = [];
  const miss = [];
  withLock_(function () {
    const sh = sheet_(ORDER_SHEET, ORDER_HEADERS);
    const all = readOrders_();
    ids.forEach(function (id) {
      const o = all.find(function (x) { return x.id === id && x.status === ORDER_OPEN; });
      if (!o) { miss.push(id); return; }
      sh.getRange(o.row, 4, 1, 5).setValues([[status, o.by, o.at, ctx.now, by]]);
      done.push(o);
    });
  });
  const lines = done.map(function (o) { return (status === ORDER_DONE ? '✅ ส่งครบ' : '🗑️ ยกเลิก') + ' #' + o.id + ' ' + truncate_(o.text, 60); });
  if (miss.length) lines.push('⚠️ ไม่พบงานค้างส่ง #' + miss.join(', #') + ' (ดูเลข: การส่งงาน)');
  const left = pendingOrders_().length;
  return lines.join('\n') + (done.length ? '\nเหลืองานค้างส่ง ' + left + ' งาน' : '');
}

// ---------- Brands.gs ----------
/**
 * โหมดแบรนด์ — เขตไหนขายแบรนด์อะไร ให้ปลาชนิดไหน
 *
 * ใช้ 2 ไฟล์ (ส่งในห้องสั่งการ บอทรู้เองจากหัวตาราง):
 *   1) ไฟล์จับคู่สินค้า: Material Code | Material Description | Brand | Remark (ชนิดปลาที่ใช้จริง)
 *      → แท็บ "จับคู่แบรนด์" (แก้ในชีทเองได้ · ส่งไฟล์ใหม่ = อัปเดตเฉพาะรหัสที่อยู่ในไฟล์)
 *   2) ไฟล์ยอดรายสินค้า: Date | Area_New | bill_type | mat | Volume (Ton) | Value (฿)
 *      → แท็บ "ยอดแบรนด์" รวมเป็น วันที่ × เขต × ลูกค้า (+ เซลส์) × รหัสสินค้า
 * แยกจาก SalesMTD/SalesData ทั้งหมด — ยอดรายเขต/ลูกค้าไม่เปลี่ยน
 *
 * ดู: แบรนด์ · แบรนด์ F3 · แบรนด์ ปลานิล · แบรนด์ <ชื่อแบรนด์> · ต่อท้ายเดือนได้ (แบรนด์ F3 พ.ย.)
 * รายลูกค้า: แบรนด์ <ชื่อลูกค้า> · แบรนด์ ลูกค้า F3 · แบรนด์ ลูกค้า ปลานิล F3 · แบรนด์ ลูกค้า โปรฟีด
 * รายเซลส์: แบรนด์ <ชื่อเซลส์> · แบรนด์ เซลส์ F3
 */

const BRAND_MAP_SHEET = 'จับคู่แบรนด์';
const BRAND_MAP_HEADERS = ['รหัสสินค้า', 'ชื่อสินค้า', 'แบรนด์', 'ชนิดปลา', 'อัปเดตเมื่อ'];
const BRAND_SALES_SHEET = 'ยอดแบรนด์';
const BRAND_SALES_HEADERS = ['วันที่', 'เขต', 'รหัสสินค้า', 'ชื่อสินค้า', 'ตัน', 'บาท', 'ลูกค้า', 'เซลส์'];
const BRAND_INDEX_KEY = 'brand_index_v1';
const BRAND_NONE = 'ยังไม่จับคู่';
/** ใบลดหนี้ราคา: มีกก.ติดลบทั้งที่ของไม่ได้คืน → ไม่นับ (ใบรับคืนสินค้า ZRED นับตามจริง) */
const BRAND_SKIP_BILLS = ['ZCND'];

const BRAND_COLS = {
  code: ['mat', 'matcode', 'materialcode', 'materialid', 'materialno', 'materialnumber', 'รหัสสินค้า'],
  desc: ['materialdescription', 'materialname', 'ชื่อสินค้า', 'สินค้า', 'description'],
  brand: ['brand', 'แบรนด์', 'ยี่ห้อ'],
  // Remark = ชนิดปลาที่ทีมยืนยันแล้ว
  species: ['ชนิดปลา', 'ชนิดสัตว์น้ำ', 'สายพันธุ์', 'remark', 'species'],
  type: ['billtype', 'billingtype', 'ประเภทบิล'],
  cancel: ['cancelled', 'canceled', 'ยกเลิก'],
};

/** คำที่ใช้เรียกชนิดปลา (อังกฤษ / สะกดต่าง) → คำในชื่อชนิดปลา */
const SPECIES_SYNONYMS = { tilapia: 'นิล', seabass: 'กะพง', 'กระพง': 'กะพง', frog: 'กบ', catfish: 'ดุก', snakehead: 'ช่อน', gourami: 'สลิด', 'แฟนซีคาร์ป': 'สวยงาม', 'ปลาวัยอ่อน': 'ลูกปลา' };

// ---------------------------------------------------------------- อ่านไฟล์

function brandCode_(v) {
  return cleanText_(v).toUpperCase();
}

/** "Seabass : ปลากะพง" → "ปลากะพง" · "ลูกปลา " → "ลูกปลา" · "สลิด" → "ปลาสลิด" */
function speciesName_(v) {
  let s = cleanText_(v);
  const m = s.match(/^[^:ก-๙]*:\s*([ก-๙].*)$/);
  if (m) s = m[1];
  return /^(?:สลิด|ช่อน|ดุก|นิล|กะพง|ทับทิม|สวยงาม)/.test(s) ? 'ปลา' + s : s;
}

/** หัวตาราง → index ของคอลัมน์ที่โหมดแบรนด์ใช้ */
function brandColumns_(header) {
  const h = (header || []).map(function (x) { return normHeader_(x).replace(/฿|baht$/g, ''); });
  const find = function (names) {
    for (let i = 0; i < names.length; i++) {
      const at = h.indexOf(normHeader_(names[i]));
      if (at >= 0) return at;
    }
    return -1;
  };
  const vol = COLUMN_ALIASES.ton.map(normHeader_);
  const isKg = function (x) { return /kg|กก|กิโล/.test(x); };
  const c = { date: find(COLUMN_ALIASES.date), zone: find(COLUMN_ALIASES.team), amount: find(COLUMN_ALIASES.amount), customer: find(COLUMN_ALIASES.customer), sales: find(COLUMN_ALIASES.sales) };
  Object.keys(BRAND_COLS).forEach(function (k) { c[k] = find(BRAND_COLS[k]); });
  c.ton = h.findIndex(function (x) { return !isKg(x) && (vol.indexOf(x) >= 0 || /volume.*ton$/.test(x)); });
  c.kg = h.findIndex(function (x) { return isKg(x) && (vol.indexOf(x) >= 0 || /volume.*kg$/.test(x)); });
  return c;
}

/** หาไฟล์โหมดแบรนด์ในทุกชีต → { map: { cols, rows }, sales: { cols, rows } } หรือ null */
function findBrandTables_(tables) {
  const out = {};
  (tables || []).forEach(function (table) {
    for (let i = 0; i < Math.min((table || []).length, 30); i++) {
      const c = brandColumns_(table[i]);
      if (c.code < 0) continue;
      if (c.zone >= 0 && (c.ton >= 0 || c.kg >= 0)) {
        if (!out.sales) out.sales = { cols: c, rows: table.slice(i + 1) };
        return;
      }
      if (c.zone < 0 && c.brand >= 0 && c.species >= 0) {
        if (!out.map) out.map = { cols: c, rows: table.slice(i + 1) };
        return;
      }
    }
  });
  return out.map || out.sales ? out : null;
}

/** นำเข้าไฟล์แบรนด์ (จับคู่ และ/หรือ ยอด) → ข้อความสรุป */
function importBrandTables_(found, fileName, asOf) {
  const parts = [];
  if (found.map) parts.push(importBrandMap_(found.map, fileName));
  if (found.sales) parts.push(importBrandSales_(found.sales, fileName, asOf));
  CacheService.getScriptCache().remove(BRAND_INDEX_KEY);
  return parts.join('\n\n');
}

function importBrandMap_(t, fileName) {
  const c = t.cols;
  const items = {};
  t.rows.forEach(function (r) {
    const code = brandCode_(r[c.code]);
    const brand = cleanText_(r[c.brand]);
    if (!code || !brand) return;
    items[code] = { code: code, desc: c.desc >= 0 ? cleanText_(r[c.desc]) : '', brand: brand, species: speciesName_(r[c.species]) };
  });
  const list = Object.keys(items).map(function (k) { return items[k]; });
  if (!list.length) return '⚠️ ไฟล์จับคู่แบรนด์ไม่มีรายการที่อ่านได้ค่ะ (ต้องมี Material Code และ Brand)';
  saveBrandMap_(list);
  const bySpecies = {};
  list.forEach(function (x) { const s = x.species || BRAND_NONE; bySpecies[s] = (bySpecies[s] || 0) + 1; });
  const brands = uniq_(list.map(function (x) { return x.brand; }));
  return '✅ จับคู่แบรนด์กับชนิดปลาแล้วค่ะ' + (fileName ? '\n📄 ' + fileName : '') +
    '\n📋 ' + fmtNum_(list.length, 0) + ' สินค้า · ' + brands.length + ' แบรนด์\n\n🐟 จำนวนสินค้าแต่ละชนิดปลา\n' +
    Object.keys(bySpecies).sort(function (a, b) { return bySpecies[b] - bySpecies[a]; })
      .map(function (s) { return '• ' + s + ' ' + bySpecies[s]; }).join('\n') +
    '\n\nแก้การจับคู่ได้ที่แท็บ "' + BRAND_MAP_SHEET + '" ในชีทของบอท' +
    (readBrandSales_().length ? '' : '\nต่อไปส่งไฟล์ยอดรายสินค้า (มีคอลัมน์ mat และ Area_New) แล้วพิมพ์ แบรนด์ ได้เลยค่ะ');
}

/** เพิ่ม/ทับเฉพาะรหัสที่ส่งมา — ค่าว่างไม่ทับของเดิม */
function saveBrandMap_(list) {
  withLock_(function () {
    const sh = sheet_(BRAND_MAP_SHEET, BRAND_MAP_HEADERS);
    const width = BRAND_MAP_HEADERS.length;
    const rows = sh.getDataRange().getValues().slice(1).filter(function (r) { return brandCode_(r[0]); })
      .map(function (r) { const x = r.slice(0, width); while (x.length < width) x.push(''); return x; });
    const at = {};
    rows.forEach(function (r, i) { at[brandCode_(r[0])] = i; });
    list.forEach(function (x) {
      const old = at[x.code] === undefined ? null : rows[at[x.code]];
      const row = [x.code, x.desc || (old ? old[1] : ''), x.brand || (old ? old[2] : ''), x.species || (old ? old[3] : ''), now_()];
      if (old) rows[at[x.code]] = row;
      else { at[x.code] = rows.length; rows.push(row); }
    });
    sh.clearContents();
    sh.getRange(1, 1, rows.length + 1, width).setValues([BRAND_MAP_HEADERS].concat(rows));
  });
}

/** ไฟล์ยอดรายสินค้า → รวมเป็น วันที่ × เขต × ลูกค้า × รหัสสินค้า แล้วแทนที่ช่วงวันที่เดียวกันของเขตที่อยู่ในไฟล์ */
function importBrandSales_(t, fileName, asOf) {
  const c = t.cols;
  const order = c.date >= 0 ? detectDateOrder_(t.rows.map(function (r) { return r[c.date]; })) : 'DMY';
  const agg = {};
  const zones = {};
  const skip = { count: 0, ton: 0 };
  let from = null;
  let to = null;
  let raw = 0;
  t.rows.forEach(function (r) {
    const code = brandCode_(r[c.code]);
    const zone = normZone_(r[c.zone]);
    const v = parseNumber_(r[c.ton >= 0 ? c.ton : c.kg]);
    if (!code || isTotalRow_(r) || isNaN(v) || !/^F[1-5]$/.test(zone)) return; // เอาเฉพาะ F1–F5
    const date = c.date >= 0 ? parseSheetDate_(r[c.date], order) : asOf;
    if (!date) return;
    if (c.cancel >= 0 && !/^(?:#|0|n|no|false|)$/i.test(cleanText_(r[c.cancel]))) return; // บิลที่ยกเลิก
    if (!from || date < from) from = date;
    if (!to || date > to) to = date;
    zones[zone] = true;
    const ton = c.ton >= 0 ? v : v / 1000;
    if (c.type >= 0 && BRAND_SKIP_BILLS.indexOf(cleanText_(r[c.type]).toUpperCase()) >= 0) { skip.count++; skip.ton += ton; return; }
    const customer = c.customer >= 0 ? cleanText_(r[c.customer]) : '';
    const sales = c.sales >= 0 ? normPic_(r[c.sales]) : '';
    const k = date.getTime() + '|' + zone + '|' + code + '|' + customer + '|' + sales;
    const a = agg[k] || (agg[k] = { date: date, zone: zone, code: code, customer: customer, sales: sales, desc: c.desc >= 0 ? cleanText_(r[c.desc]) : '', ton: 0, amt: 0 });
    const amt = c.amount >= 0 ? parseNumber_(r[c.amount]) : NaN;
    a.ton += ton;
    a.amt += isNaN(amt) ? 0 : amt;
    raw++;
  });
  const rows = Object.keys(agg).map(function (k) { return agg[k]; });
  if (!rows.length) return '⚠️ ไฟล์ยอดรายสินค้าไม่มีแถวของ F1–F5 ที่อ่านได้ค่ะ — ยังไม่ได้นำเข้านะคะ';
  // ไฟล์ไม่มีวันที่ = ยอดสะสมทั้งเดือน → แทนที่ทั้งเดือน
  const start = c.date >= 0 ? from : new Date(asOf.getFullYear(), asOf.getMonth(), 1);
  const end = c.date >= 0 ? to : new Date(asOf.getFullYear(), asOf.getMonth() + 1, 0);
  const old = replaceBrandSales_(rows, start, end, zones);
  const ton = sumField_(rows, 'ton');
  const map = readBrandMap_();
  const lines = ['✅ นำเข้ายอดแบรนด์แล้วค่ะ'];
  if (fileName) lines.push('📄 ' + fileName);
  lines.push('📆 ' + brandRangeLabel_(from, to) + ' · ' + Object.keys(zones).sort().join(' '));
  lines.push('📋 ' + fmtTon_(ton) + ' ตัน' + (c.amount >= 0 ? ' · ' + fmtMB_(sumField_(rows, 'amt')) + ' ล้านบาท' : '') +
    ' · ' + uniq_(rows.map(function (r) { return r.code; })).length + ' สินค้า' +
    (c.customer >= 0 ? ' · ' + uniq_(rows.map(function (r) { return r.customer; })).length + ' ลูกค้า' : '') + ' (' + fmtNum_(raw, 0) + ' รายการ)');
  if (skip.count) lines.push('ℹ️ ไม่นับใบลดหนี้ราคา (' + BRAND_SKIP_BILLS.join(', ') + ') ' + fmtNum_(skip.count, 0) + ' รายการ ' + fmtSigned_(skip.ton) + ' ตัน — ของไม่ได้คืนจริง');
  if (c.customer < 0) lines.push('ℹ️ ไฟล์ไม่มีคอลัมน์ลูกค้า (Sold_to_Party) — ดูแยกรายลูกค้าไม่ได้');
  if (c.type < 0) lines.push('⚠️ ไฟล์ไม่มีคอลัมน์ bill_type — แยกใบลดหนี้ราคา (ZCND) ออกไม่ได้ ตันอาจต่ำกว่าจริง');
  if (old > 0 && ton < old * 0.9) lines.push('⚠️ ช่วงวันเดียวกัน เดิมมี ' + fmtTon_(old) + ' ตัน ไฟล์นี้น้อยกว่า — ตรวจว่าเลือกตัวกรองครบไหมนะคะ');
  lines.push('(ใช้เฉพาะโหมดแบรนด์ ไม่กระทบยอดขายรายเขต/ลูกค้า)');
  if (!Object.keys(map).length) lines.push('', '👉 ส่งไฟล์จับคู่สินค้า (Material Code · Brand · Remark) อีก 1 ไฟล์ เพื่อแยกตามชนิดปลาค่ะ');
  else {
    const miss = brandUnmapped_(rows, map);
    if (miss.length) lines.push('', '⚠️ ยังไม่จับคู่ ' + miss.length + ' สินค้า — พิมพ์ จับคู่แบรนด์ เพื่อดูและแก้ค่ะ');
  }
  return lines.join('\n');
}

/** คืนยอดตันเดิมในช่วงที่ถูกแทนที่ */
function replaceBrandSales_(rows, from, to, zones) {
  let old = 0;
  withLock_(function () {
    const sh = sheet_(BRAND_SALES_SHEET, BRAND_SALES_HEADERS);
    const width = BRAND_SALES_HEADERS.length;
    const keep = sh.getDataRange().getValues().slice(1).filter(function (r) {
      const d = parseSheetDate_(r[0], 'DMY');
      if (!d) return false;
      if (d < from || d > to || !zones[cleanText_(r[1])]) return true;
      old += parseNumber_(r[4]) || 0;
      return false;
    }).map(function (r) { const x = r.slice(0, width); while (x.length < width) x.push(''); return x; }); // แถวเก่าก่อนมีคอลัมน์ลูกค้า
    const out = [BRAND_SALES_HEADERS].concat(keep, rows.map(function (r) {
      return [r.date, r.zone, r.code, r.desc, Math.round(r.ton * 1e6) / 1e6, Math.round(r.amt * 100) / 100, r.customer, r.sales];
    }));
    sh.clearContents();
    sh.getRange(1, 1, out.length, width).setValues(out);
  });
  return old;
}

// ---------------------------------------------------------------- อ่านข้อมูลที่เก็บไว้

function readBrandMap_() {
  const sh = spreadsheet_().getSheetByName(BRAND_MAP_SHEET);
  const out = {};
  if (!sh) return out;
  sh.getDataRange().getValues().slice(1).forEach(function (r) {
    const code = brandCode_(r[0]);
    if (code) out[code] = { code: code, desc: cleanText_(r[1]), brand: cleanText_(r[2]), species: speciesName_(r[3]) };
  });
  return out;
}

function readBrandSales_() {
  const sh = spreadsheet_().getSheetByName(BRAND_SALES_SHEET);
  if (!sh) return [];
  const out = [];
  sh.getDataRange().getValues().slice(1).forEach(function (r) {
    const d = parseSheetDate_(r[0], 'DMY');
    if (!d) return;
    out.push({ date: d, zone: cleanText_(r[1]), code: brandCode_(r[2]), desc: cleanText_(r[3]), ton: parseNumber_(r[4]) || 0, amt: parseNumber_(r[5]) || 0, customer: cleanText_(r[6]), sales: cleanText_(r[7]) });
  });
  return out;
}

/** สินค้าที่มียอดแต่ยังไม่รู้แบรนด์/ชนิดปลา → [{ code, desc, ton, zones }] มาก → น้อย */
function brandUnmapped_(rows, map) {
  const m = {};
  rows.forEach(function (r) {
    const x = map[r.code];
    if (x && x.brand && x.species) return;
    const u = m[r.code] || (m[r.code] = { code: r.code, desc: r.desc, ton: 0, zones: [] });
    u.ton += r.ton;
    if (u.zones.indexOf(r.zone) < 0) u.zones.push(r.zone);
  });
  return Object.keys(m).map(function (k) { m[k].zones.sort(); return m[k]; }).sort(function (a, b) { return b.ton - a.ton; });
}

/** "1–29 ธ.ค. 69" · ข้ามเดือน = "20 พ.ย. – 5 ธ.ค. 69" */
function brandRangeLabel_(from, to) {
  const day = function (d) { return d.getDate() + ' ' + TH_MONTHS_SHORT[d.getMonth()]; };
  const yy = ' ' + String(to.getFullYear() + 543).slice(-2);
  if (from.getTime() === to.getTime()) return day(to) + yy;
  return (monthKey_(from) === monthKey_(to) ? from.getDate() + '–' + day(to) : day(from) + ' – ' + day(to)) + yy;
}

/**
 * ยอดแบรนด์ของเดือนที่ถาม (ไม่ระบุ = เดือนล่าสุดที่มีข้อมูล) — จับคู่ตอนดูทุกครั้ง แก้ชีทแล้วเห็นผลทันที
 * คืนข้อความ (string) ถ้ายังไม่มีข้อมูล
 */
function brandData_(my) {
  const all = readBrandSales_();
  if (!all.length) {
    return '🏷️ ยังไม่มียอดแบรนด์ค่ะ\nผู้ดูแลส่งไฟล์ยอดรายสินค้า (คอลัมน์ Date · Area_New · mat · bill_type · Ton) ในห้องสั่งการก่อนนะคะ';
  }
  const latest = all.reduce(function (m, r) { return r.date > m ? r.date : m; }, all[0].date);
  let key = monthKey_(latest);
  if (my) key = monthKey_(salesMonthEnd_(my, { asOf: latest }));
  const rows = all.filter(function (r) { return monthKey_(r.date) === key; });
  if (!rows.length) {
    const have = uniq_(all.map(function (r) { return monthKey_(r.date); })).sort();
    const label = function (k) { return monthLabel_(new Date(Number(k.slice(0, 4)), Number(k.slice(5)) - 1, 1)); };
    return '🏷️ ยังไม่มียอดแบรนด์ของเดือน ' + label(key) + ' ค่ะ\nเดือนที่มี: ' + have.slice(-12).map(label).join(' · ');
  }
  const map = readBrandMap_();
  const from = rows.reduce(function (m, r) { return r.date < m ? r.date : m; }, rows[0].date);
  const to = rows.reduce(function (m, r) { return r.date > m ? r.date : m; }, rows[0].date);
  rows.forEach(function (r) {
    const x = map[r.code] || {};
    r.brand = x.brand || BRAND_NONE;
    r.species = x.species || BRAND_NONE;
    if (x.desc) r.desc = x.desc;
  });
  return { rows: rows, map: map, label: brandRangeLabel_(from, to), zones: uniq_(rows.map(function (r) { return r.zone; })).sort(),
    ton: sumField_(rows, 'ton'), hasAmt: rows.some(function (r) { return r.amt; }) };
}

// ---------------------------------------------------------------- ค้นชื่อแบรนด์ / ชนิดปลา

function brandNorm_(s) {
  return normName_(s).replace(/[-_.#]/g, '');
}

/** ชื่อไทยบนถุงจากชื่อสินค้า: "อาหารปลานิล ขุนศึก2พลัส" → "ขุนศึก" */
function brandThaiName_(desc) {
  const m = cleanText_(desc).match(/^อาหาร[ก-๙]+\s+([ก-๙][ก-๙\-]{2,})/);
  return m ? m[1] : '';
}

/** ชื่อที่พิมพ์ค้นได้ → แบรนด์ (ชื่อไทยเดียวอาจเป็นหลายแบรนด์ เช่น รุ่นธรรมดา/Turbo) */
function brandNames_(map) {
  const out = {};
  const add = function (name, brand) {
    const k = brandNorm_(name);
    if (k.length < 3) return;
    const l = out[k] || (out[k] = []);
    if (l.indexOf(brand) < 0) l.push(brand);
  };
  Object.keys(map).forEach(function (c) {
    const x = map[c];
    if (!x.brand) return;
    add(x.brand, x.brand);
    add(brandThaiName_(x.desc), x.brand);
  });
  return out;
}

/** ดัชนีชื่อแบรนด์ (cache 6 ชม.) — ใช้เช็กข้อความในกลุ่มแบบเร็ว */
function brandIndex_() {
  const cache = CacheService.getScriptCache();
  const hit = cache.get(BRAND_INDEX_KEY);
  if (hit) return JSON.parse(hit);
  let names = {};
  try { names = brandNames_(readBrandMap_()); } catch (e) { console.error(e); }
  const json = JSON.stringify(names);
  if (json.length < 90000) cache.put(BRAND_INDEX_KEY, json, Object.keys(names).length ? 21600 : 600);
  return names;
}

/** พิมพ์ชื่อแบรนด์เฉย ๆ หรือต่อท้ายเขต (ไฮเทค · ไฮเทค F3) → true */
function isBrandName_(text) {
  const k = brandNorm_(String(text).replace(/\s+(?:f|fish|เขต)\s*[1-5]$/i, ''));
  return k.length >= 3 && Object.prototype.hasOwnProperty.call(brandIndex_(), k);
}

/** ชื่อแบรนด์พร้อมชื่อไทยบนถุง: "Khun Suek (ขุนศึก)" */
function brandFullName_(map, brand) {
  const m = {};
  Object.keys(map).forEach(function (c) {
    const th = map[c].brand === brand ? brandThaiName_(map[c].desc) : '';
    if (th) m[th] = (m[th] || 0) + 1;
  });
  const th = Object.keys(m).sort(function (a, b) { return m[b] - m[a]; })[0];
  return brand + (th ? ' (' + th + ')' : '');
}

/** คำค้น → แบรนด์ที่ตรง (ตรงทั้งชื่อก่อน แล้วค่อยบางส่วน · fuzzy = สะกดใกล้เคียงด้วย) */
function findBrands_(names, q, fuzzy) {
  const k = brandNorm_(q);
  if (k.length < 2) return [];
  if (Object.prototype.hasOwnProperty.call(names, k)) return names[k];
  const pick = function (keys) { return uniq_(keys.reduce(function (a, x) { return a.concat(names[x]); }, [])); };
  const part = pick(Object.keys(names).filter(function (n) { return k.length >= 3 && n.indexOf(k) >= 0; }));
  if (part.length || !fuzzy) return part;
  const near = similarNames_(k, [], Object.keys(names), 0.3);
  return near.length ? names[near[0].name] : [];
}

/** คำค้น → ชนิดปลาที่ตรง: "ปลานิล" = ทั้งบ่อดินและกระชัง · "นิลกระชัง" = กระชังอย่างเดียว */
function findSpecies_(list, q) {
  let k = normName_(q).replace(/\//g, '');
  Object.keys(SPECIES_SYNONYMS).forEach(function (s) { k = k.replace(s, SPECIES_SYNONYMS[s]); });
  const pond = /บ่อ/.test(k);
  const cage = /กระชัง/.test(k);
  k = k.replace(/บ่อดิน|บ่อ|กระชัง|ในกระชัง/g, '').replace(/^(?:อาหาร)?ปลา(?=.)/, '').replace(/^อาหาร/, '');
  if (/^ลูก/.test(k)) k = 'ลูกปลา';
  if (k.length < 2 && !(pond || cage)) return [];
  return list.filter(function (s) {
    const n = normName_(s).replace(/\//g, '');
    if (s === BRAND_NONE || (pond && !/บ่อ/.test(n)) || (cage && !/กระชัง/.test(n))) return false;
    if (k === 'นิลทับทิม' || !k) return !k || n.indexOf(k) >= 0;
    return n.indexOf(k) >= 0;
  });
}

// ---------------------------------------------------------------- คำสั่ง

/** แบรนด์ · แบรนด์ F3 · แบรนด์ ปลานิล · แบรนด์ โปรฟีด · ผสมกันได้ + เดือน (แบรนด์ F3 ปลานิล พ.ย.) */
function brandCommand_(argText, now) {
  let zone = '';
  let byCust = false;
  let bySales = false;
  let my = null;
  const text = cleanText_(argText).replace(/(^|\s)(?:fish|f|เขต|zone)\s*([1-9])(?=\s|$)/i, function (_, a, n) { zone = 'F' + n; return a; }).trim();
  const words = text.split(/\s+/).filter(function (w) {
    if (/^(?:ราย)?ลูกค้า$/.test(w)) { byCust = true; return false; }
    if (/^(?:ราย)?เซล(?:ส์|ล์|ส)?$/.test(w)) { bySales = true; return false; }
    return !!w;
  });
  // เดือนอยู่หน้าสุดหรือท้ายสุด (ไม่ไปตัดคำกลางชื่อลูกค้า)
  for (let n = 3; n >= 1 && !my; n--) {
    [words.length - n, 0].some(function (i) {
      const m = i >= 0 && i + n <= words.length ? parseMonthYear_(words.slice(i, i + n).join(' '), now) : null;
      if (m) { my = m; words.splice(i, n); }
      return !!m;
    });
  }
  const data = brandData_(my);
  if (typeof data === 'string') return data;
  const q = words.join(' ').replace(/^(?:ทั้งหมด|ทุกเขต|รวม)$/, '');
  if (zone && data.zones.indexOf(zone) < 0) return '🏷️ ยังไม่มียอดแบรนด์ของ ' + zone + ' ช่วง ' + data.label + ' ค่ะ';
  if (!Object.keys(data.map).length) return '🏷️ มียอดแล้ว แต่ยังไม่ได้จับคู่แบรนด์กับชนิดปลาค่ะ\nผู้ดูแลส่งไฟล์จับคู่สินค้า (Material Code · Brand · Remark) ในห้องสั่งการก่อนนะคะ';
  if (byCust || bySales) return brandByCustomer_(data, q, zone, { group: bySales ? 'sales' : 'customer' });
  if (!q) return brandQuick_(zone ? brandZoneCards_(data, zone) : brandOverviewCards_(data), data, zone ? 'แบรนด์ ลูกค้า ' + zone : '');
  const species = findSpecies_(uniq_(data.rows.map(function (r) { return r.species; })), q);
  const more = 'แบรนด์ ลูกค้า ' + q + (zone ? ' ' + zone : '');
  if (species.length) return brandQuick_(brandSpeciesCards_(data, species, q, zone), data, more);
  const names = brandNames_(data.map);
  const customers = uniq_(data.rows.filter(function (r) { return !zone || r.zone === zone; }).map(function (r) { return r.customer; }));
  const exact = findCustomers_(customers, q, true);
  if (exact.length) return brandQuick_(brandCustomerCards_(data, exact[0]), data);
  const reps = uniq_(data.rows.map(function (r) { return r.sales; }));
  const rep = findSalesName_(reps, q);
  if (rep) return brandByCustomer_(data, '', zone, { group: 'customer', sales: rep });
  const brandReply = function (list) { return brandQuick_(list.slice(0, 5).map(function (b) { return brandCard_(data, b, zone); }), data, more); };
  const brands = findBrands_(names, q);
  if (brands.length) return brandReply(brands);
  const found = findCustomers_(customers, q, false);
  if (found.length === 1) return brandQuick_(brandCustomerCards_(data, found[0]), data);
  if (found.length > 1) {
    return '🔎 พบลูกค้า ' + found.length + ' รายค่ะ — พิมพ์ชื่อให้ตรงขึ้นอีกนิดนะคะ\n' +
      found.slice(0, 15).map(function (n) { return '• แบรนด์ ' + n; }).join('\n') + (found.length > 15 ? '\n…' : '');
  }
  const near = findBrands_(names, q, true);
  if (near.length) return brandReply(near);
  const guess = similarNames_(q, reps, customers, 0.3)[0];
  if (guess && guess.kind === 'sales') return brandByCustomer_(data, '', zone, { group: 'customer', sales: guess.name });
  if (guess) return brandQuick_(brandCustomerCards_(data, guess.name), data);
  if (words.length > 2) return null; // แชทปกติที่ขึ้นต้นด้วย "แบรนด์"
  const top = function (key) {
    return sortedEntries_(sumBy_(data.rows, key)).map(function (e) { return e.name; }).filter(function (n) { return n !== BRAND_NONE; });
  };
  return '🔎 ไม่พบแบรนด์หรือชนิดปลา "' + q + '" ค่ะ\n\n🐟 ชนิดปลา: ' + top('species').join(' · ') + '\n\n🏷️ แบรนด์: ' + top('brand').join(' · ') +
    '\n\nเช่น แบรนด์ F3 · แบรนด์ ปลานิล · แบรนด์ ' + (top('brand')[0] || '') + ' · แบรนด์ <ชื่อลูกค้า/เซลส์> · แบรนด์ ลูกค้า F3';
}

/** หลังนำเข้าไฟล์: การ์ดภาพรวม (ถ้าข้อมูลครบทั้ง 2 ไฟล์) */
function brandAfterImport_() {
  const data = brandData_(null);
  return typeof data === 'string' || !Object.keys(data.map).length ? [] : [].concat(brandQuick_(brandOverviewCards_(data), data));
}

/** ปุ่มลัดใต้การ์ดใบสุดท้าย · more = คำสั่งของปุ่ม "รายลูกค้า" */
function brandQuick_(msgs, data, more) {
  const out = (Array.isArray(msgs) ? msgs : [msgs]).slice(0, 5);
  const labels = ['แบรนด์'].concat(data.zones.map(function (z) { return 'แบรนด์ ' + z; }),
    ['ปลากะพง', 'ปลานิล', 'กบ', 'ลูกปลา', 'ปลาดุก', 'ปลาสลิด', 'ปลาช่อน'].filter(function (s) {
      return data.rows.some(function (r) { return r.species.indexOf(s) >= 0; });
    }).map(function (s) { return 'แบรนด์ ' + s; })).slice(0, 13);
  const last = out[out.length - 1];
  const quick = withQuickReply_('-', labels).quickReply;
  if (more && brandHasCustomers_(data)) quick.items = [brandButton_('👥 รายลูกค้า', more)].concat(quick.items).slice(0, 13);
  out[out.length - 1] = typeof last === 'string' ? { type: 'text', text: last, quickReply: quick } : Object.assign({}, last, { quickReply: quick });
  return out;
}

function brandButton_(label, text) {
  return { type: 'action', action: { type: 'message', label: truncate_(label, 20), text: truncate_(text, 300) } };
}

// ---------------------------------------------------------------- รายลูกค้า

const BRAND_NO_CUSTOMER_TEXT = '👥 ยอดแบรนด์ที่เก็บไว้ยังไม่มีชื่อลูกค้า/เซลส์ค่ะ\nผู้ดูแลส่งไฟล์ยอดรายสินค้า (มีคอลัมน์ Sold_to_Party และ PIC_New) ในห้องสั่งการอีกครั้งนะคะ';

function brandHasCustomers_(data) {
  return data.rows.some(function (r) { return r.customer; });
}

/** "อาหารปลากะพง ไฮเทค #994 Turbo" → "ไฮเทค #994 Turbo" */
function brandItemName_(desc) {
  return cleanText_(desc).replace(/^(?:อาหาร[ก-๙]+|fish feed)\s+/i, '') || desc;
}

function speciesShort_(s) {
  return String(s).replace(/^ปลา(?=นิล)/, '');
}

/** ชื่อเซลส์ที่ดูแล (ไม่นับแถวที่ไม่ระบุ) */
function brandReps_(rows) {
  return uniq_(rows.map(function (r) { return r.sales; })).filter(function (n) { return n.charAt(0) !== '('; });
}

/** ลูกค้า 1 ราย: ใช้กับปลาชนิดไหน + แบรนด์ไหน เบอร์อะไร */
function brandCustomerCards_(data, name) {
  const rows = data.rows.filter(function (r) { return r.customer === name; });
  const ton = sumField_(rows, 'ton');
  const zones = uniq_(rows.map(function (r) { return r.zone; })).sort();
  const sections = [[fxSection_('🐟 ใช้กับปลาชนิดไหน'), brandShareTable_(rows, 'species', 'ชนิดปลา', data.hasAmt)]];
  const brands = sortedEntries_(sumBy_(rows, 'brand'));
  brands.forEach(function (b, i) {
    const list = rows.filter(function (r) { return r.brand === b.name; });
    const items = {};
    list.forEach(function (r) {
      const x = items[r.code] || (items[r.code] = { desc: r.desc, species: r.species, ton: 0 });
      x.ton += r.ton;
    });
    const table = fxTable_([{ label: 'เบอร์', flex: 7, wrap: true, size: 'xs' }, { label: 'ใช้กับ', flex: 5, wrap: true, size: 'xs', color: FX.sub }, { label: 'ตัน', flex: 3, align: 'end', size: 'xs' }],
      Object.keys(items).map(function (k) { return items[k]; }).filter(function (x) { return Math.abs(x.ton) >= 0.0005; })
        .sort(function (x, y) { return y.ton - x.ton; }).map(function (x) { return [brandItemName_(x.desc), speciesShort_(x.species), fmtTon_(x.ton)]; }), { margin: 'sm' });
    const head = fxSection_((b.name === BRAND_NONE ? '⚠️ ' + BRAND_NONE : '🏷️ ' + brandFullName_(data.map, b.name)) + ' · ' + fmtTon_(b.ton) + ' ตัน' +
      (brands.length > 1 && ton > 0 ? ' (' + fmtShare_(b.ton / ton * 100) + ')' : ''));
    sections.push(i ? [head, table] : [fxSep_('lg'), head, table]);
  });
  return brandCards_('🏪 ' + name, [data.label + ' · ' + fmtTon_(ton) + ' ตัน' + (data.hasAmt ? ' · ' + fmtMB_(sumField_(rows, 'amt')) + ' ล้านบาท' : ''),
    zones.join(', ') + (brandReps_(rows).length ? ' · 👤 ' + brandReps_(rows).join(', ') : '') + ' · ' + brands.length + ' แบรนด์ · ' + uniq_(rows.map(function (r) { return r.code; })).length + ' เบอร์'], sections, BRAND_FOOTER);
}

const BRAND_CUSTOMERS_MAX = 80;

/**
 * แบรนด์ ลูกค้า [เขต] [ชนิดปลา | แบรนด์]: ลูกค้าแต่ละรายซื้อเบอร์อะไร ให้ปลาชนิดไหน เซลส์คนไหนดูแล
 * o.group = 'sales' → รวมรายเซลส์ (แบรนด์ เซลส์ F3) · o.sales = เฉพาะลูกค้าของเซลส์คนนี้ (แบรนด์ <ชื่อเซลส์>)
 */
function brandByCustomer_(data, q, zone, o) {
  const bySales = o.group === 'sales';
  if (!brandHasCustomers_(data) || (bySales && !data.rows.some(function (r) { return r.sales; }))) return BRAND_NO_CUSTOMER_TEXT;
  let rows = data.rows.filter(function (r) { return r[o.group] && (!zone || r.zone === zone) && (!o.sales || r.sales === o.sales); });
  let what = '';
  let species = [];
  let brands = [];
  if (q) {
    species = findSpecies_(uniq_(data.rows.map(function (r) { return r.species; })), q);
    if (!species.length) brands = findBrands_(brandNames_(data.map), q, true);
    if (!species.length && !brands.length) return brandCommand_(q + (zone ? ' ' + zone : ''), now_()); // "แบรนด์ ลูกค้า <ชื่อลูกค้า>"
    rows = rows.filter(function (r) { return species.length ? species.indexOf(r.species) >= 0 : brands.indexOf(r.brand) >= 0; });
    what = species.length ? 'อาหาร' + (species.length === 1 ? species[0] : /^(?:ปลา|กบ|ลูก)/.test(q) ? q : 'ปลา' + q) : brands.join(' / ');
  }
  const cust = {};
  rows.forEach(function (r) {
    const c = cust[r[o.group]] || (cust[r[o.group]] = { name: r[o.group], zones: [], rows: [], ton: 0, species: {}, items: {} });
    if (c.zones.indexOf(r.zone) < 0) c.zones.push(r.zone);
    c.rows.push(r);
    c.ton += r.ton;
    c.species[r.species] = (c.species[r.species] || 0) + r.ton;
    const item = bySales ? r.brand : r.desc;
    c.items[item] = (c.items[item] || 0) + r.ton;
  });
  const list = Object.keys(cust).map(function (k) { return cust[k]; }).filter(function (c) { return Math.abs(c.ton) >= 0.0005; })
    .sort(function (a, b) { return b.ton - a.ton; });
  if (!list.length) return '👥 ' + (o.sales ? o.sales + ' ' : '') + 'ยังไม่มีลูกค้าที่ซื้อ' + (what ? ' ' + what : '') + (zone ? ' ใน ' + zone : '') + ' ช่วง ' + data.label + ' ค่ะ';
  const max = zone || q || o.sales || bySales ? BRAND_CUSTOMERS_MAX : 30;
  const show = list.slice(0, max);
  const oneSpecies = species.length === 1;
  const join = function (m, name, n) {
    const e = sortedEntries_(m).filter(function (x) { return Math.abs(x.ton) >= 0.0005; });
    return e.slice(0, n).map(function (x) { return name(x.name) + ' ' + fmtTon_(x.ton); }).join(' · ') + (e.length > n ? ' · +' + (e.length - n) + (bySales ? ' แบรนด์' : ' เบอร์') : '');
  };
  const small = function (t, color) { return fxText_(t, { size: 'xs', color: color, wrap: true, margin: 'xs' }); };
  const sections = show.map(function (c, i) {
    const n = uniq_(c.rows.map(function (r) { return r.customer; })).length;
    const reps = bySales || o.sales ? [] : brandReps_(c.rows);
    return [fxBox_('horizontal', [
      fxText_((i + 1) + '. ' + c.name + (zone ? '' : ' [' + c.zones.sort().join(' ') + ']'), { size: 'sm', weight: 'bold', color: FX.text, flex: 9, wrap: true }),
      fxText_(fmtTon_(c.ton), { size: 'sm', weight: 'bold', color: FX.text, flex: 3, align: 'end' }),
    ], { margin: i ? 'lg' : 'none' })].concat(bySales ? small('👥 ' + n + ' ราย', FX.sub) : [], reps.length ? small('👤 ' + reps.join(', '), FX.sub) : [],
      oneSpecies ? [] : small('🐟 ' + join(c.species, speciesShort_, 9), FX.green),
      small('🏷️ ' + join(c.items, bySales ? String : brandItemName_, bySales ? 6 : 4), FX.sub));
  });
  if (list.length > show.length) sections.push([fxNote_('แสดง ' + show.length + ' รายแรกจาก ' + list.length + ' ราย' + (zone ? '' : ' — ดูครบใส่เขต เช่น แบรนด์ ลูกค้า ' + (q ? q + ' ' : '') + 'F3'), FX.amber)]);
  if (o.sales) {
    // เซลส์คนเดียว: สรุปชนิดปลา + แบรนด์ ก่อนรายลูกค้า
    sections.unshift([fxSection_('🐟 ชนิดปลา'), brandShareTable_(rows, 'species', 'ชนิดปลา', data.hasAmt),
      fxSection_('🏷️ แบรนด์'), brandShareTable_(rows, 'brand', 'แบรนด์', data.hasAmt), fxSection_('👥 ลูกค้าแต่ละราย'), fxSep_('sm')]);
  }
  const title = o.sales ? '👤 ' + o.sales + ' ขายแบรนด์อะไร' : (bySales ? '👤 เซลส์ขาย' : '👥 ลูกค้าซื้อ') + (brands.length ? ' ' : '') + (what || 'แบรนด์อะไร');
  const out = brandCards_(title + (zone ? ' ' + zone : ''),
    [data.label + ' · ' + list.length + (bySales ? ' คน · ' : ' ราย · ') + fmtTon_(sumField_(list, 'ton')) + ' ตัน',
      'ตัน · ' + (bySales ? '👥 ลูกค้า' : o.sales ? uniq_(rows.map(function (r) { return r.zone; })).sort().join(', ') : '👤 เซลส์') + ' · 🐟 ชนิดปลา · 🏷️ แบรนด์' + (bySales ? '' : '/เบอร์')], sections,
    bySales ? 'ดูลูกค้าของเซลส์ พิมพ์: แบรนด์ <ชื่อเซลส์>' : 'ดูครบทุกเบอร์ พิมพ์: แบรนด์ <ชื่อลูกค้า>');
  const cards = brandQuick_(out, data);
  const last = cards[cards.length - 1];
  last.quickReply = { items: show.slice(0, 8).map(function (c) { return brandButton_(c.name, 'แบรนด์ ' + c.name); }).concat(last.quickReply.items.slice(0, 5)) };
  return cards;
}

/** การ์ดยอดลูกค้า → ปุ่มดูว่าซื้อแบรนด์/เบอร์อะไร (มีข้อมูลแบรนด์แล้วเท่านั้น) */
function withBrandButton_(card, name) {
  if (Array.isArray(card)) return card.slice(0, -1).concat(withBrandButton_(card[card.length - 1], name));
  if (!card || card.type !== 'flex' || !Object.keys(brandIndex_()).length) return card;
  return Object.assign({}, card, { quickReply: { items: [brandButton_('🏷️ แบรนด์/เบอร์ที่ซื้อ', 'แบรนด์ ' + name)] } });
}

/** "ลูกค้า ปลานิล" / "ลูกค้า โปรฟีด F3" → เหมือน แบรนด์ ลูกค้า … (ไม่ใช่ชนิดปลา/แบรนด์ = null แชทปกติ) */
function customersOfFeed_(argText, now) {
  const q = cleanText_(argText).replace(/\s*(?:f|fish|เขต)\s*[1-5]$/i, '');
  if (!q || q.split(' ').length > 3) return null;
  const map = readBrandMap_();
  if (!findSpecies_(uniq_(Object.keys(map).map(function (c) { return map[c].species; })), q).length && !brandNames_(map)[brandNorm_(q)]) return null;
  return brandCommand_('ลูกค้า ' + argText, now);
}

// ---------------------------------------------------------------- การ์ด

const BRAND_FOOTER = 'ยอดจากไฟล์รายสินค้า ไม่นับใบลดหนี้ราคา — อาจต่างจากยอดรายเขตเล็กน้อย';

/** ตันในตารางเขต: ≥10 ไม่มีทศนิยม · น้อยกว่านั้น 1 ตำแหน่ง · ไม่มียอด = "–" */
function brandTonCell_(n) {
  if (!n || Math.abs(n) < 0.0005) return { t: '–', color: FX.muted };
  const a = Math.abs(n);
  return { t: (n < 0 ? '−' : '') + (a < 0.05 ? '<0.1' : fmtNum_(a, a < 9.95 ? 1 : 0)), color: n < 0 ? FX.red : undefined };
}

/** ตาราง ชื่อ × เขต (ตัน) — rows: ยอดที่กรองแล้ว · key: 'brand' | 'species' */
function brandMatrix_(rows, zones, key, label, o) {
  const opt = o || {};
  const cell = {};
  const all = {};
  rows.forEach(function (r) {
    const c = cell[r[key]] || (cell[r[key]] = { sum: 0 });
    c[r.zone] = (c[r.zone] || 0) + r.ton;
    c.sum += r.ton;
    all[r.zone] = (all[r.zone] || 0) + r.ton;
    all.sum = (all.sum || 0) + r.ton;
  });
  const line = function (name, c, bold, head) {
    const num = function (v, flex, strong) {
      const x = head ? { t: v, color: FX.muted } : brandTonCell_(v);
      return fxText_(x.t, { size: 'xxs', flex: flex, align: 'end', color: x.color || FX.text, weight: bold || strong ? 'bold' : undefined, gravity: 'center' });
    };
    return fxBox_('horizontal', [fxText_(name, { size: head ? 'xxs' : 'xs', flex: 8, wrap: true, color: head ? FX.muted : FX.text, weight: bold ? 'bold' : undefined, gravity: 'center' })]
      .concat(zones.map(function (z) { return num(head ? z : c[z], 3); }), [num(head ? 'รวม' : c.sum, 4, true)]), { spacing: 'xs', margin: head ? undefined : 'sm' });
  };
  const names = Object.keys(cell).filter(function (n) { return zones.some(function (z) { return Math.abs(cell[n][z] || 0) >= 0.0005; }); })
    .sort(function (a, b) { return (a === BRAND_NONE) - (b === BRAND_NONE) || cell[b].sum - cell[a].sum; });
  const out = [line(label, null, true, true), fxSep_('sm')].concat(names.map(function (n) { return line(n, cell[n]); }));
  if (opt.total && names.length > 1) out.push(fxSep_('sm'), line('รวม', all, true));
  return fxBox_('vertical', out, { margin: opt.margin || 'sm' });
}

/** แบ่งส่วนลงการ์ดไม่ให้ใหญ่เกินที่ LINE รับ · sections: [[component…]] */
function brandCards_(title, lines, sections, footer) {
  const cards = [];
  let cur = [];
  let size = 0;
  sections.forEach(function (s) {
    const b = utf8Bytes_(JSON.stringify(s));
    if (cur.length && size + b > FLEX_MAX_BYTES - 3000) { cards.push(cur); cur = []; size = 0; }
    cur = cur.concat(s);
    size += b;
  });
  if (cur.length) cards.push(cur);
  return cards.map(function (body, i) {
    const t = title + (cards.length > 1 ? ' (' + (i + 1) + '/' + cards.length + ')' : '');
    return fxMessage_(t + ' · ' + lines[0], fxBubble_({ title: t, lines: lines, body: body, footer: i === cards.length - 1 ? footer : undefined }));
  });
}

function brandSpeciesOrder_(rows) {
  return sortedEntries_(sumBy_(rows, 'species')).filter(function (e) { return Math.abs(e.ton) >= 0.0005; })
    .sort(function (a, b) { return (a.name === BRAND_NONE) - (b.name === BRAND_NONE) || b.ton - a.ton; });
}

function brandSpeciesIcon_(s) {
  return s === BRAND_NONE ? '⚠️ ' : s === 'กบ' ? '🐸 ' : '🐟 ';
}

function brandUnmappedNote_(data, rows) {
  const miss = brandUnmapped_(rows, data.map);
  return miss.length ? fxNote_('⚠️ ยังไม่จับคู่ ' + miss.length + ' สินค้า ' + fmtTon_(sumField_(miss, 'ton')) + ' ตัน — ผู้ดูแลพิมพ์ จับคู่แบรนด์', FX.amber) : null;
}

/** ภาพรวม: ชนิดปลา × เขต + 3 อันดับของแต่ละเขต แล้วตามด้วยแบรนด์ × เขต ของทุกชนิดปลา */
function brandOverviewCards_(data) {
  const lines = [data.label + ' · รวม ' + fmtTon_(data.ton) + ' ตัน' + (data.hasAmt ? ' · ' + fmtMB_(sumField_(data.rows, 'amt')) + ' ล้านบาท' : '')];
  const body = [fxSection_('🐟 ชนิดปลา × เขต (ตัน)'), brandMatrix_(data.rows, data.zones, 'species', 'ชนิดปลา', { total: true }),
    fxSection_('🥇 แต่ละเขตขายแบรนด์ไหน ให้ปลาอะไร')];
  data.zones.forEach(function (z) {
    const rows = data.rows.filter(function (r) { return r.zone === z && r.brand !== BRAND_NONE; })
      .map(function (r) { return { k: r.brand + '|' + r.species, ton: r.ton }; });
    const sum = sumField_(rows, 'ton');
    body.push(fxBox_('horizontal', [
      fxText_(z, { size: 'sm', weight: 'bold', color: FX.band, flex: 1 }),
      fxBox_('vertical', sortedEntries_(sumBy_(rows, 'k')).slice(0, 3).map(function (e) {
        const p = e.name.split('|');
        return fxBox_('horizontal', [
          fxText_(p[0] + ' → ' + p[1], { size: 'xs', color: FX.text, flex: 8, wrap: true }),
          fxText_(fmtTon_(e.ton) + ' (' + fmtShare_(e.ton / sum * 100) + ')', { size: 'xs', color: FX.sub, flex: 4, align: 'end' }),
        ], { spacing: 'xs' });
      }), { flex: 9 }),
    ], { margin: 'md', spacing: 'sm' }));
  });
  body.push(brandUnmappedNote_(data, data.rows));
  const first = fxMessage_('แบรนด์อาหารแยกตามชนิดปลา ' + data.label, fxBubble_({ title: '🏷️ แบรนด์อาหาร × ชนิดปลา', lines: lines, body: body,
    footer: BRAND_FOOTER }));
  const sections = brandSpeciesOrder_(data.rows).map(function (s) {
    const rows = data.rows.filter(function (r) { return r.species === s.name; });
    return [fxSection_(brandSpeciesIcon_(s.name) + s.name + ' · ' + fmtTon_(s.ton) + ' ตัน'), s.name === BRAND_NONE ? brandMatrix_(rows, data.zones, 'desc', 'สินค้า') : brandMatrix_(rows, data.zones, 'brand', 'แบรนด์')];
  });
  return [first].concat(brandCards_('🏷️ เขตไหนขายแบรนด์อะไร', [data.label + ' · หน่วยตัน แยกตามชนิดปลา'], sections,
    'ดูต่อ: แบรนด์ F3 · แบรนด์ ปลานิล · พิมพ์ชื่อแบรนด์ เช่น ' + brandTopName_(data)));
}

function brandTopName_(data) {
  const e = sortedEntries_(sumBy_(data.rows.filter(function (r) { return r.brand !== BRAND_NONE; }), 'brand'))[0];
  return e ? e.name : 'Profeed';
}

/** ตารางแบรนด์ | ตัน | % | ล้านบาท */
function brandShareTable_(rows, key, label, hasAmt) {
  const sum = sumField_(rows, 'ton');
  const cols = [{ label: label, flex: 8, wrap: true }, { label: 'ตัน', flex: 4, align: 'end' }, { label: '%', flex: 3, align: 'end' }];
  if (hasAmt) cols.push({ label: 'ล้านบาท', flex: 4, align: 'end' });
  return fxTable_(cols, sortedEntries_(sumBy_(rows, key), sumBy_(rows, key, 'amt')).filter(function (e) { return Math.abs(e.ton) >= 0.0005 || Math.abs(e.amt) >= 1; })
    .map(function (e) {
      const c = [e.name, fmtTon_(e.ton), sum > 0 ? fmtShare_(e.ton / sum * 100) : '-'];
      if (hasAmt) c.push(fmtMB_(e.amt));
      return c;
    }), { margin: 'sm' });
}

/** เขตเดียว: แต่ละชนิดปลาขายแบรนด์อะไร กี่ % */
function brandZoneCards_(data, zone) {
  const rows = data.rows.filter(function (r) { return r.zone === zone; });
  const ton = sumField_(rows, 'ton');
  const sections = brandSpeciesOrder_(rows).map(function (s) {
    const list = rows.filter(function (r) { return r.species === s.name; });
    const out = [fxSection_(brandSpeciesIcon_(s.name) + s.name + ' · ' + fmtTon_(s.ton) + ' ตัน (' + fmtShare_(s.ton / ton * 100) + ')')];
    out.push(brandShareTable_(list, s.name === BRAND_NONE ? 'desc' : 'brand', s.name === BRAND_NONE ? 'สินค้า' : 'แบรนด์', data.hasAmt));
    return out;
  });
  const n = uniq_(rows.map(function (r) { return r.brand; })).filter(function (b) { return b !== BRAND_NONE; }).length;
  return brandCards_('🏷️ แบรนด์ที่ขายใน ' + zone, [data.label + ' · ' + fmtTon_(ton) + ' ตัน' + (data.hasAmt ? ' · ' + fmtMB_(sumField_(rows, 'amt')) + ' ล้านบาท' : ''), n + ' แบรนด์ · % = สัดส่วนในปลาชนิดนั้น'],
    sections, BRAND_FOOTER);
}

/** ชนิดปลา: แบรนด์ × เขต + แบรนด์อันดับ 1 ของแต่ละเขต (ระบุเขต = เฉพาะเขตนั้น พร้อมรุ่นที่ขาย) */
function brandSpeciesCards_(data, species, q, zone) {
  const rows = data.rows.filter(function (r) { return species.indexOf(r.species) >= 0 && (!zone || r.zone === zone); });
  const name = species.length === 1 ? species[0] : /^(?:ปลา|กบ|ลูก)/.test(q) ? q : 'ปลา' + q;
  if (!rows.length) return '🏷️ ' + (zone || '') + ' ยังไม่มียอดอาหาร' + name + ' ช่วง ' + data.label + ' ค่ะ';
  const sections = brandSpeciesOrder_(rows).map(function (s) {
    const list = rows.filter(function (r) { return r.species === s.name; });
    const out = [fxSection_(brandSpeciesIcon_(s.name) + s.name + ' · ' + fmtTon_(s.ton) + ' ตัน')];
    if (zone) {
      out.push(brandShareTable_(list, 'brand', 'แบรนด์', data.hasAmt), fxSection_('📦 รุ่นที่ขาย'), brandItemsTable_(list, 10));
      return out;
    }
    out.push(brandMatrix_(list, data.zones, 'brand', 'แบรนด์', { total: true }));
    const lead = data.zones.map(function (z) {
      const zr = list.filter(function (r) { return r.zone === z; });
      const e = sortedEntries_(sumBy_(zr, 'brand'))[0];
      const sum = sumField_(zr, 'ton');
      return e && e.ton > 0 && sum > 0 ? [z, e.name, fmtShare_(e.ton / sum * 100)] : null;
    }).filter(Boolean);
    if (lead.length) out.push(fxTable_([{ label: 'เขต', flex: 2 }, { label: '🥇 แบรนด์ที่ขายมากสุดในเขต', flex: 8 }, { label: 'สัดส่วน', flex: 3, align: 'end' }], lead, { margin: 'lg' }));
    return out;
  });
  return brandCards_('🏷️ แบรนด์อาหาร' + name + (zone ? ' ' + zone : ''),
    [data.label + ' · ' + fmtTon_(sumField_(rows, 'ton')) + ' ตัน' + (data.hasAmt ? ' · ' + fmtMB_(sumField_(rows, 'amt')) + ' ล้านบาท' : '')], sections, BRAND_FOOTER);
}

/** รุ่น/เบอร์ที่ขายดี */
function brandItemsTable_(rows, n) {
  const items = sortedEntries_(sumBy_(rows, 'desc')).filter(function (e) { return Math.abs(e.ton) >= 0.0005; });
  const list = items.slice(0, n).map(function (e) { return [e.name, fmtTon_(e.ton)]; });
  if (items.length > n) list.push([{ t: 'อื่น ๆ อีก ' + (items.length - n) + ' รุ่น', color: FX.sub }, fmtTon_(items.slice(n).reduce(function (a, e) { return a + e.ton; }, 0))]);
  return fxTable_([{ label: 'สินค้า', flex: 9, wrap: true, size: 'xs' }, { label: 'ตัน', flex: 3, align: 'end', size: 'xs' }], list, { margin: 'sm' });
}

/** แบรนด์เดียว: ใช้กับปลาอะไร เขตไหน + รุ่นที่ขาย */
function brandCard_(data, brand, zone) {
  const rows = data.rows.filter(function (r) { return r.brand === brand && (!zone || r.zone === zone); });
  if (!rows.length) return '🏷️ ' + brand + (zone ? ' ' + zone : '') + ' ยังไม่มียอดช่วง ' + data.label + ' ค่ะ';
  const ton = sumField_(rows, 'ton');
  const base = zone ? sumField_(data.rows.filter(function (r) { return r.zone === zone; }), 'ton') : data.ton;
  const body = [
    fxSection_('🐟 ขายให้ปลาอะไร' + (zone ? '' : ' เขตไหน (ตัน)')),
    zone ? brandShareTable_(rows, 'species', 'ชนิดปลา', data.hasAmt) : brandMatrix_(rows, data.zones, 'species', 'ชนิดปลา', { total: true }),
    fxSection_('📦 รุ่นที่ขาย'), brandItemsTable_(rows, 12),
  ];
  return fxMessage_('แบรนด์ ' + brand + ' ' + data.label, fxBubble_({
    title: '🏷️ ' + brandFullName_(data.map, brand) + (zone ? ' · ' + zone : ''),
    lines: [data.label + ' · ' + fmtTon_(ton) + ' ตัน' + (data.hasAmt ? ' · ' + fmtMB_(sumField_(rows, 'amt')) + ' ล้านบาท' : ''),
      'สัดส่วน ' + fmtShare_(ton / base * 100) + ' ของยอด' + (zone ? 'เขต ' + zone : 'ทั้งหมด')],
    body: body, footer: BRAND_FOOTER,
  }));
}

// ---------------------------------------------------------------- จับคู่สินค้าที่ขาด (ห้องสั่งการ)

/** เดาจากรหัสที่ใกล้เคียงที่สุดในไฟล์จับคู่ — ให้คนยืนยันก่อนเสมอ */
function brandSuggest_(code, map) {
  let best = 0;
  let votes = {};
  Object.keys(map).forEach(function (c) {
    if (c === code || !map[c].brand || !map[c].species) return;
    let n = 0;
    while (n < code.length && c[n] === code[n]) n++;
    if (n < 5 || n < best) return;
    if (n > best) { best = n; votes = {}; }
    const k = map[c].brand + ' = ' + map[c].species;
    votes[k] = (votes[k] || 0) + 1;
  });
  return Object.keys(votes).sort(function (a, b) { return votes[b] - votes[a]; })[0] || '';
}

/** จับคู่แบรนด์ → รายการที่ขาด · จับคู่แบรนด์ <รหัส> <แบรนด์> = <ชนิดปลา> (หลายบรรทัดได้) */
function mapBrandCommand_(ctx, argText) {
  if (!adminAllowed_(ctx)) return null;
  const map = readBrandMap_();
  const sales = readBrandSales_();
  const species = uniq_(Object.keys(map).map(function (c) { return map[c].species; }));
  if (!Object.keys(map).length) return '🏷️ ยังไม่มีข้อมูลจับคู่ค่ะ — ส่งไฟล์จับคู่สินค้า (Material Code · Brand · Remark) ในห้องนี้ก่อนนะคะ';
  if (!cleanText_(argText)) {
    const miss = brandUnmapped_(sales, map);
    if (!miss.length) return '✅ จับคู่ครบแล้วค่ะ ' + Object.keys(map).length + ' สินค้า\nแก้ได้ที่แท็บ "' + BRAND_MAP_SHEET + '" หรือพิมพ์\nจับคู่แบรนด์ <รหัส> <แบรนด์> = <ชนิดปลา>';
    return '⚠️ สินค้าที่มียอดแต่ยังไม่จับคู่ ' + miss.length + ' รายการ\n\n' + miss.slice(0, 15).map(function (u) {
      const g = brandSuggest_(u.code, map);
      return '• ' + u.desc + '\n  ' + u.zones.join(' ') + ' · ' + fmtTon_(u.ton) + ' ตัน\n' +
        (g ? '  น่าจะเป็น (เดาจากรหัสใกล้เคียง) ถ้าถูกคัดลอกบรรทัดนี้ส่งได้เลย\n' : '  เติมแบรนด์และชนิดปลาแล้วส่งค่ะ\n') +
        'จับคู่แบรนด์ ' + u.code + ' ' + (g || '<แบรนด์> = <ชนิดปลา>');
    }).join('\n\n') + '\n\n🐟 ชนิดปลา: ' + species.join(' · ');
  }
  const names = brandNames_(map);
  const known = {};
  sales.forEach(function (r) { known[r.code] = r.desc; });
  const save = [];
  const out = String(ctx.multiline || argText).split('\n').map(function (l) {
    return cleanText_(l).replace(/^[\/!]?(?:จับคู่แบรนด์|จับคู่สินค้า)\s*/, '');
  }).filter(Boolean).map(function (l) {
    const m = l.match(/^(\S+)\s+(.+?)\s*(?:=|→|->)\s*(.+)$/);
    if (!m) return '⚠️ ' + truncate_(l, 60) + '\n   รูปแบบ: จับคู่แบรนด์ <รหัส> <แบรนด์> = <ชนิดปลา>';
    const code = brandCode_(m[1]);
    if (!map[code] && known[code] === undefined) return '⚠️ ไม่พบรหัส ' + code + ' ในไฟล์ยอดหรือไฟล์จับคู่ค่ะ';
    const exactSp = species.filter(function (s) { return normName_(s) === normName_(m[3]); });
    const sp = exactSp.length ? exactSp : findSpecies_(species, m[3]);
    if (sp.length !== 1) return '⚠️ ' + code + ': ชนิดปลา "' + m[3] + '" ' + (sp.length ? 'มีหลายแบบ — เลือก ' + sp.join(' / ') : 'ไม่มีในรายการ — ใช้ ' + species.join(' / '));
    const same = names[brandNorm_(m[2])] || [];
    const brand = same.length === 1 ? same[0] : same.filter(function (b) { return brandNorm_(b) === brandNorm_(m[2]); })[0] || (same.length ? '' : m[2]);
    if (!brand) return '⚠️ ' + code + ': "' + m[2] + '" มีหลายแบรนด์ — เลือก ' + same.join(' / ');
    save.push({ code: code, desc: map[code] ? map[code].desc : known[code], brand: brand, species: sp[0] });
    return '✅ ' + code + ' → ' + brand + (same.length ? '' : ' (แบรนด์ใหม่)') + ' · ' + sp[0];
  });
  if (save.length) {
    saveBrandMap_(save);
    CacheService.getScriptCache().remove(BRAND_INDEX_KEY);
  }
  return out.join('\n') + (save.length ? '\n\nดูผล พิมพ์: แบรนด์' : '');
}

// ---------------------------------------------------------------- ข้อมูลให้ AI

/** คำถามเกี่ยวกับแบรนด์/อาหาร → ยอดเดือนล่าสุด เขต × ชนิดปลา × แบรนด์ */
function aiBrandPayload_(question) {
  if (!/แบรน|ยี่ห้อ|อาหาร|สูตร|เบอร์|ชนิดปลา|brand/i.test(question) &&
    !Object.keys(brandIndex_()).some(function (n) { return brandNorm_(question).indexOf(n) >= 0; })) return null;
  const data = brandData_(null);
  if (typeof data === 'string') return null;
  const m = {};
  data.rows.forEach(function (r) {
    const k = r.zone + '|' + r.species + '|' + r.brand;
    m[k] = (m[k] || 0) + r.ton;
  });
  const flat = function (x) { return Object.keys(x).sort(function (a, b) { return x[b] - x[a]; }).map(function (k) { return k + '|' + Math.round(x[k] * 10) / 10; }); };
  const out = { period: data.label, tonsByZoneSpeciesBrand: flat(m).sort() };
  // ถามถึงลูกค้า → ลูกค้าที่เอ่ยชื่อ (ทุกเบอร์) หรือลูกค้ารายใหญ่ (ระดับแบรนด์)
  const nq = normName_(question);
  const named = uniq_(data.rows.map(function (r) { return r.customer; })).filter(function (n) { const k = coreName_(n); return k.length >= 4 && nq.indexOf(k) >= 0; });
  if (named.length || /ลูกค้า|ใคร|ร้าน|ฟาร์ม|ราย|เซล/.test(question)) {
    const c = {};
    data.rows.forEach(function (r) {
      if (!r.customer || (named.length && named.indexOf(r.customer) < 0)) return;
      const k = [r.customer, r.sales, r.zone, r.species, r.brand].concat(named.length ? brandItemName_(r.desc) : []).join('|');
      c[k] = (c[k] || 0) + r.ton;
    });
    out[named.length ? 'tonsByCustomerSalesZoneSpeciesBrandItem' : 'topTonsByCustomerSalesZoneSpeciesBrand'] = flat(c).slice(0, 200);
  }
  return out;
}

// ---------- Schedule.gs ----------
/**
 * งานตั้งเวลา
 *  - tick() ทุก 5 นาที: ข้อความเช้า (MORNING_TIME, วัน MORNING_DAYS) + นัดหมายวันนี้ (จดจากแชท — Notes.gs) + แจ้งเตือนตามแท็บ "แจ้งเตือน"
 *    + เตือนอัปเดตราคาปลาทุกวันจันทร์ 09:00 ในกลุ่มหลัก (PRICE_REMIND_TIME / PRICE_REMIND_DAYS / PRICE_REMIND=off)
 *  - importSalesHourly() ทุกชั่วโมง: ดึงไฟล์ยอดจากโฟลเดอร์ Drive
 * รัน setupTriggers() ครั้งเดียวหลังติดตั้ง/อัปเดต
 */

function setupTriggers() {
  const handlers = ['morningBrief', 'eventReminder', 'weeklyReview', 'importSalesHourly', 'tick'];
  setupSalesSheets();
  setupReminders();
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (handlers.indexOf(t.getHandlerFunction()) >= 0) ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('tick').timeBased().everyMinutes(5).create();
  ScriptApp.newTrigger('importSalesHourly').timeBased().everyHours(1).create();
  console.log('ตั้ง trigger แล้ว: ข้อความเช้า ' + prop_('MORNING_TIME', '07:30') + ' (จ.–ส.), แจ้งเตือนตามแท็บ "แจ้งเตือน", นำเข้าไฟล์ยอดทุกชั่วโมง');
}

function isWorkDay_(d) {
  return String(prop_('WORK_DAYS', CONFIG.WORK_DAYS)).split(',').map(Number).indexOf(d.getDay()) >= 0;
}

/** Trigger: ทุก 5 นาที */
function tick() {
  const now = now_();
  try { runMorning_(now); } catch (e) { console.error('ข้อความเช้า: ' + (e && e.message || e)); }
  try { runApptReminder_(now); } catch (e) { console.error('เตือนนัดหมาย: ' + (e && e.message || e)); }
  try { runReminders_(now); } catch (e) { console.error('แจ้งเตือน: ' + (e && e.message || e)); }
  try { runPriceReminder_(now); } catch (e) { console.error('เตือนราคาปลา: ' + (e && e.message || e)); }
  try { flushPendingVisits_(now); } catch (e) { console.error('ส่งรายงานที่รอเขต: ' + (e && e.message || e)); }
}

/** ส่งข้อความเช้าวันละครั้ง เมื่อถึง MORNING_TIME (ค่าเริ่มต้น 07:30) ในวัน MORNING_DAYS (จ.–ส.) */
function runMorning_(now) {
  const days = String(prop_('MORNING_DAYS', '1,2,3,4,5,6')).split(',').map(Number);
  if (days.indexOf(now.getDay()) < 0) return false;
  const clock = parseClock_(prop_('MORNING_TIME', '07:30')) || { h: 7, m: 30 };
  const at = new Date(now.getFullYear(), now.getMonth(), now.getDate(), clock.h, clock.m);
  if (now < at || now - at > 3 * 3600000) return false;
  const key = fmtDate_(now) + ' ' + now.getFullYear();
  if (prop_('LAST_MORNING', '') === key) return false;
  setProp_('LAST_MORNING', key);
  return morningBrief();
}

/**
 * ข้อความเช้า: ยอดขาย (รวม + F1–F5) + วันเกิดลูกค้า — ส่งกลุ่มหลัก + ทุกกลุ่มที่มีน้องขุนศึก (ดู Groups.gs)
 * + การ์ดนัดหมายวันนี้ของแต่ละกลุ่ม (จดจากแชท) ส่งรวมในครั้งเดียวกัน ไม่เสียโควตาเพิ่ม
 */
function morningBrief() {
  const now = now_();
  if (!morningTargets_().length) { console.warn('ยังไม่มีกลุ่มรับข้อความเช้า — พิมพ์ "ลงทะเบียน" ในกลุ่มหลัก'); return false; }
  const messages = buildMorningMessages_(now);
  let appts = { any: false, forGroup: function () { return null; }, markSent: function () {} };
  try { appts = apptMorningPlan_(now); } catch (e) { console.error('นัดหมายเช้า: ' + (e && e.message || e)); }
  if (!messages.length && !appts.any) return false;
  const r = pushToMorningGroups_(messages, now, appts.any ? appts.forGroup : null);
  try { appts.markSent(r.sent); } catch (e) { console.error('จดว่าเตือนนัดแล้ว: ' + (e && e.message || e)); }
  return r.sent.length > 0;
}

/** ข้อความเช้า + การ์ดนัดของกลุ่ม: ต่อจากการ์ดแรก (คำทักทาย + ยอด) · เกิน 5 ข้อความ (LINE ส่งได้ครั้งละ 5) → ตัดบทวิเคราะห์ AI ก่อน */
function mergeMorning_(base, extra) {
  let out = base.slice(0, 1).concat([extra], base.slice(1));
  if (out.length > 5 && base.ai) out = out.filter(function (m) { return m !== base.ai; });
  return out.slice(0, 5);
}

function buildMorningMessages_(now) {
  const messages = [];
  if (flag_('BRIEF_ENABLED')) {
    importSalesQuietly_(false); // ใช้ไฟล์ล่าสุดในโฟลเดอร์ (ถ้ามี)
    try {
      const snap = getSalesSnapshot_();
      if (snap.source === 'none') throw new Error('ยังไม่มีไฟล์ยอด');
      const sales = salesMessages_(snap, null, { greeting: now });
      // แหล่งข้อมูลแบบข้อความ (dashboard.json เดิม) → ใส่คำทักทายนำหน้าเอง
      if (typeof sales[0] === 'string') sales[0] = '☀️ สวัสดีตอนเช้าค่ะ — ' + fmtDateLong_(now) + '\n\n' + sales[0];
      sales.forEach(function (m) { messages.push(m); });
      const ai = aiSalesComment_(snap);
      if (ai) { messages.push(ai); messages.ai = ai; }
    } catch (e) {
      console.error('ยอดเช้า: ' + (e && e.message || e));
    }
  }
  if (flag_('BIRTHDAY_ENABLED')) {
    try {
      const bd = buildBirthdayAlert_(now);
      // LINE ส่งได้ครั้งละ 5 ข้อความ — การ์ดวันเกิดใช้ที่เหลือ
      if (bd) [].concat(bd).slice(0, Math.max(1, 5 - messages.length)).forEach(function (m) { messages.push(m); });
    } catch (e) {
      console.error('วันเกิด: ' + (e && e.message || e));
    }
  }
  return messages;
}

/** Trigger: ทุกศุกร์บ่าย */
function weeklyReview() {
  if (!flag_('REVIEW_ENABLED')) return;
  linePush_(prop_('GROUP_ID', ''), buildWeeklyReview_(now_()));
}

/** Trigger: ทุก 10 นาที — เตือนนัดที่จะเริ่มภายใน REMIND_BEFORE_MIN นาที (ครั้งเดียวต่อนัด) */
function eventReminder() {
  const groupId = prop_('GROUP_ID', '');
  if (!flag_('REMINDER_ENABLED') || !groupId) return;
  const now = now_();
  const before = Number(prop_('REMIND_BEFORE_MIN', CONFIG.REMIND_BEFORE_MIN));
  const events = getEvents_(now, new Date(now.getTime() + before * 60000))
    .filter(function (e) { return !e.allDay && e.start >= now; });
  if (!events.length) return;
  const cache = CacheService.getScriptCache();
  const fresh = events.filter(function (e) {
    const key = 'rem_' + Utilities.base64EncodeWebSafe(e.id + '|' + e.start.getTime()).slice(0, 200);
    if (cache.get(key)) return false;
    cache.put(key, '1', 21600);
    return true;
  });
  if (!fresh.length) return;
  const lines = ['⏰ ใกล้ถึงเวลานัด'];
  fresh.forEach(function (e) {
    const mins = Math.max(0, Math.round((e.start - now) / 60000));
    lines.push(formatEventLine_(e) + ' (อีก ' + mins + ' นาที)');
  });
  linePush_(groupId, lines.join('\n'));
}

function buildMorningBrief_(now) {
  const today = startOfDay_(now);
  const out = ['☀️ สวัสดีตอนเช้าทีมขาย — ' + fmtDateLong_(now)];

  const weekly = getWeekly_();
  if (now.getDay() === 1) {
    out.push('');
    out.push('🗓️ แผนสัปดาห์นี้');
    out.push(formatWeeklyList_(weekly, now));
    const weekEvents = getEvents_(today, addDays_(today, 7));
    out.push('');
    out.push(formatAgendaDays_('📅 นัดสัปดาห์นี้', weekEvents, today, 7));
  } else {
    out.push('');
    out.push(formatAgenda_('📅 นัดวันนี้', getEvents_(today, addDays_(today, 1))));
  }

  const open = openTasks_();
  const dueSoon = open.filter(function (t) { return t.due && dayDiff_(t.due, now) <= 1; });
  out.push('');
  out.push(dueSoon.length ? formatTaskList_('📋 งานถึงกำหนด/เลยกำหนด', dueSoon, now, 15)
    : '📋 ไม่มีงานถึงกำหนดวันนี้ (งานค้างทั้งหมด ' + open.length + ')');

  if (now.getDay() !== 1) {
    const pending = weeklyDueNow_(weekly, now);
    if (pending.length) {
      out.push('');
      out.push('🔁 งานประจำที่ถึงกำหนดแล้วแต่ยังไม่ติ๊ก');
      pending.forEach(function (w) {
        out.push('⬜ #' + w.id + ' ' + w.text + (w.owner ? ' — ' + w.owner : '') + ' (' + weeklyDueLabel_(w.dow) + ')');
      });
    }
  }

  out.push('');
  out.push(safeSalesShort_());
  return out.join('\n');
}

function buildWeeklyReview_(now) {
  const weekStart = startOfWeek_(now);
  const weekEnd = addDays_(weekStart, 7);
  const out = ['📈 สรุปประจำสัปดาห์ ' + fmtDate_(weekStart) + ' – ' + fmtDate_(addDays_(weekStart, 6))];

  const tasks = getTasks_();
  const closed = tasks.filter(function (t) {
    return t.status === STATUS_DONE && t.doneAt && t.doneAt >= weekStart && t.doneAt < weekEnd;
  });
  out.push('');
  out.push('✅ ปิดงานสัปดาห์นี้ ' + closed.length + ' งาน');
  closed.slice(0, 10).forEach(function (t) {
    out.push('• #' + t.id + ' ' + t.text + (t.doneBy ? ' — ' + t.doneBy : ''));
  });

  const open = tasks.filter(function (t) { return t.status !== STATUS_DONE; });
  out.push('');
  out.push(formatTaskList_('⏳ งานค้าง', open, now, 15));

  const weekly = getWeekly_();
  if (weekly.length) {
    const notDone = weekly.filter(function (w) { return !isWeeklyDone_(w, now); });
    out.push('');
    out.push('🔁 งานประจำ ทำแล้ว ' + (weekly.length - notDone.length) + '/' + weekly.length);
    notDone.forEach(function (w) {
      out.push('⬜ #' + w.id + ' ' + w.text + (w.owner ? ' — ' + w.owner : ''));
    });
  }

  const top = safeSalesTop_();
  if (top) { out.push(''); out.push(top); }

  const nextWeek = getEvents_(weekEnd, addDays_(weekEnd, 7));
  out.push('');
  out.push(formatAgendaDays_('📅 นัดสัปดาห์หน้า', nextWeek, weekEnd, 7));

  out.push('');
  out.push(safeSalesShort_());
  return out.join('\n');
}

// ---------- Main.gs ----------
/** Webhook ของ LINE → แปลงคำสั่ง → ตอบกลับ */

/** ห้องสั่งการสั่งบอทพูดทุกกลุ่ม: ประกาศ / พูด / ส่งแจ้งเตือน / แจ้งเตือน / แจ้งทุกกลุ่ม / ส่งทุกกลุ่ม / ส่งประกาศ */
const ANNOUNCE_WORDS = '(?:ส่ง)?(?:ประกาศ|แจ้งเตือน|แจ้งทุกกลุ่ม)|ส่งทุกกลุ่ม|พูด';
const ANNOUNCE_RE = new RegExp('^\\s*(' + ANNOUNCE_WORDS + ')\\s+([\\s\\S]+)$');
const ANNOUNCE_EMPTY_RE = new RegExp('^\\s*(' + ANNOUNCE_WORDS + ')\\s*$');

function doGet() {
  return ContentService.createTextOutput('Sales LINE bot is running');
}

function doPost(e) {
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const botId = prop_('BOT_USER_ID', '');
    // Apps Script อ่าน header X-Line-Signature ไม่ได้ จึงกรองด้วย destination แทน
    if (botId && body.destination !== botId) {
      console.warn('ข้าม webhook: destination ไม่ตรง ' + body.destination);
    } else {
      (body.events || []).forEach(function (ev) {
        try { handleEvent_(ev); } catch (err) {
          console.error(err && err.stack || err);
          if (ev.replyToken) lineReply_(ev.replyToken, '⚠️ ขออภัยค่ะ เกิดข้อผิดพลาด: ' + (err && err.message || err));
        }
      });
    }
  } catch (err) {
    console.error(err && err.stack || err);
  }
  return ContentService.createTextOutput(JSON.stringify({ ok: true }))
    .setMimeType(ContentService.MimeType.JSON);
}

/** ห้องสั่งการ = กลุ่มอัปโหลด (มีแค่ผู้ดูแลกับบอท) */
function isControlRoom_(source) {
  const up = prop_('UPLOAD_GROUP_ID', '');
  return !!up && (source.groupId === up || source.roomId === up);
}

function chatId_(source) {
  return source.groupId || source.roomId || source.userId;
}

function handleEvent_(ev) {
  const source = ev.source || {};
  const registered = prop_('GROUP_ID', '');

  // ข้อมูลองค์กร: ไม่คุยส่วนตัว · กลุ่มที่ห้องสั่งการไม่ได้อนุญาต → แจ้งไม่อนุญาตแล้วออก (Groups.gs)
  if (guardAccess_(ev)) return;

  // จำกลุ่มที่น้องขุนศึกอยู่ (ข้อความเช้าส่งทุกกลุ่ม) — ถูกเชิญออกจากกลุ่ม = ลืม
  if (ev.type === 'leave') {
    try { forgetGroup_(chatId_(source)); } catch (e) { console.error('ลืมกลุ่มไม่ได้: ' + (e && e.message || e)); }
    return;
  }
  try { rememberGroup_(source); } catch (e) { console.error('จำกลุ่มไม่ได้: ' + (e && e.message || e)); }
  try { rememberSeenUser_(source); } catch (e) { /* ignore */ }
  if (isControlRoom_(source)) { try { rememberAdmin_(source.userId); } catch (e) { /* ignore */ } }


  if (ev.type === 'join') {
    const morning = morningToAllGroups_()
      ? '☀️ ทุกเช้า ' + morningWhenText_() + ' น้องขุนศึกจะส่งสรุปยอด + วันเกิดลูกค้าเข้ากลุ่มนี้ด้วยค่ะ\n' +
        '(กลุ่มนี้ไม่ต้องการ พิมพ์: ไม่รับข้อความเช้า)\n'
      : '';
    lineReply_(ev.replyToken, withQuickReply_(
      '👋 สวัสดีค่ะทีมขาย! น้องขุนศึกเป็นบอทผู้ช่วยของทีมค่ะ\n' +
      (registered ? morning : 'พิมพ์ "ลงทะเบียน" เพื่อให้น้องขุนศึกส่งยอดและแจ้งเตือนเข้ากลุ่มนี้นะคะ\n') +
      (noteGroupOn_(chatId_(source)) ? '📒 กลุ่มนี้น้องขุนศึกจดการเข้าพบ/ติดตามลูกค้า และนัด (วัน/เวลาข้างหน้า) เพื่อเตือนตอนเช้าค่ะ\n' : '') +
      'พิมพ์ "เมนู" เพื่อดูคำสั่งทั้งหมดได้เลยค่ะ', registered ? ['เมนู', 'ยอดขาย'] : ['ลงทะเบียน', 'เมนู']));
    return;
  }
  if (ev.type !== 'message' || !ev.message) return;
  // สมุดบันทึกทีม: จดการเข้าพบ/นัดหมาย ในกลุ่มที่เปิดบันทึก หลังตอบเสร็จ (ไม่ทำให้ตอบช้า) — Notes.gs
  const note = { kind: '', appts: [] };
  try {
    handleMessage_(ev, source, registered, note);
  } finally {
    try { saveTeamNote_(ev, note); } catch (e) { console.error('บันทึกทีม: ' + (e && e.message || e)); }
  }
}

/** ข้อความ → คำสั่ง / บันทึก / ถาม AI · note.kind = ประเภทที่จดลงบันทึกทีม · note.appts = เลขนัดที่จดจากข้อความนี้ */
function handleMessage_(ev, source, registered, note) {
  // แชทส่วนตัว (1:1): ใช้ได้เหมือนในกลุ่ม เฉพาะคนในทีม
  const isDM = source.type === 'user';
  if (isDM && !dmAllowed_(source.userId)) {
    if (ev.message.type === 'text') lineReply_(ev.replyToken, DM_LOCKED_TEXT);
    return;
  }
  const uploadGroup = prop_('UPLOAD_GROUP_ID', '');
  const inOtherGroup = registered && (source.type === 'group' || source.type === 'room') &&
    chatId_(source) !== registered && chatId_(source) !== uploadGroup;
  // กลุ่มอื่นที่มีน้องขุนศึก: ใช้คำสั่งของทีมได้ (ดูยอด/ลูกค้า/เซลส์/วันเกิด/เยี่ยม/ถาม AI)
  // ตั้ง LOCK_GROUPS = true ถ้าต้องการให้ตอบเฉพาะกลุ่มหลัก + ห้องสั่งการ
  const blocked = inOtherGroup && prop_('LOCK_GROUPS', '') === 'true';

  // ส่งไฟล์ Excel/CSV ยอดขายเข้ากลุ่ม → บอทนำเข้าและรายงานทันที
  if (ev.message.type === 'file') {
    if (inOtherGroup || !/\.(xlsx|xls|csv)$/i.test(ev.message.fileName || '')) return;
    if (isDM && uploadGroup && !isAdminUser_(source.userId)) {
      lineReply_(ev.replyToken, 'ℹ️ น้องขุนศึกรับไฟล์ยอดขายจากห้องสั่งการเท่านั้นค่ะ');
      return;
    }
    const r = importLineFile_(ev.message.id, ev.message.fileName);
    if (r && r.brand) {
      lineReply_(ev.replyToken, [r.message].concat(brandAfterImport_()).slice(0, 5));
      return;
    }
    if (r && r.price) {
      lineReply_(ev.replyToken, [r.message].concat(priceBoardMessages_(now_())).slice(0, 5));
      return;
    }
    if (!r) {
      // ห้องสั่งการส่งไฟล์ที่ไม่ใช่ไฟล์ยอด → บอกให้รู้ (กลุ่มอื่นเงียบ)
      if (isControlRoom_(source)) lineReply_(ev.replyToken, 'ℹ️ ไฟล์ "' + ev.message.fileName + '" ไม่ใช่ไฟล์ยอดขายค่ะ (ไม่พบคอลัมน์ตัน/เขต) — ไม่ได้นำเข้านะคะ');
      return;
    }
    const snap = getSalesSnapshot_();
    const out = [r.message].concat(salesMessages_(snap, null));
    const ai = aiSalesComment_(snap);
    if (ai) out.push(ai);
    lineReply_(ev.replyToken, out.slice(0, 5));
    return;
  }
  // แชร์ตำแหน่งหลังบันทึกเยี่ยม → แนบตำแหน่ง
  if (ev.message.type === 'location') {
    if (blocked) return;
    const cust = attachVisitLocation_(source.userId, ev.message, now_());
    if (cust) { note.kind = 'เยี่ยม'; lineReply_(ev.replyToken, '📌 แนบตำแหน่งการเข้าพบ ' + cust + ' แล้วค่ะ'); }
    return;
  }
  if (ev.message.type !== 'text') return;

  // ห้องสั่งการ: "ประกาศ / ส่งแจ้งเตือน <ข้อความ>" → บอทพูดทุกกลุ่มที่เปิดรับ (เก็บบรรทัดใหม่ตามที่พิมพ์ · @All = แท็กทุกคน)
  // (กลุ่มอื่นพิมพ์ "พูด..." เป็นแชทปกติ — ไม่ดักไว้)
  const announce = String(ev.message.text || '').match(ANNOUNCE_RE);
  if (announce && isControlRoom_(source)) {
    announceAll_(announce[2], source, ev.replyToken, note, false);
    return;
  }
  if (isControlRoom_(source) && ANNOUNCE_EMPTY_RE.test(ev.message.text || '')) {
    lineReply_(ev.replyToken, 'พิมพ์ "ประกาศ" หรือ "ส่งแจ้งเตือน" ตามด้วยข้อความนะคะ เช่น\nส่งแจ้งเตือน @All พรุ่งนี้ประชุม 9 โมง');
    return;
  }

  // ห้องสั่งการ / แชทส่วนตัวของผู้ดูแล: เพิ่ม/ลบวันเกิดลูกค้า (พิมพ์หลายบรรทัดได้)
  const bdCmd = String(ev.message.text || '').match(/^\s*(เพิ่มวันเกิด|ลบวันเกิด)([\s\S]*)$/);
  if (bdCmd && (isControlRoom_(source) || (isDM && isAdminUser_(source.userId)))) {
    note.kind = 'คำสั่ง';
    lineReply_(ev.replyToken, bdCmd[1] === 'เพิ่มวันเกิด' ? addBirthdays_(bdCmd[2], now_()) : deleteBirthdays_(bdCmd[2].trim()));
    return;
  }

  // ห้องสั่งการ: แผนงาน (กิจวัตร)
  if (isControlRoom_(source) && /^\s*(แผน|ยกเลิกแผน)/.test(ev.message.text || '')) {
    const planReply = handlePlanCommand_(ev.message.text, now_());
    if (planReply) { note.kind = 'คำสั่ง'; lineReply_(ev.replyToken, planReply); return; }
  }

  const stripped = stripMentions_(ev.message.text, ev.message.mention);

  // บันทึกเยี่ยมลูกค้า: "เยี่ยม <ลูกค้า> <รายละเอียด>"
  const visit = !blocked && parseVisitText_(stripped.multiline);
  if (visit) {
    note.kind = 'เยี่ยม';
    const sender = { userId: source.userId || '', name: lineDisplayName_(source) };
    const zone = logVisit_(sender, visit, now_());
    const icon = visit.type.indexOf('ติดตาม') === 0 ? '📞' : '🤝';
    // นัดครั้งหน้าในบันทึก (เช่น "นัดส่งของ 10/12") → จดเป็นนัด เตือนเช้าวันนั้น
    let apptAck = '';
    if (noteGroupOn_(chatId_(source))) try {
      const saved = noteAppointments_(visit.note || '', { chatId: chatId_(source), source: source, now: now_(), prefix: visit.customer, needDate: true, full: stripped.multiline });
      note.appts = apptIds_(saved);
      const lines = apptAckLines_(saved, now_(), { today: true });
      if (lines.length) apptAck = '\n\n' + lines.join('\n');
    } catch (e) { console.error('จดนัดจากบันทึกเยี่ยม: ' + (e && e.message || e)); }
    const ack = '✅ บันทึกการ' + visit.type.replace(' (ลูกค้าใหม่)', '') + (visit.isNew ? 'ลูกค้าใหม่' : 'ลูกค้า') + 'แล้วค่ะ\n' + icon + ' ' + visit.customer + (zone ? ' [' + zone + ']' : '') +
      '\n👤 ' + sender.name + ' · ' + fmtDate_(now_()) + ' ' + fmtTime_(now_()) +
      (visit.note ? '\n🗒️ ' + truncate_(visit.note.replace(/\n+/g, ' '), 120) : '');
    if (zone) {
      lineReply_(ev.replyToken, ack + '\n(แชร์ตำแหน่งต่อได้ภายใน 30 นาที)' + apptAck);
    } else {
      // ไม่รู้เขต → ถาม พร้อมปุ่ม และสอนวิธีพิมพ์ครั้งหน้า
      lineReply_(ev.replyToken, withQuickReply_(ack + '\n\n❓ ลูกค้านี้อยู่เขตไหนคะ? กดปุ่มด้านล่าง หรือพิมพ์ เขต F3\n' +
        '💡 ครั้งหน้าใส่เขตต่อจากคำขึ้นต้นได้เลย เช่น เข้าพบ F3 ' + visit.customer + apptAck,
        ['เขต F1', 'เขต F2', 'เขต F3', 'เขต F4', 'เขต F5']));
    }
    return;
  }

  // ราคาปลา: "ราคา ปลากะพงเป็น F5\n400-500:100 …" = บันทึก · "ราคาปลา" / "ราคาปลา F5" / "ราคาปลานิล" = ดูราคา
  // ฟอร์มเขต: "ราคา F1" แล้วตามด้วย ชื่อปลา / ไซส์:ราคา หลายปลาในข้อความเดียว (คัดลอกจาก วิธีกรอกราคา)
  const form = !blocked && parsePriceForm_(stripped.multiline);
  if (form) {
    note.kind = 'ราคา';
    lineReply_(ev.replyToken, handlePriceForm_(form, { userId: source.userId || '', name: lineDisplayName_(source) }, now_()));
    return;
  }
  const pm = !blocked && parsePriceText_(stripped.multiline);
  if (pm) {
    const priceReply = handlePriceMessage_(pm, { userId: source.userId || '', name: lineDisplayName_(source) }, now_());
    if (priceReply) { note.kind = pm.pairs.length ? 'ราคา' : 'คำสั่ง'; lineReply_(ev.replyToken, priceReply); return; }
  }

  // ตอบเขตหลังบันทึก: "เขต F3" → ใส่เขตให้รายการล่าสุดที่ยังไม่มีเขต
  const zoneAns = !blocked && stripped.text.match(/^เขต\s*(?:f|fish)?\s*([1-5])$/i);
  if (zoneAns && /f/i.test(stripped.text)) {
    const r = setVisitZone_({ userId: source.userId || '', name: lineDisplayName_(source) }, 'F' + zoneAns[1], now_());
    if (r) { note.kind = 'เยี่ยม'; lineReply_(ev.replyToken, r); return; }
  }

  // คำสั่งปกติ หรือพิมพ์ชื่อเขต (F4) / ชื่อลูกค้า เฉย ๆ
  let parsed = parseCommand_(stripped.text);
  // คำสั่งงาน/นัด/งานประจำ (ฟีเจอร์เดิมที่เลิกใช้) — ปิดไว้ กันคำทั่วไป เช่น "งาน" "วันนี้" "นัด" ทำให้บอทตอบ
  if (parsed && LEGACY_CMDS.indexOf(parsed.cmd) >= 0 && !flag_('LEGACY_COMMANDS', false)) parsed = null;
  // "วิเคราะห์" (บทวิเคราะห์ AI) ปิดไว้ — แท็กบอทแล้วถามยังได้ (ส่งต่อไปถาม AI)
  if (parsed && parsed.cmd === 'aisales' && !aiAnalysisOn_()) parsed = null;
  parsed = parsed || lookupCommand_(stripped.text);
  if (!parsed) {
    // แท็ก @น้องขุนศึก แล้วถาม / ห้องสั่งการพิมพ์อะไรก็ได้ (มี "ถาม" นำหน้าหรือไม่ก็ได้) → AI ตอบจากข้อมูลจริง
    const ask = stripped.text.match(/^ถาม\s+([\s\S]+)$/);
    const toBot = stripped.botMentioned || isControlRoom_(source);
    // ห้องสั่งการพิมพ์ข้อความทั่วไป (วันนี้มีประชุม…) → ส่งทุกกลุ่ม + @All อัตโนมัติ
    // ถามบอท: ถาม … หรือแท็กบอท · ปิด: ประกาศอัตโนมัติ ปิด
    if (isControlRoom_(source) && !blocked && !ask && !stripped.botMentioned && autoAnnounceText_(stripped.multiline)) {
      announceAll_(stripped.multiline, source, ev.replyToken, note, true);
      return;
    }
    // จดนัดจากแชท: มีวัน/เวลาข้างหน้า (พรุ่งนี้ 10 โมง เข้าพบ…) → จด + เตือนเช้าวันนัด (Notes.gs)
    if (!blocked && !isDM && !ask && !ADMIN_TEXT_CMD_RE.test(stripped.text) && noteChat_(stripped.multiline, { source: source, now: now_(), replyToken: ev.replyToken, toBot: toBot, note: note })) return;
    // แชทส่วนตัว = ถามได้เลยไม่ต้องแท็ก (เหมือนห้องสั่งการ) · ไม่มี AI → บอกวิธีพิมพ์แทนการเงียบ
    const question = stripped.botMentioned ? stripped.text
      : isControlRoom_(source) || isDM ? (ask ? ask[1] : aiEnabled_() ? stripped.text : '').trim() : '';
    if (question && !blocked) { note.kind = 'ถามบอท'; lineReply_(ev.replyToken, askBot_(question, now_(), source)); }
    else if (isDM) lineReply_(ev.replyToken, withQuickReply_(DM_UNKNOWN_TEXT, DM_QUICK));
    return;
  }

  // ล็อกให้ใช้ได้เฉพาะกลุ่มที่ลงทะเบียน (แชท 1:1 กับบอทใช้ได้เสมอ)
  const isGroupChat = source.type === 'group' || source.type === 'room';
  if (blocked && parsed.cmd !== 'whoami' && parsed.cmd !== 'register' && parsed.cmd !== 'registerupload') return;

  const ctx = {
    now: now_(),
    source: source,
    mentions: stripped.mentions,
    multiline: stripped.multiline,
    sender: null,
  };
  ctx.senderInfo = function () {
    if (!ctx.sender) ctx.sender = { userId: source.userId || '', name: lineDisplayName_(source) };
    return ctx.sender;
  };

  let reply = runCommand_(parsed, ctx);
  if (reply && parsed.guessedFrom) {
    // เดาชื่อจากที่พิมพ์ผิด → บอกชื่อที่ถูกไว้ด้านบน
    const note = '🔎 พิมพ์ว่า "' + parsed.guessedFrom + '" — ชื่อที่ถูกคือ "' + parsed.argText + '" ค่ะ';
    const list = Array.isArray(reply) ? reply.slice() : [reply];
    if (typeof list[0] === 'string') list[0] = note + '\n\n' + list[0];
    else list.unshift(note);
    reply = list.slice(0, 5);
  }
  if (!reply && isDM && ADMIN_ONLY_CMDS.indexOf(parsed.cmd) >= 0) reply = 'คำสั่งนี้ใช้ได้เฉพาะผู้ดูแลในห้องสั่งการค่ะ';
  if (reply) { note.kind = 'คำสั่ง'; lineReply_(ev.replyToken, reply); return; }
  // "นัดหมาย พรุ่งนี้ ฟาร์มสมมติ" / "บันทึกทีม พรุ่งนี้ประชุม 9 โมง" (ไม่ใช่คำดู) → จดนัดเหมือนแชทปกติ
  if (!blocked && !isDM && (parsed.cmd === 'appts' || parsed.cmd === 'notes')) noteChat_(stripped.multiline, { source: source, now: now_(), replyToken: ev.replyToken, toBot: isControlRoom_(source), note: note });
}

/**
 * ห้องสั่งการ → ส่งข้อความเข้าทุกกลุ่มที่เปิดรับ · ใส่ @All (แท็กทุกคน) ให้เองถ้ายังไม่มี
 * ข้อความมีวัน/เวลา (พรุ่งนี้ประชุม 9 โมง) → จดเป็นนัดของทุกกลุ่ม เตือนเช้าวันนั้น
 */
function announceAll_(text, source, replyToken, note, auto) {
  let body = String(text || '').trim();
  // "ถึง 2 3 ข้อความ" / "ถึง ทีม F3: ข้อความ" = ส่งเฉพาะกลุ่มนี้ครั้งเดียว · ไม่ระบุ = กลุ่มประกาศที่เลือกไว้ (หรือทุกกลุ่ม)
  let only = null;
  const to = body.match(/^ถึง\s+(\d{1,2}(?:[\s,]+\d{1,2})*)(?:\s*:\s*|\s+)([\s\S]+)$/) || body.match(/^ถึง\s+([^:\n]+?)\s*[:\n]\s*([\s\S]+)$/);
  if (to) {
    const r = resolveGroupList_(to[1]);
    if (r.error) { lineReply_(replyToken, r.error + '\n\nยังไม่ได้ส่งค่ะ · รูปแบบ: ถึง 2 3 ข้อความ · ถึง <ชื่อกลุ่ม>: ข้อความ'); return; }
    only = r.all ? null : r.ids;
    body = to[2].trim();
  } else if (announceGroups_().length) {
    only = announceGroups_();
  }
  const withAll = /@all\b/i.test(body) || !flag_('ANNOUNCE_TAG_ALL') ? body : '@All ' + body;
  note.kind = 'ประกาศ';
  const sent = broadcast_([reminderMessage_(withAll)], 'ข้อความ', { only: only, hint: 'ส่งเฉพาะกลุ่ม: ถึง 2 3 ข้อความ · ตั้งกลุ่มประจำ: กลุ่มประกาศ' });
  const saved = noteAppointments_(body.replace(/@\S+/g, ' '), { chatId: APPT_ALL, source: source, now: now_(), full: body });
  note.appts = apptIds_(saved);
  const ack = apptAckLines_(saved, now_(), { all: true, today: true });
  lineReply_(replyToken, sent + (ack.length ? '\n\n' + ack.join('\n') : '') +
    (auto ? '\n\n💡 ห้องนี้พิมพ์อะไร = ส่งทุกกลุ่ม · ถามบอท: ถาม … · ปิด: ประกาศอัตโนมัติ ปิด' : ''));
}

/** ข้อความทั่วไปในห้องสั่งการที่ควรส่งทุกกลุ่ม — ไม่ใช่คำตอบสั้น ๆ / อีโมจิ / คำสั่งที่พิมพ์ไม่ครบ */
function autoAnnounceText_(text) {
  if (!flag_('AUTO_ANNOUNCE')) return false;
  const t = String(text || '').trim();
  if (!/[ก-๙a-z0-9]/i.test(t) || t.replace(/\s/g, '').length < 4) return false;
  // จดเอง (จด… / บันทึก…) = บันทึกทีมของห้องนี้ · ถามบอท / ขอให้บอททำ = AI ตอบ
  if (/^(?:จด|บันทึก|โน้ต|โน๊ต|ช่วย|สรุป|วิเคราะห์|คำนวณ|แนะนำ)/.test(t)) return false;
  if (/(?:ไหม|มั้ย|มั๊ย|หรือเปล่า|รึเปล่า|หรือยัง|อะไร|เท่าไร|เท่าไหร่|ยังไง|อย่างไร|ที่ไหน|เมื่อไร|เมื่อไหร่|หน่อย|\?)\s*(?:ครับ|ค่ะ|คะ|จ้ะ|จ๊ะ|นะ)?\s*$/.test(t)) return false;
  if (/^(?:ok|okay|โอเค\S*|ครับ\S*|ค่ะ|คะ|จ้า|จ้ะ|ได้\S{0,4}|รับทราบ\S*|ขอบคุณ\S*|thx|thanks?|5{3,}|ทดสอบ|test)$/i.test(t)) return false;
  // คำแรกเป็นคำสั่ง (เช่น ตั้งลิงก์ … ที่พิมพ์ไม่ครบ) → ไม่ส่งออกไปทุกกลุ่ม
  const first = t.split(/\s+/)[0].replace(/^[\/!]/, '').toLowerCase();
  const cmd = ALIAS_TO_CMD[first];
  // คำสั่งเดิมที่ปิดไว้ (วันนี้ / พรุ่งนี้ / งาน …) = คำธรรมดา → ส่งได้
  return !cmd || (LEGACY_CMDS.indexOf(cmd) >= 0 && !flag_('LEGACY_COMMANDS', false));
}

/** ห้องสั่งการ: ประกาศอัตโนมัติ เปิด/ปิด — พิมพ์ข้อความทั่วไปแล้วส่งทุกกลุ่ม + @All */
function autoAnnounceCommand_(ctx, argText) {
  if (!adminAllowed_(ctx)) return null;
  const a = String(argText || '').trim();
  if (/^(?:เปิด|on)$/i.test(a)) setProp_('AUTO_ANNOUNCE', 'true');
  else if (/^(?:ปิด|off)$/i.test(a)) setProp_('AUTO_ANNOUNCE', 'false');
  else if (a) return 'พิมพ์ ประกาศอัตโนมัติ เปิด หรือ ประกาศอัตโนมัติ ปิด ค่ะ';
  return flag_('AUTO_ANNOUNCE')
    ? '📣 ประกาศอัตโนมัติ: เปิด\nห้องสั่งการพิมพ์ข้อความทั่วไป (เช่น วันนี้มีประชุม 13:00) → ส่งทุกกลุ่ม + @All ให้เลย\nถามบอทพิมพ์ ถาม … · ปิด: ประกาศอัตโนมัติ ปิด'
    : '🔕 ประกาศอัตโนมัติ: ปิด\nข้อความทั่วไปในห้องสั่งการ = ถามบอท · ส่งทุกกลุ่มพิมพ์ ประกาศ … หรือ ส่งแจ้งเตือน …';
}

/** คำสั่งผู้ดูแล: มีห้องสั่งการแล้ว → ใช้ได้เฉพาะห้องสั่งการ และแชทส่วนตัวของผู้ดูแล */
function adminAllowed_(ctx) {
  if (!prop_('UPLOAD_GROUP_ID', '') || isControlRoom_(ctx.source)) return true;
  return ctx.source.type === 'user' && isAdminUser_(ctx.source.userId);
}

/** คำสั่งผู้ดูแลแบบข้อความ — พิมพ์ในกลุ่มอื่นไม่ใช่นัด (เพิ่มวันเกิด … 5/12) */
const ADMIN_TEXT_CMD_RE = /^(?:เพิ่มวันเกิด|ลบวันเกิด)/;

const LEGACY_CMDS = ['tasks', 'mytasks', 'addtask', 'done', 'deltask', 'movetask', 'today', 'tomorrow', 'week',
  'addevent', 'weekly', 'addweekly', 'weeklydone', 'delweekly', 'review'];

function runCommand_(p, ctx) {
  const now = ctx.now;
  switch (p.cmd) {
    case 'help':
      // ห้องสั่งการ: 2 ข้อความ (คำสั่งทีม + คำสั่งผู้ดูแล) — รวมกันยาวเกินที่ LINE รับ
      return (isControlRoom_(ctx.source) ? [HELP_TEXT] : []).concat(withQuickReply_(isControlRoom_(ctx.source) ? ADMIN_HELP_TEXT : HELP_TEXT,
        ['ยอดขาย', 'ยอดเมื่อวาน', 'ยอดเซลส์', 'ยอดลูกค้า', 'ยอดขาย ย้อนหลัง', 'นัดหมาย', 'บันทึกทีม', 'วันเกิด', 'ดูการเข้าพบ', 'ราคาปลา', 'ดูบันทึก', 'การส่งงาน', 'ลิงก์']));

    case 'register': {
      const id = chatId_(ctx.source);
      const current = prop_('GROUP_ID', '');
      if (ctx.source.type !== 'group' && ctx.source.type !== 'room') return 'ใช้คำสั่งนี้ในกลุ่ม LINE ที่ต้องการให้น้องขุนศึกส่งแจ้งเตือนนะคะ';
      if (current === id) return '✅ กลุ่มนี้ลงทะเบียนไว้แล้วค่ะ';
      if (id === prop_('UPLOAD_GROUP_ID', '')) return '⚠️ กลุ่มนี้เป็นกลุ่มอัปโหลด (ห้องสั่งการ) ค่ะ — พิมพ์ "ลงทะเบียน" ในกลุ่มใหญ่นะคะ';
      if (current) {
        const setMain = 'อยากให้กลุ่มนี้เป็นกลุ่มหลัก: ผู้ดูแลพิมพ์ "กลุ่ม" ในห้องสั่งการ แล้ว ตั้งกลุ่มหลัก <เลข>';
        if (!morningToAllGroups_()) return '⚠️ น้องขุนศึกลงทะเบียนกับกลุ่มอื่นอยู่แล้วค่ะ\n' + setMain;
        const kg = knownGroups_()[id];
        if (kg && kg.off) return '🔕 กลุ่มนี้ปิดรับข้อความของน้องขุนศึกไว้ค่ะ — อยากได้ พิมพ์: รับข้อความเช้า';
        return '✅ กลุ่มนี้ได้รับข้อความเช้าและประกาศของน้องขุนศึกอยู่แล้วค่ะ (ส่งทุกกลุ่มที่มีน้องขุนศึก)\n' + setMain;
      }
      setProp_('GROUP_ID', id);
      return '✅ ลงทะเบียนกลุ่มนี้แล้วค่ะ น้องขุนศึกจะส่งยอดขายกับวันเกิดลูกค้าทุกเช้า 7:30 (จ.–ส.) และแจ้งเตือนตามตารางเข้ากลุ่มนี้นะคะ\nพิมพ์ "เมนู" เพื่อดูคำสั่งได้เลยค่ะ';
    }

    case 'registerupload': {
      const id = chatId_(ctx.source);
      if (ctx.source.type !== 'group' && ctx.source.type !== 'room') return 'ใช้คำสั่งนี้ในกลุ่มที่จะใช้ส่งไฟล์ยอดนะคะ';
      const currentUpload = prop_('UPLOAD_GROUP_ID', '');
      if (currentUpload && currentUpload !== id) return null; // มีห้องสั่งการแล้ว — กลุ่มอื่นเปลี่ยนไม่ได้
      if (id === prop_('GROUP_ID', '')) {
        if (p.argText !== 'ยืนยัน') {
          return '⚠️ กลุ่มนี้เป็นกลุ่มหลักอยู่ค่ะ\n' +
            'ถ้าต้องการเปลี่ยนกลุ่มนี้เป็นกลุ่มอัปโหลด (ห้องสั่งการ) พิมพ์:\nกลุ่มอัปโหลด ยืนยัน\n' +
            'แล้วไปพิมพ์ "ลงทะเบียน" ในกลุ่มใหญ่นะคะ';
        }
        setProp_('GROUP_ID', '');
        setProp_('UPLOAD_GROUP_ID', id);
        return '✅ เปลี่ยนกลุ่มนี้เป็นกลุ่มอัปโหลด (ห้องสั่งการ) แล้วค่ะ\n' +
          '👉 ต่อไป: ไปที่กลุ่มใหญ่ แล้วพิมพ์ "ลงทะเบียน" เพื่อตั้งเป็นกลุ่มหลักนะคะ\n' +
          '(ระหว่างนี้ข้อความเช้าและแจ้งเตือนจะยังไม่ส่งจนกว่าจะลงทะเบียนกลุ่มใหญ่)';
      }
      setProp_('UPLOAD_GROUP_ID', id);
      return '✅ ตั้งกลุ่มนี้เป็นกลุ่มอัปโหลดแล้วค่ะ\nส่งไฟล์ Excel ยอดขายที่นี่ได้เลย น้องขุนศึกจะอัปเดตข้อมูลให้ (ไม่ส่งอะไรเข้ากลุ่มหลักค่ะ)\nในกลุ่มหลักพิมพ์ "ยอดขาย" จะได้ข้อมูลล่าสุดค่ะ';
    }

    case 'whoami':
      if (!adminAllowed_(ctx)) return null;
      return 'chat: ' + chatId_(ctx.source) + '\nuser: ' + (ctx.source.userId || '-');

    case 'sales': {
      if (!p.argText) {
        const all = getSalesSnapshot_();
        const ai = aiSalesComment_(all, true); // ใช้บทวิเคราะห์ที่มีอยู่แล้ว ไม่รอ AI
        return salesMessages_(all, null).concat(ai ? [ai] : []);
      }
      // ดูย้อนหลัง: ยอดขาย ย้อนหลัง · ยอดขาย ต.ค. [F3] · ยอดขาย 15/11 [F3]
      const hist = parseSalesHistoryArg_(p.argText, now);
      if (hist) return salesHistoryReply_(hist, now);
      let snap;
      try { snap = getSalesSnapshot_(); } catch (e) { return null; }
      const team = findTeam_(snap, p.argText);
      if (team) return salesMessages_(snap, team);
      const zoneAsked = /^(?:f|fish|เขต|zone)\s*\d{1,2}$/i.test(String(p.argText).trim());
      if (snap.source !== 'sheet') return zoneAsked ? NO_SHEET_SALES_TEXT : null;
      if (zoneAsked) return 'ไม่มีเขต ' + String(p.argText).trim().toUpperCase() + ' ค่ะ — มีเขต ' +
        snap.teams.map(function (t) { return t.name; }).join(', ') + ' นะคะ';
      const customers = customerNames_(snap);
      const exact = findCustomers_(customers, p.argText, true);
      if (exact.length === 1) return formatCustomerSales_(snap, exact[0]);
      const person = findSalesPerson_(snap, p.argText);
      if (person) return withBrandButton_(formatPersonSales_(snap, person), person.name);
      const found = findCustomers_(customers, p.argText, false);
      if (found.length === 1) return formatCustomerSales_(snap, found[0]);
      if (found.length > 1) {
        return '🔎 พบลูกค้า ' + found.length + ' รายค่ะ — พิมพ์ชื่อให้ตรงขึ้นอีกนิดนะคะ\n' +
          found.slice(0, 15).map(function (n) { return '• ' + n; }).join('\n') + (found.length > 15 ? '\n…' : '');
      }
      // ไม่พบ → เดาชื่อที่ใกล้เคียง (ถ้าไม่มี ให้ AI ช่วยเดา) แล้วบอกให้สะกดให้ถูก
      const sales = uniq_(snap.monthRows.map(function (r) { return r.sales; }));
      let guesses = similarNames_(p.argText, sales, customers, 0.45).slice(0, 3).map(function (x) { return x.name; });
      if (!guesses.length) guesses = aiGuessNames_(p.argText, sales.concat(customers));
      return spellingHelpText_(p.argText, guesses);
    }

    case 'saleshistory': {
      if (p.argText && !/^(?:f|fish|เขต)\s*[1-9]$/i.test(p.argText)) return null;
      return salesHistoryMessages_(now, p.argText);
    }

    case 'nameguess':
      return spellingHelpText_(p.argText, p.args);

    case 'aisales': {
      if (!aiEnabled_()) return isControlRoom_(ctx.source) ? 'ยังไม่ได้เปิดใช้ AI ค่ะ — ใส่ GEMINI_API_KEY ใน Script Properties ก่อนนะคะ' : 'ตอนนี้ยังไม่ได้เปิดใช้ AI ค่ะ';
      const snap = getSalesSnapshot_();
      if (snap.source !== 'sheet') return NO_SHEET_SALES_TEXT;
      return aiSalesComment_(snap) || 'ขออภัยค่ะ AI วิเคราะห์ไม่สำเร็จ ลองใหม่อีกครั้งนะคะ';
    }

    case 'birthday':
      return birthdayCommand_(p.argText, now);

    case 'visits':
      return formatVisits_(p.argText, now);

    case 'reportlink':
      return teamLinksMessage_(['report']);

    case 'resultlink':
      return teamLinksMessage_(['result']);

    case 'pricehelp':
      return priceHelpMessage_();

    case 'priceform': {
      // "วิธีกรอกราคา" = ฟอร์มพร้อมราคาล่าสุด เขตละข้อความ (F1–F5) · "วิธีกรอกราคา F3" = เขตเดียว
      const z = p.argText ? priceZoneFromText_(p.argText) : null;
      if (p.argText && !z) return null;
      return priceFormMessages_(now, z ? [z.key] : null);
    }

    case 'remindprices': {
      if (!isControlRoom_(ctx.source)) return null;
      const sp = splitGroupArg_(p.argText);
      if (sp.error) return sp.error;
      if (sp.rest) return groupNotFoundText_(sp.rest);
      const miss = priceMissingText_(now);
      if (!miss) return readPrices_().length ? '✅ ราคาปลาสัปดาห์นี้กรอกครบทุกเขตแล้วค่ะ ไม่ต้องเตือน' : PRICE_EMPTY_TEXT;
      return sendOrBroadcast_(sp, [miss], 'เตือนราคาปลา');
    }

    case 'sendprices': {
      if (!isControlRoom_(ctx.source)) return null;
      const sp = splitGroupArg_(p.argText);
      if (sp.error) return sp.error;
      if (sp.rest) return groupNotFoundText_(sp.rest);
      const msgs = priceBoardMessages_(now);
      if (typeof msgs[0] === 'string') return msgs[0];
      return sendOrBroadcast_(sp, msgs, 'ราคาปลา');
    }

    case 'frylink':
      return teamLinksMessage_(['fry']);

    case 'schedulelink':
      return teamLinksMessage_(['schedule']);

    case 'announcegroups':
      return announceGroupsCommand_(ctx, p.argText);

    case 'autoannounce':
      return autoAnnounceCommand_(ctx, p.argText);

    case 'setlink':
      return setTeamLinkCommand_(ctx, p.argText);

    case 'visithelp':
      return VISIT_HELP_TEXT;

    case 'formlinks':
      return teamLinkSectionsMessage_();

    case 'viewnotes':
      return notesCommand_(p.argText, ctx, { recent: 7, links: true });

    case 'orders':
      return ordersCard_(ctx.now, isControlRoom_(ctx.source));

    case 'addorder':
      return addOrdersCommand_(ctx, String(ctx.multiline || p.argText).replace(/^\s*[\/!]?สั่งงาน\s*/, ''));

    case 'noteorder':
      return addOrdersCommand_(ctx, String(ctx.multiline || p.argText).replace(/^\s*[\/!]?(?:จดงานส่ง|จดงาน|สั่งงานเงียบ)\s*/, ''), true);

    case 'followorders':
      return followOrdersCommand_(ctx, p.argText);

    case 'orderdone':
      return closeOrdersCommand_(ctx, p.args, ORDER_DONE);

    case 'ordercancel':
      return closeOrdersCommand_(ctx, p.args, ORDER_CANCEL);

    case 'sendformlinks': {
      if (!isControlRoom_(ctx.source)) return null;
      const sp = splitGroupArg_(p.argText);
      if (sp.error) return sp.error;
      if (sp.rest) return groupNotFoundText_(sp.rest);
      const links = teamLinkSectionsMessage_();
      if (typeof links === 'string' && /^ยังไม่ได้ตั้งลิงก์/.test(links)) return links;
      return sendOrBroadcast_(sp, [links], 'ลิงก์ไฟล์ทีม');
    }

    case 'sendvisithelp': {
      if (!isControlRoom_(ctx.source)) return null;
      const sp = splitGroupArg_(p.argText);
      if (sp.error) return sp.error;
      if (sp.rest) return groupNotFoundText_(sp.rest);
      return sendOrBroadcast_(sp, [VISIT_HELP_TEXT], 'วิธีบันทึกการเข้าพบลูกค้า');
    }

    case 'notvisited':
      return formatNotVisited_(p.argText, now);

    case 'sendsales': {
      if (!isControlRoom_(ctx.source)) return null; // ในกลุ่มอื่น "ส่งยอด" เป็นแชทปกติ
      const snap = getSalesSnapshot_();
      if (snap.source === 'none') return NO_SHEET_SALES_TEXT;
      // "ส่งยอด" ทุกกลุ่ม · "ส่งยอด F4" · "ส่งยอด ตัวตึงด้ามขวาน" / "ส่งยอด F5 ตัวตึงด้ามขวาน" = กลุ่มเดียว
      const isZone = function (t) { return !!findTeam_(snap, t) || /^(?:f|fish|เขต)\s*\d$/i.test(t); };
      const sp = splitGroupArg_(p.argText, isZone);
      if (sp.error) return sp.error;
      let msgs;
      if (sp.rest) {
        const team = findTeam_(snap, sp.rest);
        if (!team) return isZone(sp.rest) || sp.group ? 'ไม่พบเขต ' + sp.rest + ' ค่ะ (ใช้ F1–F5)' : groupNotFoundText_(sp.rest);
        msgs = salesMessages_(snap, team);
      } else {
        msgs = salesMessages_(snap, null);
      }
      return sendOrBroadcast_(sp, msgs, 'ยอด' + (sp.rest ? ' ' + sp.rest.toUpperCase() : ''));
    }

    case 'sendbirthday': {
      if (!isControlRoom_(ctx.source)) return null;
      const sp = splitGroupArg_(p.argText, function (t) { return !!parseMonthArg_(t, now); });
      if (sp.error) return sp.error;
      if (sp.rest && !parseMonthArg_(sp.rest, now)) return groupNotFoundText_(sp.rest);
      const bd = birthdayCommand_(sp.rest, now);
      if (!bd) return null;
      return sendOrBroadcast_(sp, [].concat(bd), 'วันเกิดลูกค้า');
    }

    case 'customer':
      return withBrandButton_(formatCustomerSales_(getSalesSnapshot_(), p.argText), p.argText);

    case 'salesday':
    case 'salesrank':
    case 'salescust':
    case 'salesprod': {
      // "ลูกค้า ปลานิล" / "ลูกค้า โปรฟีด F3" = โหมดแบรนด์ (ใช้ยอดรายสินค้า ไม่ต้องมีไฟล์ยอดขาย)
      const feed = p.cmd === 'salescust' && p.args.length && !/^f\d+$/.test(teamKey_(p.argText)) ? customersOfFeed_(p.argText, now) : null;
      if (feed) return feed;
      const snap = getSalesSnapshot_();
      if (snap.source !== 'sheet') return NO_SHEET_SALES_TEXT;
      if (p.cmd === 'salesday') return formatLastDay_(snap);
      if (p.cmd === 'salesrank') return formatSalesRank_(snap);
      if (p.cmd === 'salescust') {
        if (!p.args.length) {
          const top = formatTopBy_(snap, 'customer', '👥 ลูกค้าท็อป', 10);
          return /^👥/.test(top) ? top + '\n\nดูทั้งเขต พิมพ์: ลูกค้า F3' : top;
        }
        const zone = teamKey_(p.argText).toUpperCase();
        if (!/^F\d+$/.test(zone)) return null; // "ลูกค้า ..." ที่ไม่ใช่เขต = แชทปกติ
        if (!snap.teams.some(function (t) { return t.name === zone; })) {
          return 'ไม่มีเขต ' + zone + ' ค่ะ — มีเขต ' + snap.teams.map(function (t) { return t.name; }).join(', ') + ' นะคะ';
        }
        return formatZoneCustomers_(snap, zone);
      }
      return formatTopBy_(snap, 'product', '📦 สินค้าท็อป', 10);
    }

    case 'brand':
      return brandCommand_(p.argText, now);

    case 'mapbrand':
      return mapBrandCommand_(ctx, p.argText);

    case 'importsales': {
      if (!adminAllowed_(ctx)) return null;
      const asOf = p.args[0] ? parseDateToken_(p.args[0], now) : null;
      if (asOf && asOf > startOfDay_(now)) return 'วันที่ของข้อมูลต้องไม่เกินวันนี้นะคะ';
      const r = importSalesFromDrive_(true, asOf);
      if (r.skipped) return 'ℹ️ ' + r.message;
      if (r.brand) return [r.message].concat(brandAfterImport_()).slice(0, 5);
      const snap = getSalesSnapshot_();
      const out = [r.message].concat(salesMessages_(snap, null));
      const ai = aiSalesComment_(snap);
      if (ai) out.push(ai);
      return out.slice(0, 5);
    }

    case 'tasks':
      return formatTaskList_('📋 งานค้าง', openTasks_(), now);

    case 'mytasks': {
      const me = ctx.senderInfo();
      return formatTaskList_('📋 งานของ ' + me.name, openTasks_().filter(function (t) { return isMine_(t, me); }), now);
    }

    case 'addtask': {
      const input = parseTaskInput_(p.argText, now);
      if (!input.text) return 'รูปแบบ: งาน+ <รายละเอียด> [วันที่] [@ผู้รับผิดชอบ]\nเช่น งาน+ ส่งใบเสนอราคาฟาร์ม A พรุ่งนี้ @สมชาย';
      const me = ctx.senderInfo();
      const owners = resolveOwners_(ctx.mentions, input.names, me);
      const id = addTask_(input.text, input.due, owners, me.name);
      return '➕ เพิ่มงาน #' + id + ' ' + input.text +
        '\n👤 ' + owners.map(function (o) { return o.name; }).join(', ') +
        '\n📆 ' + (input.due ? fmtDate_(input.due) : 'ไม่มีกำหนด') +
        '\nปิดงาน: "เสร็จ ' + id + '"';
    }

    case 'done': {
      const r = completeTasks_(parseIds_(p.args), ctx.senderInfo().name);
      const lines = r.done.map(function (t) { return '✅ ปิดงาน #' + t.id + ' ' + t.text; });
      if (r.missing.length) lines.push('ไม่พบงานค้าง #' + r.missing.join(', #'));
      return lines.join('\n');
    }

    case 'deltask': {
      const t = deleteTask_(parseIds_(p.args)[0]);
      return t ? '🗑️ ลบงาน #' + t.id + ' ' + t.text : 'ไม่พบงานนี้';
    }

    case 'movetask': {
      const id = parseIds_(p.args.slice(0, 1))[0];
      const due = p.args[1] ? parseDateToken_(p.args[1], now) : null;
      if (!id || !due) return 'รูปแบบ: เลื่อน <เลขงาน> <วันที่> เช่น เลื่อน 3 ศุกร์ หรือ เลื่อน 3 28/11';
      const t = rescheduleTask_(id, due);
      return t ? '↪️ เลื่อนงาน #' + t.id + ' ' + t.text + ' เป็น ' + fmtDate_(due) : 'ไม่พบงานนี้';
    }

    case 'today': {
      const d = startOfDay_(now);
      return formatAgenda_('📅 นัดวันนี้ ' + fmtDate_(d), getEvents_(d, addDays_(d, 1)));
    }

    case 'tomorrow': {
      const d = addDays_(startOfDay_(now), 1);
      return formatAgenda_('📅 นัดพรุ่งนี้ ' + fmtDate_(d), getEvents_(d, addDays_(d, 1)));
    }

    case 'week': {
      const s = startOfWeek_(now);
      return formatAgendaDays_('📅 นัดสัปดาห์นี้', getEvents_(s, addDays_(s, 7)), s, 7);
    }

    case 'addevent': {
      const ev = parseEventInput_(p.argText, now);
      if (!ev) return 'รูปแบบ: นัด+ <วันที่> [เวลา] <เรื่อง>\nเช่น นัด+ 25/11 14:00-15:00 เยี่ยมฟาร์มคุณสมชาย';
      createEvent_(ev, ctx.mentions, ctx.senderInfo().name);
      return '📅 บันทึกนัดแล้ว\n' + fmtDate_(ev.start) + ' ' +
        (ev.allDay ? 'ทั้งวัน' : fmtTime_(ev.start) + '–' + fmtTime_(ev.end)) + ' ' + ev.title +
        (ctx.mentions.length ? '\n👥 ' + ctx.mentions.map(function (m) { return m.name; }).join(', ') : '');
    }

    case 'weekly':
      return formatWeeklyList_(getWeekly_(), now);

    case 'addweekly': {
      const w = parseWeeklyInput_(p.argText);
      if (!w.text) return 'รูปแบบ: ประจำ+ [วัน] <รายการ> [@ผู้รับผิดชอบ]\nเช่น ประจำ+ จันทร์ ส่งรายงานลูกค้าใหม่ @สมชาย';
      const owners = resolveOwners_(ctx.mentions, w.names, null);
      const id = addWeekly_(w.text, w.dow, owners);
      return '🔁 เพิ่มงานประจำ #' + id + ' ' + w.text + ' (' + weeklyDueLabel_(w.dow) + ')' +
        (owners.length ? '\n👤 ' + owners.map(function (o) { return o.name; }).join(', ') : '');
    }

    case 'weeklydone': {
      const r = checkWeekly_(parseIds_(p.args), ctx.senderInfo().name);
      const lines = r.done.map(function (w) { return '✅ ' + w.text + ' (สัปดาห์นี้)'; });
      if (r.missing.length) lines.push('ไม่พบงานประจำ #' + r.missing.join(', #'));
      return lines.join('\n');
    }

    case 'delweekly': {
      const w = deleteWeekly_(parseIds_(p.args)[0]);
      return w ? '🗑️ ลบงานประจำ #' + w.id + ' ' + w.text : 'ไม่พบงานประจำนี้';
    }

    case 'friends':
      if (!isControlRoom_(ctx.source)) return null;
      return friendsCard_(now);

    case 'allowgroup':
    case 'revokegroup':
      if (!isControlRoom_(ctx.source)) return null;
      return allowGroupCommand_(p.argText, p.cmd === 'allowgroup');

    case 'groups':
      if (!adminAllowed_(ctx)) return null;
      return groupsCard_(now);

    case 'setmain':
      if (!adminAllowed_(ctx)) return null;
      return setMainGroup_(p.argText);

    case 'monthclose':
      return monthCloseCommand_(p.argText, now);

    case 'holidays':
      if (!adminAllowed_(ctx)) return null;
      return p.argText ? editHolidays_(p.argText, now, false) : holidaysText_(now);

    case 'delholiday':
      if (!adminAllowed_(ctx)) return null;
      return editHolidays_(p.argText, now, true);

    case 'morningoff':
      return setMorningOff_(ctx, p.argText, true);

    case 'morningon':
      return setMorningOff_(ctx, p.argText, false);

    case 'brief': {
      if (!adminAllowed_(ctx)) return null; // ตัวอย่างข้อความเช้า (นำเข้าไฟล์ + เรียก AI — ช้า) ใช้ในห้องสั่งการ
      const base = buildMorningMessages_(now);
      const appt = apptMorningPlan_(now).forGroup(prop_('GROUP_ID', ''));
      const msgs = appt ? mergeMorning_(base, appt) : base;
      if (msgs.length) return msgs;
      return flag_('BRIEF_ENABLED') || flag_('BIRTHDAY_ENABLED') ? 'ยังไม่มีข้อมูลยอดขายหรือวันเกิดสำหรับข้อความเช้าค่ะ' : 'ข้อความเช้าปิดอยู่ค่ะ';
    }

    case 'review':
      return buildWeeklyReview_(now);

    case 'appts':
      return apptsCommand_(p.argText, ctx);

    case 'notes':
      return notesCommand_(p.argText, ctx);

    case 'cancelnote':
      return cancelNoteCommand_(ctx);

    case 'notelink':
      return setNoteLinkCommand_(ctx, p.argText);

    case 'notegroups':
      if (!adminAllowed_(ctx)) return null;
      return noteGroupsCard_('');

    case 'noteon':
    case 'noteoff':
      return setNoteGroups_(ctx, p.argText, p.cmd === 'noteon');

    case 'cancelappt':
      return cancelApptCommand_(p.args, ctx);

    case 'moveappt':
      return moveApptCommand_(p.args, ctx);
  }
  return null;
}

/** ข้อความที่ไม่ใช่คำสั่ง: "F4" → ยอดเขต, ชื่อลูกค้า (ตรงรายเดียว) → ยอดลูกค้า, อย่างอื่นเงียบ */
function lookupCommand_(text) {
  const t = String(text || '').trim();
  if (!t || t.length > 60 || /\n/.test(t)) return null;
  if (/^(?:f|fish|เขต|zone)\s*\d{1,2}$/i.test(t)) return { cmd: 'sales', args: [t], argText: t };
  const names = customerIndex_();
  const exact = findCustomers_(names, t, true);
  if (exact.length === 1) return { cmd: 'customer', args: [exact[0]], argText: exact[0] };
  const person = findSalesName_(salesIndex_(), t);
  if (person) return { cmd: 'sales', args: [person], argText: person };
  if (isBrandName_(t)) return { cmd: 'brand', args: [t], argText: t };
  const found = findCustomers_(names, t, false);
  if (found.length === 1) return { cmd: 'customer', args: [found[0]], argText: found[0] };
  if (found.length) return null;
  // พิมพ์ชื่อผิดเล็กน้อย → เดาให้ (เฉพาะข้อความสั้น ๆ คล้ายชื่อ กันชนแชทปกติ)
  if (t.length < 3 || t.length > 40 || t.split(/\s+/).length > 3 || /[?？]|ไหม|มั้ย|ครับ|ค่ะ|คะ|นะ$/.test(t)) return null;
  const near = similarNames_(t, salesIndex_(), names, 0.25);
  if (!near.length) return null;
  const clear = near.length === 1 || near[1].d > near[0].d;
  if (clear) return { cmd: near[0].kind === 'sales' ? 'sales' : 'customer', args: [near[0].name], argText: near[0].name, guessedFrom: t };
  return { cmd: 'nameguess', args: near.slice(0, 3).map(function (x) { return x.name; }), argText: t };
}

const NO_SHEET_SALES_TEXT = 'ยังไม่มีข้อมูลยอดขายของเดือนนี้ค่ะ รอผู้ดูแลอัปเดตไฟล์ยอดก่อนนะคะ';

// เมนูกลุ่มใหญ่ (ทีมขาย) — เฉพาะคำสั่งที่ทีมใช้ได้
const HELP_TEXT = [
  '🤖 คำสั่งน้องขุนศึก',
  '',
  '📊 ยอดขาย',
  '• ยอดขาย — ภาพรวม + F1–F5',
  '• F1–F5 — ยอดเขตนั้น',
  '• ชื่อลูกค้า — ยอดลูกค้ารายนั้น',
  '• ลูกค้า F3 — ลูกค้าทุกรายในเขต',
  "• ชื่อเซลส์ — ยอด + ลูกค้าของเซลส์คนนั้น",
  '  (พิมพ์ชื่อผิดนิดหน่อย น้องขุนศึกเดาให้ค่ะ)',
  '• ยอดเมื่อวาน · ยอดเซลส์ · ยอดลูกค้า',
  '• ปิดเดือน — สรุปยอดปิดเดือน ตัน + ล้านบาท',
  '  (ปิดเดือน ต.ค. · ปิดเดือน F3)',
  '• ยอดขาย ย้อนหลัง — ทุกเดือนที่เก็บไว้',
  '  (ยอดขาย ต.ค. · ยอดขาย 15/11 · ยอดขาย ต.ค. F3)',
  '',
  '🏷️ แบรนด์อาหาร × ชนิดปลา',
  '• แบรนด์ — เขตไหนขายแบรนด์อะไร ให้ปลาชนิดไหน',
  '• แบรนด์ F3 · แบรนด์ ปลานิล · แบรนด์ F4 ปลานิล',
  '• พิมพ์ชื่อแบรนด์ (ไทย/อังกฤษ) — ขายให้ปลาอะไร เขตไหน รุ่นไหน',
  '• แบรนด์ <ชื่อลูกค้า> — ลูกค้าซื้อแบรนด์อะไร เบอร์อะไร ให้ปลาชนิดไหน',
  '• แบรนด์ <ชื่อเซลส์> — ลูกค้าของเซลส์ซื้อแบรนด์/เบอร์อะไร · แบรนด์ เซลส์ F3',
  '• แบรนด์ ลูกค้า F3 — ทุกรายในเขต + เซลส์ที่ดูแล · ลูกค้า ปลานิล · ลูกค้า โปรฟีด F3',
  '  ดูเดือนก่อน ๆ ต่อท้ายเดือน เช่น แบรนด์ F3 พ.ย.',
  '',
  '💬 ถาม AI',
  '• แท็ก @น้องขุนศึก แล้วพิมพ์คำถาม',
  '  เช่น F3 ต้องขายวันละเท่าไหร่ถึงเป้า',
  '',
  '🎂 วันเกิดลูกค้า',
  '• วันเกิด — 30 วันข้างหน้า',
  '• วันเกิด ธ.ค. — ทั้งเดือน',
  '',
  '🤝 บันทึกการเข้าพบลูกค้า',
  '• เข้าพบ / ติดตาม <ลูกค้า> <รายละเอียด>',
  '  เช่น เข้าพบ กบตัวอย่างฟาร์ม สนใจสูตรใหม่',
  '  (แล้วแชร์ตำแหน่งต่อได้)',
  '• ดูการเข้าพบ · ดูการเข้าพบ F4 · ยังไม่ได้เข้าพบ F4',
  '• วิธีบันทึก — อธิบายวิธีพิมพ์แบบละเอียด',
  '',
  '🐟 ราคาปลา',
  '• ราคาปลา — ราคาทุกเขต + เขตไหนยังไม่กรอก',
  '• ราคาปลา F5 · ราคาปลานิล — ดูรายเขต / รายชนิด',
  '• บันทึก: ราคา ปลากะพงเป็น F5',
  '  แล้วบรรทัดละ ไซส์:ราคา เช่น 400-500:100',
  '• วิธีกรอกราคา — ฟอร์มเขตละข้อความ พร้อมราคาล่าสุด',
  '  คัดลอก แก้ตัวเลข แล้วส่ง = บันทึกราคาใหม่',
  '• คู่มือราคาปลา — รายละเอียดการพิมพ์',
  '• ราคาปลา ย้อนหลัง · ราคาปลา พ.ย.',
  '• ราคาปลานิล ย้อนหลัง · กราฟปลานิล — กราฟแท่งสีละเขต',
  '',
  '📒 บันทึกทีม + นัดหมาย (จดการเข้าพบ/ติดตามลูกค้า + นัด ในกลุ่มที่เปิดไว้)',
  '• เล่าเรื่องลูกค้าแบบปกติได้เลย ไม่ต้องจำคำสั่ง เช่น',
  '  โทรหาฟาร์ม… ตกลงสั่ง 2 ตัน · แวะร้าน… ของเหลือ 10 กระสอบ',
  '• พิมพ์นัด/งานล่วงหน้าในกลุ่มได้เลย เช่น',
  '  พรุ่งนี้ 10 โมง เข้าพบลูกค้า · 15/12 ส่งตัวอย่าง',
  '  → น้องขุนศึกจดนัด แล้วเตือนเช้าวันนัดค่ะ',
  '• นัดหมาย · นัดหมาย พรุ่งนี้ · นัดหมาย สัปดาห์หน้า',
  '• ยกเลิกนัด 3 · เลื่อนนัด 3 10/12 บ่าย 2',
  '• บันทึกทีม · บันทึกทีม เมื่อวาน · บันทึกทีม 3/12',
  '• บันทึกทีม <คำ> — ค้นการเข้าพบ/นัดที่จดไว้',
  '• ยกเลิกบันทึก — ลบที่น้องขุนศึกจดผิด (ของตัวเอง ภายใน 1 ชม.)',
  '',
  '🔗 ลิงก์ไฟล์ทีม (OneDrive) — พิมพ์ ลิงก์ = รวม 3 ส่วน',
  '1. 📒 ดูบันทึก — บันทึก 7 วันที่ผ่านมา + ลิงก์ไฟล์บันทึก',
  '   (ไฟล์เข้าพบ · ไฟล์กำหนดการ · โฟลเดอร์บันทึก)',
  '2. 📤 การส่งงาน — งานที่หัวหน้าสั่งไว้ + กำหนดส่ง',
  '   + ลิงก์ข้อมูลลูกปลา / ผลการเลี้ยง',
  '3. ⏰ ติดตามงานค้างส่ง — หัวหน้าทวงงานค้างส่ง น้องขุนศึกแจ้งทุกกลุ่ม + @All',
  '• เปิดไฟล์เดียว: ดูรายงาน (ไฟล์เข้าพบ) · ไฟล์กำหนดการ · ข้อมูลลูกปลา · ผลการเลี้ยง',
  '',
  '⏰ ทุกเช้า 7:30 (จ.–ส.) น้องขุนศึกสรุปยอด + วันเกิด + นัดวันนี้ให้เองค่ะ',
  '   ส่งทุกกลุ่มที่มีน้องขุนศึก · กลุ่มไหนไม่ต้องการ พิมพ์ ไม่รับข้อความเช้า',
  '🔒 ข้อมูลองค์กร: ใช้ได้เฉพาะกลุ่มที่ผู้สั่งการอนุญาต (ไม่คุยส่วนตัว)',
].join('\n');

// เมนูห้องสั่งการ — เพิ่มคำสั่งของผู้ดูแล
const ADMIN_HELP_TEXT = [
  '🛠️ เฉพาะห้องสั่งการ',
  '',
  '📤 ส่งไฟล์ Excel ยอดขายในห้องนี้',
  '• อัปเดตยอด 23/11 — แก้วันที่ของไฟล์ล่าสุด',
  '• สรุปเช้า — ดูตัวอย่างข้อความเช้า',
  '',
  '🏷️ แบรนด์อาหาร — ส่งไฟล์ Excel ในห้องนี้ (บอทแยกเองจากหัวตาราง)',
  '• ไฟล์จับคู่สินค้า (Material Code · Brand · Remark) — ส่งครั้งแรก / เมื่อมีสินค้าใหม่',
  '• ไฟล์ยอดรายสินค้า (Date · Area_New · PIC_New · Sold_to_Party · bill_type · mat · Ton · ฿) — ส่งเมื่ออยากอัปเดต',
  '• จับคู่แบรนด์ — สินค้าที่ยังไม่รู้แบรนด์/ชนิดปลา + วิธีแก้',
  '',
  '🎂 วันเกิดลูกค้า',
  '• เพิ่มวันเกิด F3 ร้านกุ้งทอง 5/12 คุณมะลิ 0812345678',
  '  (หลายรายพิมพ์บรรทัดละราย) · ลบวันเกิด ร้านกุ้งทอง',
  '',
  '📅 วันทำงาน — ดูวันทำงาน/วันหยุด เดือนนี้–เดือนหน้า',
  '• วันหยุด 5/12 10/12 · ลบวันหยุด 10/12',
  '',
  '👥 กลุ่มที่มีน้องขุนศึก',
  '• กลุ่ม — รายชื่อกลุ่ม · ใครได้ข้อความเช้า · โควตาข้อความ',
  '• ปิดข้อความเช้า 2 · เปิดข้อความเช้า 2 (ใส่เลขหรือชื่อกลุ่ม)',
  '  เช่น เปิดข้อความเช้า <ชื่อกลุ่ม>',
  '• ตั้งกลุ่มหลัก 2 — เปลี่ยนกลุ่มหลัก',
  '• อนุญาตกลุ่ม <ชื่อ> · ยกเลิกกลุ่ม <ชื่อ/เลข>',
  '• ใครแอดบอท — รายชื่อคนที่แอดน้องขุนศึก / ทักส่วนตัว',
  '  กลุ่มที่ไม่อนุญาต: น้องขุนศึกแจ้งไม่อนุญาต ออกเอง และแจ้งห้องนี้',
  '',
  '📣 ให้บอทพูดทุกกลุ่ม (กลุ่มหลักก่อน · ยกเว้นกลุ่มที่ปิดไว้)',
  '• พิมพ์ข้อความในห้องนี้ได้เลย เช่น วันนี้มีประชุม 13:00 → ส่งทุกกลุ่ม + @All ให้เอง',
  '  (ถามบอท: ถาม … · ปิด/เปิด: ประกาศอัตโนมัติ ปิด / เปิด)',
  '• ประกาศ / ส่งแจ้งเตือน <ข้อความ> — ส่งทุกกลุ่ม + @All',
  '• เฉพาะกลุ่ม: ถึง 2 3 ข้อความ · ถึง <ชื่อกลุ่ม>: ข้อความ',
  '• กลุ่มประกาศ — เลือกกลุ่มที่รับประกาศประจำ (กลุ่มประกาศ 2 3 · กลุ่มประกาศ ทุกกลุ่ม)',
  '• ส่งยอด · ส่งยอด F4 · ส่งวันเกิด · ส่งวิธีบันทึก · ส่งลิงก์',
  '• ส่งราคาปลา — การ์ดราคา + เขตที่ยังไม่กรอก',
  '• เตือนราคาปลา — ข้อความสั้น: เขตไหนยังไม่กรอก ขาดปลาตัวไหน',
  '  (เตือนอัตโนมัติ: แท็บแจ้งเตือน ใส่ข้อความ {ราคาปลาขาด})',
  '• ส่งเฉพาะกลุ่ม: ใส่ชื่อกลุ่มต่อท้าย เช่น ส่งยอด <ชื่อกลุ่ม>',
  '• ส่งไฟล์ Fish_Price_Record.xlsx ในห้องนี้ = นำเข้าราคาปลา',
  '',
  '📤 งานที่ต้องส่ง',
  '• สั่งงาน ส่งข้อมูลลูกปลา ภายใน 10/12 — จด + แจ้งทุกกลุ่ม @All',
  '  (หลายงานพิมพ์บรรทัดละงาน · มีวันที่ = กำหนดส่ง)',
  '• จดงาน <งาน> — จำไว้ก่อน ยังไม่แจ้งกลุ่ม (พร้อมแล้วพิมพ์ ติดตามงานค้างส่ง)',
  '• การส่งงาน — ดูงานค้างส่ง + ลิงก์',
  '• ติดตามงานค้างส่ง — แจ้งซ้ำทุกกลุ่ม + @All (ติดตามงานค้างส่ง 2 3 = เฉพาะกลุ่ม)',
  '• ส่งครบ 2 · ยกเลิกงาน 2',
  '',
  '🗓️ แผนงานประจำ',
  '• แผน — ดูแผน · แผน <รายการ> — ตั้งแผน',
  '• ยกเลิกแผน',
  '',
  '📒 บันทึกทีม/นัดหมาย — ในห้องนี้เห็นทุกกลุ่ม',
  '• บันทึกกลุ่ม — กลุ่มไหนจด/ไม่จด',
  '• เปิดบันทึก 2 · ปิดบันทึก 2 (ใส่หลายเลข/ชื่อกลุ่ม/ทุกกลุ่ม)',
  '• ตั้งลิงก์บันทึก <ลิงก์โฟลเดอร์> — แนบในข้อความ "บันทึกแล้ว"',
  '• ตั้งลิงก์ เข้าพบ/กำหนดการ/ผลการเลี้ยง/ลูกปลา <ลิงก์>',
  '  ตั้งลิงก์ไฟล์จากมือถือได้ · ตั้งลิงก์ = ดูว่าตั้งอะไรแล้ว',
  '• ประกาศที่มีวัน/เวลา = จดเป็นนัดของทุกกลุ่ม',
  '• จำไว้เฉยๆ ไม่ส่งกลุ่ม: ขึ้นต้นด้วย จด เช่น จดนัด พรุ่งนี้ 10 โมง ประชุม · จด <เรื่อง>',
  '• ไฟล์: ชีท "บันทึกทีม" และ "นัดหมาย" ในสเปรดชีตของบอท',
  '',
  '💬 พิมพ์คำถามได้เลย ไม่ต้องแท็ก',
].join('\n');
