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
