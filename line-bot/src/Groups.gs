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
