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
