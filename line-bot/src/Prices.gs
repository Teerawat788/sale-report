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
