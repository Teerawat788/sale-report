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
