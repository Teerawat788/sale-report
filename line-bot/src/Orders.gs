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
