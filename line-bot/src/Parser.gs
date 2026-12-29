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
