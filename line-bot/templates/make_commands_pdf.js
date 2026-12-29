const fs = require('fs');
const { chromium } = require('playwright');
const help = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const out = process.argv[3];
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function parse(text) {
  const secs = []; let cur = null; let last = null;
  text.split('\n').forEach((raw) => {
    const l = raw.replace(/\s+$/, '');
    if (!l.trim() || /^━/.test(l) || /^🤖 คำสั่งน้องขุนศึก/.test(l) || /^🛠️ เฉพาะห้องสั่งการ/.test(l)) { if (!l.trim()) last = null; return; }
    if (/^•\s|^\d\.\s/.test(l)) {
      const body = l.replace(/^•\s*/, '');
      const i = body.indexOf(' — ');
      last = { cmd: i > 0 ? body.slice(0, i) : '', desc: i > 0 ? body.slice(i + 3) : body, sub: [] };
      if (!cur) { cur = { title: '', items: [] }; secs.push(cur); }
      cur.items.push(last);
    } else if (/^\s/.test(l) && (last || cur)) {
      if (last) last.sub.push(l.trim()); else cur.note = (cur.note ? cur.note + ' ' : '') + l.trim();
    } else {
      cur = { title: l, items: [] }; secs.push(cur); last = null;
    }
  });
  return secs;
}
const COLORS = ['#145A93', '#E4572E', '#2E8B57', '#7C3AED', '#0E7490', '#B45309', '#BE185D', '#4D7C0F'];
function render(secs) {
  return secs.map((s, k) => {
    const col = COLORS[k % COLORS.length];
    if (!s.items.length) return `<div class="note">${esc(s.title)}${s.note ? '<br>' + esc(s.note) : ''}</div>`;
    const m = s.title.match(/^(\S+)\s+([^—(]+)(.*)$/u);
    const head = m ? `<span class="ic">${m[1]}</span><span>${esc(m[2].trim())}</span>` + (m[3] ? `<small>${esc(m[3].replace(/^\s*—\s*/, '').trim())}</small>` : '') : esc(s.title);
    return `<section style="--c:${col}"><h3>${head}</h3>${s.note ? `<div class="sn">${esc(s.note)}</div>` : ''}` + s.items.map((it) =>
      `<div class="it">${it.cmd ? `<div class="cmd">${esc(it.cmd)}</div><div class="ds">${esc(it.desc)}</div>` : `<div class="tx">${esc(it.desc)}</div>`}` +
      it.sub.map((x) => `<div class="sub">${esc(x)}</div>`).join('') + '</div>').join('') + '</section>';
  }).join('');
}
const F = 'fonts/package/files/sarabun-';
const ff = [400, 600, 700, 800].map((w) => `@font-face{font-family:S;font-weight:${w};src:url(${F}thai-${w}-normal.woff2)}@font-face{font-family:L;font-weight:${w};src:url(${F}latin-${w}-normal.woff2)}`).join('');
const quick = [
  ['วันนี้มีประชุม 13:00', 'พิมพ์ข้อความเฉยๆ = ส่งทุกกลุ่ม + @All'],
  ['จดนัด พรุ่งนี้ 10 โมง ประชุม', 'ขึ้นต้นด้วย จด = จำไว้เฉยๆ ไม่ส่งกลุ่ม (มีวัน/เวลา = เตือนเช้าวันนัดในห้องนี้)'],
  ['จดงาน ส่งข้อมูลลูกปลา ภายใน 10/12', 'จำงานไว้ก่อน ยังไม่แจ้งกลุ่ม'],
  ['สั่งงาน ส่งข้อมูลลูกปลา ภายใน 10/12', 'จดงาน + แจ้งกลุ่ม @All พร้อมลิงก์ทันที'],
  ['ติดตามงานค้างส่ง', 'ส่งทุกงานค้าง + @All + ลิงก์ลูกปลา/ผลการเลี้ยง'],
  ['ถาม F3 ต้องขายวันละเท่าไหร่', 'ถามบอท (AI) ไม่ส่งออกกลุ่ม'],
  ['ถึง 2 3 ข้อความ', 'ส่งเฉพาะกลุ่ม 2 และ 3 (ดูเลขกลุ่ม: กลุ่ม)'],
];
const html = `<!doctype html><html lang="th"><head><meta charset="utf-8"><style>${ff}
@page{size:A4;margin:13mm 12mm 14mm}
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:L,S,'Noto Color Emoji',sans-serif;color:#1F2937;font-size:10.2pt;line-height:1.38}
.cover{background:linear-gradient(135deg,#0B3B66,#145A93);color:#fff;border-radius:10px;padding:16px 20px;margin-bottom:12px}
.cover .k{font-size:9.5pt;color:#9CC7EE;font-weight:600}
.cover h1{font-size:22pt;font-weight:800;line-height:1.15;margin-top:2px}
.cover p{font-size:10pt;color:#D6E6F5;margin-top:4px}
h2{font-size:15pt;font-weight:800;margin:6px 0 8px;padding-bottom:4px;border-bottom:2.5px solid #145A93;color:#0B3B66}
h2 small{font-size:10pt;font-weight:600;color:#6B7280;margin-left:6px}
.quick{border:1.5px solid #F5C26B;background:#FFF9EC;border-radius:10px;padding:10px 12px;margin-bottom:12px}
.quick b.h{display:block;font-size:11.5pt;margin-bottom:4px;color:#5B4511}
.q{display:flex;gap:10px;padding:3px 0;border-top:1px dashed #F0DCAE}.q:first-of-type{border-top:0}
.q .cmd{flex:none;width:62mm}
.cols{column-count:2;column-gap:7mm}
section{break-inside:avoid;margin-bottom:9px;border-left:4px solid var(--c);background:#fff;padding:2px 0 2px 9px}
section h3{font-size:11.5pt;font-weight:800;color:var(--c);margin-bottom:3px;display:flex;flex-wrap:wrap;align-items:baseline;gap:4px}
section h3 small{font-size:8.5pt;color:#6B7280;font-weight:600;width:100%}
.sn{font-size:8.8pt;color:#6B7280;margin-bottom:2px}
.it{padding:2.5px 0;border-top:1px solid #EEF1F5}.it:first-of-type{border-top:0}
.cmd{font-weight:700;color:#0B3B66;background:#EAF2FA;border-radius:4px;padding:0 5px;display:inline-block}
.ds{font-size:9.4pt;color:#374151}
.tx{font-size:9.6pt}
.sub{font-size:8.8pt;color:#6B7280;padding-left:8px}
.note{break-inside:avoid;font-size:9pt;background:#F3F6FA;border-radius:6px;padding:6px 9px;margin-bottom:8px;color:#374151}
.part2{margin-top:10px}.part2 h2,.quick{break-inside:avoid;break-after:avoid}
.foot{margin-top:6px;font-size:8.5pt;color:#6B7280;text-align:center}
</style></head><body>
<div class="cover"><div class="k">🤖 น้องขุนศึก · ผู้ช่วยทีมปลา TFM</div><h1>คู่มือคำสั่งทั้งหมด</h1>
<p>ส่วนที่ 1 ใช้ได้ทุกกลุ่ม · ส่วนที่ 2 เฉพาะห้องสั่งการ (ห้องขุนศึก) · อัปเดต 29 ธ.ค. 2569</p></div>
<h2>ส่วนที่ 1 · ทุกกลุ่ม <small>พิมพ์ในกลุ่มทีม หรือห้องสั่งการก็ได้</small></h2>
<div class="cols">${render(parse(help.team))}</div>
<div class="part2"><h2>ส่วนที่ 2 · ห้องสั่งการ <small>คนสั่งการเท่านั้น — กลุ่มอื่นพิมพ์แล้วบอทไม่ทำ</small></h2>
<div class="quick"><b class="h">⚡ พิมพ์แบบไหน บอททำอะไร</b>${quick.map(([c, d]) => `<div class="q"><div class="cmd">${esc(c)}</div><div class="ds">${esc(d)}</div></div>`).join('')}</div>
<div class="cols">${render(parse(help.admin))}</div></div>
<div class="foot">ลืมคำสั่ง พิมพ์ เมนู ในกลุ่ม · ทุกข้อความที่บอทส่งเข้ากลุ่มใช้โควตาข้อความ LINE ตามจำนวนคนในกลุ่ม</div>
</body></html>`;
fs.writeFileSync('commands.html', html);
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('file://' + process.cwd() + '/commands.html'); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
  await p.pdf({ path: out, format: 'A4', printBackground: true, margin: { top: '13mm', bottom: '14mm', left: '12mm', right: '12mm' },
    displayHeaderFooter: true, headerTemplate: '<span></span>', footerTemplate: '<div style="font-size:8px;width:100%;text-align:center;color:#888">น้องขุนศึก · คู่มือคำสั่ง · หน้า <span class="pageNumber"></span>/<span class="totalPages"></span></div>' });
  await b.close();
})();
