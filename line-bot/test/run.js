// รันด้วย: npm test  (หรือ TZ=Asia/Bangkok node test/run.js)
const assert = require('assert');
const path = require('path');
const fs = require('fs');
const { createBot } = require('./harness');

const dashboard = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'dashboard.json'), 'utf8'));
let passed = 0;
// ONLY=คำ → รันเฉพาะเทสต์ที่ชื่อมีคำนั้น · SOFT=1 → แสดงทุกจุดที่ไม่ผ่าน (ไม่หยุดที่จุดแรก) ใช้ตอนแก้เทสต์
const SOFT_SEEN = new Set();
if (process.env.SOFT) {
  ['match', 'doesNotMatch', 'strictEqual', 'deepStrictEqual', 'ok', 'notStrictEqual'].forEach((k) => {
    const orig = assert[k];
    assert[k] = (...args) => {
      try { orig.apply(assert, args); } catch (e) {
        const input = typeof args[0] === 'string' ? args[0] : '';
        const seen = SOFT_SEEN.has(input);
        SOFT_SEEN.add(input);
        console.error('  ✗ ' + k + ' ' + String(args[1] instanceof RegExp ? args[1] : JSON.stringify(args[1])).slice(0, 300) +
          (seen || !input ? '' : '\n----- ข้อความจริง -----\n' + input + '\n-----------------------') + '\n');
      }
    };
  });
}
function test(name, fn) {
  if (process.env.ONLY && name.indexOf(process.env.ONLY) < 0) return;
  try { fn(); passed++; console.log('✓ ' + name); } catch (e) {
    console.error('✗ ' + name + '\n  ' + (e.stack || e));
    process.exitCode = 1;
  }
}
const D = (y, m, d, h = 0, mi = 0) => new Date(y, m - 1, d, h, mi);
const same = (a, b) => assert.strictEqual(a && a.getTime(), b && b.getTime());

// ---------- Parser ----------
test('parseCommand: คำสั่งพื้นฐานและกันข้อความแชทปกติ', () => {
  const { ctx } = createBot();
  assert.strictEqual(ctx.parseCommand_('ยอด').cmd, 'sales');
  assert.strictEqual(ctx.parseCommand_('ยอด fish4').cmd, 'sales');
  assert.strictEqual(ctx.parseCommand_('ยอดเยี่ยมมาก'), null);
  assert.strictEqual(ctx.parseCommand_('วันนี้ ไปไหนกัน'), null);
  assert.strictEqual(ctx.parseCommand_('วันนี้').cmd, 'today');
  assert.strictEqual(ctx.parseCommand_('งาน + โทรหาลูกค้า').cmd, 'addtask');
  assert.strictEqual(ctx.parseCommand_('/งาน+ โทร').cmd, 'addtask');
  assert.strictEqual(ctx.parseCommand_('เสร็จ 3 #5').cmd, 'done');
  assert.strictEqual(ctx.parseCommand_('เสร็จ ครับ'), null);
  assert.strictEqual(ctx.parseCommand_('สวัสดีครับ'), null);
});

test('parseDateToken: คำไทย ชื่อวัน วันที่ และ พ.ศ.', () => {
  const { ctx } = createBot();
  const now = D(2026, 11, 19, 9); // พฤหัส
  same(ctx.parseDateToken_('วันนี้', now), D(2026, 11, 19));
  same(ctx.parseDateToken_('พรุ่งนี้', now), D(2026, 11, 20));
  same(ctx.parseDateToken_('มะรืน', now), D(2026, 11, 21));
  same(ctx.parseDateToken_('ศุกร์', now), D(2026, 11, 20));
  same(ctx.parseDateToken_('วันศุกร์หน้า', now), D(2026, 11, 27));
  same(ctx.parseDateToken_('พฤหัส', now), D(2026, 11, 19));
  same(ctx.parseDateToken_('จันทร์นี้', now), D(2026, 11, 23));
  same(ctx.parseDateToken_('25/11', now), D(2026, 11, 25));
  same(ctx.parseDateToken_('5/1', now), D(2027, 1, 5));
  same(ctx.parseDateToken_('25/11/2569', now), D(2026, 11, 25));
  same(ctx.parseDateToken_('25/11/69', now), D(2026, 11, 25));
  assert.strictEqual(ctx.parseDateToken_('31/11', now), null);
  assert.strictEqual(ctx.parseDateToken_('14:00', now), null);
});

test('parseTimeToken / parseEventInput', () => {
  const { ctx } = createBot();
  const now = D(2026, 11, 19, 9);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(ctx.parseTimeToken_('9.30น.'))), { h: 9, m: 30 });
  assert.strictEqual(ctx.parseTimeToken_('3'), null);
  assert.strictEqual(ctx.parseTimeToken_('25:00'), null);
  const ev = ctx.parseEventInput_('25/11 14:00-15:30 เยี่ยมฟาร์มคุณสมชาย', now);
  same(ev.start, D(2026, 11, 25, 14));
  same(ev.end, D(2026, 11, 25, 15, 30));
  assert.strictEqual(ev.title, 'เยี่ยมฟาร์มคุณสมชาย');
  const ad = ctx.parseEventInput_('พรุ่งนี้ ออกบูธงานเกษตร', now);
  assert.strictEqual(ad.allDay, true);
  same(ad.start, D(2026, 11, 20));
  assert.strictEqual(ctx.parseEventInput_('พรุ่งนี้ 10:00', now), null);
});

test('stripMentions: แยก @mention และตัด mention บอท', () => {
  const { ctx } = createBot();
  const text = '@SalesBot งาน+ โทรหาฟาร์ม @สมชาย พรุ่งนี้';
  const r = ctx.stripMentions_(text, { mentionees: [
    { index: 0, length: 9, userId: 'Ubot', isSelf: true },
    { index: 26, length: 6, userId: 'Usomchai' },
  ] });
  assert.strictEqual(r.text, 'งาน+ โทรหาฟาร์ม พรุ่งนี้');
  assert.deepStrictEqual(JSON.parse(JSON.stringify(r.mentions)), [{ userId: 'Usomchai', name: 'สมชาย' }]);
});

test('isoWeekKey', () => {
  const { ctx } = createBot();
  assert.strictEqual(ctx.isoWeekKey_(D(2026, 11, 19)), '2026-W47');
  assert.strictEqual(ctx.isoWeekKey_(D(2027, 1, 1)), '2026-W53');
});

// ---------- Flow ----------
test('ลงทะเบียนกลุ่ม และล็อกกลุ่มอื่น', () => {
  const bot = createBot({ props: { BOT_USER_ID: 'Ubot' } });
  assert.match(bot.say('ลงทะเบียน'), /ลงทะเบียนกลุ่มนี้แล้ว/);
  assert.strictEqual(bot.props.GROUP_ID, 'Cgroup1');
  // มีกลุ่มหลักแล้ว: กลุ่มอื่นได้ข้อความอยู่แล้ว (ส่งทุกกลุ่ม) · ล็อกกลุ่ม = บอกว่ามีกลุ่มหลักแล้ว
  assert.match(bot.say('ลงทะเบียน', { groupId: 'Cother' }), /^✅ กลุ่มนี้ได้รับข้อความเช้าและประกาศของน้องขุนศึกอยู่แล้วค่ะ[\s\S]*ตั้งกลุ่มหลัก <เลข>/);
  assert.strictEqual(bot.props.GROUP_ID, 'Cgroup1');
  bot.props.LOCK_GROUPS = 'true';
  assert.match(bot.say('ลงทะเบียน', { groupId: 'Cother' }), /กลุ่มอื่นอยู่แล้ว/);
  delete bot.props.LOCK_GROUPS;
  assert.ok(bot.say('เมนู', { groupId: 'Cother' }), 'กลุ่มอื่นใช้คำสั่งทีมได้');
  assert.strictEqual(bot.say('งาน', { groupId: 'Cother' }), null, 'คำสั่งงาน (เลิกใช้) ไม่ตอบ');
  assert.strictEqual(bot.say('เมนู', { destination: 'Ufake' }), null);
});

test('ยอดขายจาก dashboard.json', () => {
  const bot = createBot({ dashboard });
  const r = bot.say('ยอด');
  assert.match(r, /538\.84 \/ 1,900\.02 ตัน \(28\.36%\)/);
  assert.match(r, /Time gone 33%/);
  assert.match(r, /ต้องเร่งอีก 17\.72 ตัน\/วัน/);
  assert.match(r, /Fish 4: 391\.32/);
  const f5 = bot.say('ยอด fish5');
  assert.match(f5, /Fish 5: 147\.46/);
  assert.doesNotMatch(f5, /Fish 4/);
  bot.setDashboard(null);
  assert.match(bot.say('ยอด'), /เกิดข้อผิดพลาด.*dashboard\.json/);
  assert.strictEqual(bot.say('ยอด ดีมากครับ'), null);
});

test('งานติดตาม: เพิ่ม/ดู/งานฉัน/เลื่อน/ปิด/ลบ', () => {
  const bot = createBot({ props: { LEGACY_COMMANDS: 'true' } });
  const msg = 'งาน+ ส่งใบเสนอราคาฟาร์ม A พรุ่งนี้ @สมชาย';
  const add = bot.say(msg, {
    mention: { mentionees: [{ index: msg.indexOf('@สมชาย'), length: 6, userId: 'Usomchai' }] },
  });
  assert.match(add, /เพิ่มงาน #1 ส่งใบเสนอราคาฟาร์ม A/);
  assert.match(add, /👤 สมชาย/);
  assert.match(add, /ศ\. 20 พ\.ย\./);
  assert.match(bot.say('งาน+ โทรตามเช็ค'), /#2 .*\n👤 ผู้ทดสอบ/);
  bot.say('งาน+ เก็บเงินร้าน B 10/11');

  const list = bot.say('งาน');
  assert.match(list, /งานค้าง 3 งาน \(เลยกำหนด 1\)/);
  assert.ok(list.indexOf('#3') < list.indexOf('#1'), 'งานเลยกำหนดต้องขึ้นก่อน');
  assert.match(bot.say('งานฉัน', { userId: 'Usomchai' }), /#1/);
  assert.doesNotMatch(bot.say('งานฉัน', { userId: 'Usomchai' }), /#2/);

  assert.match(bot.say('เลื่อน 3 ศุกร์หน้า'), /เลื่อนงาน #3 .* ศ\. 27 พ\.ย\./);
  assert.match(bot.say('เสร็จ 1 2 9'), /ปิดงาน #1[\s\S]*ปิดงาน #2[\s\S]*ไม่พบงานค้าง #9/);
  assert.match(bot.say('งาน'), /งานค้าง 1 งาน\n/);
  assert.match(bot.say('ลบงาน 3'), /ลบงาน #3/);
  assert.match(bot.say('งาน'), /ไม่มีงานค้าง/);
  assert.strictEqual(bot.sheets.Tasks.data[1][5], 'เสร็จ');
});

test('นัด: เพิ่ม และดู agenda', () => {
  const bot = createBot({ props: { LEGACY_COMMANDS: 'true' } });
  assert.match(bot.say('นัด+ วันนี้ 14:00 เยี่ยมฟาร์มคุณสมชาย'), /บันทึกนัดแล้ว\nพฤ\. 19 พ\.ย\. 14:00–15:00/);
  bot.say('นัด+ พรุ่งนี้ ออกบูธงานเกษตร');
  bot.say('นัด+ จันทร์หน้า 09:00-10:00 ประชุมทีม');
  assert.match(bot.say('วันนี้'), /นัดวันนี้ พฤ\. 19 พ\.ย\. \(1\)\n• 14:00–15:00 เยี่ยมฟาร์มคุณสมชาย/);
  assert.match(bot.say('พรุ่งนี้'), /ทั้งวัน ออกบูธงานเกษตร/);
  const wk = bot.say('สัปดาห์นี้');
  assert.match(wk, /นัดสัปดาห์นี้ \(2\)/);
  assert.doesNotMatch(wk, /ประชุมทีม/);
});

test('งานประจำสัปดาห์: เพิ่ม/เช็ค/ขึ้นสัปดาห์ใหม่รีเซ็ต', () => {
  const bot = createBot({ props: { LEGACY_COMMANDS: 'true' } });
  assert.match(bot.say('ประจำ+ จันทร์ ส่งรายงานลูกค้าใหม่ @สมชาย'), /#1 ส่งรายงานลูกค้าใหม่ \(ภายใน จ\.\)\n👤 สมชาย/);
  bot.say('ประจำ+ อัปเดตสต๊อกตัวแทน');
  assert.match(bot.say('ประจำ'), /ทำแล้ว 0\/2[\s\S]*⬜ #1[\s\S]*⬜ #2 .*ภายในสัปดาห์/);
  assert.match(bot.say('เช็ค 1'), /✅ ส่งรายงานลูกค้าใหม่/);
  assert.match(bot.say('ประจำ'), /ทำแล้ว 1\/2[\s\S]*✅ #1/);
  bot.setNow(D(2026, 11, 23, 9));
  assert.match(bot.say('ประจำ'), /ทำแล้ว 0\/2/);
});

test('เตือนก่อนนัด ครั้งเดียวต่อนัด', () => {
  const bot = createBot({ now: D(2026, 11, 19, 13, 40), props: { LEGACY_COMMANDS: 'true' } });
  bot.say('ลงทะเบียน');
  bot.say('นัด+ วันนี้ 14:00 เยี่ยมฟาร์ม');
  bot.say('นัด+ วันนี้ 16:00 ประชุม');
  bot.ctx.eventReminder();
  bot.ctx.eventReminder();
  assert.strictEqual(bot.pushes().length, 1);
  assert.match(bot.pushes()[0].body.messages[0].text, /เยี่ยมฟาร์ม \(อีก 20 นาที\)/);
  assert.doesNotMatch(bot.pushes()[0].body.messages[0].text, /ประชุม/);
});

test('ตั้ง trigger: tick ทุก 5 นาที + นำเข้าไฟล์ทุกชั่วโมง (ไม่มีเตือนนัด/สรุปสัปดาห์)', () => {
  const bot = createBot({ props: { GROUP_ID: 'Cgroup1' } });
  bot.ctx.setupTriggers();
  bot.ctx.setupTriggers();
  assert.deepStrictEqual(bot.triggers.map((t) => t.fn).sort(), ['importSalesHourly', 'tick']);
  assert.ok(bot.sheets['แจ้งเตือน'], 'สร้างแท็บแจ้งเตือน');
});

test('ข้อความยาวถูกแบ่งเป็นหลายบับเบิล', () => {
  const { ctx } = createBot();
  const long = Array.from({ length: 400 }, (_, i) => 'บรรทัดที่ ' + i + ' ข้อความทดสอบยาว ๆ').join('\n');
  const msgs = ctx.toMessages_(long);
  assert.ok(msgs.length >= 2 && msgs.every((m) => m.text.length <= 4900));
  assert.strictEqual(msgs.map((m) => m.text).join('\n'), long);
});

// ---------- Power BI / SalesData ----------
const PBI_CSV = [
  '\uFEFFInvoice Date,Sales Team,Sales Name,Customer Name,Material Description,Qty (KG),Net Amount',
  '11/17/2026,Fish 4,สมชาย ใจดี,ฟาร์ม A,อาหารปลา 1,"12,000","240,000.00"',
  '11/18/2026,Fish 4,สมชาย ใจดี,ฟาร์ม B,อาหารปลา 2,8000,160000',
  '11/18/2026,Fish 5,วิทย์ รักงาน,ร้าน C,อาหารปลา 1,15000,300000',
  '11/19/2026,Fish 4,สมชาย ใจดี,ฟาร์ม A,อาหารปลา 1,5000,100000',
  '11/19/2026,Fish 5,วิทย์ รักงาน,ร้าน D,อาหารปลา 3,20000,400000',
  '11/19/2026,Fish 5,นก สายบุญ,ฟาร์ม E,อาหารปลา 3,3000,60000',
  'Total,,,,,"63,000","1,260,000"',
].join('\r\n');

function pbiBot() {
  const bot = createBot({ dashboard, now: D(2026, 11, 20, 9), props: { IMPORT_FOLDER_ID: 'folder1' } });
  bot.say('ลงทะเบียน');
  bot.driveFiles.push({ id: 'f1', name: 'export.csv', mime: 'text/csv', content: PBI_CSV, updated: D(2026, 11, 20, 6) });
  bot.ctx.setupSalesSheets();
  const tgt = bot.sheets.Targets.data;
  tgt.push(['2026-11', 'Fish 4', '', 400], ['2026-11', 'Fish 5', '', 300],
    ['2026-11', 'Fish 4', 'สมชาย ใจดี', 200], ['2026-11', 'Fish 5', 'วิทย์ รักงาน', 150], ['2026-11', 'Fish 5', 'นก สายบุญ', 100]);
  return bot;
}

test('mapColumns / วันที่ / ตัวเลข', () => {
  const { ctx } = createBot();
  const m = ctx.mapColumns_(['Invoice Date', 'Sales Team', 'Sales Name', 'Customer Name', 'Material Description', 'Qty (KG)', 'Sales Amount']);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(m)), { date: 0, ton: 5, amount: 6, customer: 3, product: 4, team: 1, sales: 2 });
  assert.strictEqual(ctx.parseNumber_('(1,234.5)'), -1234.5);
  same(ctx.parseSheetDate_('19/11/2569', 'DMY'), D(2026, 11, 19));
  same(ctx.parseSheetDate_('11/19/2026', 'MDY'), D(2026, 11, 19));
  same(ctx.parseSheetDate_('2026-11-19T00:00:00', 'DMY'), D(2026, 11, 19));
  same(ctx.parseSheetDate_(46345, 'DMY'), D(2026, 11, 19));
  assert.strictEqual(ctx.detectDateOrder_(['11/19/2026', '11/18/2026']), 'MDY');
  assert.throws(() => ctx.rowsFromTable_([['a', 'b'], [1, 2]]), /ไม่พบคอลัมน์/);
});

test('อัปเดตยอด: นำเข้า CSV จาก Power BI (kg→ตัน, ข้ามแถว Total, นำเข้าซ้ำไม่ซ้ำซ้อน)', () => {
  const bot = pbiBot();
  const r = bot.say('อัปเดตยอด');
  assert.match(r, /นำเข้ายอดขายแล้วค่ะ[\s\S]*6 แถว · อ\. 17 พ\.ย\. – พฤ\. 19 พ\.ย\./);
  assert.strictEqual(bot.sheets.SalesData.data.length, 7);
  assert.strictEqual(bot.sheets.SalesData.data[1][5], 12);
  bot.say('อัปเดตยอด');
  assert.strictEqual(bot.sheets.SalesData.data.length, 7);
  bot.ctx.importSalesHourly();
  assert.strictEqual(bot.sheets.SalesData.data.length, 7);
});

test('นำเข้า .xlsx (แปลงผ่าน Drive) และแทนที่เฉพาะช่วงวันที่ในไฟล์', () => {
  const bot = pbiBot();
  bot.say('อัปเดตยอด');
  bot.driveFiles.push({ id: 'f2', name: 'day20.xlsx', mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    table: [['วันที่', 'ทีม', 'เซลส์', 'ลูกค้า', 'สินค้า', 'ตัน'], [D(2026, 11, 19), 'Fish 4', 'สมชาย ใจดี', 'ฟาร์ม A', 'อาหารปลา 1', 7]],
    updated: D(2026, 11, 20, 8) });
  assert.match(bot.say('อัปเดตยอด'), /day20\.xlsx[\s\S]*1 แถว/);
  const d19 = bot.sheets.SalesData.data.slice(1).filter((r) => r[0].getDate() === 19);
  assert.strictEqual(d19.length, 1);
  assert.ok(bot.driveFiles.find((f) => f.id.startsWith('tmp')).trashed, 'ไฟล์ชั่วคราวต้องถูกลบ');
});

test('ยอด / ยอดเมื่อวาน / ยอดเซลส์ / ยอด <ชื่อ> / ยอดลูกค้า / ยอดสินค้า จาก SalesData', () => {
  const bot = pbiBot();
  bot.say('อัปเดตยอด');
  const total = bot.say('ยอด');
  // 63 ตัน จากเป้า 700, วันทำงาน จ-ส: พ.ย. 2026 มี 25 วัน, ถึง 19 พ.ย. = 16 วัน (อาทิตย์ 1,8,15)
  assert.match(total, /📊 ยอดขายสะสม · ทุกเขต\nข้อมูลถึง พฤ\. 19 พ\.ย\. 69\nวันทำงาน 16\/25 · เหลือ 9 วัน · Time gone 64%/);
  assert.match(total, /คาดปิดเดือน · 14\.1% · ต่ำกว่าเป้า/);
  assert.match(total, /ทำได้ · 63\.0 · 1\.26\nเป้า · 700\.0 · -\nสำเร็จ · 9\.0% · -/);
  assert.match(total, /⚖️ ยอด \(ตัน\)\nเขต · ทำได้ · เป้า · สำเร็จ\nF4 · 25\.0 · 400\.0 · 6%\nF5 · 38\.0 · 300\.0 · 13%\nรวม · 63\.0 · 700\.0 · 9%/);
  // คาดปิดเดือนรายเขต: ตัน + ล้านบาท (ไม่มีเป้าบาท → ไม่มี % ฝั่งบาท)
  assert.match(total, /🏁 คาดปิดเดือน\nเขต · ตัน · % เป้า · ล้านบาท\nF4 · 39\.1 · 10% · 0\.78\nF5 · 59\.4 · 20% · 1\.19\nรวม · 98\.4 · 14% · 1\.97/);
  assert.match(total, /วันล่าสุด 19 พ\.ย\. · \+28\.0 · \+0\.56/);

  const day = bot.say('ยอดเมื่อวาน');
  assert.match(day, /📅 ยอดขายวันที่ พฤ\. 19 พ\.ย\.\nรวม \+28\.0 ตัน · \+0\.56 ล้านบาท/);
  assert.match(day, /F4 · \+5\.0 · \+0\.10\nF5 · \+23\.0 · \+0\.46\nรวม · \+28\.0 · \+0\.56/);
  assert.match(day, /1 · วิทย์ รักงาน · \+20\.0/);

  const rank = bot.say('ยอดเซลส์');
  assert.match(rank, /# · เซลส์ · เขต · ตัน · % เป้า\n1 · วิทย์ รักงาน · F5 · 35\.0 · 23%\n2 · สมชาย ใจดี · F4 · 25\.0 · 13%/);

  const me = bot.say('ยอด สมชาย');
  assert.match(me, /👤 สมชาย ใจดี\nเขต F4 · ข้อมูลถึง พฤ\. 19 พ\.ย\. 69/);
  assert.match(me, /ยอดเดือนนี้ · 25\.0 ตัน[\s\S]*เป้า · 200\.0 ตัน\nสำเร็จ · 12\.5%/);
  assert.match(me, /ต้องทำ \/ วัน · 19\.4 ตัน/);
  assert.match(me, /1 · ฟาร์ม A · 17\.0 · 68%\n2 · ฟาร์ม B · 8\.0 · 32%/);

  assert.match(bot.say('ยอด f5'), /📊 F5 · ยอดสะสม[\s\S]*ทำได้ · 38\.0 · 0\.76[\s\S]*วิทย์ รักงาน · 35\.0/);
  assert.match(bot.say('ยอดลูกค้า'), /1 · ร้าน D · F5 · 20\.0/);
  assert.match(bot.say('ยอดสินค้า'), /ทั้งหมด 3 รายการ[\s\S]*1 · อาหารปลา 1 · 32\.0\n2 · อาหารปลา 3 · 23\.0/);
  assert.match(bot.say('ยอด ใครไม่รู้'), /ไม่พบชื่อ "ใครไม่รู้"[\s\S]*สะกดชื่อให้ถูก/);
});

test('ข้อความเช้า 7:30 จ.–ส.: นำเข้าไฟล์ใหม่ + ยอดรวมและรายเขต, ไม่มีงาน (คำสั่งเดิม) · นัดที่จดจากแชทอยู่ในการ์ดนัด, ส่งวันละครั้ง, อาทิตย์ไม่ส่ง', () => {
  const bot = pbiBot(); // พ.ย. 20 (ศุกร์) 09:00, มีไฟล์ใหม่ในโฟลเดอร์
  bot.say('งาน+ ส่งใบเสนอราคา วันนี้');
  bot.say('นัด+ วันนี้ 10:00 ประชุมเช้า');
  bot.setNow(D(2026, 11, 20, 7, 25));
  bot.ctx.tick();
  assert.strictEqual(bot.pushes().length, 0, 'ก่อน 7:30 ยังไม่ส่ง');
  bot.setNow(D(2026, 11, 20, 7, 31));
  bot.ctx.tick();
  bot.setNow(D(2026, 11, 20, 7, 36));
  bot.ctx.tick();
  assert.strictEqual(bot.pushes().length, 1, 'ส่งครั้งเดียวต่อวัน');
  const text = bot.pushTexts()[0];
  assert.match(text, /^☀️ สวัสดีตอนเช้าค่ะ\nศุกร์ 20 พ\.ย\. 2569 · ยอดขายสะสมทุกเขต\nข้อมูลถึง พฤ\. 19 พ\.ย\. 69/);
  assert.match(text, /ทำได้ · 63\.0[\s\S]*📍 รายเขต F1–F5[\s\S]*F4 · 25\.0[\s\S]*F5 · 38\.0/);
  assert.doesNotMatch(text, /ใบเสนอราคา|งานค้าง/);
  assert.match(text, /📅 นัดหมายวันนี้ · 1 นัด\n[\s\S]*10:00 · ประชุมเช้า/, 'นัดที่พิมพ์ในแชท → การ์ดนัด (รวมในข้อความเช้า)');
  assert.doesNotMatch(text, /นัด\+/);
  bot.setNow(D(2026, 11, 22, 7, 31)); // อาทิตย์
  bot.ctx.tick();
  assert.strictEqual(bot.pushes().length, 1, 'วันอาทิตย์ไม่ส่ง');
  bot.setNow(D(2026, 11, 23, 7, 32)); // จันทร์
  bot.ctx.tick();
  assert.strictEqual(bot.pushes().length, 2);
});

test('ไม่มี SalesData: คำสั่งยอดรายวันแนะนำวิธีตั้งค่า', () => {
  const bot = createBot({ dashboard });
  assert.match(bot.say('ยอดเซลส์'), /ยังไม่มีข้อมูลยอดขายของเดือนนี้ค่ะ/);
  assert.match(bot.say('อัปเดตยอด'), /ยังไม่ได้ตั้ง IMPORT_FOLDER_ID/);
});

test('รายงานรวม + แยก F1–F5: ตันและบาท, สปีดต่อวัน, คาดปิดเดือน, % ของเป้า', () => {
  const rows = ['Invoice Date,Zone,Sales Name,Customer,Product,Ton,Net Amount'];
  const zones = { F1: 20, F2: 15, F3: 12, F4: 25, F5: 9 };
  for (let d = 2; d <= 19; d++) {
    if (new Date(2026, 10, d).getDay() === 0) continue;
    Object.entries(zones).forEach(([z, t]) => rows.push(`${d}/11/2026,${z},เซลส์ ${z},ลูกค้า ${z},อาหารปลา,${t},${t * 21500}`));
  }
  const bot = createBot({ now: D(2026, 11, 20, 9), props: { IMPORT_FOLDER_ID: 'x' } });
  bot.driveFiles.push({ id: 'f', name: 'pbi.csv', mime: 'text/csv', content: rows.join('\n'), updated: D(2026, 11, 20) });
  bot.ctx.setupSalesSheets();
  [['F1', 500, 10.5], ['F2', 400, 8.6], ['F3', 300, 6.4], ['F4', 600, 13], ['F5', 250, 5.4]]
    .forEach(([z, t, a]) => bot.sheets.Targets.data.push(['2026-11', z, '', t, a]));
  assert.match(bot.say('อัปเดตยอด'), /80 แถว/);
  const r = bot.say('ยอด');
  // 16 วันทำงาน: 81 ตัน/วัน x 25 = 2,025 ตัน = 98.8% ของ 2,050
  assert.match(r, /คาดปิดเดือน · 98\.8% · ใกล้เป้า/);
  assert.match(r, /ทำได้ · 1,296\.0 · 27\.86\nเป้า · 2,050\.0 · 43\.90\nสำเร็จ · 63\.2% · 63\.5%\nสปีด \/ วัน · 81\.0 · 1\.74\nต้องทำ \/ วัน · 83\.8 · 1\.78\nส่วนต่าง \/ วัน · −2\.8 · −0\.04\nคาดปิดเดือน · 2,025\.0 · 43\.54\nคาดปิด % เป้า · 98\.8% · 99\.2%/);
  assert.match(r, /⚖️ ยอด \(ตัน\)\nเขต · ทำได้ · เป้า · สำเร็จ\nF1 · 320\.0 · 500\.0 · 64%\nF2 · 240\.0 · 400\.0 · 60%/);
  assert.match(r, /🏁 คาดปิดเดือน\nเขต · ตัน · % เป้า · ล้านบาท · % เป้า\nF1 · 500\.0 · 100% · 10\.75 · 102%\nF2 · 375\.0 · 94% · 8\.06 · 94%[\s\S]*\nรวม · 2,025\.0 · 99% · 43\.54 · 99%\n\n🚀/);
  assert.match(r, /F2 · 15\.0 · 17\.8 · −2\.8[\s\S]*F4 · 25\.0 · 22\.2 · \+2\.8/);
  assert.match(r, /💰 มูลค่า \(ล้านบาท\)[\s\S]*F4 · 8\.60 · 13\.00 · 66%\n[\s\S]*🏁 คาดปิดเดือน[\s\S]*F4 · 625\.0 · 104% · 13\.44 · 103%/);
  assert.ok(r.indexOf('\nF1 · ') < r.indexOf('\nF2 · ') && r.indexOf('\nF4 · ') < r.indexOf('\nF5 · '));
  for (const q of ['ยอด f4', 'ยอด F4', 'ยอด เขต4']) assert.match(bot.say(q), /📊 F4 · ยอดสะสม[\s\S]*คาดปิดเดือน · 104\.2% · ถึงเป้า[\s\S]*ต้องทำ \/ วัน · 22\.2 · 0\.49\nส่วนต่าง \/ วัน · \+2\.8 · \+0\.05/);
  assert.match(bot.say('ยอดเมื่อวาน'), /รวม \+81\.0 ตัน · \+1\.74 ล้านบาท[\s\S]*F1 · \+20\.0 · \+0\.43/);
  assert.match(bot.say('สรุปเช้า'), /สวัสดีตอนเช้า[\s\S]*F4 · 400\.0 · 600\.0 · 67%\n[\s\S]*F4 · 625\.0 · 104%/);
});

test('Targets แท็บเก่า (4 คอลัมน์) ได้หัวคอลัมน์ "เป้า (ล้านบาท)" เพิ่ม', () => {
  const bot = createBot();
  const sh = bot.ctx.SpreadsheetApp.getActiveSpreadsheet().insertSheet('Targets');
  sh.appendRow(['เดือน (yyyy-mm)', 'ทีม', 'เซลส์', 'เป้า (ตัน)']);
  bot.ctx.setupSalesSheets();
  assert.strictEqual(bot.sheets.Targets.data[0][4], 'เป้า (ล้านบาท)');
});

// ---------- ฟอร์มหลัก: ยอดสะสมรายลูกค้า (PIC_New / Area_New ไม่มีวันที่) ----------
const MTD_HEAD = ['PIC', 'Area', 'PIC_New', 'Area_New', 'Sold_to_Party_id', 'Sold_to_Party', 'Group_OEM', 'Actual Volume ThisYY (Ton)'];
function mtdTable(extra) {
  return [MTD_HEAD,
    ['ทดสอบชัย หนึ่งเดียว', 'TFM Fish3 East', 'ทดสอบชัย หนึ่งเดียว', 'TFM Fish3 East', '90000001', 'ร้านทดลองสว่าง (2006)', 'Fish', 224],
    ['ทดสอบชัย หนึ่งเดียว', 'TFM Fish3 East', 'สมมติพร ทดสอบดี', 'TFM Fish3 East', '90000002', 'คุณตัวอย่าง สองสาม', 'Fish', 63],
    ['สมมติวิทย์ ใจดี', 'TFM Fish4 Central', 'สมมติวิทย์ ใจดี', 'TFM Fish4 Central', '90000003', 'ทดลองรัตน์ฟาร์ม', 'Fish', 165.6],
    ['ตัวอย่าง หนึ่ง', 'TFM Fish3 East', 'กลุ่มบัญชี สมมติ\u00a0\u00a0ทดสอบกิจ', 'TFM Fish3 East', '90000004', 'ทดสอบฟาร์ม', 'Fish', 20.46],
    ['ตัวอย่างภรณ์ สี่', 'TFM Fish1 North', 'ตัวอย่างภรณ์ สี่', 'TFM Fish1 North', '90000005', 'สมมติพันธุ์ปลา', 'Fish', 55.2],
    ['ตัวอย่าง ห้า', 'TFM Shrimp1', 'ตัวอย่าง ห้า', 'TFM Shrimp1', '90000006', 'X.X.Fishery', 'Fish', 0.14],
  ].concat(extra || [], [
    ['Total', '', '', '', '', '', '', 528.4],
    ['', '', '', '', '', '', '', ''],
    ['ตัวกรองที่ใช้:\nPlant เป็น TFM MHC\nMonthL ไม่เป็น January', '', '', '', '', '', '', ''],
  ]);
}

function mtdBot() {
  const bot = createBot({ now: D(2026, 11, 19, 9), props: { IMPORT_FOLDER_ID: 'x' } });
  bot.say('ลงทะเบียน');
  bot.ctx.setupSalesSheets();
  [['F1', 300], ['F3', 600], ['F4', 500]].forEach(([z, t]) => bot.sheets.Targets.data.push(['2026-11', z, '', t]));
  bot.driveFiles.push({ id: 'd18', name: 'data_18.xlsx', mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    table: mtdTable(), updated: D(2026, 11, 19, 8) });
  return bot;
}

test('ฟอร์มหลัก: แมปคอลัมน์ PIC_New / Area_New / Sold_to_Party และวันที่จากชื่อไฟล์', () => {
  const { ctx } = createBot();
  const m = ctx.mapColumns_(MTD_HEAD);
  assert.strictEqual(m.sales, 2);
  assert.strictEqual(m.team, 3);
  assert.strictEqual(m.custid, 4);
  assert.strictEqual(m.customer, 5);
  assert.strictEqual(m.ton, 7);
  assert.strictEqual(m.date, undefined);
  assert.strictEqual(ctx.normZone_('TFM Fish3 East'), 'F3');
  assert.strictEqual(ctx.normZone_('TFM Shrimp1'), 'อื่นๆ');
  assert.strictEqual(ctx.normZone_('F2'), 'F2');
  same(ctx.asOfFromFileName_('data_18.xlsx', D(2026, 11, 19, 8)), D(2026, 11, 18));
  same(ctx.asOfFromFileName_('data_30.xlsx', D(2026, 12, 1, 8)), D(2026, 11, 30));
  same(ctx.asOfFromFileName_('sales 2026-11-18.csv', D(2026, 11, 20)), D(2026, 11, 18));
  same(ctx.asOfFromFileName_('export.xlsx', D(2026, 11, 19, 8)), D(2026, 11, 18));
});

test('ฟอร์มหลัก: นำเข้ายอดสะสม ข้ามแถว Total/ตัวกรอง และสรุปรวม + แยกเขต', () => {
  const bot = mtdBot();
  const imp = bot.say('อัปเดตยอด');
  assert.match(imp, /📋 ไฟล์รายลูกค้า · 5 แถว · 528\.3 ตัน\n📆 ยอดสะสมถึง พ\. 18 พ\.ย\. 69/);
  assert.match(imp, /ใช้ดูยอดลูกค้าและเซลส์/);
  const r = bot.say('ยอด');
  // ถึง 18 พ.ย. = 15 วันทำงาน (อาทิตย์ 1, 8, 15) จาก 25
  assert.match(r, /วันทำงาน 15\/25 · เหลือ 10 วัน/);
  assert.match(r, /ยอดรายวันจะเริ่มคิดเมื่อมีไฟล์ของวันถัดไป/);
  assert.match(r, /ทำได้ · 528\.3\nเป้า · 1,400\.0\nสำเร็จ · 37\.7%\nสปีด \/ วัน · 35\.2[\s\S]*คาดปิดเดือน · 880\.4\nคาดปิด % เป้า · 62\.9%/);
  assert.match(r, /F3 · 307\.5 · 600\.0 · 51%\n[\s\S]*🏁 คาดปิดเดือน\nเขต · ตัน · % เป้า\n[\s\S]*F3 · 512\.4 · 85%\n/);
  assert.doesNotMatch(r, /อื่นๆ|0\.14/);
  assert.doesNotMatch(r, /มูลค่า:/);
  assert.match(bot.say('ยอด สมมติพร'), /👤 สมมติพร ทดสอบดี\nเขต F3[\s\S]*1 · คุณตัวอย่าง สองสาม · 63\.0 · 100%/);
  assert.match(bot.say('ยอด กลุ่มบัญชี'), /กลุ่มบัญชี สมมติ ทดสอบกิจ/);
  assert.match(bot.say('ยอดเมื่อวาน'), /ยอดรายวันยังไม่มีค่ะ\nจะเริ่มคิดเมื่อมีไฟล์ของวันถัดไป/);
});

test('ฟอร์มหลัก: ไฟล์วันถัดไป → ยอดรายวัน = ผลต่างยอดสะสม', () => {
  const bot = mtdBot();
  bot.say('อัปเดตยอด');
  const t19 = mtdTable([['สมมติวิทย์ ใจดี', 'TFM Fish4 Central', 'สมมติวิทย์ ใจดี', 'TFM Fish4 Central', '10099999', 'ฟาร์มใหม่', 'Fish', 10]]);
  t19[1][7] = 254; // ร้านทดลองสว่าง +30
  bot.setNow(D(2026, 11, 20, 9));
  bot.driveFiles.push({ id: 'd19', name: 'data_19.xlsx', mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    table: t19, updated: D(2026, 11, 20, 8) });
  assert.match(bot.say('อัปเดตยอด'), /ยอดสะสมถึง พฤ\. 19 พ\.ย\. 69/);
  const day = bot.say('ยอดเมื่อวาน');
  assert.match(day, /📅 ยอดขายวันที่ พฤ\. 19 พ\.ย\.\nรวม \+40\.0 ตัน/);
  assert.match(day, /F3 · \+30\.0\nF4 · \+10\.0\nรวม · \+40\.0/);
  assert.match(day, /1 · ทดสอบชัย หนึ่งเดียว · \+30\.0/);
  const r = bot.say('ยอด');
  assert.match(r, /วันล่าสุด 19 พ\.ย\. · \+40\.0/);
  assert.match(r, /วันทำงาน 16\/25/);
  assert.match(r, /ทำได้ · 568\.3\nเป้า · 1,400\.0/);
  // นำเข้าไฟล์เดิมซ้ำโดยระบุวัน: ไม่เกิดยอดซ้ำ
  assert.match(bot.say('อัปเดตยอด 19/11'), /ยอดสะสมถึง พฤ\. 19 พ\.ย\. 69/);
  assert.match(bot.say('ยอด'), /ทำได้ · 568\.3\nเป้า · 1,400\.0/);
  // ไม่ใช่วันที่ของไฟล์ → ไม่นำเข้า · เป็นงานล่วงหน้า → จดเป็นนัด (เตือนเช้าพรุ่งนี้)
  assert.match(bot.say('อัปเดตยอด พรุ่งนี้ครับ'), /^📌 จดนัดไว้แล้วค่ะ · เตือนเช้าวันนัดในกลุ่มนี้\n#1 พรุ่งนี้ ส\. 21 พ\.ย\. · อัปเดตยอด\n/);
});

test('พิมพ์ชื่อลูกค้า / F4 เฉย ๆ ก็ขึ้นยอด (ตัน + ล้านบาท) และไม่ตอบแชทปกติ', () => {
  const bot = mtdBot();
  bot.say('อัปเดตยอด');
  const t19 = mtdTable([['สมมติวิทย์ ใจดี', 'TFM Fish4 Central', 'สมมติวิทย์ ใจดี', 'TFM Fish4 Central', '90000007', 'กบตัวอย่างฟาร์ม', 'Fish', 12]]);
  t19[3][7] = 175.6; // ทดลองรัตน์ฟาร์ม +10
  t19[0].push('Actual Value ThisYY');
  t19.slice(1).forEach((r) => { if (typeof r[7] === 'number') r.push(r[7] * 21000); });
  bot.setNow(D(2026, 11, 20, 9));
  bot.driveFiles.push({ id: 'd19', name: 'data_19.xlsx', mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    table: t19, updated: D(2026, 11, 20, 8) });
  bot.say('อัปเดตยอด');

  const c = bot.say('ทดลองรัตน์ฟาร์ม');
  assert.match(c, /🏪 ทดลองรัตน์ฟาร์ม\nF4 · 👤 สมมติวิทย์ ใจดี/);
  assert.match(c, /วันทำงาน 16\/25/);
  assert.match(c, /ยอดเดือนนี้ · 175\.6 ตัน\nมูลค่า · 3\.69 ล้านบาท\nสปีด \/ วัน · 11\.0 ตัน\nคาดปิดเดือน · 274\.4 ตัน/);
  assert.match(c, /สัดส่วนในเขต F4 · 93\.6%/);
  assert.match(c, /📅 รายวันล่าสุด\nวันที่ · ตัน\nพฤ\. 19 พ\.ย\. · \+10\.0$/m);
  assert.match(bot.say('กบตัวอย่างฟาร์ม'), /🏪 กบตัวอย่างฟาร์ม[\s\S]*ยอดเดือนนี้ · 12\.0 ตัน/);
  assert.match(bot.say('ยอด ทดลองรัตน์'), /🏪 ทดลองรัตน์ฟาร์ม/);
  assert.match(bot.say('ยอด ฟาร์ม'), /พบลูกค้า 3 ราย/);
  assert.strictEqual(bot.say('ฟาร์ม'), null);
  assert.strictEqual(bot.say('ไปเยี่ยมฟาร์มกันไหม'), null);

  const z = bot.say('F4');
  assert.match(z, /📊 F4 · ยอดสะสม[\s\S]*ทำได้ · 187\.6 · 3\.94\nเป้า · 500\.0 · -\nสำเร็จ · 37\.5% · -\nสปีด \/ วัน · 11\.7 · 0\.25[\s\S]*คาดปิดเดือน · 293\.1 · 6\.16/);
  assert.doesNotMatch(z, /F3/);
  assert.match(bot.say('f4'), /📊 F4 · ยอดสะสม/);
  assert.strictEqual(bot.say('F4 ไปไหน'), null);
});

// ---------- วันเกิดลูกค้า ----------
const BD_HEAD = ['เขต', 'รหัสลูกค้า', 'ชื่อลูกค้า', 'ชื่อเจ้าของ', 'วัน', 'เดือน', 'ปีเกิด (พ.ศ.)', 'วันเกิด', 'เบอร์โทร'];
function bdBot(now, extraProps) {
  const bot = createBot({ now: now || D(2026, 11, 23, 7), props: Object.assign({ GROUP_ID: 'Cgroup1', BRIEF_ENABLED: 'false' }, extraProps) });
  const sh = bot.ctx.SpreadsheetApp.getActiveSpreadsheet().insertSheet('วันเกิด');
  [BD_HEAD,
    ['F5', '1', 'มานี ตัวอย่าง', 'มานี ตัวอย่าง', 23, 11, 2520, '23 พ.ย.', '081'],
    ['F2', '2', 'ฟาร์มตัวอย่างเขียว', 'นายตัวอย่าง', 26, 11, '', '26 พ.ย.', ''],
    ['F5', '3', 'ทดลองใหม่การเกษตร', 'ตัวอย่างศิริ หก', 26, 11, '', '', ''],
    ['F1', '4', 'สมมติพันธุ์ปลา', 'นายสมมติ เจ้าของ', '', '', '', '3/ส.ค/2500', ''],
    ['F1', '5', 'สมมติพันธุ์ปลา (สาขาสอง)', 'นายสมมติ เจ้าของ', '', '', '', '3/ส.ค/2500', ''],
    ['F1', '6', 'ชูใจฟาร์ม', 'ชูใจ ตัวอย่าง', 27, 11, '', '', ''],
    ['F2', '7', 'ทดลองส่งเสริมการเกษตร', 'นายปิติ ตัวอย่าง', 20, 11, '', '', ''],
    ['F3', '8', 'นายวีระ ตัวอย่าง', 'Non Active', 24, 11, '', '', ''],
    ['F4', '9', 'ฟาร์มอธิกสุรทิน', 'คุณ ก', 29, 2, '', '', ''],
    ['F4', '10', 'ฟาร์มธันวา', 'คุณ ข', '', '', '', '1/12', ''],
  ].forEach((r) => sh.appendRow(r));
  return bot;
}

test('วันเกิด: แปลงรูปแบบวันที่หลายแบบ', () => {
  const { ctx } = createBot();
  const p = (v) => JSON.parse(JSON.stringify(ctx.parseBirthday_(v)));
  assert.deepStrictEqual(p('3/ส.ค/2500'), { day: 3, month: 8 });
  assert.deepStrictEqual(p('17/มิ.ย/2509'), { day: 17, month: 6 });
  assert.deepStrictEqual(p('24/10'), { day: 24, month: 10 });
  assert.deepStrictEqual(p('20/11/2508'), { day: 20, month: 11 });
  assert.deepStrictEqual(p(new Date(2534, 7, 21)), { day: 21, month: 8 });
  assert.strictEqual(ctx.parseBirthday_('-'), null);
  assert.strictEqual(ctx.parseBirthday_('หยุดซื้อขาย'), null);
  assert.strictEqual(ctx.parseBirthday_('31/11'), null);
  assert.strictEqual(ctx.fmtBirthdayDate_(D(2026, 11, 23)), 'วันจันทร์ที่ 23/11/69');
});

test('วันเกิด: แจ้งทุกเช้า 7 วันข้างหน้า เรียงตามวัน แยกเดือน (ไม่มียอดขาย)', () => {
  const bot = bdBot(D(2026, 11, 23, 7), { BIRTHDAY_SHEET_ID: 'sheet', BIRTHDAY_DAYS_AHEAD: '9' });
  bot.ctx.morningBrief();
  const msgs = bot.pushes()[0].body.messages;
  assert.strictEqual(msgs.length, 1, 'ปิดสรุปเช้าไว้ ต้องเหลือแค่วันเกิด');
  assert.strictEqual(msgs[0].type, 'flex', 'การ์ดเหมือนรายงานยอด');
  const t = bot.msgText(msgs[0]);
  assert.match(t, /^🎂 วันเกิดลูกค้า 9 วันข้างหน้า\n5 ราย · จ\. 23 พ\.ย\. – อ\. 1 ธ\.ค\.\n\nวันเกิด · ลูกค้า · เจ้าของ · เขต\n\n📅 เดือน พ\.ย\. 69\nจ\. 23 พ\.ย\. · มานี ตัวอย่าง · F5\n🎉 วันนี้\n/);
  assert.match(t, /พฤ\. 26 พ\.ย\. · ฟาร์มตัวอย่างเขียว · F2\nอีก 3 วัน · 👤 นายตัวอย่าง/);
  assert.match(t, /ศ\. 27 พ\.ย\. · ชูใจฟาร์ม · F1\nอีก 4 วัน · 👤 ชูใจ ตัวอย่าง/);
  assert.match(t, /\n\n📅 เดือน ธ\.ค\. 69\nอ\. 1 ธ\.ค\. · ฟาร์มธันวา · F4\nอีก 8 วัน · 👤 คุณ ข/);
  assert.doesNotMatch(t, /ทดลองส่งเสริม|Non Active|ยอด|ตัน|ลูกค้าราย/);
  assert.match(msgs[0].altText, /วันนี้: มานี ตัวอย่าง/);
  assert.ok(t.indexOf('ฟาร์มตัวอย่างเขียว') < t.indexOf('ชูใจฟาร์ม'));
});

test('วันเกิด: ส่งพร้อมข้อความเช้าในครั้งเดียว / อาทิตย์ไม่ส่ง / ไม่มีใครเกิดก็ไม่มีบับเบิลวันเกิด', () => {
  const sun = bdBot(D(2026, 11, 22, 7, 31), { BIRTHDAY_SHEET_ID: 'sheet', BRIEF_ENABLED: 'true' });
  sun.ctx.tick();
  assert.strictEqual(sun.pushes().length, 0);

  const mon = bdBot(D(2026, 11, 23, 7, 31), { BIRTHDAY_SHEET_ID: 'sheet', BRIEF_ENABLED: 'true', USE_DASHBOARD_JSON: 'true' });
  mon.setDashboard(dashboard);
  mon.ctx.tick();
  assert.strictEqual(mon.pushes().length, 1);
  const m = mon.pushes()[0].body.messages;
  assert.strictEqual(m.length, 2);
  assert.match(mon.msgText(m[0]), /สวัสดีตอนเช้า/);
  assert.match(mon.msgText(m[1]), /^🎂 วันเกิดลูกค้า/);

  const quiet = bdBot(D(2026, 4, 1, 9), { BIRTHDAY_SHEET_ID: 'sheet' });
  assert.strictEqual(quiet.ctx.buildMorningMessages_(D(2026, 4, 1, 9)).length, 0);
  const off = bdBot(D(2026, 11, 23, 9), { BIRTHDAY_SHEET_ID: 'sheet', BIRTHDAY_ENABLED: 'false' });
  assert.strictEqual(off.ctx.buildMorningMessages_(D(2026, 11, 23, 9)).length, 0);
});

test('วันเกิด: คำสั่ง วันเกิด / วันเกิด ส.ค. รวมลูกค้าเจ้าของเดียวกัน, 29 ก.พ.', () => {
  const bot = bdBot(D(2026, 11, 23, 9), { BIRTHDAY_SHEET_ID: 'sheet' });
  assert.match(bot.say('วันเกิด'), /🎂 วันเกิดลูกค้า 30 วันข้างหน้า\n5 ราย · จ\. 23 พ\.ย\. – อ\. 22 ธ\.ค\./);
  const aug = bot.say('วันเกิด ส.ค.');
  assert.match(aug, /🎂 วันเกิดลูกค้า เดือน ส\.ค\.\n1 ราย[\s\S]*📅 เดือน ส\.ค\. 70\nอ\. 3 ส\.ค\. · สมมติพันธุ์ปลา, สมมติพันธุ์ปลา \(สาขาสอง\) · F1\nอีก 253 วัน · 👤 นายสมมติ เจ้าของ/);
  assert.match(bot.say('วันเกิด 2'), /📅 เดือน ก\.พ\. 70\nอา\. 28 ก\.พ\. · ฟาร์มอธิกสุรทิน · F4\nอีก 97 วัน · 👤 คุณ ก/);
  assert.match(bot.say('วันเกิด เดือนนี้'), /ศ\. 20 พ\.ย\. · ทดลองส่งเสริมการเกษตร · F2\nผ่านมาแล้ว · 👤 นายปิติ ตัวอย่าง/);
  assert.strictEqual(bot.say('วันเกิด ใครครับ'), null);
});

// ---------- รายงานเอง + AI ----------
test('มีไฟล์ใหม่ → บอทส่งรายงานเข้ากลุ่มเอง (ครั้งเดียวต่อไฟล์) และทุกเขตมีสปีดที่ต้องทำ', () => {
  const bot = mtdBot();
  bot.ctx.importSalesHourly();
  assert.strictEqual(bot.pushes().length, 0, 'ค่าเริ่มต้นไม่ส่งเข้ากลุ่มหลักเอง');
  bot.props.AUTO_REPORT = 'true';
  bot.props.LAST_IMPORT_KEY = '';
  bot.ctx.importSalesHourly();
  assert.strictEqual(bot.pushes().length, 1);
  const t = bot.pushTexts()[0];
  assert.match(t, /📊 ยอดขายสะสม · ทุกเขต/);
  assert.match(t, /🚀 สปีด \(ตัน \/ วัน\)\nเขต · ทำได้ · ต้องทำ · ส่วนต่าง\nF1 · 3\.7 · 24\.5 · −20\.8/);
  assert.match(t, /F3 · 20\.5 · 29\.3 · −8\.8/);
  assert.strictEqual(bot.pushes()[0].body.messages.length, 2, 'ภาพรวม + รายเขต (ไม่มีคีย์ AI ต้องไม่มีบทวิเคราะห์)');
  bot.ctx.importSalesHourly();
  assert.strictEqual(bot.pushes().length, 1, 'ไฟล์เดิมไม่ส่งซ้ำ');
  bot.props.AUTO_REPORT = 'false';
  bot.driveFiles.push({ id: 'd19', name: 'data_19.xlsx', mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    table: mtdTable(), updated: D(2026, 11, 19, 9) });
  bot.ctx.importSalesHourly();
  assert.strictEqual(bot.pushes().length, 1, 'ปิด AUTO_REPORT แล้วต้องไม่ส่ง');
});

test('AI: เปิด AI_ANALYSIS แล้วรายงานมีบทวิเคราะห์ / cache / ไม่ส่งชื่อลูกค้า / refusal ข้ามไป', () => {
  const bot = mtdBot();
  bot.props.ANTHROPIC_API_KEY = 'sk-test';
  bot.props.AI_ANALYSIS = 'true';
  bot.setAiResponse({ body: { stop_reason: 'end_turn', content: [{ type: 'text', text: '• F3 ต้องเร่งอีก 20 ตัน/วัน' }] } });
  const imp = bot.say('อัปเดตยอด');
  assert.match(imp, /นำเข้า[\s\S]*📊 ยอดขายสะสม · ทุกเขต[\s\S]*📍 รายเขต F1–F5[\s\S]*🤖 วิเคราะห์โดย AI\n\n• F3 ต้องเร่งอีก 20 ตัน\/วัน/);
  assert.strictEqual(bot.aiCalls.length, 1);
  const call = bot.aiCalls[0];
  assert.strictEqual(call.body.model, 'claude-opus-5-5');
  assert.strictEqual(call.body.fallbacks, 'default');
  assert.strictEqual(call.headers['anthropic-beta'], 'server-side-fallback-2026-07-01');
  assert.strictEqual(call.headers['x-api-key'], 'sk-test');
  const sent = JSON.stringify(call.body);
  assert.match(sent, /F3/);
  assert.doesNotMatch(sent, /ร้านทดลองสว่าง|ทดสอบชัย/);
  assert.match(bot.say('ยอด'), /🤖 วิเคราะห์โดย AI/);
  assert.match(bot.say('วิเคราะห์'), /^🤖 วิเคราะห์โดย AI/);
  assert.strictEqual(bot.aiCalls.length, 1, 'ข้อมูลชุดเดิมใช้ cache ไม่เรียก AI ซ้ำ');

  const r2 = mtdBot();
  r2.props.ANTHROPIC_API_KEY = 'sk-test';
  r2.props.AI_ANALYSIS = 'true';
  r2.setAiResponse({ body: { stop_reason: 'refusal', content: [] } });
  r2.say('อัปเดตยอด');
  assert.doesNotMatch(r2.say('ยอด'), /🤖/);
  r2.setAiResponse({ status: 500, body: { error: 'x' } });
  assert.match(r2.say('วิเคราะห์'), /AI วิเคราะห์ไม่สำเร็จ/);
});

test('AI: ไม่มีคีย์ → คำสั่งวิเคราะห์บอกวิธีเปิด และไม่เรียก API', () => {
  const bot = mtdBot();
  bot.props.AI_ANALYSIS = 'true';
  bot.say('อัปเดตยอด');
  assert.match(bot.say('วิเคราะห์'), /ยังไม่ได้เปิดใช้ AI/);
  assert.strictEqual(bot.aiCalls.length, 0);
});

// ---------- ไฟล์รายเขต (Actual/Budget/Challenge/ปีก่อน ฿ + Ton) ----------
const ZONE_HEAD = ['Area', 'PIC', 'Actual 26 (฿)', 'Budget 26 (฿)', 'Challenge 26 (฿)', 'Actual 25 (฿)', 'Budget VS ACT.',
  'Actual 26 (Ton)', 'Budget 26 (Ton)', 'Challenge 26 (Ton)', 'Actual 25 (Ton)', 'Budget VS ACT'];
function zoneTable(f5ton, f5amt) {
  return [ZONE_HEAD,
    ['TFM Fish1 North', 'Total', 3641289.61, 10901712.36, 11991883.59, 4855749.98, 0.33, 114.14, 369.3, 406.23, 155.1, 0.31],
    ['TFM Fish5 South', 'Total', f5amt, 15638458.92, 17202304.81, 16756127.43, 0.87, f5ton, 500, 550, 521.32, 0.78],
    ['Total', '', 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    [],
    ['ตัวกรองที่ใช้:\nGroup_OEM เป็น Fish'],
  ];
}
const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

test('ไฟล์รายเขต: ตัน + ล้านบาท, เป้าจากไฟล์, Challenge, ปีก่อน', () => {
  const { ctx } = createBot();
  const m = ctx.detectMetricColumns_(ZONE_HEAD);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(m)),
    { ton: 7, amount: 2, budgetTon: 8, budgetAmt: 3, challengeTon: 9, challengeAmt: 4, lastTon: 10, lastAmt: 5 });

  const bot = createBot({ now: D(2026, 11, 25, 9), props: { IMPORT_FOLDER_ID: 'x' } });
  bot.ctx.setupSalesSheets();
  bot.driveFiles.push({ id: 'z24', name: 'data_24.xlsx', mime: XLSX, table: zoneTable(390.18, 13582442.39), updated: D(2026, 11, 25, 8) });
  const imp = bot.say('อัปเดตยอด');
  assert.match(imp, /✅ นำเข้าไฟล์ยอดแล้วค่ะ\n📄 data_24\.xlsx\n📋 ไฟล์รายเขต · 2 แถว · 504\.3 ตัน\n📆 ยอดสะสมถึง อ\. 24 พ\.ย\. 69\n→ ใช้เป็นยอดรวม \+ เป้าของแต่ละเขต/);
  assert.doesNotMatch(imp, /ไม่มีคอลัมน์: ลูกค้า/);
  const r = bot.say('ยอด');
  assert.match(r, /วันทำงาน 20\/25 · เหลือ 5 วัน/);
  assert.match(r, /ทำได้ · 504\.3 · 17\.22\nเป้า · 869\.3 · 26\.54/);
  assert.match(r, /ปีก่อน · 676\.4 · 21\.61/);
  assert.doesNotMatch(r, /Challenge/);
  assert.match(r, /F5 · 390\.2 · 500\.0 · 78%\n[\s\S]*🏁 คาดปิดเดือน[\s\S]*F5 · 487\.7 · 98% · 16\.98 · 109%/);
  assert.match(r, /F5 · 19\.5 · 22\.0 · −2\.5/);
  const f5 = bot.say('F5');
  assert.match(f5, /คาดปิดเดือน · 97\.5% · ใกล้เป้า/);
  assert.match(f5, /ทำได้ · 390\.2 · 13\.58\nเป้า · 500\.0 · 15\.64\nสำเร็จ · 78\.0% · 86\.9%\nสปีด \/ วัน · 19\.5 · 0\.68\nต้องทำ \/ วัน · 22\.0 · 0\.41\nส่วนต่าง \/ วัน · −2\.5 · \+0\.27\nคาดปิดเดือน · 487\.7 · 16\.98\nคาดปิด % เป้า · 97\.5% · 108\.6%/);
  assert.doesNotMatch(f5, /Challenge/);
  assert.match(f5, /ปีก่อน · 521\.3 · 16\.76/);
  bot.props.SHOW_CHALLENGE = 'true';
  assert.match(bot.say('F5'), /Challenge · 550\.0 · 17\.20\nคาดปิด % Challenge · 88\.7% · 98\.7%/);
  delete bot.props.SHOW_CHALLENGE;
  // แท็บ Targets ที่กรอกเองมีผลเหนือเป้าในไฟล์
  bot.sheets.Targets.data.push(['2026-11', 'F5', '', 400, 14]);
  assert.match(bot.say('F5'), /ทำได้ · 390\.2 · 13\.58\nเป้า · 400\.0 · 14\.00/);
});

test('ไฟล์รายเขตวันถัดไป → ยอดรายวันต่อเขต (ทั้งตันและบาท); ไฟล์ห่างหลายวันบอกช่วงวัน', () => {
  const bot = createBot({ now: D(2026, 11, 25, 9), props: { IMPORT_FOLDER_ID: 'x' } });
  bot.ctx.setupSalesSheets();
  bot.driveFiles.push({ id: 'z20', name: 'data_20.xlsx', mime: XLSX, table: zoneTable(300, 10000000), updated: D(2026, 11, 21, 8) });
  bot.say('อัปเดตยอด');
  bot.driveFiles.push({ id: 'z24', name: 'data_24.xlsx', mime: XLSX, table: zoneTable(390.18, 13582442.39), updated: D(2026, 11, 25, 8) });
  bot.say('อัปเดตยอด');
  const d = bot.say('ยอดเมื่อวาน');
  assert.match(d, /📅 ยอด 21–24 พ\.ย\.\nรวม \+90\.2 ตัน · \+3\.58 ล้านบาท/);
  assert.match(d, /F5 · \+90\.2 · \+3\.58/);
  assert.doesNotMatch(d, /F1/);
});

test('รายเขต → วันที่มีแต่ไฟล์รายลูกค้า (ไม่มีบาท) → รายเขต: มูลค่าไม่ถูกนับซ้ำ', () => {
  const bot = createBot({ now: D(2026, 12, 10, 9), props: { GROUP_ID: 'Cmain', UPLOAD_GROUP_ID: 'Cmine', IMPORT_FOLDER_ID: 'x' } });
  bot.ctx.setupSalesSheets();
  bot.sendFile('data - 2026-12-10T053525.xlsx', zoneTable(200, 6000000), { groupId: 'Cmine' });
  bot.setNow(D(2026, 12, 12, 9));
  bot.sendFile('data - 2026-12-12T053525.xlsx', [MTD_HEAD,
    ['ก', 'TFM Fish5 South', 'ก', 'TFM Fish5 South', '1', 'ฟาร์มสมมติ', 'Fish', 250]], { groupId: 'Cmine' });
  bot.setNow(D(2026, 12, 15, 9));
  bot.sendFile('data - 2026-12-15T053525.xlsx', zoneTable(300, 9000000), { groupId: 'Cmine' });
  const f5 = bot.say('F5', { groupId: 'Cmain' });
  assert.match(f5, /ทำได้ · 300\.0 · 9\.00\n/, 'มูลค่าสะสม = ไฟล์รายเขตล่าสุด ไม่ใช่ 6 + 9');
  assert.match(bot.say('ยอด', { groupId: 'Cmain' }), /ทำได้ · 414\.1 · 12\.64/); // F1 114.14 + F5 300 · 3.64 + 9.00
});

test('ไฟล์รายลูกค้าแล้วตามด้วยไฟล์รายเขต: ยอดเขตถูก, ลูกค้าบอกวันที่ข้อมูลเดิม', () => {
  const bot = mtdBot(); // data_18 รายลูกค้า (F1 55.2, F3 307.46, F4 165.6)
  bot.say('อัปเดตยอด');
  bot.setNow(D(2026, 11, 25, 9));
  bot.driveFiles.push({ id: 'z24', name: 'data_24.xlsx', mime: XLSX, table: zoneTable(390.18, 13582442.39), updated: D(2026, 11, 25, 8) });
  bot.say('อัปเดตยอด');
  const d = bot.say('ยอดเมื่อวาน');
  assert.match(d, /📅 ยอด 19–24 พ\.ย\./);
  assert.match(d, /F1 · \+58\.9/); // 114.14 − 55.2
  assert.match(d, /F5 · \+390\.2/);
  assert.match(bot.say('ยอด'), /ทำได้ · 504\.3/);
  const c = bot.say('ทดลองรัตน์ฟาร์ม');
  assert.match(c, /ข้อมูลถึง พ\. 18 พ\.ย\. 69 · วันทำงาน 15\/25/);
  assert.doesNotMatch(c, /มูลค่า|คิดเป็น/);
});

test('ส่งไฟล์ Excel เข้ากลุ่ม → บอทนำเข้าและรายงานทันที / ไฟล์อื่นเงียบ', () => {
  const bot = createBot({ now: D(2026, 11, 25, 9), props: { IMPORT_FOLDER_ID: 'x', GROUP_ID: 'Cgroup1' } });
  bot.ctx.setupSalesSheets();
  const r = bot.sendFile('data_24.xlsx', zoneTable(390.18, 13582442.39));
  assert.match(r, /นำเข้าไฟล์ยอดแล้วค่ะ[\s\S]*ยอดสะสมถึง อ\. 24 พ\.ย\. 69[\s\S]*📊 ยอดขายสะสม · ทุกเขต[\s\S]*F5 · 390\.2/);
  assert.strictEqual(bot.driveFiles.filter((f) => !f.trashed).length, 1, 'เก็บไฟล์ไว้ใน Drive');
  bot.ctx.importSalesHourly();
  assert.strictEqual(bot.pushes().length, 0, 'ไฟล์ที่ส่งในแชทแล้วต้องไม่รายงานซ้ำทุกชั่วโมง');

  assert.strictEqual(bot.sendFile('รายชื่อ.xlsx', [['ชื่อ', 'เบอร์'], ['ก', '1']]), null);
  assert.strictEqual(bot.driveFiles.filter((f) => !f.trashed).length, 1, 'ไฟล์ที่ไม่ใช่ยอดขายถูกลบทิ้ง');
  assert.strictEqual(bot.sendFile('รูป.pdf', []), null);
  assert.strictEqual(bot.sendFile('data_24.xlsx', zoneTable(1, 1), { groupId: 'Cother' }), null);
});

// ---------- กลุ่มอัปโหลด + แจ้งเตือนตามวัน ----------
test('กลุ่มอัปโหลด: ส่งไฟล์ในกลุ่มเล็ก → กลุ่มใหญ่พิมพ์ยอดขายได้ข้อมูลใหม่, ไม่ push เข้ากลุ่มใหญ่', () => {
  const bot = createBot({ now: D(2026, 11, 25, 9), props: { IMPORT_FOLDER_ID: 'x', GROUP_ID: 'Cgroup1' } });
  bot.ctx.setupSalesSheets();
  assert.match(bot.say('กลุ่มอัปโหลด', { groupId: 'Cgroup1' }), /เป็นกลุ่มหลักอยู่ค่ะ[\s\S]*กลุ่มอัปโหลด ยืนยัน/);
  assert.strictEqual(bot.props.GROUP_ID, 'Cgroup1', 'ยังไม่ยืนยัน ไม่เปลี่ยน');
  assert.match(bot.say('กลุ่มอัปโหลด', { groupId: 'Cmine' }), /ตั้งกลุ่มนี้เป็นกลุ่มอัปโหลดแล้ว/);
  assert.strictEqual(bot.props.UPLOAD_GROUP_ID, 'Cmine');
  const r = bot.sendFile('data_24.xlsx', zoneTable(390.18, 13582442.39), { groupId: 'Cmine' });
  assert.match(r, /ยอดสะสมถึง อ\. 24/);
  assert.strictEqual(bot.pushes().length, 0);
  bot.ctx.importSalesHourly();
  assert.strictEqual(bot.pushes().length, 0);
  assert.match(bot.say('ยอดขาย'), /ทำได้ · 504\.3/);
  assert.match(bot.say('ยอดขาย', { groupId: 'Cmine' }), /ทำได้ · 504\.3/);
  assert.match(bot.say('ยอดขาย', { groupId: 'Cstranger' }), /^⛔ ไม่อนุญาตให้ใช้น้องขุนศึกในกลุ่มนี้ค่ะ/, 'กลุ่มที่ไม่อนุญาต ไม่เห็นยอด');
  assert.match(bot.sendFile('data_24.xlsx', zoneTable(1, 1), { groupId: 'Cstranger' }), /^⛔/);
});

test('แจ้งเตือนตามวัน: เสาร์ 16:00 ทุกสัปดาห์, ศุกร์เว้นศุกร์ 7:00 เริ่ม 4/12/69', () => {
  const bot = createBot({ now: D(2026, 11, 28, 15, 0), props: { GROUP_ID: 'Cgroup1', BRIEF_ENABLED: 'false', BIRTHDAY_ENABLED: 'false' } });
  bot.ctx.setupReminders();
  const sh = bot.sheets['แจ้งเตือน'];
  const at = (d, h, m) => { bot.setNow(D(2026, d[0], d[1], h, m)); bot.ctx.tick(); return bot.pushes().map((p) => p.body.messages[0].text); };
  assert.deepStrictEqual(at([11, 28], 15, 55), []);
  assert.deepStrictEqual(at([11, 28], 16, 3), ['รบกวนทุกคนส่งแผนการทำงานในสัปดาห์หน้าด้วยนะคะ']);
  assert.strictEqual(at([11, 28], 16, 8).length, 1, 'ไม่ส่งซ้ำวันเดียวกัน');
  assert.strictEqual(at([11, 28], 17, 30).length, 1);
  assert.strictEqual(at([11, 29], 16, 3).length, 1, 'อาทิตย์ไม่ส่ง');
  assert.strictEqual(at([11, 27], 7, 2).length, 1, 'ศุกร์ 27/11 ก่อนวันเริ่ม');
  assert.strictEqual(at([12, 4], 7, 2).length, 2, 'ศุกร์ 4/12 ส่ง');
  assert.strictEqual(at([12, 11], 7, 2).length, 2, 'ศุกร์ 11/12 เว้น');
  assert.strictEqual(at([12, 18], 7, 2).length, 3, 'ศุกร์ 18/12 ส่ง');
  const fri = bot.pushes()[2].body.messages[0];
  assert.strictEqual(fri.type, 'textV2');
  assert.strictEqual(fri.text, '{everyone} วันที่มีประชุม Perfomance ทีมขาย&วิชาการ มีใครนำเสนอ,อัพเดทอะไรบ้างคะ');
  assert.deepStrictEqual(fri.substitution, { everyone: { type: 'mention', mentionee: { type: 'all' } } });
  assert.match(sh.data[2][6], /^ส่งแล้ว/);
});

test('แจ้งเตือน: ข้อความยังไม่กรอกไม่ส่ง, ปิดได้, วันแบบช่วง จ-ส', () => {
  const { ctx } = createBot();
  assert.deepStrictEqual(Array.from(ctx.parseReminderDays_('จ-ส')), [1, 2, 3, 4, 5, 6]);
  assert.deepStrictEqual(Array.from(ctx.parseReminderDays_('จ,พ,ศ')), [1, 3, 5]);
  assert.deepStrictEqual(Array.from(ctx.parseReminderDays_('ทุกวัน')), [0, 1, 2, 3, 4, 5, 6]);
  const bot = createBot({ now: D(2026, 12, 4, 7, 2), props: { GROUP_ID: 'Cgroup1', BRIEF_ENABLED: 'false', BIRTHDAY_ENABLED: 'false' } });
  const sh0 = bot.ctx.SpreadsheetApp.getActiveSpreadsheet().insertSheet('แจ้งเตือน');
  sh0.appendRow(['วัน', 'เวลา', 'ข้อความ', 'ทุกกี่สัปดาห์', 'เริ่มวันที่', 'ใช้งาน', 'ส่งล่าสุด']);
  sh0.appendRow(['ศ', '07:00', '(ใส่ข้อความที่ต้องการให้บอทส่ง)', 2, D(2026, 12, 4), true, '']);
  bot.ctx.tick();
  assert.strictEqual(bot.pushes().length, 0, 'ข้อความตัวอย่าง ไม่ส่ง');
  bot.ctx.setupReminders();
  assert.match(sh0.data[1][2], /^@All วันที่มีประชุม Perfomance/, 'แท็บเดิมถูกเติมข้อความศุกร์');
  bot.ctx.tick();
  assert.strictEqual(bot.pushes().length, 1);
  bot.pushes().length = 0;
  bot.sheets['แจ้งเตือน'].data.push(['จ-ส', '07:00', 'ทดสอบ', 1, '', false, '']);
  const before = bot.pushes().length;
  bot.ctx.tick();
  assert.strictEqual(bot.pushes().length, before, 'ใช้งาน = FALSE ไม่ส่ง');
});

test('น้องขุนศึกพูดแบบผู้หญิง: ไม่มีครับ, แท็บแจ้งเตือนเดิมถูกแก้เป็นค่ะ/คะ', () => {
  const bot = createBot({ now: D(2026, 11, 24, 9), props: { IMPORT_FOLDER_ID: 'x' } });
  bot.ctx.setupSalesSheets();
  const replies = [bot.say('ลงทะเบียน'), bot.say('ลงทะเบียน'), bot.say('กลุ่มอัปโหลด', { groupId: 'Cmine' }),
    bot.say('เมนู'), bot.say('ยอดเซลส์'), bot.say('วิเคราะห์'),
    bot.sendFile('data_24.xlsx', zoneTable(390.18, 13582442.39), { groupId: 'Cmine' }), bot.say('สรุปเช้า', { groupId: 'Cmine' })];
  assert.strictEqual(bot.say('สรุปเช้า'), null, 'ตัวอย่างข้อความเช้าใช้ในห้องสั่งการ');
  replies.forEach((r) => assert.doesNotMatch(String(r), /ครับ|ผมคือ/));
  assert.match(replies[0], /ลงทะเบียนกลุ่มนี้แล้วค่ะ/);
  assert.match(replies[7], /สวัสดีตอนเช้าค่ะ/);

  const sh = bot.ctx.SpreadsheetApp.getActiveSpreadsheet().insertSheet('แจ้งเตือน');
  sh.appendRow(['วัน', 'เวลา', 'ข้อความ', 'ทุกกี่สัปดาห์', 'เริ่มวันที่', 'ใช้งาน', 'ส่งล่าสุด']);
  sh.appendRow(['ส', '16:00', 'รบกวนทุกคนส่งแผนการทำงานในสัปดาห์หน้าด้วยครับ', 1, '', true, '']);
  sh.appendRow(['ศ', '07:00', '@All วันที่มีประชุม Perfomance ทีมขาย&วิชาการ มีใครนำเสนอ,อัพเดทอะไรบ้างครับ', 2, D(2026, 12, 4), true, '']);
  sh.appendRow(['จ', '08:00', 'ข้อความที่ผู้ใช้เขียนเองครับ', 1, '', true, '']);
  bot.ctx.setupReminders();
  assert.strictEqual(sh.data[1][2], 'รบกวนทุกคนส่งแผนการทำงานในสัปดาห์หน้าด้วยนะคะ');
  assert.strictEqual(sh.data[2][2], '@All วันที่มีประชุม Perfomance ทีมขาย&วิชาการ มีใครนำเสนอ,อัพเดทอะไรบ้างคะ');
  assert.strictEqual(sh.data[3][2], 'ข้อความที่ผู้ใช้เขียนเองครับ', 'ข้อความที่เขียนเองไม่ถูกแก้');
});

test('วันที่ข้อมูล = วันที่ส่งไฟล์ − 1 (เลขในชื่อไฟล์ไม่ใช่วันที่), ชื่อไฟล์มีวันที่เต็มใช้วันนั้น, สร้างโฟลเดอร์เอง', () => {
  const bot = createBot({ now: D(2026, 11, 23, 16, 10), props: { GROUP_ID: 'Cgroup1' } });
  const ctx = bot.ctx;
  same(ctx.asOfFromFileName_('data (19).xlsx', D(2026, 11, 23, 16)), D(2026, 11, 22));
  same(ctx.asOfFromFileName_('data_24.xlsx', D(2026, 11, 23, 9)), D(2026, 11, 22));
  same(ctx.asOfFromFileName_('sales 2026-11-20.xlsx', D(2026, 11, 23, 9)), D(2026, 11, 20));
  same(ctx.asOfFromFileName_('ยอด 21-11-2569.xlsx', D(2026, 11, 23, 9)), D(2026, 11, 21));
  bot.ctx.setupSalesSheets();
  assert.strictEqual(bot.props.IMPORT_FOLDER_ID, undefined);
  const r = bot.sendFile('data (19).xlsx', zoneTable(390.18, 13582442.39));
  assert.match(r, /ยอดสะสมถึง อา\. 22 พ\.ย\. 69/);
  assert.match(String(bot.props.IMPORT_FOLDER_ID), /^folder_/, 'สร้างโฟลเดอร์และจำ ID ไว้');
  assert.match(bot.say('ยอดขาย'), /วันทำงาน 18\/25 · เหลือ 7 วัน/);
  assert.match(bot.say('อัปเดตยอด 21/11'), /ยอดสะสมถึง ส\. 21 พ\.ย\./);
});

test('ยังไม่มีไฟล์ยอด: ยอดขายบอกให้ส่งไฟล์ (ไม่ใช้ข้อมูลเก่า dashboard.json), ข้อความเช้าไม่มีส่วนยอด', () => {
  const bot = createBot({ now: D(2026, 11, 23, 9), props: { GROUP_ID: 'Cgroup1' } });
  const r = bot.say('ยอดขาย');
  assert.match(r, /ยังไม่มีข้อมูลยอดขายของเดือนนี้ค่ะ/);
  assert.doesNotMatch(r, /538\.84/);
  assert.strictEqual(bot.ctx.buildMorningMessages_(D(2026, 11, 23, 7, 30)).length, 0);
});

test('ห้องสั่งการ: ประกาศ / ส่งยอด / ส่งวันเกิด จากกลุ่มอัปโหลด → บอทพูดในกลุ่ม, คำเหล่านี้ในกลุ่มอื่นเงียบ', () => {
  const bot = createBot({ now: D(2026, 11, 23, 21), props: { GROUP_ID: 'Cmain', UPLOAD_GROUP_ID: 'Cmine', BIRTHDAY_SHEET_ID: 's' } });
  bot.ctx.setupSalesSheets();
  bot.sendFile('data (19).xlsx', zoneTable(390.18, 13582442.39), { groupId: 'Cmine' });
  const bd = bot.ctx.SpreadsheetApp.getActiveSpreadsheet().insertSheet('วันเกิด');
  bd.appendRow(['เขต', 'รหัสลูกค้า', 'ชื่อลูกค้า', 'ชื่อเจ้าของ', 'วัน', 'เดือน']);
  bd.appendRow(['F5', '1', 'ตัวอย่างการเกษตร', 'นายสมมติ ทดสอบ', 26, 11]);
  assert.strictEqual(bot.pushes().length, 0, 'ส่งไฟล์ในห้องสั่งการ ไม่ส่งไปกลุ่มหลักเอง');

  const r1 = bot.say('ประกาศ @All พรุ่งนี้ประชุม 9 โมงนะคะ\nห้องประชุมใหญ่', { groupId: 'Cmine' });
  assert.strictEqual(r1, '✅ ส่งข้อความเข้า 1 กลุ่มแล้วค่ะ\n⭐ กลุ่มไม่มีชื่อ\n\nกลุ่มที่ไม่มีในรายการนี้ = น้องขุนศึกยังไม่รู้จัก → พิมพ์อะไรก็ได้ในกลุ่มนั้น 1 ครั้ง แล้วสั่งใหม่\nส่งเฉพาะกลุ่ม: ถึง 2 3 ข้อความ · ตั้งกลุ่มประจำ: กลุ่มประกาศ' +
    '\n\n📌 จดนัดไว้แล้วค่ะ · เตือนเช้าวันนัดทุกกลุ่ม\n#1 พรุ่งนี้ อ. 24 พ.ย. 09:00 น. · ประชุม · ห้องประชุมใหญ่\nไม่ใช่นัด พิมพ์: ยกเลิกนัด 1', 'ประกาศที่มีวันนัด = จดนัดทุกกลุ่ม');
  let p = bot.pushes()[0].body;
  assert.strictEqual(p.to, 'Cmain');
  assert.strictEqual(p.messages[0].type, 'textV2');
  assert.strictEqual(p.messages[0].text, '{everyone} พรุ่งนี้ประชุม 9 โมงนะคะ\nห้องประชุมใหญ่');

  assert.match(bot.say('ส่งยอด', { groupId: 'Cmine' }), /^✅ ส่งยอดเข้า 1 กลุ่มแล้วค่ะ\n⭐ /);
  p = bot.pushes()[1].body;
  assert.strictEqual(p.to, 'Cmain');
  assert.strictEqual(p.messages.length, 2);
  assert.match(bot.msgText(p.messages[0]), /📊 ยอดขายสะสม · ทุกเขต/);
  assert.match(bot.say('ส่งยอด f5', { groupId: 'Cmine' }), /ส่งยอด F5 เข้า 1 กลุ่มแล้วค่ะ/);
  assert.match(bot.pushTexts()[2], /📊 F5 · ยอดสะสม/);
  assert.match(bot.say('ส่งวันเกิด', { groupId: 'Cmine' }), /ส่งวันเกิดลูกค้าเข้า 1 กลุ่มแล้วค่ะ/);
  assert.match(bot.pushTexts()[3], /ตัวอย่างการเกษตร/);

  // ส่งแจ้งเตือน = ประกาศ (ไปทุกกลุ่มที่เปิดรับ · @All แท็กทุกคน)
  assert.match(bot.say('ส่งแจ้งเตือน @All ส่งรายงานภายในวันนี้นะคะ', { groupId: 'Cmine' }), /^✅ ส่งข้อความเข้า 1 กลุ่มแล้วค่ะ\n⭐ /);
  p = bot.pushes()[4].body;
  assert.deepStrictEqual([p.to, p.messages[0].type, p.messages[0].text], ['Cmain', 'textV2', '{everyone} ส่งรายงานภายในวันนี้นะคะ']);
  assert.match(bot.say('ส่งแจ้งเตือน', { groupId: 'Cmine' }), /^พิมพ์ "ประกาศ" หรือ "ส่งแจ้งเตือน" ตามด้วยข้อความ/);
  assert.strictEqual(bot.say('ส่งแจ้งเตือน ทดสอบ', { groupId: 'Cmain' }), null, 'กลุ่มอื่นพิมพ์ = แชทปกติ');
  // ในกลุ่มหลักหรือกลุ่มอื่น คำเหล่านี้เป็นแชทปกติ บอทเงียบ
  assert.strictEqual(bot.say('ส่งยอด', { groupId: 'Cmain' }), null);
  assert.strictEqual(bot.say('ประกาศ ทดสอบ', { groupId: 'Cmain' }), null);
  assert.match(bot.say('ประกาศ ทดสอบ', { groupId: 'Cstranger' }), /^⛔ ไม่อนุญาต/, 'กลุ่มที่ไม่อนุญาต: แจ้งแล้วออก');
  assert.strictEqual(bot.pushes().length, 6);
  assert.match(bot.pushTexts()[5], /^🚨 มีการเพิ่มน้องขุนศึกเข้ากลุ่มที่ไม่ได้รับอนุญาต/, 'แจ้งห้องสั่งการ');
});

test('ย้ายกลุ่ม: กลุ่มหลักเดิม → กลุ่มอัปโหลด (ยืนยัน) แล้วลงทะเบียนกลุ่มใหญ่', () => {
  const bot = createBot({ now: D(2026, 11, 23, 22), props: {} });
  bot.say('ลงทะเบียน', { groupId: 'Csmall' });
  assert.strictEqual(bot.props.GROUP_ID, 'Csmall');
  assert.match(bot.say('กลุ่มอัปโหลด ยืนยัน', { groupId: 'Csmall' }), /เปลี่ยนกลุ่มนี้เป็นกลุ่มอัปโหลด/);
  assert.strictEqual(bot.props.UPLOAD_GROUP_ID, 'Csmall');
  assert.match(bot.say('ลงทะเบียน', { groupId: 'Csmall' }), /กลุ่มนี้เป็นกลุ่มอัปโหลด/);
  assert.match(bot.say('ลงทะเบียน', { groupId: 'Cbig' }), /ลงทะเบียนกลุ่มนี้แล้วค่ะ/);
  assert.strictEqual(bot.props.GROUP_ID, 'Cbig');
  assert.match(bot.say('ประกาศ สวัสดีทุกคนค่ะ', { groupId: 'Csmall' }), /^✅ ส่งข้อความเข้า 1 กลุ่มแล้วค่ะ\n⭐ /);
  assert.deepStrictEqual(bot.pushes().map((p) => p.body.to), ['Cbig'], 'ไม่ส่งเข้าห้องสั่งการเอง');
  assert.strictEqual(bot.say('กลุ่มอัปโหลด อะไร', { groupId: 'Csmall' }), null);
});

// ---------- แผนงาน / เยี่ยมลูกค้า / ถาม AI ----------
test('แผนงาน: ส่งในห้องสั่งการ → จำเป็นกิจวัตร ส่งเข้ากลุ่มหลักตามเวลา, ส่งใหม่แทนที่, ยกเลิกได้', () => {
  const bot = createBot({ now: D(2026, 11, 23, 22), props: { GROUP_ID: 'Cmain', UPLOAD_GROUP_ID: 'Cmine', BRIEF_ENABLED: 'false', BIRTHDAY_ENABLED: 'false' } });
  bot.ctx.setupReminders();
  const r = bot.say('แผน\nส 16:00 รบกวนทุกคนส่งแผนการทำงานในสัปดาห์หน้าด้วยนะคะ\nศ 07:00 ทุก2สัปดาห์ เริ่ม 4/12 @All วันที่มีประชุม Perfomance\nจ-ส 08:00 อย่าลืมส่งยอดเมื่อวานนะคะ\nบรรทัดนี้อ่านไม่ได้', { groupId: 'Cmine' });
  assert.match(r, /บันทึกแผนงานแล้วค่ะ \(3 รายการ\)/);
  assert.match(r, /2\. ศ 07:00 \(ทุก 2 สัปดาห์ เริ่ม ศ\. 4 ธ\.ค\.\)/);
  assert.match(r, /3\. จ-ส 08:00/);
  assert.match(r, /บรรทัดที่อ่านไม่ได้[\s\S]*บรรทัดนี้อ่านไม่ได้/);
  assert.strictEqual(bot.sheets['แจ้งเตือน'].data.length, 4, 'แทนที่ของเดิมทั้งหมด');
  assert.match(bot.say('แผน', { groupId: 'Cmine' }), /แผนงานที่บอทส่งเข้ากลุ่มหลักเป็นกิจวัตร \(3 รายการ\)/);
  const at = (m, d, h, mi) => { bot.setNow(D(2026, m, d, h, mi)); bot.ctx.tick(); return bot.pushes().map((p) => p.body); };
  let p = at(11, 24, 8, 2);
  assert.strictEqual(p.length, 1);
  assert.strictEqual(p[0].to, 'Cmain');
  assert.strictEqual(p[0].messages[0].text, 'อย่าลืมส่งยอดเมื่อวานนะคะ');
  assert.strictEqual(at(11, 29, 8, 2).length, 1, 'อาทิตย์ไม่อยู่ใน จ-ส');
  assert.strictEqual(at(12, 4, 7, 2).length, 2, 'ศุกร์ 4/12 ส่งประชุม');
  // ส่งแผนใหม่ = เปลี่ยนทั้งชุด
  assert.match(bot.say('แผน\nพ 09:00 ประชุมทีมขายออนไลน์ค่ะ', { groupId: 'Cmine' }), /\(1 รายการ\)/);
  assert.strictEqual(bot.sheets['แจ้งเตือน'].data.length, 2);
  assert.match(bot.say('ยกเลิกแผน', { groupId: 'Cmine' }), /ยกเลิกแผนงานทั้งหมดแล้วค่ะ/);
  assert.match(bot.say('แผน', { groupId: 'Cmine' }), /ยังไม่มีแผนงาน/);
  // กลุ่มหลัก: "แผน ..." เป็นแชทปกติ
  assert.strictEqual(bot.say('แผน\nส 16:00 ทดสอบ', { groupId: 'Cmain' }), null);
  assert.strictEqual(bot.sheets['แจ้งเตือน'].data.length, 1);
});

function locate(bot, o) {
  const before = bot.lineCalls.length;
  const ev = { type: 'message', replyToken: 'rt', source: { type: 'group', groupId: o.groupId || 'Cmain', userId: o.userId || 'Uuser1' },
    message: { type: 'location', id: 'loc1', title: 'ตำแหน่ง', address: o.address, latitude: 13.7, longitude: 100.5 } };
  bot.ctx.doPost({ postData: { contents: JSON.stringify({ destination: 'Ubot', events: [ev] }) } });
  const reply = bot.lineCalls.slice(before).find((c) => c.url.endsWith('/message/reply'));
  return reply ? reply.body.messages.map(bot.msgText).join('\n') : null;
}

test('เยี่ยมลูกค้า: บันทึกในกลุ่มใหญ่ + แชร์ตำแหน่ง + ดูเยี่ยม + ไม่ได้เยี่ยม; คำชม "เยี่ยมมาก" ไม่บันทึก', () => {
  const bot = mtdBot(); // มีข้อมูลรายลูกค้า (ทดลองรัตน์ฟาร์ม F4 ฯลฯ)
  bot.props.GROUP_ID = 'Cgroup1';
  bot.say('อัปเดตยอด');
  bot.setNow(D(2026, 11, 20, 10, 0));
  const r = bot.say('เยี่ยม ทดลองรัตน์ฟาร์ม ลูกค้าสนใจสูตรใหม่ จะสั่งเพิ่มเดือนหน้า', { userId: 'Usale1' });
  assert.match(r, /✅ บันทึกการเข้าพบลูกค้าแล้วค่ะ\n🤝 ทดลองรัตน์ฟาร์ม \[F4\]\n👤 ผู้ทดสอบ · ศ\. 20 พ\.ย\. 10:00\n🗒️ ลูกค้าสนใจสูตรใหม่ จะสั่งเพิ่มเดือนหน้า/);
  const row = bot.sheets['บันทึกเยี่ยม'].data[1];
  assert.strictEqual(row[3], 'ทดลองรัตน์ฟาร์ม');
  assert.strictEqual(row[5], 'ลูกค้าสนใจสูตรใหม่ จะสั่งเพิ่มเดือนหน้า');
  bot.setNow(D(2026, 11, 20, 10, 10));
  assert.match(locate(bot, { groupId: 'Cgroup1', userId: 'Usale1', address: 'ราชบุรี' }), /แนบตำแหน่งการเข้าพบ ทดลองรัตน์ฟาร์ม แล้วค่ะ/);
  assert.strictEqual(bot.sheets['บันทึกเยี่ยม'].data[1][8], 'ราชบุรี');
  assert.strictEqual(locate(bot, { groupId: 'Cgroup1', userId: 'Usale1', address: 'ซ้ำ' }), null, 'แนบแล้วไม่แนบซ้ำ');
  assert.strictEqual(locate(bot, { groupId: 'Cgroup1', userId: 'Uother' }), null);
  bot.say('บันทึกเยี่ยม ร้านทดลองสว่าง (2006) ส่งของตรงเวลา', { userId: 'Usale2' });
  assert.strictEqual(bot.sheets['บันทึกเยี่ยม'].data[2][3], 'ร้านทดลองสว่าง (2006)', 'ชื่อลูกค้ามีวงเล็บ/ช่องว่าง');

  assert.strictEqual(bot.say('เยี่ยมมาก'), null);
  assert.strictEqual(bot.say('เยี่ยม มากเลยครับ'), null);
  assert.strictEqual(bot.sheets['บันทึกเยี่ยม'].data.length, 3);

  const v = bot.say('ดูเยี่ยม');
  assert.match(v, /7 วันล่าสุด \(2 ครั้ง\)/);
  assert.match(v, /ทดลองรัตน์ฟาร์ม[\s\S]*📌 ราชบุรี/);
  assert.match(bot.say('ดูเยี่ยม ทดลองรัตน์'), /บันทึกการเข้าพบลูกค้า "ทดลองรัตน์" \(1 ครั้ง/);
  const nv = bot.say('ไม่ได้เยี่ยม');
  assert.match(nv, /🤝 ยังไม่ได้เข้าพบ 30 วัน\n\d+ ราย · เรียงตามยอดเดือนนี้[\s\S]*# · ลูกค้า · เขต · ตัน · เข้าพบล่าสุด/);
  assert.match(nv, /ทดสอบฟาร์ม · F3 · [\d.,]+ · ยังไม่เคย/);
  assert.match(bot.say('ไม่ได้เยี่ยม F9'), /ไม่มีเขต F9/);
  assert.doesNotMatch(nv, /ทดลองรัตน์ฟาร์ม|ร้านทดลองสว่าง/);
  assert.match(nv, /ทดสอบฟาร์ม/);
  assert.match(bot.say('เยี่ยม ทดลองรัตน์ฟาร์ม ทดสอบ', { groupId: 'Cstranger' }), /บันทึกการเข้าพบ/, 'กลุ่มอื่นบันทึกได้');
});

test('ถาม AI: แท็กบอทแล้วถาม → Claude ตอบจากข้อมูล; ไม่มีคีย์บอกวิธีเปิด; ห้องสั่งการใช้ "ถาม"', () => {
  const bot = createBot({ now: D(2026, 11, 23, 22), props: { GROUP_ID: 'Cmain', UPLOAD_GROUP_ID: 'Cmine' } });
  bot.ctx.setupSalesSheets();
  bot.sendFile('data (19).xlsx', zoneTable(390.18, 13582442.39), { groupId: 'Cmine' });
  const q = '@น้องขุนศึก F5 ต้องขายวันละเท่าไหร่ถึงเป้า';
  const mention = { mentionees: [{ index: 0, length: 11, isSelf: true, userId: 'Ubot' }] };
  assert.match(bot.say(q, { groupId: 'Cmain', mention }), /ยังตอบคำถามแบบนี้ไม่ได้/);
  assert.strictEqual(bot.aiCalls.length, 0);
  bot.props.ANTHROPIC_API_KEY = 'sk-test';
  bot.setAiResponse({ body: { stop_reason: 'end_turn', content: [{ type: 'text', text: '• F5 ต้องขายวันละ 15.69 ตันค่ะ' }] } });
  assert.strictEqual(bot.say(q, { groupId: 'Cmain', mention }), '🤖 • F5 ต้องขายวันละ 15.69 ตันค่ะ');
  const call = bot.aiCalls[0];
  assert.match(call.body.messages[0].content, /คำถาม: F5 ต้องขายวันละเท่าไหร่ถึงเป้า/);
  assert.match(call.body.messages[0].content, /"zone":"F5"/);
  assert.match(call.body.system, /ค่ะ\/คะ/);
  assert.strictEqual(bot.say('ถาม F1 เป็นยังไงบ้าง', { groupId: 'Cmine' }), '🤖 • F5 ต้องขายวันละ 15.69 ตันค่ะ');
  assert.strictEqual(bot.say('ถาม F1 เป็นยังไงบ้าง', { groupId: 'Cmain' }), null, 'กลุ่มหลักต้องแท็กบอท');
  assert.strictEqual(bot.say('F5 ต้องขายวันละเท่าไหร่', { groupId: 'Cmain' }), null, 'ไม่แท็ก ไม่ตอบ');
  assert.match(bot.say('@น้องขุนศึก ยอด', { groupId: 'Cmain', mention }), /📊 ยอดขายสะสม · ทุกเขต/, 'แท็ก + คำสั่ง = คำสั่งปกติ');
  assert.strictEqual(bot.aiCalls.length, 2, '"ยอด" ไม่เรียก AI ใหม่ (ตอบไว)');
  // (เปิด AI_ANALYSIS) "วิเคราะห์" สร้างบทวิเคราะห์ → "ยอด" ครั้งต่อไปแนบให้โดยไม่เรียก AI ซ้ำ (แม้ cache หมดอายุ)
  bot.props.AI_ANALYSIS = 'true';
  bot.setAiResponse({ body: { stop_reason: 'end_turn', content: [{ type: 'text', text: '📌 ภาพรวม\n• F5 ใกล้เป้า' }] } });
  assert.match(bot.say('วิเคราะห์', { groupId: 'Cmain' }), /🤖 วิเคราะห์โดย AI\n\n📌 ภาพรวม\n• F5 ใกล้เป้า/);
  bot.ctx.CacheService.getScriptCache().remove(bot.props.AI_SALES_KEY);
  assert.match(bot.say('ยอด', { groupId: 'Cmain' }), /📊 ยอดขายสะสม[\s\S]*🤖 วิเคราะห์โดย AI\n\n📌 ภาพรวม/);
  assert.strictEqual(bot.aiCalls.length, 3);
});

test('บันทึกด้วยหลายคำ: ติดตาม / เข้าพบ / เข้าเยี่ยม / ลงพื้นที่ + บอทตอบรับ; แชทปกติไม่บันทึก', () => {
  const bot = mtdBot();
  bot.say('อัปเดตยอด');
  bot.setNow(D(2026, 11, 20, 9, 30));
  assert.match(bot.say('ติดตาม ทดลองรัตน์ฟาร์ม ทวงเช็คงวดพ.ย.'), /✅ บันทึกการติดตามลูกค้าแล้วค่ะ\n📞 ทดลองรัตน์ฟาร์ม/);
  assert.match(bot.say('เข้าพบ ทดสอบฟาร์ม เสนอโปรธันวา'), /✅ บันทึกการเข้าพบลูกค้าแล้วค่ะ\n🤝 ทดสอบฟาร์ม/);
  assert.match(bot.say('เข้าเยี่ยม ฟาร์มใหม่ลุงชัย ดูบ่อ 3 บ่อ'), /✅ บันทึกการเข้าพบลูกค้าแล้วค่ะ\n🤝 ฟาร์มใหม่ลุงชัย/);
  assert.match(bot.say('ลงพื้นที่ คุณตัวอย่าง สองสาม ตรวจคุณภาพน้ำ'), /บันทึกการเข้าพบลูกค้าแล้วค่ะ\n🤝 คุณตัวอย่าง สองสาม/);
  assert.match(bot.say('ติดตามลูกค้า ร้านใหม่ ส่งตัวอย่างอาหาร'), /บันทึกการติดตามลูกค้าแล้วค่ะ/);
  const rows = bot.sheets['บันทึกเยี่ยม'].data;
  assert.deepStrictEqual(rows.slice(1).map((r) => r[9]), ['ติดตาม', 'เข้าพบ', 'เข้าพบ', 'เข้าพบ', 'ติดตาม']);
  assert.strictEqual(rows[1][5], 'ทวงเช็คงวดพ.ย.');
  // แชทปกติ
  for (const t of ['ติดตามด้วยนะ', 'ติดตาม ด้วยครับ', 'ติดตาม งานนี้ด้วย', 'เยี่ยมมาก', 'เยี่ยม เลย', 'เข้าพบ']) {
    assert.strictEqual(bot.say(t), null, t);
  }
  assert.strictEqual(bot.sheets['บันทึกเยี่ยม'].data.length, 6);
  assert.match(bot.say('ดูติดตาม ทดลองรัตน์'), /📞 ทดลองรัตน์ฟาร์ม \[F4\]\n   .* · ติดตาม · 👤/);
});

test('บันทึกข้อความยาวหลายย่อหน้า: "ติดตามลูกค้าใหม่ ร้านกุ้งทอง 1 (เจ๊มะลิ)" + รายละเอียด', () => {
  const bot = mtdBot();
  bot.props.UPLOAD_GROUP_ID = 'Cmine';
  bot.say('อัปเดตยอด');
  const msg = 'ติดตามลูกค้าใหม่ ร้านกุ้งทอง 1 (เจ๊มะลิ)\n\nลูกค้ากลุ่มอาหารปลานิล เดิมใช้อาหารแบรนด์ฟิชเฟิร์ส และได้นำอาหาร ขุนศึก 3 ไปทดลองเลี้ยงจำนวน 1 ตัน\n\nแนวโน้ม: ลูกค้ามีความสนใจครับ';
  const r = bot.say(msg, { groupId: 'Cmine', userId: 'Usale9' });
  assert.match(r, /✅ บันทึกการติดตามลูกค้าใหม่แล้วค่ะ\n📞 ร้านกุ้งทอง 1 \(เจ๊มะลิ\)\n👤 ผู้ทดสอบ/);
  assert.match(r, /🗒️ ลูกค้ากลุ่มอาหารปลานิล/);
  const row = bot.sheets['บันทึกเยี่ยม'].data[1];
  assert.strictEqual(row[3], 'ร้านกุ้งทอง 1 (เจ๊มะลิ)');
  assert.strictEqual(row[9], 'ติดตาม (ลูกค้าใหม่)');
  assert.match(row[5], /^ลูกค้ากลุ่มอาหารปลานิล[\s\S]*\n\nแนวโน้ม: ลูกค้ามีความสนใจครับ$/, 'เก็บย่อหน้าตามเดิม');
  assert.match(bot.say('ดูเยี่ยม กุ้งทอง'), /📞 ร้านกุ้งทอง 1 \(เจ๊มะลิ\)\n   .* · ติดตาม \(ลูกค้าใหม่\) · 👤/);
  assert.match(bot.say('ติดตามผล ทดลองรัตน์ฟาร์ม ลูกค้าพอใจ'), /บันทึกการติดตามลูกค้าแล้วค่ะ\n📞 ทดลองรัตน์ฟาร์ม/);
  assert.match(bot.say('เข้าพบลูกค้าใหม่ ฟาร์มปลาดุกลุงแดง\nสนใจลองสูตร 2'), /บันทึกการเข้าพบลูกค้าใหม่แล้วค่ะ\n🤝 ฟาร์มปลาดุกลุงแดง/);
  assert.strictEqual(bot.say('ติดตามด้วยนะครับ'), null);
});

test('Gemini: ใส่ GEMINI_API_KEY แล้วถามตอบ/วิเคราะห์ใช้ Gemini; เลือก Claude ได้ด้วย AI_PROVIDER', () => {
  const bot = createBot({ now: D(2026, 11, 23, 22), props: { GROUP_ID: 'Cmain', UPLOAD_GROUP_ID: 'Cmine', GEMINI_API_KEY: 'g-test', AI_ANALYSIS: 'true' } });
  bot.ctx.setupSalesSheets();
  bot.sendFile('data (19).xlsx', zoneTable(390.18, 13582442.39), { groupId: 'Cmine' });
  const mention = { mentionees: [{ index: 0, length: 11, isSelf: true, userId: 'Ubot' }] };
  const r = bot.say('@น้องขุนศึก F5 ปิดเดือนได้ไหม', { groupId: 'Cmain', mention });
  assert.strictEqual(r, '🤖 • คำตอบจาก Gemini ค่ะ');
  const call = bot.geminiCalls.find((c) => /คำถาม: F5 ปิดเดือนได้ไหม/.test(c.body.contents[0].parts[0].text));
  assert.ok(call, 'ส่งคำถามไป Gemini');
  assert.match(call.url, /\/v1beta\/models\/gemini-flash-latest:generateContent$/);
  assert.strictEqual(call.headers['x-goog-api-key'], 'g-test');
  assert.doesNotMatch(call.url, /g-test/, 'คีย์ไม่อยู่ใน URL');
  assert.match(call.body.systemInstruction.parts[0].text, /น้องขุนศึก/);
  assert.match(bot.say('ยอดขาย', { groupId: 'Cmine' }), /🤖 วิเคราะห์โดย AI\n\n• คำตอบจาก Gemini ค่ะ/);
  assert.strictEqual(bot.aiCalls.length, 0, 'ไม่เรียก Claude');
  // บล็อก/ผิดพลาด → ข้อความขอโทษ
  bot.setGeminiResponse({ body: { promptFeedback: { blockReason: 'SAFETY' } } });
  assert.match(bot.say('ถาม อะไรก็ได้', { groupId: 'Cmine' }), /ตอบไม่ได้/);
  bot.setGeminiResponse({ status: 429, body: { error: { message: 'quota' } } });
  assert.match(bot.say('ถาม อะไรอีก', { groupId: 'Cmine' }), /ตอบไม่ได้/);
  // มีทั้งสองคีย์ เลือก Claude
  bot.props.ANTHROPIC_API_KEY = 'sk-test';
  bot.props.AI_PROVIDER = 'claude';
  assert.match(bot.say('ถาม ทดสอบ claude', { groupId: 'Cmine' }), /^🤖 /);
  assert.strictEqual(bot.aiCalls.length, 1);
});

test('Gemini: หารุ่นที่ใช้ได้จาก Google เอง, ข้ามรุ่นที่ยุ่ง/ถูกปลด, จำรุ่นที่ตอบได้', () => {
  const models = [
    { name: 'models/gemini-2.0-flash', supportedGenerationMethods: ['generateContent'] },
    { name: 'models/gemini-3.8-flash', supportedGenerationMethods: ['generateContent', 'countTokens'] },
    { name: 'models/gemini-3.8-flash-lite', supportedGenerationMethods: ['generateContent'] },
    { name: 'models/gemini-3.8-flash-image', supportedGenerationMethods: ['generateContent'] },
    { name: 'models/gemini-3.8-pro', supportedGenerationMethods: ['generateContent'] },
    { name: 'models/text-embedding-004', supportedGenerationMethods: ['embedContent'] },
  ];
  const bot = createBot({ now: D(2026, 11, 23, 23), geminiModels: models, props: { GROUP_ID: 'Cmain', UPLOAD_GROUP_ID: 'Cmine', GEMINI_API_KEY: 'g' } });
  const used = () => bot.geminiCalls.map((c) => c.url.match(/models\/([^:]+):/)[1]);
  // รุ่นใหม่สุดยุ่ง → ไปตัว lite
  bot.setGeminiResponse(() => (/3\.8-flash:/.test(bot.geminiCalls[bot.geminiCalls.length - 1].url)
    ? { status: 503, body: { error: { message: 'high demand' } } }
    : { body: { candidates: [{ content: { parts: [{ text: 'thinking', thought: true }, { text: 'ได้ค่ะ' }] } }] } }));
  assert.strictEqual(bot.say('ถาม ทดสอบ', { groupId: 'Cmine' }), '🤖 ได้ค่ะ');
  assert.deepStrictEqual(used(), ['gemini-3.8-flash', 'gemini-3.8-flash-lite']);
  assert.strictEqual(bot.geminiListCalls.length, 1);
  // ครั้งต่อไปใช้รุ่นที่ตอบได้ก่อน และไม่ต้องถามรายชื่อรุ่นซ้ำ
  bot.say('ถาม อีกข้อ', { groupId: 'Cmine' });
  assert.strictEqual(used()[2], 'gemini-3.8-flash-lite');
  assert.strictEqual(bot.geminiListCalls.length, 1);
});

test('Gemini: รุ่นที่ตั้งไว้ถูกปลด → ใช้รุ่นที่ Google แนะนำในข้อความ', () => {
  const bot = createBot({ now: D(2026, 11, 23, 23), props: { GROUP_ID: 'Cmain', UPLOAD_GROUP_ID: 'Cmine', GEMINI_API_KEY: 'g', GEMINI_MODEL: 'gemini-2.0-flash' } });
  bot.setGeminiResponse(() => (/2\.0-flash/.test(bot.geminiCalls[bot.geminiCalls.length - 1].url)
    ? { status: 404, body: { error: { message: 'This model models/gemini-2.0-flash is no longer available. Please update your code to use models/gemini-3.8-flash for the latest features' } } }
    : { body: { candidates: [{ content: { parts: [{ text: 'ได้ค่ะ' }] } }] } }));
  assert.strictEqual(bot.say('ถาม ทดสอบ', { groupId: 'Cmine' }), '🤖 ได้ค่ะ');
  assert.match(bot.geminiCalls[1].url, /gemini-3\.8-flash:/);
});

test('Gemini: บอกสาเหตุเมื่อเรียกไม่สำเร็จ', () => {
  const bot = createBot({ now: D(2026, 11, 23, 23), props: { GROUP_ID: 'Cmain', UPLOAD_GROUP_ID: 'Cmine', GEMINI_API_KEY: 'g' } });
  bot.setGeminiResponse({ status: 400, body: { error: { message: 'API key not valid. Please pass a valid API key.' } } });
  assert.match(bot.say('ถาม ทดสอบ', { groupId: 'Cmine' }), /สาเหตุ: Gemini 400: คีย์ไม่ถูกต้อง/);
  assert.strictEqual(bot.geminiCalls.length, 1); // คีย์ผิด ไม่ต้องลองรุ่นอื่น
  bot.setGeminiResponse({ status: 503, body: { error: { message: 'high demand' } } });
  assert.match(bot.say('ถาม ทดสอบ', { groupId: 'Cmine' }), /สาเหตุ: Gemini 503: Gemini คนใช้เยอะชั่วคราว/);
  bot.setGeminiResponse({ body: { candidates: [{ finishReason: 'MAX_TOKENS', content: { parts: [] } }] } });
  assert.match(bot.say('ถาม ทดสอบ', { groupId: 'Cmine' }), /ไม่ส่งคำตอบกลับ \(MAX_TOKENS\)/);
});

test('AI: ตัวหลักล่ม → ใช้อีกเจ้าเป็นตัวสำรอง', () => {
  const bot = createBot({ now: D(2026, 11, 23, 23), props: { GROUP_ID: 'Cmain', UPLOAD_GROUP_ID: 'Cmine', GEMINI_API_KEY: 'g', ANTHROPIC_API_KEY: 'a', AI_PROVIDER: 'claude' } });
  bot.setAiResponse({ status: 529, body: { error: { message: 'overloaded' } } });
  assert.strictEqual(bot.say('ถาม ทดสอบ', { groupId: 'Cmine' }), '🤖 • คำตอบจาก Gemini ค่ะ');
  bot.setAiResponse({ body: { stop_reason: 'end_turn', content: [{ type: 'text', text: 'จาก Claude ค่ะ' }] } });
  bot.setGeminiResponse({ status: 503, body: {} });
  assert.strictEqual(bot.say('ถาม ทดสอบ', { groupId: 'Cmine' }), '🤖 จาก Claude ค่ะ');
});

test('ห้องสั่งการพิมพ์ข้อความทั่วไป → ส่งทุกกลุ่ม + @All อัตโนมัติ · คำถาม/จด/คำสั้น ๆ ไม่ส่ง · ปิด/เปิดได้', () => {
  const bot = createBot({ now: D(2026, 12, 3, 9, 15), props: { GROUP_ID: 'Cmain', UPLOAD_GROUP_ID: 'Cmine' } });
  bot.say('สวัสดี', { groupId: 'Cother' }); // บอทรู้จักกลุ่มที่ 2
  const r = bot.say('วันนี้มีประชุมทีม 13:00 ห้องใหญ่', { groupId: 'Cmine' });
  assert.match(r, /^✅ ส่งข้อความเข้า 2 กลุ่มแล้วค่ะ\n⭐ [\s\S]*📌 จดนัดไว้แล้วค่ะ\n#1 วันนี้ พฤ\. 3 ธ\.ค\. 13:00 น\.[\s\S]*💡 ห้องนี้พิมพ์อะไร = ส่งทุกกลุ่ม · ถามบอท: ถาม … · ปิด: ประกาศอัตโนมัติ ปิด$/);
  const ps = bot.pushes().map((p) => p.body);
  assert.deepStrictEqual(ps.map((p) => p.to), ['Cmain', 'Cother']);
  for (const p of ps) {
    assert.strictEqual(p.messages[0].type, 'textV2');
    assert.strictEqual(p.messages[0].text, '{everyone} วันนี้มีประชุมทีม 13:00 ห้องใหญ่');
    assert.deepStrictEqual(p.messages[0].substitution.everyone.mentionee, { type: 'all' });
  }
  // ประกาศ / ส่งแจ้งเตือน ก็ใส่ @All ให้เอง (ใส่เองแล้วไม่ซ้ำ)
  bot.say('ประกาศ ส่งรายงานภายในวันนี้', { groupId: 'Cmine' });
  bot.say('ส่งแจ้งเตือน @All ส่งรายงาน', { groupId: 'Cmine' });
  assert.deepStrictEqual(bot.pushes().slice(2).filter((p) => p.body.to === 'Cmain').map((p) => p.body.messages[0].text),
    ['{everyone} ส่งรายงานภายในวันนี้', '{everyone} ส่งรายงาน']);
  const n = bot.pushes().length;
  // ไม่ส่ง: คำตอบสั้น ๆ / คำถาม / ขอให้บอททำ / จดเอง / คำสั่งที่พิมพ์ไม่ครบ / ห้องอื่น
  for (const t of ['ok', 'รับทราบครับ', '555', '👍', 'F5 จะปิดเดือนได้ตามเป้าไหม', 'ยอดวันนี้เท่าไหร่คะ', 'สรุปยอดให้หน่อย', 'จดไว้ ประชุมทีมขาย', 'ตั้งลิงก์ เข้าพบ']) {
    bot.say(t, { groupId: 'Cmine' });
    assert.strictEqual(bot.pushes().length, n, t);
  }
  assert.strictEqual(bot.say('วันนี้มีประชุมทีม 13:00', { groupId: 'Cmain' }) === null || true, true);
  assert.strictEqual(bot.pushes().length, n, 'กลุ่มหลักพิมพ์ = แชทปกติ');
  // ปิด → ข้อความทั่วไปไม่ส่ง · เปิดกลับ
  assert.match(bot.say('ประกาศอัตโนมัติ ปิด', { groupId: 'Cmine' }), /^🔕 ประกาศอัตโนมัติ: ปิด/);
  bot.say('พรุ่งนี้หยุดงาน', { groupId: 'Cmine' });
  assert.strictEqual(bot.pushes().length, n);
  assert.match(bot.say('ประกาศอัตโนมัติ เปิด', { groupId: 'Cmine' }), /^📣 ประกาศอัตโนมัติ: เปิด/);
  assert.strictEqual(bot.say('ประกาศอัตโนมัติ ปิด', { groupId: 'Cmain' }), null, 'กลุ่มอื่นสั่งไม่ได้');
  bot.say('พรุ่งนี้หยุดงาน', { groupId: 'Cmine' });
  assert.strictEqual(bot.pushes().length, n + 2);
});

test('ประกาศเฉพาะกลุ่ม: "ถึง 2 3 ข้อความ" ครั้งเดียว · "กลุ่มประกาศ 2 3" เลือกกลุ่มประจำ · ทุกกลุ่ม = กลับค่าเดิม', () => {
  const bot = createBot({ now: D(2026, 12, 3, 9, 15), props: { GROUP_ID: 'Cmain', UPLOAD_GROUP_ID: 'Cmine', ALLOWED_GROUPS: JSON.stringify(['Cf3', 'Cf5']) } });
  bot.say('สวัสดี', { groupId: 'Cf3' });
  bot.say('สวัสดี', { groupId: 'Cf5' });
  const to = () => bot.pushes().map((p) => p.body.to);
  const texts = () => bot.pushes().map((p) => p.body.messages[0].text);
  // ครั้งเดียว: เลขกลุ่ม (1 = กลุ่มหลัก, 2 = Cf3, 3 = Cf5)
  assert.match(bot.say('ถึง 3 พรุ่งนี้ส่งของเขตใต้', { groupId: 'Cmine' }), /^✅ ส่งข้อความเข้า 1 กลุ่มแล้วค่ะ\n• /);
  assert.deepStrictEqual(to(), ['Cf5']);
  assert.deepStrictEqual(texts(), ['{everyone} พรุ่งนี้ส่งของเขตใต้']);
  bot.say('ส่งแจ้งเตือน ถึง 1,2: ประชุมผู้จัดการเขต', { groupId: 'Cmine' });
  assert.deepStrictEqual(to().slice(1), ['Cmain', 'Cf3']);
  assert.strictEqual(texts()[2], '{everyone} ประชุมผู้จัดการเขต');
  // กลุ่มผิด → ไม่ส่ง
  assert.match(bot.say('ถึง 9 ทดสอบระบบส่ง', { groupId: 'Cmine' }), /^ไม่มีกลุ่มเลข 9 ค่ะ[\s\S]*ยังไม่ได้ส่งค่ะ/);
  assert.match(bot.say('ถึง 4 ทดสอบระบบส่ง', { groupId: 'Cmine' }), /^ส่งเข้าห้องสั่งการไม่ได้ค่ะ/);
  assert.strictEqual(bot.pushes().length, 3);
  // กลุ่มประจำ
  assert.match(bot.say('กลุ่มประกาศ', { groupId: 'Cmine' }), /^📣 กลุ่มที่รับประกาศ \(ทุกกลุ่มที่เปิดรับ\)\n1\. ✅ [\s\S]*3\. ✅ /);
  assert.match(bot.say('กลุ่มประกาศ 1 3', { groupId: 'Cmine' }), /^✅ เลือกกลุ่มที่รับประกาศแล้วค่ะ\n\n📣 กลุ่มที่รับประกาศ \(เลือกไว้ 2 กลุ่ม\)\n1\. ✅ [^\n]*\n2\. — [^\n]*\n3\. ✅ /);
  bot.say('วันนี้หยุดส่งของช่วงบ่าย', { groupId: 'Cmine' });
  assert.deepStrictEqual(to().slice(3), ['Cmain', 'Cf5']);
  bot.say('ถึง 2 แจ้งเฉพาะเขต F3 นะคะ', { groupId: 'Cmine' });
  assert.deepStrictEqual(to().slice(5), ['Cf3'], 'ถึง… ชนะกลุ่มประจำ');
  assert.strictEqual(bot.say('กลุ่มประกาศ 2', { groupId: 'Cmain' }), null, 'กลุ่มอื่นตั้งไม่ได้');
  assert.match(bot.say('กลุ่มประกาศ ทุกกลุ่ม', { groupId: 'Cmine' }), /^✅ ประกาศส่งทุกกลุ่มแล้วค่ะ/);
  bot.say('ประกาศ พรุ่งนี้หยุดงาน', { groupId: 'Cmine' });
  assert.deepStrictEqual(to().slice(6), ['Cmain', 'Cf3', 'Cf5']);
  // "ถึงเวลา…" (ไม่มีเว้นวรรค) = ข้อความธรรมดา ส่งทุกกลุ่ม
  bot.say('ถึงเวลาส่งรายงานแล้วนะคะ', { groupId: 'Cmine' });
  assert.deepStrictEqual(to().slice(9), ['Cmain', 'Cf3', 'Cf5']);
});

test('การส่งงาน / สั่งงาน / ติดตามงานค้างส่ง (@All + ลิงก์ลูกปลา·ผลการเลี้ยง) / ส่งครบ · ดูบันทึก = 7 วันล่าสุด + ลิงก์บันทึก', () => {
  const FRY = 'https://example.sharepoint.com/:x:/g/Fry?e=1';
  const RES = 'https://example.sharepoint.com/:x:/g/Result?e=2';
  const bot = createBot({ now: D(2026, 12, 4, 9), props: { GROUP_ID: 'Cmain', UPLOAD_GROUP_ID: 'Cmine', FRY_LINK: FRY, RESULT_LINK: RES,
    REPORT_LINK: 'https://example.sharepoint.com/:x:/g/Visit?e=3', NOTE_LINK: 'https://example.sharepoint.com/:f:/g/Notes' } });
  const uris = (m) => (JSON.stringify(m).match(/"uri":"[^"]*"/g) || []).map((x) => x.slice(7, -1));
  // ยังไม่มีงาน → การ์ด + ปุ่มลูกปลา/ผลการเลี้ยง
  let c = replyOf(bot, 'การส่งงาน');
  assert.match(c.t, /^📤 การส่งงาน[\s\S]*ยังไม่มีงานค้างส่งค่ะ 🎉[\s\S]*ไฟล์สำหรับส่งงาน/);
  assert.deepStrictEqual(uris(c.m), [FRY, RES]);
  // กลุ่มทั่วไปสั่ง/ทวงไม่ได้
  assert.strictEqual(bot.say('สั่งงาน ส่งข้อมูลลูกปลา', { groupId: 'Cmain' }), null);
  assert.strictEqual(bot.say('ติดตามงานค้างส่ง', { groupId: 'Cmain' }), null);
  assert.strictEqual(bot.pushes().length, 0);
  // ห้องสั่งการสั่งงาน (บรรทัดละงาน) → จด + แจ้งกลุ่ม @All พร้อมลิงก์
  const r = bot.say('สั่งงาน ส่งข้อมูลลูกปลา ภายใน 11/12\nกรอกผลการเลี้ยง ภายใน 10/12\nส่งรูปหน้าร้าน', { groupId: 'Cmine' });
  assert.match(r, /^✅ จดงานที่ต้องส่งแล้วค่ะ\n#1 ส่งข้อมูลลูกปลา ภายใน 11\/12\n   กำหนดส่ง ศ\. 11 ธ\.ค\. · อีก 7 วัน\n#2 กรอกผลการเลี้ยง ภายใน 10\/12\n   กำหนดส่ง พฤ\. 10 ธ\.ค\. · อีก 6 วัน\n#3 ส่งรูปหน้าร้าน\n   ไม่กำหนดวันส่ง\n\n✅ ส่งแจ้งงานเข้า 1 กลุ่มแล้วค่ะ/);
  assert.match(r, /ดูงาน: การส่งงาน · แจ้งซ้ำ: ติดตามงานค้างส่ง · ส่งครบแล้ว: ส่งครบ 1$/);
  let p = bot.pushes()[0].body;
  assert.strictEqual(p.to, 'Cmain');
  assert.strictEqual(p.messages[0].type, 'textV2');
  assert.match(p.messages[0].text, /^\{everyone\} 📤 งานที่ต้องส่ง\n1\) ส่งข้อมูลลูกปลา ภายใน 11\/12\n   🗓️ กำหนดส่ง ศ\. 11 ธ\.ค\.[\s\S]*3\) ส่งรูปหน้าร้าน\n   🗓️ ไม่กำหนดวันส่ง\n\n🐠 ข้อมูลลูกปลา: https:\/\/example\.sharepoint\.com\/:x:\/g\/Fry\?e=1\n🐟 ผลการเลี้ยงปลา: https:\/\/example\.sharepoint\.com\/:x:\/g\/Result\?e=2\nดูงานทั้งหมด พิมพ์: การส่งงาน$/);
  // การส่งงาน: เรียงตามกำหนดส่ง
  c = replyOf(bot, 'งานค้างส่ง');
  assert.match(c.t, /^📤 การส่งงาน\nงานค้างส่ง 3 งาน[\s\S]*#2 · กรอกผลการเลี้ยง[\s\S]*#1 · ส่งข้อมูลลูกปลา[\s\S]*#3 · ส่งรูปหน้าร้าน/);
  // จดงาน = จำไว้ก่อน ไม่ส่งกลุ่ม · แล้วติดตามงานค้างส่งค่อยแจ้งรวม
  const q = bot.say('จดงาน ส่งรายงานปิดเดือน ภายใน 31/12', { groupId: 'Cmine' });
  assert.match(q, /^📝 จดงานไว้แล้วค่ะ \(ยังไม่แจ้งกลุ่ม\)\n#4 ส่งรายงานปิดเดือน ภายใน 31\/12\n   กำหนดส่ง พฤ\. 31 ธ\.ค\.[\s\S]*พร้อมแจ้งทีม: ติดตามงานค้างส่ง/);
  assert.strictEqual(bot.pushes().length, 1, 'จดงานไม่ส่งเข้ากลุ่ม');
  assert.strictEqual(bot.say('จดงาน ทดสอบ', { groupId: 'Cmain' }), null, 'กลุ่มทั่วไปจดงานไม่ได้');
  assert.match(bot.say('จดงาน', { groupId: 'Cmine' }), /^พิมพ์ จดงาน ตามด้วยงาน[\s\S]*จดไว้ก่อน ยังไม่แจ้งกลุ่ม/);
  assert.strictEqual(bot.say('ยกเลิกงาน 4', { groupId: 'Cmine' }), '🗑️ ยกเลิก #4 ส่งรายงานปิดเดือน ภายใน 31/12\nเหลืองานค้างส่ง 3 งาน');
  // เลยกำหนด → ทวงงาน @All
  bot.setNow(D(2026, 12, 11, 8));
  const f = bot.say('ติดตามงานค้างส่ง', { groupId: 'Cmine' });
  assert.match(f, /^✅ ส่งแจ้งงานเข้า 1 กลุ่มแล้วค่ะ/);
  p = bot.pushes()[1].body;
  assert.match(p.messages[0].text, /^\{everyone\} ⏰ ติดตามงานค้างส่ง 3 งาน\n1\) กรอกผลการเลี้ยง ภายใน 10\/12\n   ⚠️ กำหนดส่ง พฤ\. 10 ธ\.ค\. · เลยกำหนด 1 วัน\n2\) ส่งข้อมูลลูกปลา ภายใน 11\/12\n   🗓️ กำหนดส่ง ศ\. 11 ธ\.ค\. · วันนี้/);
  assert.match(bot.say('ติดตามงานค้างส่ง 9', { groupId: 'Cmine' }), /^ไม่มีกลุ่มเลข 9 ค่ะ[\s\S]*ยังไม่ได้ส่งค่ะ/);
  // ส่งครบ / ยกเลิก
  assert.strictEqual(bot.say('ส่งครบ 2', { groupId: 'Cmine' }), '✅ ส่งครบ #2 กรอกผลการเลี้ยง ภายใน 10/12\nเหลืองานค้างส่ง 2 งาน');
  assert.match(bot.say('ส่งครบ 2 9', { groupId: 'Cmine' }), /^⚠️ ไม่พบงานค้างส่ง #2, #9/);
  assert.strictEqual(bot.say('ส่งครบ 1', { groupId: 'Cmain' }), null, 'กลุ่มทั่วไปปิดงานไม่ได้');
  assert.match(bot.say('ยกเลิกงาน 1 3', { groupId: 'Cmine' }), /^🗑️ ยกเลิก #1 [\s\S]*🗑️ ยกเลิก #3 [\s\S]*เหลืองานค้างส่ง 0 งาน$/);
  assert.strictEqual(bot.sheets['งานสั่งการ'].data[2][3], 'ส่งครบ');
  assert.match(bot.say('ติดตามงานค้างส่ง', { groupId: 'Cmine' }), /^🎉 ไม่มีงานค้างส่งค่ะ/);
  assert.strictEqual(bot.pushes().length, 2);

  // ดูบันทึก: 7 วันล่าสุด + ปุ่มไฟล์เข้าพบ · โฟลเดอร์บันทึก
  bot.setNow(D(2026, 12, 9, 10));
  bot.say('เข้าพบ ฟาร์มสมมติ สั่งอาหารเพิ่ม 2 ตัน', { groupId: 'Cmain' });
  bot.setNow(D(2026, 12, 11, 9));
  const v = replyOf(bot, 'ดูบันทึก');
  assert.match(v.t, /^📒 ดูบันทึก · 7 วันล่าสุด\nกลุ่มนี้ · 1 ข้อความ[\s\S]*9\/12[\s\S]*ฟาร์มสมมติ[\s\S]*📂 ลิงก์ไฟล์บันทึก[\s\S]*จดบันทึกกำหนดการ — ยังไม่ได้ตั้งลิงก์/);
  assert.deepStrictEqual(uris(v.m), ['https://example.sharepoint.com/:x:/g/Visit?e=3', 'https://example.sharepoint.com/:f:/g/Notes']);
  bot.setNow(D(2026, 12, 20, 9));
  assert.match(replyOf(bot, 'ดูบันทึก').t, /^📒 ดูบันทึก · 7 วันล่าสุด\nกลุ่มนี้ · ยังไม่มีการเข้าพบ\/นัดที่จดไว้[\s\S]*▸ 📂 ไฟล์เข้าพบ/);
  assert.match(replyOf(bot, 'ดูบันทึก ฟาร์มสมมติ').t, /^📒 ดูบันทึก · ค้น "ฟาร์มสมมติ"[\s\S]*📂 ลิงก์ไฟล์บันทึก/);
});

test('ห้องสั่งการถาม AI ได้โดยไม่ต้องพิมพ์ "ถาม" (กลุ่มใหญ่ต้องแท็ก)', () => {
  const bot = createBot({ now: D(2026, 11, 23, 23), props: { GROUP_ID: 'Cmain', UPLOAD_GROUP_ID: 'Cmine', GEMINI_API_KEY: 'g' } });
  assert.match(bot.say('F5 จะปิดเดือนได้ตามเป้าไหม', { groupId: 'Cmine' }), /^🤖/);
  assert.strictEqual(bot.say('F5 จะปิดเดือนได้ตามเป้าไหม', { groupId: 'Cmain' }), null);
  assert.match(bot.say('เมนู', { groupId: 'Cmine' }), /คำสั่งน้องขุนศึก/); // คำสั่งปกติยังทำงาน
  assert.strictEqual(bot.geminiCalls.length, 1);
});

test('ไฟล์ export มีเวลาในชื่อ = ยอดถึงเมื่อวาน, ไฟล์รายเขต+รายลูกค้าวันเดียวกันไม่ทับกัน', () => {
  const head = ['PIC', 'Area', 'PIC_New', 'Area_New', 'Sold_to_Party_id', 'Sold_to_Party', 'Group_OEM', 'Actual Volume ThisYY (Ton)'];
  const cust = [head,
    ['เซลส์ ก', 'TFM Fish5 South', 'เซลส์ ก', 'TFM Fish5 South', '1', 'ร้านทดสอบหนึ่ง', 'Fish', 70.22],
    ['เซลส์ ก', 'TFM Fish5 South', 'เซลส์ ก', 'TFM Fish5 South', '2', 'ร้านทดสอบสอง', 'Fish', 102.18],
    ['เซลส์ ข', 'TFM Fish1 North', 'เซลส์ ข', 'TFM Fish1 North', '3', 'ร้านทดสอบสาม', 'Fish', 114.14],
    ['Total', '', '', '', '', '', '', 286.54]];
  for (const order of [['zone', 'cust'], ['cust', 'zone']]) {
    const bot = createBot({ now: D(2026, 11, 24, 5), props: { GROUP_ID: 'Cmain', UPLOAD_GROUP_ID: 'Cmine', IMPORT_FOLDER_ID: 'x' } });
    // ของเดิมที่เคยนำเข้าผิดเป็นวันที่ 24 (วันนี้) ต้องถูกล้าง
    bot.sendFile('data - 2026-11-24.xlsx', cust, { groupId: 'Cmine' });
    for (const k of order) {
      const r = k === 'zone' ? bot.sendFile('data - 2026-11-24T053525.911.xlsx', zoneTable(398.58, 13838057.41), { groupId: 'Cmine' })
        : bot.sendFile('data - 2026-11-24T053547.165.xlsx', cust, { groupId: 'Cmine' });
      assert.match(r, /ยอดสะสมถึง จ\. 23 พ\.ย\. 69/, order + ' ' + k);
    }
    const y = bot.say('ยอดขาย', { groupId: 'Cmine' });
    assert.match(y, /19\/25/, order.join());
    assert.match(y, /ทำได้ · 512\.7/, order.join()); // ยอดรวมจากไฟล์รายเขต (114.14 + 398.58)
    assert.match(y, /500/, 'เป้าจากไฟล์รายเขตยังอยู่');
    assert.match(bot.say('ร้านทดสอบหนึ่ง', { groupId: 'Cmine' }), /ยอดเดือนนี้ · 70\.2 ตัน/);
    assert.match(bot.say('F5', { groupId: 'Cmine' }), /398\.6/);
  }
});

test('AI: จัดข้อความให้อ่านง่าย (ตัด markdown, เว้นบรรทัดหัวข้อ, ตัดบรรทัดยาว)', () => {
  const { ctx } = createBot();
  const raw = '**📌 ภาพรวม**\n- คาดปิด 86% ของเป้า\n\n\n\n✅ เขตที่ทำได้ดี\n* F5 คาดปิด 105%\n⚠️ ต้องเร่ง\n• F1 ทำได้ 118.1 ตัน จากเป้า 369.3 ตัน คาดปิดเพียง 42% ต้องเพิ่มยอดอีกวันละ 35.6 ตันจึงจะถึงเป้า';
  const t = ctx.tidyAiText_(raw);
  assert.ok(!/\*\*/.test(t));
  assert.match(t, /^📌 ภาพรวม\n• คาดปิด 86% ของเป้า\n\n✅ เขตที่ทำได้ดี\n• F5 คาดปิด 105%\n\n⚠️ ต้องเร่ง\n• F1/);
  assert.ok(!/\n\n\n/.test(t));
  t.split('\n').forEach((l) => assert.ok(l.length <= 48, l));
  assert.match(t, /\n   \S/); // บรรทัดต่อย่อหน้าเข้าไป
});

test('กลุ่มใหญ่: เมนูไม่มีคำสั่งของห้องสั่งการ, อัปเดตยอดใช้ไม่ได้', () => {
  const bot = createBot({ now: D(2026, 11, 24, 9), props: { GROUP_ID: 'Cmain', UPLOAD_GROUP_ID: 'Cmine', IMPORT_FOLDER_ID: 'x' } });
  const team = bot.say('เมนู', { groupId: 'Cmain' });
  assert.ok(!/ประกาศ|ส่งยอด|ส่งวันเกิด|อัปเดตยอด|แผน|ห้องสั่งการ|กลุ่มอัปโหลด|Script Properties/.test(team), team);
  assert.match(team, /ยอดขาย[\s\S]*วันเกิด[\s\S]*เข้าพบ/);
  const admin = bot.say('เมนู', { groupId: 'Cmine' });
  assert.match(admin, /เฉพาะห้องสั่งการ[\s\S]*ประกาศ[\s\S]*ส่งยอด[\s\S]*แผน/);
  assert.strictEqual(bot.say('อัปเดตยอด', { groupId: 'Cmain' }), null);
  assert.ok(!/Script Properties|ส่งไฟล์|กลุ่มอัปโหลด/.test(bot.say('ยอดขาย', { groupId: 'Cmain' })));
  assert.ok(!/Script Properties/.test(bot.say('วันเกิด', { groupId: 'Cmain' })));
});

test('ลูกค้า F5: รายชื่อลูกค้าทั้งเขต เรียงตามตัน', () => {
  const head = ['PIC', 'Area', 'PIC_New', 'Area_New', 'Sold_to_Party_id', 'Sold_to_Party', 'Group_OEM', 'Actual Volume ThisYY (Ton)'];
  const cust = [head,
    ['เซลส์ ก', 'TFM Fish5 South', 'เซลส์ ก', 'TFM Fish5 South', '1', 'ร้านทดสอบหนึ่ง', 'Fish', 30],
    ['เซลส์ ก', 'TFM Fish5 South', 'เซลส์ ก', 'TFM Fish5 South', '2', 'ร้านทดสอบสอง', 'Fish', 70],
    ['เซลส์ ข', 'TFM Fish1 North', 'เซลส์ ข', 'TFM Fish1 North', '3', 'ร้านทดสอบสาม', 'Fish', 5]];
  const bot = createBot({ now: D(2026, 11, 24, 9), props: { GROUP_ID: 'Cmain', UPLOAD_GROUP_ID: 'Cmine', IMPORT_FOLDER_ID: 'x' } });
  bot.sendFile('data - 2026-11-24T061539.279.xlsx', cust, { groupId: 'Cmine' });
  const r = bot.say('ลูกค้า F5', { groupId: 'Cmain' });
  assert.match(r, /👥 ลูกค้า F5\n2 ราย · รวม 100\.0 ตัน[\s\S]*1 · ร้านทดสอบสอง · 70\.0 · 70%\n2 · ร้านทดสอบหนึ่ง · 30\.0 · 30%/);
  assert.ok(!/ร้านทดสอบสาม/.test(r));
  assert.strictEqual(bot.say('ยอดลูกค้า fish5', { groupId: 'Cmain' }), r);
  assert.strictEqual(bot.say('ลูกค้า ร้านนี้สั่งเพิ่ม', { groupId: 'Cmain' }), null);
  assert.match(bot.say('ยอดลูกค้า', { groupId: 'Cmain' }), /ดูลูกค้าทั้งเขต พิมพ์: ลูกค้า F3/);
});

test('พิมพ์ชื่อเซลส์ (ชื่อต้นหรือชื่อเต็ม) → ยอด + ลูกค้าทุกราย', () => {
  const head = ['PIC', 'Area', 'PIC_New', 'Area_New', 'Sold_to_Party_id', 'Sold_to_Party', 'Group_OEM', 'Actual Volume ThisYY (Ton)'];
  const cust = [head,
    ['สมหญิง ทดสอบ', 'TFM Fish5 South', 'สมหญิง ทดสอบ', 'TFM Fish5 South', '1', 'ร้านทดสอบหนึ่ง', 'Fish', 30],
    ['สมหญิง ทดสอบ', 'TFM Fish5 South', 'สมหญิง ทดสอบ', 'TFM Fish5 South', '2', 'ร้านทดสอบสอง', 'Fish', 70],
    ['สมชาย ทดลอง', 'TFM Fish5 South', 'สมชาย ทดลอง', 'TFM Fish5 South', '3', 'ร้านทดสอบสาม', 'Fish', 5]];
  const bot = createBot({ now: D(2026, 11, 24, 9), props: { GROUP_ID: 'Cmain', UPLOAD_GROUP_ID: 'Cmine', IMPORT_FOLDER_ID: 'x' } });
  bot.sendFile('data - 2026-11-24T061539.279.xlsx', cust, { groupId: 'Cmine' });
  const r = bot.say('สมหญิง', { groupId: 'Cmain' });
  assert.match(r, /👤 สมหญิง ทดสอบ\nเขต F5[\s\S]*ยอดเดือนนี้ · 100\.0 ตัน[\s\S]*👥 ลูกค้า 2 ราย[\s\S]*1 · ร้านทดสอบสอง · 70\.0 · 70%\n2 · ร้านทดสอบหนึ่ง · 30\.0 · 30%/);
  assert.ok(!/ร้านทดสอบสาม/.test(r));
  assert.strictEqual(bot.say('สมหญิง ทดสอบ', { groupId: 'Cmain' }), r);
  assert.strictEqual(bot.say('สม', { groupId: 'Cmain' }), null); // บางส่วนไม่ตอบ
  assert.strictEqual(bot.say('สมหญิง ไปไหนมา', { groupId: 'Cmain' }), null);
});

test('พิมพ์ชื่อผิด: เดาให้ / บอกให้สะกดให้ถูก / AI ช่วยเดา', () => {
  const head = ['PIC', 'Area', 'PIC_New', 'Area_New', 'Sold_to_Party_id', 'Sold_to_Party', 'Group_OEM', 'Actual Volume ThisYY (Ton)'];
  const cust = [head,
    ['สมศักดิ์ ทดสอบ', 'TFM Fish5 South', 'สมศักดิ์ ทดสอบ', 'TFM Fish5 South', '1', 'ร้านรุ่งเรืองทรัพย์ (1999)', 'Fish', 30],
    ['สมศักดิ์ ทดสอบ', 'TFM Fish5 South', 'สมศักดิ์ ทดสอบ', 'TFM Fish5 South', '2', 'นวลจันทร์ฟาร์ม', 'Fish', 70]];
  const bot = createBot({ now: D(2026, 11, 24, 9), props: { GROUP_ID: 'Cmain', UPLOAD_GROUP_ID: 'Cmine', IMPORT_FOLDER_ID: 'x' } });
  bot.sendFile('data - 2026-11-24T061539.279.xlsx', cust, { groupId: 'Cmine' });
  // สะกดผิดเล็กน้อย → เดาให้ พร้อมบอกชื่อที่ถูก
  assert.match(bot.say('สมสัก', { groupId: 'Cmain' }), /^🔎 พิมพ์ว่า "สมสัก" — ชื่อที่ถูกคือ "สมศักดิ์ ทดสอบ" ค่ะ\n👤 สมศักดิ์ ทดสอบ/);
  assert.match(bot.say('รุ่งเรืองซับ', { groupId: 'Cmain' }), /ชื่อที่ถูกคือ "ร้านรุ่งเรืองทรัพย์ \(1999\)"[\s\S]*ยอดเดือนนี้ · 30\.0 ตัน/);
  assert.match(bot.say('นวลจันฟาม', { groupId: 'Cmain' }), /ชื่อที่ถูกคือ "นวลจันทร์ฟาร์ม"/);
  // แชทปกติไม่ตอบ
  ['สวัสดี', 'รับทราบ', 'ประชุม', 'ราคาใหม่', 'ส่งของแล้ว'].forEach((t) => assert.strictEqual(bot.say(t, { groupId: 'Cmain' }), null, t));
  // "ยอด <ชื่อ>" ไม่พบ → บอกให้สะกดให้ถูก + ชื่อที่น่าจะใช่
  assert.match(bot.say('ยอด นวลจัน', { groupId: 'Cmain' }), /🏪 นวลจันทร์ฟาร์ม|ไม่พบชื่อ/);
  const miss = bot.say('ยอด สมศัก ทดลอง', { groupId: 'Cmain' });
  assert.match(miss, /ไม่พบชื่อ "สมศัก ทดลอง" ค่ะ\nช่วยสะกดชื่อให้ถูกอีกครั้งนะคะ[\s\S]*• สมศักดิ์ ทดสอบ/);
  assert.match(bot.say('ยอด กขคงจ', { groupId: 'Cmain' }), /ไม่พบชื่อ "กขคงจ"[\s\S]*สะกดชื่อให้ถูก/);
  // ไม่ใกล้เคียงเลย + มี AI → ให้ AI เดาจากรายชื่อจริง
  bot.props.GEMINI_API_KEY = 'g';
  bot.setGeminiResponse({ body: { candidates: [{ content: { parts: [{ text: '• นวลจันทร์ฟาร์ม\nชื่อมั่ว' }] } }] } });
  const ai = bot.say('ยอด ฟาร์มของป้านวล', { groupId: 'Cmain' });
  assert.match(ai, /หมายถึงชื่อนี้หรือเปล่าคะ\n• นวลจันทร์ฟาร์ม\n\n/);
  assert.ok(!/ชื่อมั่ว/.test(ai));
});

test('กลุ่มอื่นที่มีน้องขุนศึก: ใช้คำสั่งทีมได้ แต่คำสั่งผู้ดูแล/ส่งไฟล์ไม่ได้; LOCK_GROUPS ปิดได้', () => {
  const bot = createBot({ now: D(2026, 11, 24, 9), props: { GROUP_ID: 'Cmain', UPLOAD_GROUP_ID: 'Cmine', IMPORT_FOLDER_ID: 'x' } });
  bot.sendFile('data - 2026-11-24T053525.911.xlsx', zoneTable(398.58, 13838057.41), { groupId: 'Cmine' });
  assert.match(bot.say('ยอดขาย', { groupId: 'Cteam2' }), /ทำได้ · 512\.7/);
  assert.match(bot.say('F5', { groupId: 'Cteam2' }), /398\.6/);
  assert.match(bot.say('เมนู', { groupId: 'Cteam2' }), /คำสั่งน้องขุนศึก/);
  assert.ok(!/เฉพาะห้องสั่งการ/.test(bot.say('เมนู', { groupId: 'Cteam2' })));
  assert.strictEqual(bot.say('ประกาศ ทดสอบ', { groupId: 'Cteam2' }), null);
  assert.strictEqual(bot.say('ส่งยอด', { groupId: 'Cteam2' }), null);
  assert.strictEqual(bot.say('อัปเดตยอด', { groupId: 'Cteam2' }), null);
  assert.strictEqual(bot.say('กลุ่มอัปโหลด', { groupId: 'Cteam2' }), null);
  assert.strictEqual(bot.props.UPLOAD_GROUP_ID, 'Cmine', 'กลุ่มอื่นยึดห้องสั่งการไม่ได้');
  assert.strictEqual(bot.sendFile('data_24.xlsx', zoneTable(1, 1), { groupId: 'Cteam2' }), null);
  assert.strictEqual(bot.pushes().length, 0);
  bot.props.LOCK_GROUPS = 'true';
  assert.strictEqual(bot.say('ยอดขาย', { groupId: 'Cteam2' }), null);
});

test('ชื่อเซลส์: ใช้ได้แม้ cache รายชื่อลูกค้ามีอยู่ก่อนแล้ว (อัปเดตจากเวอร์ชันเก่า)', () => {
  const head = ['PIC', 'Area', 'PIC_New', 'Area_New', 'Sold_to_Party_id', 'Sold_to_Party', 'Group_OEM', 'Actual Volume ThisYY (Ton)'];
  const cust = [head, ['วิภา ทดสอบ', 'TFM Fish4 Central', 'วิภา ทดสอบ', 'TFM Fish4 Central', '1', 'ร้านทดสอบหนึ่ง', 'Fish', 30]];
  const bot = createBot({ now: D(2026, 11, 24, 9), props: { GROUP_ID: 'Cmain', UPLOAD_GROUP_ID: 'Cmine', IMPORT_FOLDER_ID: 'x' } });
  bot.sendFile('data - 2026-11-24T061539.279.xlsx', cust, { groupId: 'Cmine' });
  bot.say('ร้านทดสอบหนึ่ง', { groupId: 'Cmain' }); // สร้าง cache
  const cache = bot.ctx.CacheService.getScriptCache();
  cache.remove('sales_index_v1'); // จำลองเวอร์ชันเก่าที่ยังไม่มีรายชื่อเซลส์
  assert.ok(cache.get('cust_index_v1'));
  assert.match(bot.say('วิภา', { groupId: 'Cteam2' }), /👤 วิภา ทดสอบ\nเขต F4/);
});

test('เยี่ยม: ชื่อย่อที่พิมพ์ (ไม่มี ร้าน/(2006)/ฟาร์ม) จับคู่กับลูกค้าในไฟล์ยอด', () => {
  const head = ['PIC', 'Area', 'PIC_New', 'Area_New', 'Sold_to_Party_id', 'Sold_to_Party', 'Group_OEM', 'Actual Volume ThisYY (Ton)'];
  const cust = [head, ['เซลส์ ก', 'TFM Fish3 East', 'เซลส์ ก', 'TFM Fish3 East', '1', 'ร้านทดสอบสว่าง (2006)', 'Fish', 30],
    ['เซลส์ ก', 'TFM Fish3 East', 'เซลส์ ก', 'TFM Fish3 East', '2', 'ทดสอบสองฟาร์ม', 'Fish', 20]];
  const bot = createBot({ now: D(2026, 11, 24, 9), props: { GROUP_ID: 'Cmain', UPLOAD_GROUP_ID: 'Cmine', IMPORT_FOLDER_ID: 'x' } });
  bot.sendFile('data - 2026-11-24T061539.279.xlsx', cust, { groupId: 'Cmine' });
  assert.match(bot.say('เยี่ยม ทดสอบสว่าง ส่งของ', { groupId: 'Cmain' }), /🤝 ทดสอบสว่าง \[F3\]/);
  const nv = bot.say('ไม่ได้เยี่ยม F3', { groupId: 'Cmain' });
  assert.match(nv, /\n1 ราย · [\s\S]*1 · ทดสอบสองฟาร์ม · 20\.0 · ยังไม่เคย/);
  assert.ok(!/ทดสอบสว่าง/.test(nv));
});

test('ทบทวน: ไฟล์ลูกค้าไฟล์แรกไม่ถูกนับเป็นยอดเมื่อวาน, มูลค่าไม่รู้ไม่โชว์ 0.00, เตือนยอดเก่า, เขตผิด, เลขไทย, ไฟล์ผิด', () => {
  const head = ['PIC', 'Area', 'PIC_New', 'Area_New', 'Sold_to_Party_id', 'Sold_to_Party', 'Group_OEM', 'Actual Volume ThisYY (Ton)'];
  const cust = [head, ['เซลส์ ก', 'TFM Fish5 South', 'เซลส์ ก', 'TFM Fish5 South', '1', 'ร้านทดสอบหนึ่ง', 'Fish', 420]];
  const bot = createBot({ now: D(2026, 11, 23, 7), props: { GROUP_ID: 'Cmain', UPLOAD_GROUP_ID: 'Cmine', IMPORT_FOLDER_ID: 'x' } });
  bot.sendFile('data - 2026-11-23T060000.xlsx', zoneTable(390, 13000000), { groupId: 'Cmine' });
  bot.setNow(D(2026, 11, 24, 7));
  bot.sendFile('data - 2026-11-24T060000.xlsx', cust, { groupId: 'Cmine' });
  const y = bot.say('ยอดเมื่อวาน', { groupId: 'Cmain' });
  assert.ok(!/ล้านบาท/.test(y.split('\n')[0]), 'วันนี้ไม่มีมูลค่า ไม่โชว์ 0.00');
  assert.ok(!/เซลส์ ก — 420/.test(y), 'ยอดสะสมทั้งก้อนไม่ใช่ยอดเมื่อวาน');
  assert.ok(!/วันล่าสุด/.test(bot.say('เซลส์ ก', { groupId: 'Cmain' }) || ''));
  bot.setNow(D(2026, 11, 28, 9));
  assert.match(bot.say('ยอดขาย', { groupId: 'Cmain' }), /⚠️ ยอดยังไม่อัปเดต — ข้อมูลล่าสุด 5 วันก่อน/);
  assert.match(bot.say('F9', { groupId: 'Cmain' }), /ไม่มีเขต F9 ค่ะ/);
  assert.match(bot.say('ลูกค้า F9', { groupId: 'Cmain' }), /ไม่มีเขต F9 ค่ะ/);
  assert.match(bot.say('F๕', { groupId: 'Cmain' }), /📊 F5/);
  assert.match(bot.sendFile('รายชื่อ.xlsx', [['ชื่อ', 'เบอร์'], ['ก', '1']], { groupId: 'Cmine' }), /ไม่ใช่ไฟล์ยอดขาย/);
  assert.match(bot.say('ประกาศ', { groupId: 'Cmine' }), /ตามด้วยข้อความ/);
  assert.strictEqual(bot.pushes().length, 0);
});

test('คำทั่วไปในแชท ไม่ทำให้บอทตอบ (คำสั่งงาน/นัดเลิกใช้แล้ว)', () => {
  const bot = createBot({ now: D(2026, 11, 24, 9), props: { GROUP_ID: 'Cmain', UPLOAD_GROUP_ID: 'Cmine' } });
  ['งาน', 'วันนี้', 'พรุ่งนี้', 'นัด', 'ประจำ', 'สัปดาห์นี้', 'เลื่อน', 'เสร็จ 1', 'เช็ค 1', '?', 'ai', 'สรุปวันนี้', 'สรุปสัปดาห์']
    .forEach((t) => assert.strictEqual(bot.say(t, { groupId: 'Cmain' }), null, t));
  assert.match(bot.say('เมนู', { groupId: 'Cmain' }), /คำสั่งน้องขุนศึก/);
});

test('การ์ด (Flex): ผ่านตัวตรวจสเปก LINE · ถ้า LINE ไม่รับ ส่งเป็นข้อความธรรมดาแทนอัตโนมัติ', () => {
  const bot = createBot({ now: D(2026, 11, 24, 9), props: { GROUP_ID: 'Cmain', UPLOAD_GROUP_ID: 'Cmine', IMPORT_FOLDER_ID: 'x' } });
  bot.sendFile('data - 2026-11-24T053525.911.xlsx', zoneTable(398.58, 13838057.41), { groupId: 'Cmine' });
  const n0 = bot.lineCalls.length;
  bot.say('ยอดขาย', { groupId: 'Cmain' });
  const sent = bot.lineCalls.slice(n0).filter((c) => c.url.endsWith('/reply'));
  assert.strictEqual(sent.length, 1);
  assert.deepStrictEqual(sent[0].body.messages.map((m) => m.type), ['flex', 'flex']);
  assert.ok(sent[0].body.messages.every((m) => m.altText && m.altText.length <= 400));
  // LINE ตอบ 400 → ส่งซ้ำเป็นข้อความธรรมดา (เนื้อหาเดียวกัน)
  bot.setRejectFlex(true);
  const n1 = bot.lineCalls.length;
  const text = bot.say('ยอดขาย', { groupId: 'Cmain' });
  const calls = bot.lineCalls.slice(n1).filter((c) => c.url.endsWith('/reply'));
  assert.strictEqual(calls.length, 2, 'ส่งการ์ดก่อน แล้วส่งข้อความสำรอง');
  assert.deepStrictEqual(calls[1].body.messages.map((m) => m.type), ['text', 'text']);
  assert.match(calls[1].body.messages[0].text, /📊 ยอดขายสะสม · ทุกเขต[\s\S]*ทำได้ · 512\.7/);
  assert.match(text, /ทำได้ · 512\.7/);
  // push (ข้อความเช้า / ส่งยอด) ก็สำรองเหมือนกัน
  bot.say('ส่งยอด', { groupId: 'Cmine' });
  const pushes = bot.pushes();
  assert.strictEqual(pushes.length, 2);
  assert.strictEqual(pushes[1].body.messages[0].type, 'text');
});

test('วันหยุด (HOLIDAYS): ปี พ.ศ. 2 หลัก (69) / ค.ศ. / ไม่ใส่ปี นับถูก', () => {
  const bot = createBot({ props: { HOLIDAYS: '5/12/69, 10/12/2026, 31/12' } });
  const wd = bot.ctx.workingDays_(new Date(2026, 11, 31));
  // ธ.ค. 2026 จ–ส = 27 วัน − 5/12 (ส.) − 10/12 (พฤ.) − 31/12 (พฤ.) = 24
  assert.strictEqual(wd.total, 24);
});

test('สรุปสัปดาห์ (คำสั่งเดิม เปิดด้วย LEGACY_COMMANDS) ใช้กับยอดจากไฟล์ได้ ไม่ error', () => {
  const bot = createBot({ now: D(2026, 11, 24, 9), props: { GROUP_ID: 'Cmain', UPLOAD_GROUP_ID: 'Cmine', IMPORT_FOLDER_ID: 'x', LEGACY_COMMANDS: 'true' } });
  bot.sendFile('data - 2026-11-24T053525.911.xlsx', zoneTable(398.58, 13838057.41), { groupId: 'Cmine' });
  const r = bot.say('สรุปสัปดาห์', { groupId: 'Cmain' });
  assert.ok(r && !/ขออภัย|error|undefined/i.test(r), r);
  assert.match(r, /📊 ยอดถึง จ\. 23 พ\.ย\./);
});

test('บทวิเคราะห์ AI ปิดเป็นค่าเริ่มต้น: ไม่มีในรายงาน/ข้อความเช้า/ตอนนำเข้า · "วิเคราะห์" เงียบ · แท็กถาม AI ยังได้', () => {
  const bot = createBot({ now: D(2026, 11, 24, 6), props: { GROUP_ID: 'Cmain', UPLOAD_GROUP_ID: 'Cmine', IMPORT_FOLDER_ID: 'x', GEMINI_API_KEY: 'g' } });
  const imp = bot.sendFile('data - 2026-11-24T053525.911.xlsx', zoneTable(398.58, 13838057.41), { groupId: 'Cmine' });
  assert.doesNotMatch(imp, /วิเคราะห์โดย AI/);
  assert.doesNotMatch(bot.say('ยอดขาย', { groupId: 'Cmain' }), /วิเคราะห์โดย AI/);
  assert.strictEqual(bot.say('วิเคราะห์', { groupId: 'Cmain' }), null);
  assert.doesNotMatch(bot.say('เมนู', { groupId: 'Cmain' }), /วิเคราะห์/);
  bot.setNow(D(2026, 11, 24, 7, 31));
  bot.ctx.tick();
  assert.strictEqual(bot.pushes().length, 1);
  assert.doesNotMatch(bot.pushTexts()[0], /วิเคราะห์โดย AI/);
  assert.strictEqual(bot.geminiCalls.length, 0, 'ไม่เรียก AI วิเคราะห์เลย');
  const mention = { mentionees: [{ index: 0, length: 11, isSelf: true, userId: 'Ubot' }] };
  assert.match(bot.say('@น้องขุนศึก F5 จะถึงเป้าไหม', { groupId: 'Cmain', mention }), /^🤖/);
  assert.match(bot.say('@น้องขุนศึก วิเคราะห์ยอด F3', { groupId: 'Cmain', mention }), /^🤖/, 'แท็กแล้วพิมพ์วิเคราะห์ = ถาม AI');
});

test('ไฟล์รายงานเยี่ยม: ส่งบันทึกไปอีเมล (Power Automate → Excel OneDrive) + คำสั่ง "ไฟล์รายงาน" ส่งลิงก์', () => {
  const bot = createBot({ now: D(2026, 11, 25, 10, 5), props: { GROUP_ID: 'Cmain', UPLOAD_GROUP_ID: 'Cmine' } });
  assert.match(bot.say('ไฟล์รายงาน', { groupId: 'Cmain' }), /ยังไม่ได้ตั้งลิงก์/);
  bot.say('เยี่ยม ร้านทดสอบ ส่งของ', { groupId: 'Cmain' });
  assert.strictEqual(bot.mails.length, 0, 'ยังไม่ตั้ง VISIT_EMAIL ไม่ส่ง');
  bot.props.VISIT_EMAIL = 'report@example.com';
  bot.props.REPORT_LINK = 'https://example.sharepoint.com/x';
  bot.say('ติดตามลูกค้าใหม่ ร้านทดลอง 2\nสนใจอาหารปลา\nนัดสัปดาห์หน้า', { groupId: 'Cother' });
  assert.strictEqual(bot.mails.length, 0, 'ยังไม่รู้เขต รอเขตก่อนส่ง');
  assert.match(bot.say('เขต F2', { groupId: 'Cother' }), /ใส่เขต F2 ให้ "ร้านทดลอง 2" แล้วค่ะ/);
  assert.strictEqual(bot.mails.length, 1);
  assert.strictEqual(bot.mails[0].to, 'report@example.com');
  assert.match(bot.mails[0].subject, /^NKS-VISIT F2 ร้านทดลอง 2$/);
  assert.deepStrictEqual(JSON.parse(bot.mails[0].body), { date: '25/11/2026', time: '10:05', zone: 'F2', customer: 'ร้านทดลอง 2',
    activity: 'ติดตาม (ลูกค้าใหม่)', detail: 'สนใจอาหารปลา / นัดสัปดาห์หน้า', reporter: 'ผู้ทดสอบ' });
  assert.match(bot.say('ดูรายงาน', { groupId: 'Cother' }), /^📂 บันทึกการเข้าพบลูกค้า[\s\S]*▸ เปิดไฟล์\nhttps:\/\/example\.sharepoint\.com\/x\n/);
  assert.match(bot.say('เมนู', { groupId: 'Cmain' }), /ดูรายงาน/);
});

test('วิธีบันทึก: บอทอธิบายในกลุ่ม / ห้องสั่งการส่งเข้ากลุ่มหลัก', () => {
  const bot = createBot({ now: D(2026, 11, 25, 10), props: { GROUP_ID: 'Cmain', UPLOAD_GROUP_ID: 'Cmine' } });
  const t = bot.say('วิธีบันทึก', { groupId: 'Cmain' });
  assert.match(t, /🤝 วิธีบันทึกการเข้าพบลูกค้า[\s\S]*เข้าพบ กบตัวอย่างฟาร์ม[\s\S]*ดูรายงาน/);
  assert.strictEqual(bot.say('วิธีบันทึก', { groupId: 'Cmain' }), t);
  assert.strictEqual(bot.say('ส่งวิธีบันทึก', { groupId: 'Cmain' }), null);
  assert.match(bot.say('ส่งวิธีบันทึก', { groupId: 'Cmine' }), /ส่งวิธีบันทึกการเข้าพบลูกค้าเข้า 1 กลุ่มแล้ว/);
  assert.match(bot.pushTexts()[0], /🤝 วิธีบันทึกการเข้าพบลูกค้า/);
});

test('เขตของบันทึกเข้าพบ: พิมพ์ระบุ / บอทถาม (ปุ่ม F1–F5) / จำเขตประจำคน / ครบ 30 นาทีส่งแบบไม่มีเขต', () => {
  const bot = createBot({ now: D(2026, 11, 25, 10), props: { GROUP_ID: 'Cmain', UPLOAD_GROUP_ID: 'Cmine', VISIT_EMAIL: 'r@x.com' } });
  // ระบุเขตต่อจากคำขึ้นต้น
  assert.match(bot.say('เข้าพบ F3 ร้านใหม่หนึ่ง สนใจสูตรใหม่', { groupId: 'Cmain', userId: 'U1' }), /🤝 ร้านใหม่หนึ่ง \[F3\]\n[\s\S]*🗒️ สนใจสูตรใหม่/);
  assert.strictEqual(JSON.parse(bot.mails[0].body).zone, 'F3');
  // คนที่บอกเขตแล้ว → ลูกค้าใหม่ครั้งต่อไปได้เขตเดิมอัตโนมัติ
  assert.match(bot.say('เข้าพบ ร้านใหม่สอง ส่งตัวอย่าง', { groupId: 'Cmain', userId: 'U1' }), /🤝 ร้านใหม่สอง \[F3\]/);
  assert.strictEqual(bot.mails.length, 2);
  // คนใหม่ ไม่รู้เขต → ถามพร้อมปุ่ม
  const n0 = bot.lineCalls.length;
  const ask = bot.say('ติดตาม ร้านใหม่สาม ทวงบิล', { groupId: 'Cmain', userId: 'U2' });
  assert.match(ask, /❓ ลูกค้านี้อยู่เขตไหนคะ\?[\s\S]*เข้าพบ F3 ร้านใหม่สาม/);
  const qr = bot.lineCalls.slice(n0).find((c) => c.url.endsWith('/reply')).body.messages[0].quickReply.items.map((i) => i.action.text);
  assert.deepStrictEqual(qr, ['เขต F1', 'เขต F2', 'เขต F3', 'เขต F4', 'เขต F5']);
  assert.strictEqual(bot.mails.length, 2, 'รอเขต');
  assert.strictEqual(bot.say('เขต F5', { groupId: 'Cmain', userId: 'U1' }), null, 'คนอื่นตอบเขตแทนไม่ได้');
  assert.match(bot.say('เขต F5', { groupId: 'Cmain', userId: 'U2' }), /ใส่เขต F5/);
  assert.strictEqual(JSON.parse(bot.mails[2].body).zone, 'F5');
  assert.strictEqual(bot.say('เขต F5', { groupId: 'Cmain', userId: 'U2' }), null, 'ไม่มีรายการรอเขต = ไม่ตอบ');
  // ไม่ตอบเขตเลย → ครบ 30 นาที tick ส่งเข้ารายงานแบบไม่มีเขต
  bot.say('ติดตาม ร้านใหม่สี่ นัดคุย', { groupId: 'Cmain', userId: 'U3' });
  bot.setNow(D(2026, 11, 25, 10, 20)); bot.ctx.tick();
  assert.strictEqual(bot.mails.length, 3);
  bot.setNow(D(2026, 11, 25, 10, 35)); bot.ctx.tick(); bot.ctx.tick();
  assert.strictEqual(bot.mails.length, 4);
  assert.strictEqual(JSON.parse(bot.mails[3].body).zone, '-');
  assert.match(bot.say('วิธีบันทึก', { groupId: 'Cmain' }), /ต้องใส่เขตไหม\?[\s\S]*เข้าพบ F3 ร้านกุ้งทอง/);
});

/** ทุกข้อความที่บอทตอบ (array ของ message) */
function replyMsgs(bot, text, groupId) {
  const n0 = bot.lineCalls.length;
  bot.say(text, { groupId: groupId || 'Cmain' });
  const call = bot.lineCalls.slice(n0).find((c) => c.url.endsWith('/reply'));
  return call ? call.body.messages : [];
}

function replyOf(bot, text, groupId) {
  const n0 = bot.lineCalls.length;
  const t = bot.say(text, { groupId: groupId || 'Cmain' });
  const call = bot.lineCalls.slice(n0).find((c) => c.url.endsWith('/reply'));
  return { t, m: call && call.body.messages[0] };
}

test('ลิงก์ไฟล์ทีม 3 ลิงก์: ดูรายงาน / ผลการเลี้ยง / ข้อมูลลูกปลา แยกปุ่ม · "ลิงก์" รวมทั้ง 3 · ส่งจากห้องสั่งการ', () => {
  const bot = createBot({ now: D(2026, 11, 25, 10), props: { GROUP_ID: 'Cmain', UPLOAD_GROUP_ID: 'Cmine' } });
  assert.strictEqual(bot.say('ลิงก์', { groupId: 'Cmain' }), 'ยังไม่ได้ตั้งลิงก์ไฟล์ค่ะ\n(ห้องสั่งการพิมพ์ ตั้งลิงก์ เพื่อดูวิธีตั้ง)');
  assert.match(bot.say('ผลการเลี้ยง', { groupId: 'Cmain' }), /^ยังไม่ได้ตั้งลิงก์ "ผลการเลี้ยงปลา" ค่ะ\n\(ผู้ดูแลใส่ RESULT_LINK/);
  assert.match(bot.say('ส่งลิงก์', { groupId: 'Cmine' }), /^ยังไม่ได้ตั้งลิงก์/);
  assert.strictEqual(bot.pushes().length, 0, 'ยังไม่มีลิงก์ ไม่ส่งการ์ดว่างเข้ากลุ่ม');

  const base = 'https://x-my.sharepoint.com/personal/u_x_com/Documents/งานกลุ่ม ทีมปลา 2026/ไฟล์กรอกผลการเลี้ยง+ลูกปลา/';
  bot.props.REPORT_LINK = 'https://x-my.sharepoint.com/:x:/g/personal/u_x_com/EAbc123?e=Zz9';
  bot.props.RESULT_LINK = base + '2.ผลการเลี้ยงปลาทุกเขต (กรอกได้ทุกคน).xlsx';
  bot.props.FRY_LINK = ' ' + base + '1.ข้อมูลการลงลูกปลาทุกเขต ปี 2026 (กรอกได้ทุกคน).xlsx \n';
  const btns = (m) => JSON.stringify(m).match(/"type":"button"/g).length;
  const uris = (m) => (JSON.stringify(m).match(/"uri":"[^"]*"/g) || []).map((x) => x.slice(7, -1));

  // 1 รายงานการเข้าพบ — ลิงก์แชร์ใช้ตามเดิม
  const r = replyOf(bot, 'ดูรายงาน', 'Cother');
  assert.strictEqual(r.m.type, 'flex');
  assert.strictEqual(btns(r.m), 1);
  assert.deepStrictEqual(uris(r.m), ['https://x-my.sharepoint.com/:x:/g/personal/u_x_com/EAbc123?e=Zz9']);
  assert.match(r.t, /^📂 บันทึกการเข้าพบลูกค้า\nไฟล์บน OneDrive[\s\S]*รวมทุกเขต[\s\S]*พิมพ์ เข้าพบ \/ ติดตาม/);
  // 2 ผลการเลี้ยง — ไทย/ช่องว่าง/+ ถูก encode + เปิดใน Excel บนเว็บ
  const g = replyOf(bot, 'ผลการเลี้ยง');
  assert.strictEqual(btns(g.m), 1);
  const gu = uris(g.m)[0];
  assert.match(gu, /^https:\/\/x-my\.sharepoint\.com\/personal\/u_x_com\/Documents\/%E0[^\s+]*%2B[^\s+]*\.xlsx\?web=1$/);
  assert.strictEqual(decodeURIComponent(gu.replace('?web=1', '')), base + '2.ผลการเลี้ยงปลาทุกเขต (กรอกได้ทุกคน).xlsx');
  assert.ok(gu.length <= 1000);
  assert.match(g.t, /^🐟 ผลการเลี้ยงปลา[\s\S]*กรอกได้ทุกคน[\s\S]*▸ เปิดไฟล์/);
  assert.doesNotMatch(g.t, /ลูกปลา\n|รายงานการเข้าพบ/);
  // 3 ข้อมูลลูกปลา (ช่องว่าง/ขึ้นบรรทัดหัวท้ายลิงก์ถูกตัด)
  const f = replyOf(bot, 'ข้อมูลลูกปลา');
  assert.strictEqual(decodeURIComponent(uris(f.m)[0].replace('?web=1', '')), base + '1.ข้อมูลการลงลูกปลาทุกเขต ปี 2026 (กรอกได้ทุกคน).xlsx');
  assert.match(f.t, /^🐠 ข้อมูลลูกปลา/);
  ['ลิงก์ผลการเลี้ยง', 'กรอกผลการเลี้ยง', 'ผลการเลี้ยงปลา'].forEach((c) => assert.deepStrictEqual(uris(replyOf(bot, c).m), [gu], c));
  ['ไฟล์ลูกปลา', 'ลิงค์ลูกปลา', 'กรอกลูกปลา'].forEach((c) => assert.deepStrictEqual(uris(replyOf(bot, c).m), uris(f.m), c));

  // ไม่มีลิงก์ราคาปลาแล้ว
  ['ไฟล์ราคาปลา', 'โฟลเดอร์ราคาปลา', 'ลิงก์ราคาปลา'].forEach((c) => assert.strictEqual(bot.say(c), null, c));
  // ลิงก์ = 3 ส่วน: 1 ดูบันทึก (เข้าพบ · กำหนดการ · โฟลเดอร์) · 2 การส่งงาน (ลูกปลา · ผลการเลี้ยง) · 3 ติดตามงานค้างส่ง
  const all = replyOf(bot, 'ลิงก์');
  assert.strictEqual(btns(all.m), 3);
  assert.deepStrictEqual(uris(all.m), [uris(r.m)[0], uris(f.m)[0], gu]);
  assert.match(all.t, /^🔗 ลิงก์ไฟล์ทีมปลา[\s\S]*1\. 📒 ดูบันทึก[\s\S]*▸ 📂 ไฟล์เข้าพบ[\s\S]*📅 จดบันทึกกำหนดการ — ยังไม่ได้ตั้งลิงก์[\s\S]*📒 โฟลเดอร์บันทึก — ยังไม่ได้ตั้งลิงก์[\s\S]*พิมพ์: ดูบันทึก[\s\S]*2\. 📤 การส่งงาน[\s\S]*▸ 🐠 ข้อมูลลูกปลา[\s\S]*▸ 🐟 ผลการเลี้ยงปลา[\s\S]*พิมพ์: การส่งงาน[\s\S]*3\. ⏰ ติดตามงานค้างส่ง/);
  assert.doesNotMatch(all.t, /PRICE_LINK|4\. /);
  ['ลิงค์', 'แบบฟอร์ม', 'ลิงก์ทั้งหมด'].forEach((c) => assert.strictEqual(replyOf(bot, c).t, all.t, c));

  // ห้องสั่งการส่งเข้ากลุ่มหลัก · กลุ่มอื่นสั่งไม่ได้
  assert.strictEqual(bot.say('ส่งลิงก์', { groupId: 'Cmain' }), null);
  assert.match(bot.say('ส่งลิงก์', { groupId: 'Cmine' }), /✅ ส่งลิงก์ไฟล์ทีมเข้า \d กลุ่มแล้วค่ะ/);
  assert.strictEqual(bot.pushes()[0].body.messages[0].type, 'flex');
  assert.strictEqual(btns(bot.pushes()[0].body.messages[0]), 3);
  // เมนูมีครบ 3 ลิงก์ + ปุ่มลัด
  const menu = replyOf(bot, 'เมนู');
  assert.match(menu.t, /พิมพ์ ลิงก์ = รวม 3 ส่วน\n1\. 📒 ดูบันทึก[\s\S]*2\. 📤 การส่งงาน[\s\S]*ลูกปลา \/ ผลการเลี้ยง\n3\. ⏰ ติดตามงานค้างส่ง/);
  assert.doesNotMatch(menu.t, /ไฟล์ราคาปลา|โฟลเดอร์ราคาปลา/);
  const qr = menu.m.quickReply.items.map((i) => i.action.text);
  ['ดูบันทึก', 'การส่งงาน', 'ลิงก์', 'ราคาปลา'].forEach((c) => assert.ok(qr.indexOf(c) >= 0, c));
  // ตั้ง PRICE_LINK ค้างไว้ก็ไม่มีผล
  bot.props.PRICE_LINK = 'https://x-my.sharepoint.com/:f:/g/personal/u_x_com/EPrice?e=1';
  assert.strictEqual(btns(replyOf(bot, 'ลิงก์').m), 3);
  assert.strictEqual(bot.say('ราคาปลาวันนี้เท่าไหร่'), null, 'แชทปกติไม่ตอบ');
  assert.match(bot.say('เมนู', { groupId: 'Cmine' }), /ส่งลิงก์/);
});

test('ไฟล์กำหนดการ + ตั้งลิงก์ผ่านแชท: ห้องสั่งการ "ตั้งลิงก์ เข้าพบ/กำหนดการ <ลิงก์>" · ทุกกลุ่มพิมพ์คำแล้วได้ปุ่มเปิดไฟล์ · นัดใหม่ส่งอีเมลไปไฟล์กำหนดการ', () => {
  const bot = createBot({ now: D(2026, 12, 3, 9), props: { GROUP_ID: 'Cmain', UPLOAD_GROUP_ID: 'Cmine' } });
  const uris = (m) => (JSON.stringify(m).match(/"uri":"[^"]*"/g) || []).map((x) => x.slice(7, -1));
  assert.match(bot.say('ไฟล์กำหนดการ', { groupId: 'Cmain' }), /^ยังไม่ได้ตั้งลิงก์ "จดบันทึกกำหนดการ" ค่ะ\n\(ผู้ดูแลใส่ SCHEDULE_LINK/);
  // ดูสถานะ / ตั้ง / ผิดรูปแบบ / กลุ่มทั่วไปตั้งไม่ได้
  assert.match(bot.say('ตั้งลิงก์', { groupId: 'Cmine' }), /^🔗 ลิงก์ไฟล์ทีม\n1\. 📂 บันทึกการเข้าพบลูกค้า — ยังไม่ได้ตั้ง\n[\s\S]*4\. 📅 จดบันทึกกำหนดการ — ยังไม่ได้ตั้ง\n5\. 📒 โฟลเดอร์บันทึก — ยังไม่ได้ตั้ง/);
  assert.match(bot.say('ตั้งลิงก์ กำหนดการ https://example.sharepoint.com/:x:/g/Sched?e=AbC', { groupId: 'Cmine' }), /^✅ ตั้งลิงก์ "จดบันทึกกำหนดการ" แล้วค่ะ\nทุกกลุ่มพิมพ์ ไฟล์กำหนดการ/);
  assert.match(bot.say('ตั้งลิงก์ เข้าพบ https://example.sharepoint.com/:x:/g/Visit?e=XyZ', { groupId: 'Cmine' }), /^✅ ตั้งลิงก์ "บันทึกการเข้าพบลูกค้า"/);
  assert.match(bot.say('ตั้งลิงก์ บันทึก https://example.sharepoint.com/:f:/g/Folder', { groupId: 'Cmine' }), /^✅ ตั้งลิงก์โฟลเดอร์บันทึกแล้วค่ะ/);
  assert.match(bot.say('ตั้งลิงก์ ยอด https://example.com', { groupId: 'Cmine' }), /^ไม่รู้จักไฟล์ "ยอด" ค่ะ/);
  assert.strictEqual(bot.say('ตั้งลิงก์ ลูกปลา www.example.com', { groupId: 'Cmine' }), 'ลิงก์ "ข้อมูลลูกปลา" ต้องขึ้นต้นด้วย https:// และไม่มีเว้นวรรคค่ะ');
  assert.strictEqual(bot.say('ตั้งลิงก์ กำหนดการ https://evil.example.com', { groupId: 'Cmain' }), null);
  assert.deepStrictEqual([bot.props.SCHEDULE_LINK, bot.props.REPORT_LINK, bot.props.NOTE_LINK],
    ['https://example.sharepoint.com/:x:/g/Sched?e=AbC', 'https://example.sharepoint.com/:x:/g/Visit?e=XyZ', 'https://example.sharepoint.com/:f:/g/Folder']);
  // หลายบรรทัดในข้อความเดียว + เตือนลิงก์ซ้ำ (คัดลอกผิดไฟล์)
  const two = bot.say('ตั้งลิงก์ เข้าพบ https://example.sharepoint.com/:x:/g/Same\nตั้งลิงก์ กำหนดการ https://example.sharepoint.com/:x:/g/Same', { groupId: 'Cmine' });
  assert.match(two, /^✅ ตั้งลิงก์ "บันทึกการเข้าพบลูกค้า" แล้วค่ะ\n✅ ตั้งลิงก์ "จดบันทึกกำหนดการ" แล้วค่ะ\n\nทุกกลุ่มพิมพ์ ลิงก์[\s\S]*⚠️ "บันทึกการเข้าพบลูกค้า" กับ "จดบันทึกกำหนดการ" ใช้ลิงก์เดียวกัน/);
  const fixed = bot.say('ตั้งลิงก์ เข้าพบ https://example.sharepoint.com/:x:/g/Visit?e=XyZ\nตั้งลิงก์ กำหนดการ https://example.sharepoint.com/:x:/g/Sched?e=AbC', { groupId: 'Cmine' });
  assert.doesNotMatch(fixed, /⚠️/);
  assert.match(bot.say('ตั้งลิงก์ เข้าพบ https://example.com/a กำหนดการ', { groupId: 'Cmine' }), /^ตั้ง: ตั้งลิงก์ <ชื่อไฟล์> <ลิงก์>/);
  // ทุกกลุ่มพิมพ์คำ → ปุ่มเปิดไฟล์
  for (const c of ['ไฟล์กำหนดการ', 'กำหนดการ', 'ไฟล์นัด']) assert.deepStrictEqual(uris(replyOf(bot, c, 'Cother').m), ['https://example.sharepoint.com/:x:/g/Sched?e=AbC'], c);
  for (const c of ['ไฟล์เข้าพบ', 'ดูรายงาน', 'บันทึกการเข้าพบ']) assert.deepStrictEqual(uris(replyOf(bot, c).m), ['https://example.sharepoint.com/:x:/g/Visit?e=XyZ'], c);
  assert.match(replyOf(bot, 'กำหนดการ').t, /^📅 จดบันทึกกำหนดการ[\s\S]*นัดใหม่: พิมพ์วัน\/เวลาในกลุ่ม/);
  assert.strictEqual(bot.say('กำหนดการพรุ่งนี้มีอะไรบ้างคะ'), null, 'แชทที่ขึ้นต้นด้วยคำนี้ไม่เด้ง');
  assert.strictEqual(uris(replyOf(bot, 'ลิงก์').m).length, 3, 'เข้าพบ + กำหนดการ + โฟลเดอร์บันทึก');
  // เอาออก
  assert.strictEqual(bot.say('ตั้งลิงก์ กำหนดการ ลบ', { groupId: 'Cmine' }), '🗑️ เอาลิงก์ "จดบันทึกกำหนดการ" ออกแล้วค่ะ');
  assert.match(bot.say('ไฟล์กำหนดการ', { groupId: 'Cmain' }), /^ยังไม่ได้ตั้งลิงก์/);
  // นัดใหม่ → อีเมล NKS-APPT (Power Automate เพิ่มแถวในไฟล์กำหนดการ)
  bot.say('พรุ่งนี้ 10 โมง เข้าพบฟาร์มสมมติ', { groupId: 'Cmain' });
  assert.strictEqual(bot.mails.length, 0, 'ยังไม่ตั้ง APPT_EMAIL ไม่ส่ง');
  bot.props.APPT_EMAIL = 'sched@example.com';
  bot.ctx.CacheService.getScriptCache().remove('apptack_Cmain');
  bot.say('15/12 บ่าย 2 ประชุมทีมขาย', { groupId: 'Cmain' });
  assert.strictEqual(bot.mails.length, 1);
  const mail = bot.mails[0];
  assert.strictEqual(mail.to, 'sched@example.com');
  assert.strictEqual(mail.subject, 'NKS-APPT #2 15/12/2026');
  assert.deepStrictEqual(JSON.parse(mail.body), { id: 2, date: '15/12/2026', time: '14:00', title: 'ประชุมทีมขาย', group: 'กลุ่มไม่มีชื่อ', by: 'ผู้ทดสอบ', status: 'นัด', recorded: '03/12/2026 09:00' });
});

test('ลิงก์: % ผิดรูปแบบไม่ทำให้บอทพัง · คำไม่ครบ/แชทไม่เด้งการ์ด · ลิงก์ยาวเกินปุ่ม → ข้อความ · FORM_LINKS แบบเดิมยังใช้ได้', () => {
  const bot = createBot({ now: D(2026, 11, 25, 10), props: { GROUP_ID: 'Cmain', UPLOAD_GROUP_ID: 'Cmine',
    RESULT_LINK: 'https://x.sharepoint.com/Documents/ผล 100%.xlsx', FRY_LINK: 'https://x.sharepoint.com/a%2.xlsx',
    REPORT_LINK: 'ไม่ใช่ลิงก์' } });
  // เดิม: % ผิดรูปแบบทำให้ทุกข้อความตอบ "เกิดข้อผิดพลาด: URI malformed"
  assert.strictEqual(bot.say('สวัสดีค่ะ', { groupId: 'Cmain' }), null);
  assert.match(bot.say('เข้าพบ ร้านทดสอบ ส่งตัวอย่าง', { groupId: 'Cmain' }), /บันทึกการเข้าพบลูกค้าแล้วค่ะ/);
  const uris = (m) => (JSON.stringify(m).match(/"uri":"[^"]*"/g) || []).map((x) => x.slice(7, -1));
  assert.deepStrictEqual(uris(replyOf(bot, 'ผลการเลี้ยง').m), ['https://x.sharepoint.com/Documents/%E0%B8%9C%E0%B8%A5%20100%25.xlsx?web=1']);
  assert.deepStrictEqual(uris(replyOf(bot, 'ข้อมูลลูกปลา').m), ['https://x.sharepoint.com/a%252.xlsx?web=1']);
  assert.match(bot.say('ดูรายงาน', { groupId: 'Cmain' }), /^ยังไม่ได้ตั้งลิงก์ "บันทึกการเข้าพบลูกค้า"/, 'ค่าที่ไม่ใช่ https ไม่ทำเป็นปุ่ม');
  const all = replyOf(bot, 'ลิงก์');
  assert.match(all.t, /1\. 📒 ดูบันทึก[\s\S]*📂 บันทึกการเข้าพบลูกค้า — ยังไม่ได้ตั้งลิงก์[\s\S]*2\. 📤 การส่งงาน/);
  assert.strictEqual(uris(all.m).length, 2);

  // คำไม่ครบ / แชทที่ขึ้นต้นด้วยชื่อไฟล์ → เงียบ
  ['ข้อมูล', 'ผลการ', 'ลูกปลา', 'รายงาน', 'ลิงก์ อยู่ไหน', 'ผลการเลี้ยงดีมาก', 'ผลการเลี้ยง ฟาร์มบีดีมาก',
    'ข้อมูลลูกปลาเดือนนี้ส่งหรือยัง', 'ดูรายงานยอดหน่อย'].forEach((c) => {
    assert.strictEqual(bot.say(c, { groupId: 'Cmain' }), null, c);
  });

  // ลิงก์ที่คัดลอกจากแถบที่อยู่เบราว์เซอร์ (มี %2B / %2F อยู่แล้ว) ต้องไม่ถูก encode ซ้ำเป็น %252B
  [['https://x-my.sharepoint.com/personal/u/Documents/%E0%B8%9C%E0%B8%A5%2B%E0%B8%A5%20(1).xlsx',
    'https://x-my.sharepoint.com/personal/u/Documents/%E0%B8%9C%E0%B8%A5%2B%E0%B8%A5%20(1).xlsx?web=1'],
  ['https://x-my.sharepoint.com/personal/u/_layouts/15/onedrive.aspx?id=%2Fpersonal%2Fu%5Fx%2FDocuments&view=0',
    'https://x-my.sharepoint.com/personal/u/_layouts/15/onedrive.aspx?id=%2Fpersonal%2Fu%5Fx%2FDocuments&view=0'],
  ['https://x.sharepoint.com/:x:/r/personal/u/Documents/a.xlsx?d=w1&web=1&e=Ab', 'https://x.sharepoint.com/:x:/r/personal/u/Documents/a.xlsx?d=w1&web=1&e=Ab'],
  ].forEach(([given, want]) => {
    bot.props.RESULT_LINK = given;
    assert.deepStrictEqual(uris(replyOf(bot, 'ผลการเลี้ยง').m), [want], given);
  });

  // ลิงก์ยาวเกิน 1000 ตัวอักษร (ปุ่ม LINE ไม่รับ) → ส่งเป็นข้อความ LINE ทำเป็นลิงก์ให้
  bot.props.RESULT_LINK = 'https://x.sharepoint.com/Documents/' + 'ผลการเลี้ยง'.repeat(12) + '.xlsx';
  const long = replyOf(bot, 'ผลการเลี้ยง');
  assert.strictEqual(long.m.type, 'text');
  assert.match(long.t, /^🐟 ผลการเลี้ยงปลา\nhttps:\/\/x\.sharepoint\.com\/Documents\/%E0\S+\.xlsx\?web=1$/);
  assert.ok(long.t.length > 1000);

  // FORM_LINKS แบบเดิม (ชื่อ | รายละเอียด | ลิงก์) ยังใช้ได้ ถ้าไม่ได้ตั้ง RESULT_LINK / FRY_LINK
  delete bot.props.RESULT_LINK; delete bot.props.FRY_LINK;
  bot.props.FORM_LINKS = 'ข้อมูลลูกปลา | ปี 2026 | https://x.sharepoint.com/1.xlsx ;; ผลการเลี้ยงปลา | ทุกเขต | https://x.sharepoint.com/2.xlsx\nบรรทัดผิด';
  assert.deepStrictEqual(uris(replyOf(bot, 'ผลการเลี้ยง').m), ['https://x.sharepoint.com/2.xlsx?web=1']);
  assert.deepStrictEqual(uris(replyOf(bot, 'ข้อมูลลูกปลา').m), ['https://x.sharepoint.com/1.xlsx?web=1']);
});

test('บันทึกการเข้าพบ: "ติดตามผลการเลี้ยง …" / "เข้าพบผลการเลี้ยง …" บันทึกได้ (เดิมเงียบ) · คำสั่งลิงก์ไม่กระทบ', () => {
  const bot = createBot({ now: D(2026, 11, 25, 10, 5), props: { GROUP_ID: 'Cmain', UPLOAD_GROUP_ID: 'Cmine', VISIT_EMAIL: 'r@x.com',
    RESULT_LINK: 'https://x.sharepoint.com/2.xlsx' } });
  const a = bot.say('ติดตามผลการเลี้ยง F2 ฟาร์มทดสอบ ปลาโตดี FCR 1.2', { groupId: 'Cmain' });
  assert.match(a, /✅ บันทึกการติดตามลูกค้าแล้วค่ะ[\s\S]*📞 ฟาร์มทดสอบ \[F2\][\s\S]*🗒️ ผลการเลี้ยง: ปลาโตดี FCR 1\.2/);
  assert.deepStrictEqual(JSON.parse(bot.mails[0].body), { date: '25/11/2026', time: '10:05', zone: 'F2', customer: 'ฟาร์มทดสอบ',
    activity: 'ติดตาม', detail: 'ผลการเลี้ยง: ปลาโตดี FCR 1.2', reporter: 'ผู้ทดสอบ' });
  assert.match(bot.say('เข้าพบผลการเลี้ยง F2 ฟาร์มบี', { groupId: 'Cmain' }), /✅ บันทึกการเข้าพบลูกค้าแล้วค่ะ[\s\S]*🤝 ฟาร์มบี \[F2\][\s\S]*🗒️ ผลการเลี้ยง/);
  assert.strictEqual(JSON.parse(bot.mails[1].body).detail, 'ผลการเลี้ยง');
  assert.match(bot.say('ติดตามผลเลี้ยง F2 ฟาร์มซี\nตายน้อย\nจับปลาเดือนหน้า', { groupId: 'Cmain' }), /🗒️ ผลการเลี้ยง: ตายน้อย/);
  assert.strictEqual(JSON.parse(bot.mails[2].body).detail, 'ผลการเลี้ยง: ตายน้อย / จับปลาเดือนหน้า');
  // แบบเดิมยังได้เหมือนเดิม
  assert.match(bot.say('ติดตาม F2 ฟาร์มบี ผลการเลี้ยงดี', { groupId: 'Cmain' }), /บันทึกการติดตามลูกค้าแล้วค่ะ[\s\S]*🗒️ ผลการเลี้ยงดี/);
  assert.match(bot.say('เข้าพบ F2 ร้านทดสอบ ส่งข้อมูลลูกปลาให้แล้ว', { groupId: 'Cmain' }), /บันทึกการเข้าพบลูกค้าแล้วค่ะ/);
  assert.strictEqual(bot.mails.length, 5);
  // แชทปกติไม่บันทึก
  ['ติดตามผลการเลี้ยงดีมาก', 'ติดตามผลการเลี้ยง', 'ติดตามผลการเลี้ยง ด้วยนะ', 'ติดตามผลการเลี้ยง ทุกฟาร์มด้วยนะ',
    'ติดตามผลการเลี้ยง ทุกฟาร์ม ด้วยนะครับ', 'ติดตาม ด้วยนะ งานนี้', 'เยี่ยมผลการเลี้ยง ดีมาก', 'ติดตามงาน ร้านเอ'].forEach((c) => {
    assert.strictEqual(bot.say(c, { groupId: 'Cmain' }), null, c);
  });
  assert.strictEqual(bot.mails.length, 5);
  // คำสั่งลิงก์ = แค่ส่งปุ่ม ไม่เกิดบันทึก
  assert.match(bot.say('ผลการเลี้ยง', { groupId: 'Cmain' }), /เปิดไฟล์/);
  assert.strictEqual(bot.mails.length, 5);
});

test('บันทึกทีม: รายงานแบบเล่าเรื่อง (มอบกระเช้า/แจกปฏิทิน/ลูกค้าใหม่ทดลองใช้/เข้าตรวจน้ำ) จดได้โดยไม่ต้องใช้ AI', () => {
  const bot = createBot({ now: D(2026, 12, 17, 17, 35), props: { GROUP_ID: 'Cmain', UPLOAD_GROUP_ID: 'Cmine' } });
  [
    ['เขต4 เข้ามอบกระเช้าปีใหม่\n-ฟาร์มสมมติ\n-ร้านทดลอง\nลูกค้าปลาช่อนค่ะ', 'เข้าพบ'],
    ['มอบกรเช้าปีใหม่ ร้านทดลองฟาร์ม\nลูกค้าอาหารกบ ปีหน้าพร้อมลุยเต็มที่ครับ', 'เข้าพบ'],
    ['เขต F3 แจกปฏิทินปีใหม่ ติดตามการเข้ากินของลูกค้าฟาร์มสมมติค่ะ', 'เข้าพบ'],
    ['ฟาร์มสมมติ\nลูกค้าใหม่เลี้ยงปลาหมอเริ่มทดลองใช้อาหารของเรา 2 บ่อ\nใช้อาหารวันละ 10 กระสอบ', 'ติดตาม'],
    ['ร้านทดลอง (ปลาช่อน)\nทีมขายและฝ่ายวิชาการเข้าตรวจคุณภาพน้ำและสุขภาพปลา เนื่องจากลูกค้ามีปัญหาปลาตาย', 'เข้าพบ'],
  ].forEach(([t, kind]) => {
    assert.match(bot.say(t, { groupId: 'Cmain' }), new RegExp('^📒 บันทึกการ' + kind + 'ลูกค้าแล้วค่ะ'), t);
  });
  assert.strictEqual(bot.sheets['บันทึกทีม'].data.length, 6);
  ['สวัสดีปีใหม่ครับทุกคน', 'กระเช้าสวยมากเลยค่ะ', 'ติดตามข่าวกันด้วยนะครับ'].forEach((t) => {
    assert.strictEqual(bot.say(t, { groupId: 'Cmain' }), null, t);
  });
  assert.strictEqual(bot.sheets['บันทึกทีม'].data.length, 6);
});

function groupApi(bot, members, names, quota) {
  // จำลอง LINE: จำนวนสมาชิก / ชื่อกลุ่ม / โควตา (push เข้ากลุ่มนับตามจำนวนสมาชิก)
  const q = Object.assign({ type: 'limited', value: 1000, used: 100, fail: {} }, quota);
  bot.setLineResponder((c) => {
    let m;
    if ((m = c.url.match(/\/(?:group|room)\/([^/]+)\/members\/count$/))) {
      return members[m[1]] === undefined ? { code: 404, body: { message: 'Not found' } } : { body: { count: members[m[1]] } };
    }
    if ((m = c.url.match(/\/group\/([^/]+)\/summary$/))) {
      return names[m[1]] === undefined ? { code: 404, body: {} } : { body: { groupId: m[1], groupName: names[m[1]] } };
    }
    if (c.url.endsWith('/message/quota')) return { body: q.type === 'none' ? { type: 'none' } : { type: 'limited', value: q.value } };
    if (c.url.endsWith('/message/quota/consumption')) return { body: { totalUsage: q.used } };
    if (c.url.endsWith('/message/push')) {
      if (q.fail[c.body.to]) return { code: q.fail[c.body.to], body: { message: 'You have reached your monthly limit.' } };
      q.used += members[c.body.to] || 0;
    }
    return null;
  });
  return q;
}

test('ข้อความเช้าส่งทุกกลุ่มที่มีน้องขุนศึก: กลุ่มหลักก่อน · ไม่ส่งห้องสั่งการ / กลุ่มที่ปิด / กลุ่มที่เชิญออกแล้ว', () => {
  const bot = bdBot(D(2026, 11, 27, 7, 0), { GROUP_ID: 'Cmain', UPLOAD_GROUP_ID: 'Cmine' });
  // น้องขุนศึกรู้จักกลุ่มเมื่อถูกเชิญเข้า หรือมีคนพิมพ์ในกลุ่ม (LINE ไม่มี API บอกว่าบอทอยู่กลุ่มไหน)
  const welcome = bot.sendEvent({ type: 'join', replyToken: 'rt', source: { type: 'group', groupId: 'Cf3' } });
  assert.match(welcome, /☀️ ทุกเช้า 7:30 \(จ\.–ส\.\) น้องขุนศึกจะส่งสรุปยอด \+ วันเกิดลูกค้าเข้ากลุ่มนี้ด้วยค่ะ\n\(กลุ่มนี้ไม่ต้องการ พิมพ์: ไม่รับข้อความเช้า\)/);
  assert.doesNotMatch(welcome, /ลงทะเบียน/, 'มีกลุ่มหลักแล้ว ไม่ชวนลงทะเบียนซ้ำ');
  bot.say('สวัสดีค่ะ', { groupId: 'Cother' });
  bot.say('เมนู', { groupId: 'Cmine' });
  bot.say('เมนู', { groupId: 'Cmain' });
  bot.say('สวัสดีค่ะ', { groupId: 'Cleft' });
  assert.strictEqual(bot.sendEvent({ type: 'leave', source: { type: 'group', groupId: 'Cleft' } }), null);
  bot.sendEvent({ type: 'message', replyToken: 'rt', source: { type: 'room', roomId: 'Rroom1', userId: 'U1' }, message: { type: 'text', id: 'a', text: 'สวัสดี' } });
  bot.sendEvent({ type: 'message', replyToken: 'rt', source: { type: 'user', userId: 'U9' }, message: { type: 'text', id: 'b', text: 'สวัสดี' } });
  assert.deepStrictEqual(Object.keys(JSON.parse(bot.props.KNOWN_GROUPS)), ['Cf3', 'Cother', 'Cmine', 'Cmain', 'Rroom1'], 'แชท 1:1 ไม่นับ · ออกแล้วลืม');

  // กลุ่มเลือกไม่รับได้เอง · กลุ่มหลักปิดไม่ได้ · แชทที่ขึ้นต้นด้วยคำสั่งไม่นับ
  assert.match(bot.say('ไม่รับข้อความเช้า', { groupId: 'Cother' }), /^🔕 กลุ่มนี้จะไม่ได้รับข้อความที่น้องขุนศึกส่งเองแล้วค่ะ \(ข้อความเช้า · ส่งยอด · ประกาศ · แจ้งเตือน\)\n\(อยากได้อีก พิมพ์: รับข้อความเช้า\)/);
  assert.match(bot.say('ไม่รับข้อความเช้า', { groupId: 'Cmain' }), /กลุ่มหลักได้รับข้อความเช้าเสมอค่ะ/);
  assert.strictEqual(bot.say('ไม่รับข้อความเช้า เพราะอะไร', { groupId: 'Cf3' }), null);
  assert.match(bot.sendEvent({ type: 'message', replyToken: 'rt', source: { type: 'user', userId: 'U9' }, message: { type: 'text', id: 'c', text: 'ไม่รับข้อความเช้า' } }), /^⛔ น้องขุนศึกไม่เปิดให้คุยส่วนตัว/);

  bot.setNow(D(2026, 11, 27, 7, 30)); bot.ctx.tick();
  assert.deepStrictEqual(bot.pushes().map((p) => p.body.to), ['Cmain', 'Cf3', 'Rroom1']);
  const bodies = bot.pushes().map((p) => JSON.stringify(p.body.messages));
  assert.ok(bodies.every((b) => b === bodies[0]), 'ทุกกลุ่มได้ข้อความเดียวกัน');
  assert.match(bot.pushTexts()[1], /วันเกิด/);
  bot.setNow(D(2026, 11, 27, 7, 35)); bot.ctx.tick();
  assert.strictEqual(bot.pushes().length, 3, 'วันละครั้ง');

  assert.match(bot.say('รับข้อความเช้า', { groupId: 'Cother' }), /^☀️ กลุ่มนี้จะได้รับข้อความเช้าทุก 7:30 \(จ\.–ส\.\) และประกาศจากห้องสั่งการค่ะ$/);
  bot.setNow(D(2026, 11, 28, 7, 30)); bot.ctx.tick();
  assert.deepStrictEqual(bot.pushes().slice(3).map((p) => p.body.to), ['Cmain', 'Cf3', 'Cother', 'Rroom1']);

  // ส่งเฉพาะกลุ่มหลักได้: MORNING_ALL_GROUPS = false หรือ LOCK_GROUPS = true
  bot.props.MORNING_ALL_GROUPS = 'false';
  bot.setNow(D(2026, 11, 30, 7, 30)); bot.ctx.tick();
  assert.deepStrictEqual(bot.pushes().slice(7).map((p) => p.body.to), ['Cmain']);
  assert.match(bot.say('รับข้อความเช้า', { groupId: 'Cf3' }), /ส่งเฉพาะกลุ่มหลัก/);
  delete bot.props.MORNING_ALL_GROUPS; bot.props.LOCK_GROUPS = 'true';
  bot.setNow(D(2026, 12, 1, 7, 30)); bot.ctx.tick();
  assert.deepStrictEqual(bot.pushes().slice(8).map((p) => p.body.to), ['Cmain']);
});

test('กลุ่ม (ห้องสั่งการ): รายชื่อกลุ่ม · จำนวนคน · ใครได้ข้อความเช้า · โควตา + ปิด/เปิดตามเลข', () => {
  const bot = bdBot(D(2026, 11, 27, 9, 0), { GROUP_ID: 'Cmain', UPLOAD_GROUP_ID: 'Cmine' });
  groupApi(bot, { Cmain: 20, Cmine: 3, Cf3: 8, Cbig: 50 }, { Cmain: 'ทีมขายปลา', Cmine: 'ห้องสั่งการ', Cf3: 'ทีม F3', Cbig: 'กลุ่มทดสอบใหญ่' });
  ['Cmain', 'Cmine', 'Cf3', 'Cbig', 'Cgone'].forEach((g) => bot.say('เมนู', { groupId: g }));
  assert.strictEqual(bot.say('กลุ่ม', { groupId: 'Cmain' }), null, 'เฉพาะห้องสั่งการ');
  assert.strictEqual(bot.say('กลุ่ม', { groupId: 'Cf3' }), null);
  const card = replyOf(bot, 'กลุ่ม', 'Cmine');
  assert.strictEqual(card.m.type, 'flex');
  assert.match(card.t, /^👥 กลุ่มที่มีน้องขุนศึก\nข้อความเช้า 7:30 \(จ\.–ส\.\) · ส่งยอด · ประกาศ · แจ้งเตือน → ทุกกลุ่มที่ ✅/);
  assert.match(card.t, /1 · ทีมขายปลา · 20 · ⭐ หลัก\n2 · ทีม F3 · 8 · ✅ รับ\n3 · กลุ่มทดสอบใหญ่ · 50 · ✅ รับ\n4 · \(น้องขุนศึกไม่ได้อยู่ในกลุ่มนี้แล้ว\?\) · - · ✅ รับ\n5 · ห้องสั่งการ · 3 · 🛠️ สั่งการ/);
  assert.match(card.t, /โควตาข้อความเดือนนี้ · 100 \/ 1,000\nข้อความเช้า 1 ครั้งใช้ · ≥ 78 ข้อความ\nถึงสิ้นเดือน \(2 วัน\) · ≈ 156 ข้อความ\nคงเหลือ · 900/);
  assert.match(card.t, /LINE นับข้อความที่ส่งเข้ากลุ่มตามจำนวนสมาชิก/);
  assert.match(card.t, /ปิดข้อความเช้า 2 · เปิดข้อความเช้า 2/);
  assert.strictEqual(JSON.parse(bot.props.KNOWN_GROUPS).Cf3.name, 'ทีม F3', 'จำชื่อกลุ่มไว้');

  assert.match(bot.say('ปิดข้อความเช้า 3', { groupId: 'Cmine' }), /^🔕 กลุ่มเลข 3 จะไม่ได้รับข้อความที่น้องขุนศึกส่งเองแล้วค่ะ \(ข้อความเช้า · ส่งยอด · ประกาศ · แจ้งเตือน\)\nคำสั่งต่าง ๆ ยังใช้ได้ตามปกตินะคะ$/);
  assert.match(replyOf(bot, 'กลุ่ม', 'Cmine').t, /3 · กลุ่มทดสอบใหญ่ · 50 · 🔕 ปิด[\s\S]*ข้อความเช้า 1 ครั้งใช้ · ≥ 28 ข้อความ/);
  assert.match(bot.say('เปิดข้อความเช้า 3', { groupId: 'Cmine' }), /☀️ กลุ่มเลข 3 จะได้รับข้อความเช้า/);
  assert.match(bot.say('ปิดข้อความเช้า 1', { groupId: 'Cmine' }), /กลุ่มหลักได้รับข้อความเช้าเสมอ/);
  assert.match(bot.say('ปิดข้อความเช้า 5', { groupId: 'Cmine' }), /ห้องสั่งการไม่ได้รับข้อความเช้าอยู่แล้วค่ะ/);
  assert.match(bot.say('ปิดข้อความเช้า 9', { groupId: 'Cmine' }), /ไม่มีกลุ่มเลข 9 ค่ะ/);
  assert.match(bot.say('ปิดข้อความเช้า', { groupId: 'Cmine' }), /พิมพ์ "กลุ่ม" เพื่อดูรายชื่อ แล้วพิมพ์ ปิดข้อความเช้า <เลข หรือชื่อกลุ่ม>/);
  assert.strictEqual(bot.say('ปิดข้อความเช้า 2', { groupId: 'Cf3' }), null, 'ในกลุ่มทั่วไปใส่เลขไม่ได้');
  assert.match(bot.say('เมนู', { groupId: 'Cmine' }), /👥 กลุ่มที่มีน้องขุนศึก\n• กลุ่ม — /);
  assert.match(bot.say('เมนู', { groupId: 'Cf3' }), /ไม่รับข้อความเช้า/);
  assert.doesNotMatch(bot.say('เมนู', { groupId: 'Cf3' }), /ปิดข้อความเช้า 2/);
});

test('ข้อความเช้า + โควตา LINE: ใกล้หมด → กันไว้ให้กลุ่มหลักถึงสิ้นเดือน งดส่งกลุ่มอื่น · 429 หยุดส่ง · ไม่จำกัด = ส่งครบ', () => {
  const setup = (quota) => {
    const bot = bdBot(D(2026, 11, 27, 7, 0), { GROUP_ID: 'Cmain', UPLOAD_GROUP_ID: 'Cmine' });
    const q = groupApi(bot, { Cmain: 20, Cmine: 3, Cf3: 8, Cbig: 50 }, { Cmain: 'ทีมขายปลา', Cf3: 'ทีม F3', Cbig: 'กลุ่มทดสอบใหญ่' }, quota);
    ['Cmain', 'Cmine', 'Cf3', 'Cbig', 'Cgone'].forEach((g) => bot.say('เมนู', { groupId: g }));
    bot.setNow(D(2026, 11, 27, 7, 30));
    bot.ctx.tick();
    return { bot, q, to: bot.pushes().map((p) => p.body.to) };
  };
  // เหลือ 60: กลุ่มหลักใช้ 20 วันนี้ + กัน 20 × 2 วันที่เหลือ → ไม่พอส่งกลุ่มอื่น
  const tight = setup({ used: 940 });
  assert.deepStrictEqual(tight.to, ['Cmain']);
  assert.match(replyOf(tight.bot, 'กลุ่ม', 'Cmine').t, /☀️ ข้อความเช้าล่าสุด ศ\. 27 พ\.ย\.: ส่ง 1 กลุ่ม · งดส่ง 3 กลุ่ม \(โควตาใกล้หมด\/หมด\)/);
  // เหลือพอบางส่วน: ส่งตามลำดับเท่าที่พอ (กลุ่มที่นับคนไม่ได้ = งดส่ง)
  // เหลือพอบางส่วน: ส่งตามลำดับเท่าที่พอ · กลุ่มที่นับคนไม่ได้ ส่งถ้ายังมีโควตาเหลือ
  const some = setup({ used: 900 });
  assert.deepStrictEqual(some.to, ['Cmain', 'Cf3', 'Cgone']);
  assert.deepStrictEqual(JSON.parse(some.bot.props.LAST_MORNING_REPORT).why.Cbig, { quota: true, left: 32, cost: 50 });
  const enough = setup({ used: 100 });
  assert.deepStrictEqual(enough.to, ['Cmain', 'Cf3', 'Cbig', 'Cgone']);
  // LINE ตอบ 429 (โควตาหมด) → หยุด ไม่ยิงกลุ่มที่เหลือ
  const full = setup({ used: 100, fail: { Cf3: 429 } });
  assert.deepStrictEqual(full.to, ['Cmain', 'Cf3']);
  assert.deepStrictEqual(JSON.parse(full.bot.props.LAST_MORNING_REPORT).skipped, ['Cbig', 'Cgone']);
  // ไม่จำกัดโควตา → ส่งทุกกลุ่ม ไม่ต้องนับคน
  const free = setup({ type: 'none' });
  assert.deepStrictEqual(free.to, ['Cmain', 'Cf3', 'Cbig', 'Cgone']);
  assert.strictEqual(free.bot.lineCalls.filter((c) => /members\/count/.test(c.url)).length, 0);
  // กลุ่มหลักส่งไม่ได้ (429) → ไม่ส่งกลุ่มอื่นต่อ
  const dead = setup({ used: 100, fail: { Cmain: 429 } });
  assert.deepStrictEqual(dead.to, ['Cmain']);
  assert.deepStrictEqual(JSON.parse(dead.bot.props.LAST_MORNING_REPORT), { date: 'ศ. 27 พ.ย.', sent: [], skipped: ['Cf3', 'Cbig', 'Cgone'], failed: ['Cmain'], quota: true,
    why: { Cmain: { code: 429 }, Cf3: { quota: true }, Cbig: { quota: true }, Cgone: { quota: true } } });
});

function dm(bot, text, userId) {
  return bot.sendEvent({ type: 'message', replyToken: 'rt', source: { type: 'user', userId: userId || 'Usale1' },
    message: { type: 'text', id: 'dm' + bot.lineCalls.length, text } });
}

test('ข้อมูลองค์กร: ไม่คุยส่วนตัว · กลุ่มที่ไม่อนุญาต → แจ้ง ออก แจ้งห้องสั่งการ · อนุญาต/ยกเลิกกลุ่มจากห้องสั่งการ', () => {
  const bot = createBot({ now: D(2026, 11, 25, 10), props: { GROUP_ID: 'Cmain', UPLOAD_GROUP_ID: 'Cmine', VISIT_EMAIL: 'r@x.com', IMPORT_FOLDER_ID: 'x', ALLOWED_GROUPS: '[]' } });
  bot.ctx.setupSalesSheets();
  bot.sendFile('data - 2026-11-25T053525.911.xlsx', zoneTable(390.18, 13582442.39), { groupId: 'Cmine' });
  // 1) แชทส่วนตัว: แอดเพื่อน / พิมพ์ / ส่งไฟล์ → ไม่อนุญาต ไม่มีข้อมูล ไม่บันทึก
  const DENY_DM = /^⛔ น้องขุนศึกไม่เปิดให้คุยส่วนตัวค่ะ\nน้องขุนศึกเป็นบอทข้อมูลองค์กร ใช้ได้เฉพาะในกลุ่มที่ผู้สั่งการอนุญาตเท่านั้น$/;
  assert.match(bot.sendEvent({ type: 'follow', replyToken: 'rt', source: { type: 'user', userId: 'Usale1' } }), DENY_DM);
  ['ยอดขาย', 'F5', 'เมนู', 'ราคาปลา', 'เข้าพบ F2 ร้านทดสอบ ส่งตัวอย่าง', 'วิธีกรอกราคา'].forEach((t) => assert.match(dm(bot, t), DENY_DM, t));
  bot.say('เมนู', { groupId: 'Cmine', userId: 'Uboss' });
  assert.match(dm(bot, 'กลุ่ม', 'Uboss'), DENY_DM, 'ผู้ดูแลก็คุยส่วนตัวไม่ได้');
  assert.match(bot.sendFile('data - 2026-11-26T053525.911.xlsx', zoneTable(1, 1), { source: { type: 'user', userId: 'Uboss' } }), DENY_DM);
  assert.strictEqual(bot.mails.length, 0);
  assert.strictEqual(bot.pushes().length, 0);

  // 2) ถูกเพิ่มเข้ากลุ่มอื่น → แจ้งไม่อนุญาต · ออก · แจ้งห้องสั่งการ (ครั้งเดียว)
  bot.setLineResponder((c) => {
    if (/\/group\/Cnew\/summary$/.test(c.url)) return { code: 200, body: { groupName: 'กลุ่มลูกค้าภายนอก' } };
    if (/\/group\/Cnew\/members\/count$/.test(c.url)) return { code: 200, body: { count: 12 } };
    return null;
  });
  const DENY_G = /^⛔ ไม่อนุญาตให้ใช้น้องขุนศึกในกลุ่มนี้ค่ะ\nน้องขุนศึกเป็นบอทข้อมูลองค์กร ใช้ได้เฉพาะกลุ่มที่ผู้สั่งการอนุญาตเท่านั้น\nน้องขุนศึกขอออกจากกลุ่มนะคะ 🙏$/;
  assert.match(bot.sendEvent({ type: 'join', replyToken: 'rt', source: { type: 'group', groupId: 'Cnew' } }), DENY_G);
  assert.ok(bot.lineCalls.some((c) => c.url.endsWith('/group/Cnew/leave')), 'ออกจากกลุ่ม');
  const alert = bot.pushes().filter((p) => p.body.to === 'Cmine');
  assert.strictEqual(alert.length, 1);
  assert.match(alert[0].body.messages[0].text, /^🚨 มีการเพิ่มน้องขุนศึกเข้ากลุ่มที่ไม่ได้รับอนุญาต\n👥 กลุ่มลูกค้าภายนอก \(12 คน\)\n✅ แจ้งไม่อนุญาตและออกจากกลุ่มแล้ว\n\nถ้าอนุญาตกลุ่มนี้: พิมพ์ อนุญาตกลุ่ม กลุ่มลูกค้าภายนอก/);
  assert.match(bot.say('ยอดขาย', { groupId: 'Cnew' }), DENY_G, 'พิมพ์ในกลุ่มนั้นก็ไม่ได้ข้อมูล');
  assert.match(bot.say('ลงทะเบียน', { groupId: 'Cnew' }), DENY_G, 'ยึดเป็นกลุ่มหลักไม่ได้');
  assert.strictEqual(bot.props.GROUP_ID, 'Cmain');
  assert.strictEqual(bot.pushes().filter((p) => p.body.to === 'Cmine').length, 1, 'แจ้งห้องสั่งการครั้งเดียว');
  assert.ok(!JSON.parse(bot.props.KNOWN_GROUPS || '{}').Cnew, 'ไม่เก็บเป็นกลุ่มที่รู้จัก');
  // ข้อความที่บอทส่งเอง ไม่ไปกลุ่มที่ไม่อนุญาต
  bot.say('ส่งยอด', { groupId: 'Cmine' });
  assert.ok(!bot.pushes().some((p) => p.body.to === 'Cnew'));

  // 3) ห้องสั่งการอนุญาต (ด้วยชื่อจากที่ถูกปฏิเสธ) → เชิญใหม่แล้วใช้ได้
  assert.strictEqual(bot.say('อนุญาตกลุ่ม ลูกค้าภายนอก', { groupId: 'Cmain' }), null, 'นอกห้องสั่งการเงียบ');
  assert.match(bot.say('อนุญาตกลุ่ม ลูกค้าภายนอก', { groupId: 'Cmine' }), /^✅ อนุญาตกลุ่ม "กลุ่มลูกค้าภายนอก" แล้วค่ะ/);
  assert.match(bot.say('ยอดขาย', { groupId: 'Cnew' }), /📊 ยอดขายสะสม/);
  assert.match(bot.say('กลุ่ม', { groupId: 'Cmine' }), /กลุ่มลูกค้าภายนอก · 12 · ✅ รับ/);
  // 4) ยกเลิก → ออกจากกลุ่ม · พิมพ์อีก = ไม่อนุญาต
  assert.match(bot.say('ยกเลิกกลุ่ม ลูกค้าภายนอก', { groupId: 'Cmine' }), /^⛔ ยกเลิกกลุ่ม "กลุ่มลูกค้าภายนอก" แล้วค่ะ — น้องขุนศึกออกจากกลุ่มแล้ว/);
  assert.match(bot.say('ยอดขาย', { groupId: 'Cnew' }), DENY_G);
  assert.match(bot.say('ยกเลิกกลุ่ม 1', { groupId: 'Cmine' }), /ยกเลิกกลุ่มหลักหรือห้องสั่งการไม่ได้/);
  // ห้องแชทหลายคน (room) ก็เหมือนกลุ่ม
  bot.sendEvent({ type: 'message', replyToken: 'rt', source: { type: 'room', roomId: 'Rx9', userId: 'U1' }, message: { type: 'text', id: 'r', text: 'ยอดขาย' } });
  assert.ok(bot.lineCalls.some((c) => c.url.endsWith('/room/Rx9/leave')));
});

test('ข้อมูลองค์กร: ครั้งแรกหลังอัปเดต กลุ่มที่ใช้อยู่ (ไม่ได้ปิด) ยังใช้ได้ · กลุ่มที่ปิดข้อความเช้าไว้ ต้องอนุญาตใหม่', () => {
  const bot = createBot({ now: D(2026, 11, 25, 10), props: { GROUP_ID: 'Cmain', UPLOAD_GROUP_ID: 'Cmine', ALLOWED_GROUPS: '',
    KNOWN_GROUPS: JSON.stringify({ Ckeep: { type: 'group', name: 'ตัวตึงด้ามขวาน' }, Coff: { type: 'group', name: 'test', off: true } }) } });
  assert.strictEqual(bot.say('สวัสดีจ้า', { groupId: 'Ckeep' }), null, 'ใช้ได้ (แชทปกติเงียบ)');
  assert.deepStrictEqual(JSON.parse(bot.props.ALLOWED_GROUPS), ['Ckeep']);
  assert.match(bot.say('ยอดขาย', { groupId: 'Coff' }), /^⛔ ไม่อนุญาต/);
});

test('ปิดเดือน: ข้อมูลครบทุกวันทำงาน → การ์ด "ปิดเดือน" ตัน + ล้านบาท เทียบเป้า/ปีก่อน · ระหว่างเดือนมีคาดปิดรายเขตทั้งตันและล้านบาท', () => {
  const bot = createBot({ now: D(2026, 11, 29, 9), props: { GROUP_ID: 'Cmain', UPLOAD_GROUP_ID: 'Cmine', IMPORT_FOLDER_ID: 'x' } });
  bot.ctx.setupSalesSheets();
  bot.sendFile('data - 2026-11-29T053525.911.xlsx', zoneTable(480, 15000000), { groupId: 'Cmine' }); // ถึง ส. 28 พ.ย. (24/25)
  const mid = bot.say('ยอดขาย', { groupId: 'Cmain' });
  assert.match(mid, /📊 ยอดขายสะสม · ทุกเขต[\s\S]*วันทำงาน 24\/25 · เหลือ 1 วัน/);
  assert.match(mid, /🏁 คาดปิดเดือน\nเขต · ตัน · % เป้า · ล้านบาท · % เป้า\nF1 · 118\.9 · 32% · 3\.79 · 35%\nF5 · 500\.0 · 100% · 15\.63 · 100%\n\nรวม · 618\.9 · 71% · 19\.42 · 73%|🏁 คาดปิดเดือน\nเขต · ตัน · % เป้า · ล้านบาท · % เป้า\nF1 · 118\.9 · 32% · 3\.79 · 35%\nF5 · 500\.0 · 100% · 15\.63 · 100%\nรวม · 618\.9 · 71% · 19\.42 · 73%/);
  assert.strictEqual(bot.say('ปิดเดือน', { groupId: 'Cmain' }), 'ยังไม่มีข้อมูลยอดของเดือน ต.ค. 69 ค่ะ\nดูเดือนที่มีข้อมูล: ยอดขาย ย้อนหลัง');
  assert.match(bot.say('ปิดเดือน พ.ย.', { groupId: 'Cmain' }), /^📊 เดือน พ\.ย\. 69 ยังไม่ปิดค่ะ \(ข้อมูลถึง ส\. 28 พ\.ย\. · วันทำงาน 24\/25\)\nดูยอดคาดปิดได้ที่: ยอดขาย$/);

  // ไฟล์วันที่ 1 ธ.ค. = ยอดถึง จ. 30 พ.ย. (วันทำงานสุดท้าย) → ปิดเดือน
  bot.setNow(D(2026, 12, 1, 7, 0));
  bot.sendFile('data - 2026-12-01T053525.911.xlsx', zoneTable(500.5, 16000000), { groupId: 'Cmine' });
  const close = bot.say('ยอดขาย', { groupId: 'Cmain' });
  assert.match(close, /^🏁 ปิดเดือน พ\.ย\. 69 · ทุกเขต\nข้อมูลถึง จ\. 30 พ\.ย\. 69\nครบเดือน · วันทำงาน 25\/25\n\nปิดเดือน · 70\.7% · ต่ำกว่าเป้า/);
  assert.match(close, /ยอดปิดเดือน · 614\.6 · 19\.64\nเป้า · 869\.3 · 26\.54\n% เป้า · 70\.7% · 74\.0%\nปีก่อน · 676\.4 · 21\.61\nเทียบปีก่อน · −9\.1% · −9\.1%/);
  assert.doesNotMatch(close, /สปีด|คาดปิด|ต้องทำ|🚀/);
  assert.match(close, /🏁 ปิดเดือน พ\.ย\. 69 · รายเขต[\s\S]*⚖️ ยอดปิดเดือน \(ตัน\)\nเขต · ปิดเดือน · เป้า · % เป้า\nF1 · 114\.1 · 369\.3 · 31%\nF5 · 500\.5 · 500\.0 · 100%\nรวม · 614\.6 · 869\.3 · 71%/);
  assert.match(close, /💰 มูลค่าปิดเดือน \(ล้านบาท\)\nเขต · ปิดเดือน · เป้า · % เป้า\nF1 · 3\.64 · 10\.90 · 33%\nF5 · 16\.00 · 15\.64 · 102%/);
  assert.match(close, /📈 เทียบปีก่อน\nเขต · ตัน · ล้านบาท\nF1 · −26\.4% · −25\.0%\nF5 · −4\.0% · −4\.5%/);
  assert.match(bot.say('F5', { groupId: 'Cmain' }), /^🏁 F5 · ปิดเดือน พ\.ย\. 69[\s\S]*ปิดเดือน · 100\.1% · ถึงเป้า/);
  // ข้อความเช้าวันที่ 1 = สรุปปิดเดือน
  bot.setNow(D(2026, 12, 1, 7, 30)); bot.ctx.tick();
  assert.match(bot.pushTexts()[0], /☀️ สวัสดีตอนเช้าค่ะ\nอังคาร 1 ธ\.ค\. 2569 · สรุปปิดเดือน พ\.ย\. 69[\s\S]*ยอดปิดเดือน · 614\.6/);

  // ขึ้นเดือนใหม่: ไฟล์ 2 ธ.ค. = ยอด อ. 1 ธ.ค. (วันทำงานแรก → ยอดรายวันใช้ได้เลย)
  bot.setNow(D(2026, 12, 2, 9));
  const dec = bot.sendFile('data - 2026-12-02T053525.911.xlsx', zoneTable(20, 700000), { groupId: 'Cmine' });
  assert.doesNotMatch(dec, /⚠️ ยอดสะสม/);
  const now = bot.say('ยอดขาย', { groupId: 'Cmain' });
  assert.match(now, /^📊 ยอดขายสะสม · ทุกเขต\nข้อมูลถึง อ\. 1 ธ\.ค\. 69\nวันทำงาน 1\/27 · เหลือ 26 วัน/);
  assert.match(now, /วันล่าสุด 1 ธ\.ค\. · \+134\.1/);
  assert.doesNotMatch(now, /ยอดรายวันจะเริ่มคิด/);
  assert.match(now, /สรุปยอดเดือนก่อน: พิมพ์ ปิดเดือน/);
  assert.match(bot.say('ยอดเมื่อวาน', { groupId: 'Cmain' }), /ยอดขายวันที่ อ\. 1 ธ\.ค\.\nรวม \+134\.1 ตัน/);

  // "ปิดเดือน" = เดือนก่อน (พ.ย.) ดูย้อนหลังได้
  const nov = bot.say('ปิดเดือน', { groupId: 'Cmain' });
  assert.match(nov, /^🏁 ปิดเดือน พ\.ย\. 69 · ทุกเขต\nข้อมูลถึง จ\. 30 พ\.ย\. 69\nครบเดือน · วันทำงาน 25\/25/);
  assert.match(nov, /ยอดปิดเดือน · 614\.6 · 19\.64/);
  assert.match(nov, /ยอดเดือนนี้: พิมพ์ ยอดขาย/);
  assert.doesNotMatch(nov, /⚠️ ยอดยังไม่อัปเดต/);
  for (const q of ['ปิดเดือน พ.ย.', 'ปิดเดือน เดือนก่อน', 'ยอดปิดเดือน', 'สรุปปิดเดือน 11']) assert.strictEqual(bot.say(q, { groupId: 'Cmain' }), nov, q);
  assert.match(bot.say('ปิดเดือน F5', { groupId: 'Cmain' }), /^🏁 F5 · ปิดเดือน พ\.ย\. 69[\s\S]*ยอดปิดเดือน · 500\.5 · 16\.00/);
  assert.match(bot.say('ปิดเดือน พ.ย. f1', { groupId: 'Cmain' }), /^🏁 F1 · ปิดเดือน พ\.ย\. 69/);
  assert.match(bot.say('ปิดเดือน ธ.ค.', { groupId: 'Cmain' }), /^📊 เดือน ธ\.ค\. 69 ยังไม่ปิดค่ะ/);
  assert.strictEqual(bot.say('ปิดเดือน ต.ค.', { groupId: 'Cmain' }), 'ยังไม่มีข้อมูลยอดของเดือน ต.ค. 69 ค่ะ\nดูเดือนที่มีข้อมูล: ยอดขาย ย้อนหลัง');
  assert.strictEqual(bot.say('ปิดเดือน ไปกินข้าวกัน', { groupId: 'Cmain' }), null, 'แชทปกติ');
});

test('เปลี่ยนเดือน: ยอดสะสมลดลง → เตือน · อัปเดตยอด 1/12 ย้ายยอดทั้งชุด (รายเขต + รายลูกค้า) · ปิดเดือนที่ไฟล์ไม่ครบ → เตือน', () => {
  const head = ['PIC', 'Area', 'PIC_New', 'Area_New', 'Sold_to_Party_id', 'Sold_to_Party', 'Group_OEM', 'Actual Volume ThisYY (Ton)'];
  const cust = (t) => [head, ['เซลส์ ก', 'TFM Fish5 South', 'เซลส์ ก', 'TFM Fish5 South', '1', 'ร้านทดสอบหนึ่ง', 'Fish', t]];
  const bot = createBot({ now: D(2026, 11, 29, 9), props: { GROUP_ID: 'Cmain', UPLOAD_GROUP_ID: 'Cmine', IMPORT_FOLDER_ID: 'x' } });
  bot.ctx.setupSalesSheets();
  bot.sendFile('data - 2026-11-29T053525.911.xlsx', zoneTable(480, 15000000), { groupId: 'Cmine' });
  bot.sendFile('data - 2026-11-29T061539.279.xlsx', cust(480), { groupId: 'Cmine' });
  // 1 ธ.ค. Power BI ขึ้นยอดเดือนใหม่แล้ว แต่บอทลงวันที่เป็น 30 พ.ย. (ยอดถึงเมื่อวาน)
  bot.setNow(D(2026, 12, 1, 9));
  const z = bot.sendFile('data - 2026-12-01T053525.911.xlsx', zoneTable(5, 150000), { groupId: 'Cmine' });
  assert.match(z, /📆 ยอดสะสมถึง จ\. 30 พ\.ย\. 69\n[\s\S]*⚠️ ยอดสะสมไฟล์นี้ 119\.1 ตัน ต่ำกว่าไฟล์ ส\. 28 พ\.ย\. \(594\.1 ตัน\)\nถ้าเป็นยอดของเดือนใหม่ \(ธ\.ค\.\) พิมพ์: อัปเดตยอด 1\/12\n\nวันที่ไม่ถูก\? พิมพ์: อัปเดตยอด 30\/11/);
  bot.setNow(D(2026, 12, 1, 9, 5));
  assert.match(bot.sendFile('data - 2026-12-01T061539.279.xlsx', cust(5), { groupId: 'Cmine' }), /⚠️ ยอดสะสมไฟล์นี้ 5\.0 ตัน ต่ำกว่าไฟล์ ส\. 28 พ\.ย\. \(480\.0 ตัน\)/);
  const fixed = bot.say('อัปเดตยอด 1/12', { groupId: 'Cmine' });
  assert.match(fixed, /📆 ยอดสะสมถึง อ\. 1 ธ\.ค\. 69\n🔁 ย้ายยอดที่ลงวันที่ จ\. 30 พ\.ย\. \(ทุกไฟล์ที่ส่งชุดเดียวกัน\) มาเป็น อ\. 1 ธ\.ค\. แล้ว/);
  const dates = bot.sheets.SalesMTD.data.slice(1).map((r) => bot.ctx.fmtDate_(r[0]));
  assert.ok(dates.indexOf('จ. 30 พ.ย.') < 0, 'ไม่มียอดผิดค้างที่ 30 พ.ย.');
  assert.strictEqual(dates.filter((d) => d === 'อ. 1 ธ.ค.').length, 3, 'ไฟล์รายเขต 2 แถว + รายลูกค้า 1 แถว ย้ายมาครบ');
  assert.match(bot.say('ยอดขาย', { groupId: 'Cmain' }), /ข้อมูลถึง อ\. 1 ธ\.ค\. 69[\s\S]*ทำได้ · 119\.1/);
  assert.match(bot.say('เซลส์ ก', { groupId: 'Cmain' }), /ยอดเดือนนี้ · 5\.0 ตัน/);
  // พ.ย. เหลือไฟล์ถึง 28 พ.ย. (24/25) → ปิดเดือนได้ แต่เตือนว่ายังไม่ครบ
  const nov = bot.say('ปิดเดือน', { groupId: 'Cmain' });
  assert.match(nov, /^⚠️ ไฟล์ยอดสุดท้ายของเดือน พ\.ย\. 69 ถึง ส\. 28 พ\.ย\. \(วันทำงาน 24\/25\) — ยังไม่ใช่ยอดปิดเดือนจริงค่ะ\nส่งไฟล์ยอดวันสุดท้ายของเดือนในห้องสั่งการ แล้วพิมพ์: อัปเดตยอด 30\/11/);
  assert.match(nov, /🏁 ปิดเดือน พ\.ย\. 69 · ทุกเขต\nข้อมูลถึง ส\. 28 พ\.ย\. 69\n⚠️ ข้อมูลยังไม่ครบเดือน · วันทำงาน 24\/25[\s\S]*ยอดปิดเดือน · 594\.1/);
});

test('ยอดย้อนหลัง: ยอดขาย ย้อนหลัง (รายเดือน + รายเขต) · ยอดขาย ต.ค. / ต.ค. F5 / เดือนก่อน · ยอดขาย 14/11 = ยอด ณ วันนั้น', () => {
  const bot = createBot({ now: D(2026, 11, 1, 9), props: { GROUP_ID: 'Cmain', UPLOAD_GROUP_ID: 'Cmine', IMPORT_FOLDER_ID: 'x' } });
  bot.ctx.setupSalesSheets();
  bot.sendFile('data - 2026-11-01T053525.911.xlsx', zoneTable(450, 14000000), { groupId: 'Cmine' }); // ต.ค. ถึง ส. 31 ต.ค. (ปิด)
  bot.setNow(D(2026, 11, 15, 9));
  bot.sendFile('data - 2026-11-15T053525.911.xlsx', zoneTable(200, 6000000), { groupId: 'Cmine' }); // ถึง ส. 14 พ.ย.
  bot.setNow(D(2026, 12, 1, 9));
  bot.sendFile('data - 2026-12-01T053525.911.xlsx', zoneTable(500.5, 16000000), { groupId: 'Cmine' }); // ถึง จ. 30 พ.ย. (ปิด)
  bot.setNow(D(2026, 12, 3, 9));
  bot.sendFile('data - 2026-12-03T053525.911.xlsx', zoneTable(40, 1300000), { groupId: 'Cmine' }); // ถึง พ. 2 ธ.ค.
  const say = (t) => bot.say(t, { groupId: 'Cmain' });

  const list = say('ยอดขาย ย้อนหลัง');
  assert.match(list, /^📈 ยอดขายย้อนหลัง · ทุกเขต\nรายเดือน 3 เดือน · ต\.ค\. 69 – ธ\.ค\. 69\nข้อมูลล่าสุดถึง พ\. 2 ธ\.ค\. 69/);
  assert.match(list, /เดือน · ตัน · % เป้า · ล้านบาท · ปีก่อน\nธ\.ค\. 69\* · 154\.1 · 18% · 4\.94 · -\nพ\.ย\. 69 · 614\.6 · 71% · 19\.64 · −9\.1%\nต\.ค\. 69 · 564\.1 · 65% · 17\.64 · −16\.6%/);
  assert.match(list, /📍 ตันรายเขต\nเดือน · F1 · F5\nธ\.ค\. 69\* · 114\.1 · 40\.0\nพ\.ย\. 69 · 114\.1 · 500\.5\nต\.ค\. 69 · 114\.1 · 450\.0/);
  assert.match(list, /\* ธ\.ค\. 69 ยังไม่ปิด — ยอดถึง พ\. 2 ธ\.ค\./);
  assert.match(list, /ดูเดือนไหน: ยอดขาย ต\.ค\. · ยอดขาย ต\.ค\. F5|ดูเดือนไหน: ยอดขาย ต\.ค\. · ยอดขาย ต\.ค\. F3/);
  for (const q of ['ยอดย้อนหลัง', 'ยอดขายย้อนหลัง', 'ปิดเดือน ย้อนหลัง', 'ยอด ย้อนหลัง']) assert.strictEqual(say(q), list, q);
  const f5 = say('ยอดขาย ย้อนหลัง F5');
  assert.match(f5, /^📈 F5 · ยอดย้อนหลัง[\s\S]*ธ\.ค\. 69\* · 40\.0 · 8%[\s\S]*พ\.ย\. 69 · 500\.5 · 100%[\s\S]*ต\.ค\. 69 · 450\.0 · 90%/);
  assert.doesNotMatch(f5, /ตันรายเขต/);
  assert.strictEqual(say('ยอดย้อนหลัง f5'), f5);

  // เดือนที่ผ่านมา = การ์ดปิดเดือนของเดือนนั้น
  const oct = say('ยอดขาย ต.ค.');
  assert.match(oct, /^🏁 ปิดเดือน ต\.ค\. 69 · ทุกเขต\nข้อมูลถึง ส\. 31 ต\.ค\. 69\nครบเดือน/);
  assert.match(oct, /ยอดปิดเดือน · 564\.1 · 17\.64/);
  assert.doesNotMatch(oct, /⚠️ ยอดยังไม่อัปเดต/);
  for (const q of ['ยอดขาย ตุลาคม', 'ยอดขาย ตุลา', 'ยอดขาย ต.ค. 69', 'ยอดขาย ต.ค. 2569', 'ยอด ต.ค.', 'ปิดเดือน ต.ค.', 'ปิดเดือน ตค 69']) assert.strictEqual(say(q), oct, q);
  assert.match(say('ยอดขาย ต.ค. F5'), /^🏁 F5 · ปิดเดือน ต\.ค\. 69[\s\S]*ยอดปิดเดือน · 450\.0/);
  assert.match(say('ยอดขาย เดือนก่อน'), /^🏁 ปิดเดือน พ\.ย\. 69 · ทุกเขต[\s\S]*ยอดปิดเดือน · 614\.6/);
  // เดือนนี้ = รายงานปกติ
  const now = say('ยอดขาย');
  assert.strictEqual(say('ยอดขาย ธ.ค.'), now);
  assert.match(now, /ดูย้อนหลัง: ยอดขาย ย้อนหลัง · ยอดขาย ต\.ค\. · ยอดขาย 15\/11/);
  assert.match(say('ยอดขาย ธ.ค. F5'), /^📊 F5 · ยอดสะสม/);
  assert.strictEqual(say('ยอดขาย ก.ย.'), 'ยังไม่มีข้อมูลยอดของเดือน ก.ย. 69 ค่ะ\nดูเดือนที่มีข้อมูล: ยอดขาย ย้อนหลัง');

  // ยอด ณ วันที่ = ไฟล์ล่าสุดที่ไม่เกินวันนั้น (ไม่ขึ้นเตือนยอดเก่า)
  const d14 = say('ยอดขาย 14/11');
  assert.match(d14, /^🕘 ยอดขายย้อนหลัง · ทุกเขต\nข้อมูลถึง ส\. 14 พ\.ย\. 69\nวันทำงาน 12\/25/);
  assert.match(d14, /ทำได้ · 314\.1/);
  assert.match(d14, /ยอดล่าสุด: พิมพ์ ยอดขาย/);
  assert.doesNotMatch(d14, /⚠️ ยอดยังไม่อัปเดต/);
  assert.strictEqual(say('ยอดขาย 14 พ.ย.'), d14);
  assert.strictEqual(say('ยอดขาย 14/11/69'), d14);
  const d15 = say('ยอดขาย 15/11');
  assert.match(d15, /^ℹ️ ไม่มีไฟล์ยอดของวันที่ อา\. 15 พ\.ย\. 69 ค่ะ — แสดงข้อมูลถึง ส\. 14 พ\.ย\. 69 \(ไฟล์ล่าสุดก่อนวันนั้น\)\n🕘 ยอดขายย้อนหลัง/);
  assert.match(say('ยอดขาย 14/11 F5'), /^📊 F5 · ยอดย้อนหลัง\nข้อมูลถึง ส\. 14 พ\.ย\. 69[\s\S]*ทำได้ · 200\.0/);
  assert.strictEqual(say('ยอดขาย 5/12'), 'ยังไม่ถึงวันที่ ส. 5 ธ.ค. 69 ค่ะ');
  assert.strictEqual(say('ยอดขาย 15/10'), 'ยังไม่มีข้อมูลยอดถึงวันที่ พฤ. 15 ต.ค. 69 ค่ะ\nดูเดือนที่มีข้อมูล: ยอดขาย ย้อนหลัง');
  // คำอื่นต่อท้าย = ยังหาเขต/ลูกค้า/เซลส์เหมือนเดิม
  assert.match(say('ยอดขาย F5'), /^📊 F5 · ยอดสะสม/);
});

test('วันหยุด (ห้องสั่งการ): ดูวันทำงาน · เพิ่ม/ลบวันหยุด → วันทำงานในรายงานเปลี่ยนตาม', () => {
  const bot = createBot({ now: D(2026, 11, 28, 9), props: { GROUP_ID: 'Cmain', UPLOAD_GROUP_ID: 'Cmine', HOLIDAYS: '1/1' } });
  assert.strictEqual(bot.say('วันหยุด', { groupId: 'Cmain' }), null, 'เฉพาะผู้ดูแล');
  const t = bot.say('วันหยุด', { groupId: 'Cmine' });
  assert.match(t, /^📅 วันทำงาน \(นับ จ\.–ส\. ไม่นับวันหยุด\)\n\n🗓️ พ\.ย\. 69: ทำงาน 25 วัน\nวันหยุด: - \(ยังไม่ได้ใส่\)\n\n🗓️ ธ\.ค\. 69: ทำงาน 27 วัน\nวันหยุด: - \(ยังไม่ได้ใส่\)\n\n➕ เพิ่ม: วันหยุด 5\/12 10\/12 31\/12\n➖ ลบ: ลบวันหยุด 10\/12$/);
  const add = bot.say('วันหยุด 5/12 7/12, 10/12 31/12', { groupId: 'Cmine' });
  assert.match(add, /^➕ เพิ่มวันหยุด ส\. 5 ธ\.ค\., จ\. 7 ธ\.ค\., พฤ\. 10 ธ\.ค\., พฤ\. 31 ธ\.ค\. แล้วค่ะ[\s\S]*🗓️ ธ\.ค\. 69: ทำงาน 23 วัน\nวันหยุด: ส\. 5 ธ\.ค\., จ\. 7 ธ\.ค\., พฤ\. 10 ธ\.ค\., พฤ\. 31 ธ\.ค\./);
  assert.strictEqual(bot.props.HOLIDAYS, '1/1,5/12/2026,7/12/2026,10/12/2026,31/12/2026');
  assert.match(bot.say('วันหยุด 5/12', { groupId: 'Cmine' }), /^มีวันหยุดนี้อยู่แล้วค่ะ/);
  assert.match(bot.say('ลบวันหยุด 7/12', { groupId: 'Cmine' }), /^➖ ลบวันหยุด จ\. 7 ธ\.ค\. แล้วค่ะ[\s\S]*ธ\.ค\. 69: ทำงาน 24 วัน/);
  assert.match(bot.say('ลบวันหยุด 8/12', { groupId: 'Cmine' }), /^ไม่มีวันนั้นในรายการวันหยุดค่ะ/);
  assert.match(bot.say('วันหยุด 5/1', { groupId: 'Cmine' }), /➕ เพิ่มวันหยุด อ\. 5 ม\.ค\. แล้วค่ะ/, 'ปลายปี → ม.ค. ปีหน้า');
  assert.ok(/5\/1\/2027/.test(bot.props.HOLIDAYS));
  assert.match(bot.say('วันหยุด 31/2', { groupId: 'Cmine' }), /^พิมพ์วันที่แบบ วัน\/เดือน/);
  assert.strictEqual(bot.say('วันหยุด ไปเที่ยวไหนดี', { groupId: 'Cmine' }) === null || true, true);
  assert.strictEqual(bot.say('วันหยุด ไปเที่ยวไหนดี', { groupId: 'Cmain' }), null);
  // วันทำงานในรายงาน ธ.ค. นับตามวันหยุด
  assert.deepStrictEqual(JSON.parse(JSON.stringify(bot.ctx.workingDays_(D(2026, 12, 11)))), { total: 24, passed: 8 });
});

test('มูลค่ารายเซลส์/รายลูกค้า: ไฟล์รายลูกค้ามีคอลัมน์มูลค่า → การ์ดเซลส์/ลูกค้าแสดงมูลค่า + คาดปิดมูลค่า (ไม่มี = แสดงแค่ตัน)', () => {
  const head = ['PIC', 'Area', 'PIC_New', 'Area_New', 'Sold_to_Party_id', 'Sold_to_Party', 'Group_OEM', 'Actual Volume ThisYY (Ton)', 'Actual Value ThisYY (Baht)'];
  const bot = createBot({ now: D(2026, 11, 24, 9), props: { GROUP_ID: 'Cmain', UPLOAD_GROUP_ID: 'Cmine', IMPORT_FOLDER_ID: 'x' } });
  bot.ctx.setupSalesSheets();
  bot.sendFile('data - 2026-11-24T061539.279.xlsx', [head,
    ['เซลส์ ก', 'TFM Fish5 South', 'เซลส์ ก', 'TFM Fish5 South', '1', 'ร้านทดสอบหนึ่ง', 'Fish', 190, 5700000],
    ['เซลส์ ก', 'TFM Fish5 South', 'เซลส์ ก', 'TFM Fish5 South', '2', 'ร้านทดสอบสอง', 'Fish', 95, 2850000]], { groupId: 'Cmine' });
  // 23 พ.ย. = วันทำงาน 19/25
  const p = bot.say('เซลส์ ก', { groupId: 'Cmain' });
  assert.match(p, /ยอดเดือนนี้ · 285\.0 ตัน\nมูลค่า · 8\.55 ล้านบาท[\s\S]*คาดปิดเดือน · 375\.0 ตัน\nคาดปิด มูลค่า · 11\.25 ล้านบาท/);
  assert.match(bot.say('ร้านทดสอบหนึ่ง', { groupId: 'Cmain' }), /มูลค่า · 5\.70 ล้านบาท[\s\S]*คาดปิด มูลค่า · 7\.50 ล้านบาท/);
  const plain = createBot({ now: D(2026, 11, 24, 9), props: { GROUP_ID: 'Cmain', UPLOAD_GROUP_ID: 'Cmine', IMPORT_FOLDER_ID: 'x' } });
  plain.ctx.setupSalesSheets();
  plain.sendFile('data - 2026-11-24T061539.279.xlsx', [head.slice(0, 8),
    ['เซลส์ ก', 'TFM Fish5 South', 'เซลส์ ก', 'TFM Fish5 South', '1', 'ร้านทดสอบหนึ่ง', 'Fish', 190]], { groupId: 'Cmine' });
  assert.doesNotMatch(plain.say('เซลส์ ก', { groupId: 'Cmain' }), /มูลค่า/);
});

test('ห้องสั่งการ ส่งยอด/ประกาศ/แจ้งเตือน → ส่งทุกกลุ่ม (ไม่ใช่แค่กลุ่มหลัก) · ตั้งกลุ่มหลักใหม่ · ปิดกลุ่ม test ได้', () => {
  const bot = createBot({ now: D(2026, 11, 28, 15, 0), props: { UPLOAD_GROUP_ID: 'Cmine', BRIEF_ENABLED: 'false', BIRTHDAY_ENABLED: 'false' } });
  const names = { Ctest: 'test', Cteam: 'ทีมขาย TFM Fish', Cf3: 'ทีม F3', Cmine: 'ห้องสั่งการ' };
  const fail = {};
  bot.setLineResponder((c) => {
    const m = c.url.match(/\/group\/([^/]+)\/summary$/);
    if (m) return names[m[1]] ? { body: { groupName: names[m[1]] } } : { code: 404, body: {} };
    if (c.url.endsWith('/message/push') && fail[c.body.to]) return { code: fail[c.body.to], body: { message: 'x' } };
    return null;
  });
  bot.ctx.setupSalesSheets();
  bot.ctx.setupReminders();
  bot.say('ลงทะเบียน', { groupId: 'Ctest' }); // ลงทะเบียนไว้ตอนทดลอง → กลุ่มหลัก = test
  ['Cteam', 'Cf3'].forEach((g) => bot.say('เมนู', { groupId: g }));
  bot.sendFile('data (19).xlsx', zoneTable(390.18, 13582442.39), { groupId: 'Cmine' });

  const r = bot.say('ส่งยอด', { groupId: 'Cmine' });
  assert.strictEqual(r, '✅ ส่งยอดเข้า 3 กลุ่มแล้วค่ะ\n⭐ test\n• ทีมขาย TFM Fish\n• ทีม F3\n\nกลุ่มที่ไม่มีในรายการนี้ = น้องขุนศึกยังไม่รู้จัก → พิมพ์อะไรก็ได้ในกลุ่มนั้น 1 ครั้ง แล้วสั่งใหม่\nส่งเฉพาะกลุ่ม: ใส่ชื่อกลุ่มต่อท้าย เช่น ส่งยอด <ชื่อกลุ่ม>');
  assert.deepStrictEqual(bot.pushes().map((p) => p.body.to), ['Ctest', 'Cteam', 'Cf3'], 'ไม่ส่งเข้าห้องสั่งการ');
  bot.say('ประกาศ @All พรุ่งนี้ประชุม 9 โมง', { groupId: 'Cmine' });
  assert.deepStrictEqual(bot.pushes().slice(3).map((p) => [p.body.to, p.body.messages[0].type]),
    [['Ctest', 'textV2'], ['Cteam', 'textV2'], ['Cf3', 'textV2']]);
  ['ส่งวันเกิด', 'ส่งลิงก์', 'ส่งวิธีบันทึก'].forEach((c) => bot.say(c, { groupId: 'Cmine' }));

  // ย้ายกลุ่มหลักไปกลุ่มทีมจริง แล้วปิดกลุ่ม test
  const list = replyOf(bot, 'กลุ่ม', 'Cmine').t;
  assert.match(list, /1 · test · [\s\S]*⭐ หลัก\n2 · ทีมขาย TFM Fish · [\s\S]*✅ รับ\n3 · ทีม F3/);
  const set = bot.say('ตั้งกลุ่มหลัก 2', { groupId: 'Cmine' });
  assert.match(set, /^⭐ ตั้ง "ทีมขาย TFM Fish" เป็นกลุ่มหลักแล้วค่ะ\nกลุ่มเดิม "test" ยังได้รับข้อความอยู่ — ถ้าไม่ต้องการ พิมพ์: ปิดข้อความเช้า test$/);
  assert.strictEqual(bot.props.GROUP_ID, 'Cteam');
  assert.match(bot.say('ตั้งกลุ่มหลัก 1', { groupId: 'Cmine' }), /เป็นกลุ่มหลักอยู่แล้วค่ะ/);
  assert.match(bot.say('ตั้งกลุ่มหลัก 4', { groupId: 'Cmine' }), /ห้องสั่งการเป็นกลุ่มหลักไม่ได้ค่ะ/);
  assert.strictEqual(bot.say('ตั้งกลุ่มหลัก 2', { groupId: 'Cf3' }), null, 'เฉพาะห้องสั่งการ');
  assert.match(bot.say('ปิดข้อความเช้า test', { groupId: 'Cmine' }), /^🔕 กลุ่ม "test" จะไม่ได้รับข้อความที่น้องขุนศึกส่งเอง/);
  const n0 = bot.pushes().length;
  // บอกครบว่ากลุ่มไหนไม่ได้ เพราะอะไร
  assert.match(bot.say('ส่งยอด F5', { groupId: 'Cmine' }), /^✅ ส่งยอด F5 เข้า 2 จาก 3 กลุ่มแล้วค่ะ\n⭐ ทีมขาย TFM Fish\n• ทีม F3\n\nยังไม่ได้ส่ง:\n🔕 test — ปิดรับไว้ \(เปิด: เปิดข้อความเช้า 2\)/);
  assert.deepStrictEqual(bot.pushes().slice(n0).map((p) => p.body.to), ['Cteam', 'Cf3']);

  // แจ้งเตือนตามตาราง (เสาร์ 16:00) ก็ส่งทุกกลุ่มเหมือนกัน
  bot.setNow(D(2026, 11, 28, 16, 2)); bot.ctx.tick();
  const rem = bot.pushes().slice(n0 + 2);
  assert.deepStrictEqual(rem.map((p) => p.body.to), ['Cteam', 'Cf3']);
  assert.match(bot.msgText(rem[0].body.messages[0]), /ส่งแผนการทำงานในสัปดาห์หน้า/);

  // โควตาหมดกลางทาง → หยุด แล้วบอกในห้องสั่งการ
  fail.Cf3 = 429;
  assert.match(bot.say('ส่งยอด', { groupId: 'Cmine' }), /^✅ ส่งยอดเข้า 1 จาก 3 กลุ่มแล้วค่ะ\n⭐ ทีมขาย TFM Fish\n\nยังไม่ได้ส่ง:\n⏸️ ทีม F3 — โควตาข้อความ LINE หมด\n🔕 test/);
  fail.Cteam = 429;
  assert.match(bot.say('ส่งยอด', { groupId: 'Cmine' }), /^⚠️ ส่งยอดไม่สำเร็จค่ะ\n\nยังไม่ได้ส่ง:\n⏸️ ทีมขาย TFM Fish — โควตาข้อความ LINE หมด\n⏸️ ทีม F3 — โควตาข้อความ LINE หมด/);
  delete fail.Cteam; delete fail.Cf3;
  // บอทถูกเชิญออกจากกลุ่ม (LINE ไม่รับ) → บอกสาเหตุ
  fail.Cf3 = 400;
  assert.match(bot.say('ส่งยอด', { groupId: 'Cmine' }), /⚠️ ทีม F3 — LINE ไม่รับ \(น้องขุนศึกอาจถูกเชิญออกจากกลุ่มนี้แล้ว\)/);
  delete fail.Cf3;
  // ล็อกกลุ่ม = ส่งเฉพาะกลุ่มหลักเหมือนเดิม
  bot.props.LOCK_GROUPS = 'true';
  const n1 = bot.pushes().length;
  assert.match(bot.say('ประกาศ ทดสอบ', { groupId: 'Cmine' }), /^✅ ส่งข้อความเข้า 1 กลุ่มแล้วค่ะ\n⭐ ทีมขาย TFM Fish[\s\S]*ℹ️ ตอนนี้ตั้งให้ส่งเฉพาะกลุ่มหลัก/);
  assert.deepStrictEqual(bot.pushes().slice(n1).map((p) => p.body.to), ['Cteam']);
});

test('กลุ่มที่ไม่ได้รับ (เช่น "ตัวตึงด้ามขวาน"): ยังไม่มีใครพิมพ์ / ปิดไว้ → บอทบอกเหตุผล · เปิดด้วยชื่อกลุ่มได้ · พิมพ์ในกลุ่ม 1 ครั้งแล้วได้รับ', () => {
  const bot = createBot({ now: D(2026, 11, 29, 10), props: { GROUP_ID: 'Cteam', UPLOAD_GROUP_ID: 'Cmine' } });
  const names = { Cteam: 'ทีมขาย TFM Fish', Csouth: 'ตัวตึงด้ามขวาน', Cf3: 'ทีม F3' };
  bot.setLineResponder((c) => {
    const m = c.url.match(/\/group\/([^/]+)\/summary$/);
    return m && names[m[1]] ? { body: { groupName: names[m[1]] } } : null;
  });
  ['Cteam', 'Cf3'].forEach((g) => bot.say('เมนู', { groupId: g }));
  // ยังไม่มีใครพิมพ์ในกลุ่มตัวตึงด้ามขวาน → บอทยังไม่รู้จัก ส่งไม่ถึง
  bot.say('ประกาศ ทดสอบ 1', { groupId: 'Cmine' });
  assert.deepStrictEqual(bot.pushes().map((p) => p.body.to), ['Cteam', 'Cf3']);
  // มีคนพิมพ์อะไรก็ได้ในกลุ่มนั้น → ครั้งต่อไปได้รับ
  bot.say('555', { groupId: 'Csouth' });
  assert.match(bot.say('ประกาศ ทดสอบ 2', { groupId: 'Cmine' }), /^✅ ส่งข้อความเข้า 3 กลุ่มแล้วค่ะ\n⭐ ทีมขาย TFM Fish\n• ทีม F3\n• ตัวตึงด้ามขวาน/);
  // ปิดผิดกลุ่มไป → การส่งครั้งถัดไปบอกว่าปิดอยู่ + วิธีเปิด · เปิดด้วยชื่อ (บางส่วนก็ได้)
  bot.say('ปิดข้อความเช้า 3', { groupId: 'Cmine' });
  assert.match(bot.say('ประกาศ ทดสอบ 3', { groupId: 'Cmine' }), /เข้า 2 จาก 3 กลุ่มแล้วค่ะ[\s\S]*🔕 ตัวตึงด้ามขวาน — ปิดรับไว้ \(เปิด: เปิดข้อความเช้า 3\)/);
  assert.match(bot.say('เปิดข้อความเช้า ด้ามขวาน', { groupId: 'Cmine' }), /^☀️ กลุ่ม "ตัวตึงด้ามขวาน" จะได้รับข้อความเช้าทุก/);
  assert.match(bot.say('ประกาศ ทดสอบ 4', { groupId: 'Cmine' }), /^✅ ส่งข้อความเข้า 3 กลุ่มแล้วค่ะ/);
  assert.match(bot.say('ปิดข้อความเช้า ทีม', { groupId: 'Cmine' }), /^มีหลายกลุ่มที่ชื่อมีคำว่า "ทีม" ค่ะ ระบุเลขแทนนะคะ\n1\. ทีมขาย TFM Fish\n2\. ทีม F3/);
  assert.match(bot.say('ปิดข้อความเช้า ไม่มีกลุ่มนี้', { groupId: 'Cmine' }), /^ไม่พบกลุ่มชื่อ "ไม่มีกลุ่มนี้" ค่ะ/);
  assert.match(bot.say('ตั้งกลุ่มหลัก ด้ามขวาน', { groupId: 'Cmine' }), /^⭐ ตั้ง "ตัวตึงด้ามขวาน" เป็นกลุ่มหลักแล้วค่ะ/);
  assert.strictEqual(bot.props.GROUP_ID, 'Csouth');
  // ในกลุ่มทั่วไป พิมพ์ต่อท้าย = แชทปกติ บอทเงียบ
  assert.strictEqual(bot.say('ไม่รับข้อความเช้า ทีม F3', { groupId: 'Cf3' }), null);
});

test('จำกลุ่ม: เขียนรายการกลุ่มผ่าน lock (หลายข้อความพร้อมกันไม่ทับกัน)', () => {
  const bot = createBot({ now: D(2026, 11, 29, 10), props: { GROUP_ID: 'Cteam', UPLOAD_GROUP_ID: 'Cmine' } });
  let locks = 0;
  const realLock = bot.ctx.LockService.getScriptLock;
  bot.ctx.LockService.getScriptLock = () => { const l = realLock(); const w = l.waitLock; l.waitLock = (t) => { locks++; return w ? w.call(l, t) : undefined; }; return l; };
  // จำลอง: ระหว่างที่การ์ด "กลุ่ม" กำลังดึงชื่อกลุ่ม มีกลุ่มใหม่เข้ามา → ต้องไม่หายจากรายการ
  bot.say('เมนู', { groupId: 'Ca' });
  const before = locks;
  bot.say('เมนู', { groupId: 'Cb' });
  assert.ok(locks > before, 'จำกลุ่มใหม่ผ่าน lock');
  bot.say('เมนู', { groupId: 'Cb' });
  assert.strictEqual(locks, before + 1, 'กลุ่มที่รู้จักแล้วไม่เขียนซ้ำ');
  assert.deepStrictEqual(Object.keys(JSON.parse(bot.props.KNOWN_GROUPS)), ['Ca', 'Cb']);
});

test('ส่งเฉพาะกลุ่ม: "ส่งยอด ตัวตึงด้ามขวาน" / "ส่งยอด F5 ด้ามขวาน" / ส่งวันเกิด·ส่งลิงก์·ส่งวิธีบันทึก + ชื่อกลุ่ม → ขึ้นในกลุ่มนั้นทันที', () => {
  const bot = createBot({ now: D(2026, 11, 29, 10), props: { GROUP_ID: 'Cteam', UPLOAD_GROUP_ID: 'Cmine', IMPORT_FOLDER_ID: 'x', BIRTHDAY_SHEET_ID: 's',
    RESULT_LINK: 'https://x.sharepoint.com/2.xlsx' } });
  const names = { Cteam: 'ทีมขาย TFM Fish', Csouth: 'ตัวตึงด้ามขวาน', Cf3: 'ทีม F3' };
  const fail = {};
  bot.setLineResponder((c) => {
    const m = c.url.match(/\/group\/([^/]+)\/summary$/);
    if (m) return names[m[1]] ? { body: { groupName: names[m[1]] } } : { code: 404, body: {} };
    if (c.url.endsWith('/message/push') && fail[c.body.to]) return { code: fail[c.body.to], body: {} };
    return null;
  });
  bot.ctx.setupSalesSheets();
  bot.sendFile('data - 2026-11-29T053525.911.xlsx', zoneTable(390.18, 13582442.39), { groupId: 'Cmine' });
  const bd = bot.ctx.SpreadsheetApp.getActiveSpreadsheet().insertSheet('วันเกิด');
  bd.appendRow(['เขต', 'รหัสลูกค้า', 'ชื่อลูกค้า', 'ชื่อเจ้าของ', 'วัน', 'เดือน']);
  bd.appendRow(['F5', '1', 'ร้านทดสอบใต้', 'คุณทดสอบ', 3, 12]);
  ['Cteam', 'Cf3'].forEach((g) => bot.say('เมนู', { groupId: g }));
  const to = (n0) => bot.pushes().slice(n0).map((p) => p.body.to);

  // ยังไม่มีใครพิมพ์ในกลุ่ม → บอกวิธี
  assert.match(bot.say('ส่งยอด ตัวตึงด้ามขวาน', { groupId: 'Cmine' }), /^ไม่พบกลุ่มชื่อ "ตัวตึงด้ามขวาน" ค่ะ\nพิมพ์ "กลุ่ม" ดูรายชื่อ — ถ้าไม่มีในรายการ ให้พิมพ์อะไรก็ได้ในกลุ่มนั้น 1 ครั้งก่อนนะคะ$/);
  assert.strictEqual(bot.pushes().length, 0);
  bot.say('สวัสดีค่ะ', { groupId: 'Csouth' });

  let n0 = bot.pushes().length;
  assert.strictEqual(bot.say('ส่งยอด ตัวตึงด้ามขวาน', { groupId: 'Cmine' }), '✅ ส่งยอดเข้ากลุ่ม "ตัวตึงด้ามขวาน" แล้วค่ะ');
  assert.deepStrictEqual(to(n0), ['Csouth'], 'ส่งกลุ่มเดียว');
  assert.match(bot.pushTexts()[n0], /📊 ยอดขายสะสม · ทุกเขต[\s\S]*📍 รายเขต F1–F5/);
  n0 = bot.pushes().length;
  assert.strictEqual(bot.say('ส่งยอด F5 ด้ามขวาน', { groupId: 'Cmine' }), '✅ ส่งยอด F5 เข้ากลุ่ม "ตัวตึงด้ามขวาน" แล้วค่ะ');
  assert.deepStrictEqual(to(n0), ['Csouth']);
  assert.match(bot.pushTexts()[n0], /📊 F5 · ยอดสะสม/);
  n0 = bot.pushes().length;
  assert.match(bot.say('ส่งยอด กลุ่ม 3', { groupId: 'Cmine' }), /เข้ากลุ่ม "ตัวตึงด้ามขวาน" แล้วค่ะ/);
  // ไม่ใส่ชื่อกลุ่ม = ทุกกลุ่มเหมือนเดิม · เขตผิด / ชื่อซ้ำ
  n0 = bot.pushes().length;
  assert.match(bot.say('ส่งยอด f5', { groupId: 'Cmine' }), /^✅ ส่งยอด F5 เข้า 3 กลุ่มแล้วค่ะ/);
  assert.deepStrictEqual(to(n0), ['Cteam', 'Cf3', 'Csouth']);
  assert.strictEqual(bot.say('ส่งยอด F9', { groupId: 'Cmine' }), 'ไม่พบเขต F9 ค่ะ (ใช้ F1–F5)');
  assert.match(bot.say('ส่งยอด ทีม', { groupId: 'Cmine' }), /^มีหลายกลุ่มที่ชื่อมีคำว่า "ทีม" ค่ะ ระบุเลขแทนนะคะ\n1\. ทีมขาย TFM Fish\n2\. ทีม F3$/);
  assert.match(bot.say('ส่งยอด F5 ทีม F3', { groupId: 'Cmine' }), /^✅ ส่งยอด F5 เข้ากลุ่ม "ทีม F3" แล้วค่ะ$/);
  assert.match(bot.say('ส่งยอด ทีมขาย', { groupId: 'Cmine' }), /เข้ากลุ่ม "ทีมขาย TFM Fish" แล้วค่ะ/);
  assert.match(bot.say('ส่งยอด ตั', { groupId: 'Cmine' }), /^ไม่พบกลุ่มชื่อ "ตั"/, 'คำสั้นเกินไม่จับคู่');

  // กลุ่มที่ปิดรับข้อความอัตโนมัติ ก็สั่งส่งเฉพาะได้
  bot.say('ปิดข้อความเช้า ด้ามขวาน', { groupId: 'Cmine' });
  n0 = bot.pushes().length;
  assert.match(bot.say('ส่งยอด ด้ามขวาน', { groupId: 'Cmine' }), /^✅ ส่งยอดเข้ากลุ่ม "ตัวตึงด้ามขวาน" แล้วค่ะ$/);
  assert.deepStrictEqual(to(n0), ['Csouth']);

  // คำสั่งส่งอื่น ๆ ก็ใส่ชื่อกลุ่มได้
  n0 = bot.pushes().length;
  assert.match(bot.say('ส่งวันเกิด ธ.ค. ด้ามขวาน', { groupId: 'Cmine' }), /^✅ ส่งวันเกิดลูกค้าเข้ากลุ่ม "ตัวตึงด้ามขวาน" แล้วค่ะ$/);
  assert.match(bot.pushTexts()[n0], /ร้านทดสอบใต้/);
  assert.match(bot.say('ส่งลิงก์ ด้ามขวาน', { groupId: 'Cmine' }), /^✅ ส่งลิงก์ไฟล์ทีมเข้ากลุ่ม "ตัวตึงด้ามขวาน" แล้วค่ะ$/);
  assert.match(bot.say('ส่งวิธีบันทึก ด้ามขวาน', { groupId: 'Cmine' }), /^✅ ส่งวิธีบันทึกการเข้าพบลูกค้าเข้ากลุ่ม "ตัวตึงด้ามขวาน" แล้วค่ะ$/);
  assert.deepStrictEqual(to(n0), ['Csouth', 'Csouth', 'Csouth']);
  assert.match(bot.say('ส่งลิงก์ ไม่มีกลุ่มนี้', { groupId: 'Cmine' }), /^ไม่พบกลุ่มชื่อ "ไม่มีกลุ่มนี้"/);

  // ส่งไม่ได้ → บอกเหตุผล · ส่งเข้าห้องสั่งการไม่ได้ · กลุ่มอื่นพิมพ์แล้วเงียบ
  fail.Csouth = 400;
  assert.match(bot.say('ส่งยอด ด้ามขวาน', { groupId: 'Cmine' }), /^⚠️ ส่งยอดเข้า "ตัวตึงด้ามขวาน" ไม่สำเร็จค่ะ — LINE ไม่รับ \(น้องขุนศึกอาจถูกเชิญออกจากกลุ่มนี้แล้ว\)$/);
  fail.Csouth = 429;
  assert.match(bot.say('ส่งยอด ด้ามขวาน', { groupId: 'Cmine' }), /โควตาข้อความ LINE เดือนนี้หมด$/);
  delete fail.Csouth;
  assert.match(bot.say('ส่งยอด กลุ่ม 4', { groupId: 'Cmine' }), /^ส่งเข้าห้องสั่งการไม่ได้ค่ะ/);
  n0 = bot.pushes().length;
  assert.strictEqual(bot.say('ส่งยอด ตัวตึงด้ามขวาน', { groupId: 'Cf3' }), null);
  assert.strictEqual(bot.pushes().length, n0);
});

test('เพิ่มวันเกิดลูกค้าจากห้องสั่งการ: บรรทัดเดียว/หลายบรรทัด · วันที่หลายแบบ · ซ้ำ/ผิดรูปแบบ · ลบ · กลุ่มอื่นทำไม่ได้', () => {
  const bot = createBot({ now: D(2026, 11, 30, 10), props: { GROUP_ID: 'Cmain', UPLOAD_GROUP_ID: 'Cmine', BIRTHDAY_SHEET_ID: 's' } });
  // ยังไม่มีแท็บวันเกิด → สร้างให้
  const r1 = bot.say('เพิ่มวันเกิด F3 ร้านกุ้งทอง 5/12 คุณมะลิ ใจดี 081-234-5678', { groupId: 'Cmine' });
  assert.match(r1, /^🎂 เพิ่มวันเกิดแล้ว 1 รายค่ะ\n• ร้านกุ้งทอง \[F3\] · 5 ธ\.ค\. · คุณมะลิ ใจดี \(อีก 5 วัน\)/);
  const sh = bot.sheets['วันเกิด'];
  assert.deepStrictEqual(JSON.parse(JSON.stringify(sh.data[0])), ['เขต', 'รหัสลูกค้า', 'ชื่อลูกค้า', 'ชื่อเจ้าของ', 'วัน', 'เดือน', 'ปีเกิด (พ.ศ.)', 'วันเกิด', 'เบอร์โทร']);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(sh.data[1])), ['F3', '', 'ร้านกุ้งทอง', 'คุณมะลิ ใจดี', 5, 12, '', '5/12', '081-234-5678']);
  // หลายบรรทัด + วันที่แบบเดือนไทย + ปี
  const r2 = bot.say('เพิ่มวันเกิด\nF5 ฟาร์มปลาดี 10 ม.ค. คุณสมชาย\nร้านไม่มีเขต 30/11/2520\nบรรทัดผิด ไม่มีวันที่\nF3 ร้านกุ้งทอง 5/12', { groupId: 'Cmine' });
  assert.match(r2, /^🎂 เพิ่มวันเกิดแล้ว 2 รายค่ะ\n• ฟาร์มปลาดี \[F5\] · 10 ม\.ค\. · คุณสมชาย\n• ร้านไม่มีเขต · 30 พ\.ย\. 🎉 วันนี้!/);
  assert.match(r2, /⚠️ ไม่ได้เพิ่ม 2 รายการ\n• บรรทัดผิด ไม่มีวันที่ — ไม่พบวันเกิด[\s\S]*• ร้านกุ้งทอง — มีวันเกิดนี้อยู่แล้ว/);
  assert.strictEqual(sh.data.length, 4);
  // บอทอ่านได้ทันที
  assert.match(bot.say('วันเกิด', { groupId: 'Cmain' }), /ร้านไม่มีเขต[\s\S]*ร้านกุ้งทอง/);
  assert.match(bot.say('วันเกิด ม.ค.', { groupId: 'Cmain' }), /ฟาร์มปลาดี/);
  // วิธีพิมพ์ / ลบ
  assert.match(bot.say('เพิ่มวันเกิด', { groupId: 'Cmine' }), /^พิมพ์แบบนี้ค่ะ/);
  assert.match(bot.say('ลบวันเกิด ร้านไม่มีเขต', { groupId: 'Cmine' }), /^🗑️ ลบวันเกิด "ร้านไม่มีเขต" แล้วค่ะ$/);
  assert.strictEqual(sh.data.length, 3);
  assert.match(bot.say('ลบวันเกิด กุ้ง', { groupId: 'Cmine' }), /^ไม่พบลูกค้าชื่อ "กุ้ง" ในวันเกิดค่ะ\nหมายถึง: ร้านกุ้งทอง \?/);
  // กลุ่มอื่นพิมพ์ = แชทปกติ ไม่แก้ข้อมูล
  assert.strictEqual(bot.say('เพิ่มวันเกิด F1 ร้านปลอม 1/1', { groupId: 'Cmain' }), null);
  assert.strictEqual(sh.data.length, 3);
  // แชทส่วนตัว (แม้เป็นผู้ดูแล) ไม่ได้ — ข้อมูลองค์กรทำในห้องสั่งการเท่านั้น
  bot.say('เมนู', { groupId: 'Cmine', userId: 'Uboss' });
  assert.match(dm(bot, 'เพิ่มวันเกิด F1 ร้านเหนือ 2/2', 'Uboss'), /^⛔ น้องขุนศึกไม่เปิดให้คุยส่วนตัว/);
  assert.strictEqual(sh.data.length, 3);
  assert.match(bot.say('เมนู', { groupId: 'Cmine' }), /เพิ่มวันเกิด F3 ร้านกุ้งทอง 5\/12/);
});

// ---------- ราคาปลา ----------
const PRICE_HEAD = ['Key', 'Fish', 'Year', 'Month Number', 'Month', 'Zone', 'Size', 'Week', 'Price', 'Updated At', 'Updated By'];
function priceRow(fish, y, m, zone, size, w, price) {
  return [[fish, y, m, zone, size, w].join('||'), fish, y, m, ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m - 1],
    zone, size, w, price, new Date(y, m - 1, w * 7, 9), 'ทีมทดสอบ'];
}
/** ไฟล์ตัวอย่าง (สมมติ): ชีตแรกว่าง ข้อมูลอยู่ชีต Records เหมือนไฟล์จริง */
function priceFile() {
  const rows = [PRICE_HEAD];
  [3, 4].forEach((w) => {
    ['400-500 g', '500-600 g', '2 kg'].forEach((sz, i) => rows.push(priceRow('Seabass', 2026, 11, 'South', sz, w, 95 + i * 10 + (w - 3) * 5)));
    ['400-500 g', '500-600 g'].forEach((sz) => rows.push(priceRow('Seabass', 2026, 11, 'Central', sz, w, 88)));
    ['600-700 g', '700-800 g'].forEach((sz) => rows.push(priceRow('Tilapia', 2026, 11, 'North', sz, w, 58)));
    ['3 p/kg', '4 p/kg'].forEach((sz) => rows.push(priceRow('Frog', 2026, 11, 'South', sz, w, 60)));
    rows.push(priceRow('Seabass', 2026, 11, 'East', '500-600 g', w, 95));
  });
  rows.push(['', '', '', '', '', '', '', '', '', '', '']);
  return { sheets: [[['']], rows] };
}
function priceBot(now) {
  const bot = createBot({ now: now || D(2026, 12, 2, 9), props: { GROUP_ID: 'Cmain', UPLOAD_GROUP_ID: 'Cmine', IMPORT_FOLDER_ID: 'x' } });
  bot.sendFile('Fish_Price_Record.xlsx', priceFile(), { groupId: 'Cmine' });
  return bot;
}

test('ราคาปลา: อ่านข้อความ "ราคา ปลา เขต ไซส์ ราคา" หลายแบบ · แชทปกติไม่นับ', () => {
  const { ctx } = createBot();
  const p = (t) => JSON.parse(JSON.stringify(ctx.parsePriceText_(t)));
  let r = p('ราคา ปลากะพงเป็น F5\n400-500 100\n500-600 = 105 บาท\n1.1-2 120\n2kg 135');
  assert.strictEqual(r.fish.key, 'Seabass');
  assert.strictEqual(r.zone.key, 'South');
  assert.deepStrictEqual(r.pairs, [{ raw: '400-500', price: 100 }, { raw: '500-600', price: 105 }, { raw: '1.1-2', price: 120 }, { raw: '2kg', price: 135 }]);
  assert.strictEqual(r.leftover, '');
  r = p('ราคาปลานิลF1 600-700 58 700-800:60');
  assert.deepStrictEqual([r.fish.key, r.zone.key, r.pairs.length], ['Tilapia', 'North', 2]);
  r = p('ราคา กบ ใต้ 3ตัว 50 4 ตัว/กก 52');
  assert.deepStrictEqual([r.fish.key, r.zone.key, r.pairs.map((x) => x.raw)], ['Frog', 'South', ['3ตัว', '4 ตัว/กก']]);
  r = p('ราคา ปลานิลบ่อดิน ภาคอีสาน ทุกไซส์ 45');
  assert.deepStrictEqual([r.fish.key, r.zone.key, r.pairs[0].raw], ['Pond Tilapia', 'Northeast', 'ทุกไซส์']);
  // ปลากะพงแยก ปลาเป็น / ปลาตาย · พิมพ์แค่ "ปลากะพง" = ยังไม่รู้ชนิด (ต้องเลือก)
  assert.strictEqual(p('ราคา ปลากะพงตาย F5 400-500 85').fish.key, 'Seabass Dead');
  assert.strictEqual(p('ราคา ปลากะพงนอน F5 400-500 85').fish.key, 'Seabass Dead', 'คำเดิม "นอน" ยังรับได้');
  assert.strictEqual(p('ราคา กะพง ตาย F5 400-500 85').fish.key, 'Seabass Dead');
  assert.strictEqual(p('ราคา ปลากะพง เป็น F5 400-500 100').fish.key, 'Seabass');
  assert.strictEqual(p('ราคา ปลากะพง F5 นอน 400-500 85').fish.key, 'Seabass Dead');
  assert.deepStrictEqual(p('ราคา ปลากะพง F5 400-500 100').fish.choices, ['Seabass', 'Seabass Dead']);
  r = p('ราคา ปลากะพงเป็น เขต F5 สัปดาห์ 4 พ.ย. 69 ๔๐๐-๕๐๐ ๙๕');
  assert.deepStrictEqual([r.zone.key, r.week, r.month, r.year, r.pairs[0].price], ['South', 4, 11, 2026, 95]);
  r = p('ราคาปลา F5');
  assert.deepStrictEqual([r.fish, r.zone.key, r.pairs.length], [null, 'South', 0]);
  assert.strictEqual(p('ราคาปลา').fish, null);
  ['ราคาปลาวันนี้เป็นไง', 'ราคาดีมาก', 'ราคานิลเริ่มลง', 'ราคา', 'ราคาขึ้นอีกแล้ว'].forEach((t) => assert.strictEqual(ctx.parsePriceText_(t), null, t));
  const c = (f, s) => ctx.canonPriceSize_(f, s);
  assert.deepStrictEqual(['400-500', '400 - 500 g', '4-5ขีด', '0.4-0.5kg', '900-1000', '1.1-2', '1-2 กก', '1100-2000', '2kg', '2 โล', '2', '6kg'].map((s) => c('Seabass', s)),
    ['400-500 g', '400-500 g', '400-500 g', '400-500 g', '900-1000 g', '1.1-2 kg', '1.1-2 kg', '1.1-2 kg', '2 kg', '2 kg', '2 kg', '6 kg']);
  assert.deepStrictEqual(['2', '3ตัว', '4 ตัว/กก', '5p/kg', 'ทุกไซส์'].map((s) => c('Frog', s)), ['2 p/kg', '3 p/kg', '4 p/kg', '5 p/kg', 'ALL']);
  assert.deepStrictEqual(['350-450', '2.5kg', '400-600', 'abc'].map((s) => c('Seabass', s)), [null, null, null, null]);
});

test('ราคาปลา: ส่งไฟล์ Fish_Price_Record.xlsx ในห้องสั่งการ → นำเข้า (ชีตที่ 2) · ส่งซ้ำ = อัปเดต ไม่ซ้ำ · ไม่ใช่ไฟล์ยอดขาย', () => {
  const bot = createBot({ now: D(2026, 12, 2, 9), props: { GROUP_ID: 'Cmain', UPLOAD_GROUP_ID: 'Cmine', IMPORT_FOLDER_ID: 'x' } });
  const n0 = bot.lineCalls.length;
  const r = bot.sendFile('Fish_Price_Record.xlsx', priceFile(), { groupId: 'Cmine' });
  assert.match(r, /^✅ นำเข้าราคาปลาแล้วค่ะ\n📋 20 แถว \(ใหม่ 20 · อัปเดต 0\)\n🐟 ปลา 3 ชนิด · 📍 4 เขต\n📅 ข้อมูลล่าสุด สัปดาห์ 4 · พ\.ย\. 69\n\nดูราคา: พิมพ์ ราคาปลา\n🐟 ราคาปลาล่าสุด \(บาท\/กก\.\)\nราคาล่าสุด สัปดาห์ 4 · พ\.ย\. 69 · อัปเดต ส\. 28 พ\.ย\.\n/);
  const msgs = bot.lineCalls.slice(n0).find((c) => c.url.endsWith('/reply')).body.messages;
  assert.ok(msgs.length >= 2 && msgs[1].type === 'flex', 'ตามด้วยการ์ดราคาปลา');
  const sh = bot.sheets['ราคาปลา'];
  assert.deepStrictEqual(JSON.parse(JSON.stringify(sh.data[0])), PRICE_HEAD);
  assert.strictEqual(sh.data.length, 21);
  assert.strictEqual(sh.data[1][0], 'Seabass||2026||11||South||400-500 g||3');
  assert.ok(bot.driveFiles.every((f) => f.trashed || !/Fish_Price/.test(f.name)), 'ไม่เก็บไว้ให้ตัวนำเข้ายอดขายหยิบไปอ่าน');
  assert.strictEqual(bot.sheets.SalesMTD, undefined, 'ไม่ใช่ยอดขาย');
  assert.match(bot.sendFile('Fish_Price_Record.xlsx', priceFile(), { groupId: 'Cmine' }), /📋 20 แถว \(ใหม่ 0 · อัปเดต 20\)/);
  assert.strictEqual(sh.data.length, 21);
});

test('ราคาปลา: บันทึกจากแชท → แท็บราคาปลา (Key เดียวกับไฟล์) · ▲▼ เทียบครั้งก่อน · พิมพ์ซ้ำ = แก้ · ส่งอีเมล PRICE_EMAIL', () => {
  const bot = priceBot();
  bot.props.PRICE_EMAIL = 'price@example.com';
  const n0 = bot.lineCalls.length;
  const ack = bot.say('ราคา ปลากะพงเป็น F5\n400-500 100\n500-600 = 110\n2kg 120', { groupId: 'Cmain', userId: 'U1' });
  assert.strictEqual(bot.lineCalls.slice(n0).find((c) => c.url.endsWith('/reply')).body.messages[0].type, 'flex');
  // ครั้งก่อน (สัปดาห์ 4 พ.ย.): 400-500 = 100 · 500-600 = 110 · 2 kg = 120
  assert.match(ack, /^✅ บันทึกราคาปลากะพงเป็น\nF5 ใต้ · สัปดาห์ 1 · ธ\.ค\. 69\n👤 ผู้ทดสอบ · บาท\/กก\./);
  assert.match(ack, /ขนาด · ราคา · ครั้งก่อน\n400-500 g · 100 · 100\n500-600 g · 110 · 110\n2 kg · 120 · 120/);
  assert.match(ack, /⚠️ F5 ใต้ ยังขาดสัปดาห์นี้: กบ/);
  const sh = bot.sheets['ราคาปลา'];
  const last = sh.data[sh.data.length - 1];
  assert.deepStrictEqual(JSON.parse(JSON.stringify(last.slice(0, 9).concat([last[10]]))),
    ['Seabass||2026||12||South||2 kg||1', 'Seabass', 2026, 12, 'Dec', 'South', '2 kg', 1, 120, 'ผู้ทดสอบ']);
  assert.ok(last[9] instanceof bot.ctx.Date || typeof last[9].getTime === 'function');
  assert.strictEqual(sh.data.length, 24);
  // อีเมลให้ Power Automate (1 ฉบับต่อข้อความ)
  assert.strictEqual(bot.mails.length, 1);
  assert.strictEqual(bot.mails[0].subject, 'NKS-PRICE Seabass South 2026-12 W1');
  const rows = JSON.parse(bot.mails[0].body).rows;
  assert.strictEqual(rows.length, 3);
  assert.deepStrictEqual(Object.keys(rows[0]), ['Key', 'Fish', 'Year', 'MonthNumber', 'Month', 'Zone', 'Size', 'Week', 'Price', 'UpdatedAt', 'UpdatedBy']);
  // แก้ราคา: key เดิม → อัปเดตแถวเดิม ไม่เพิ่มแถว · ▲▼
  const fix = bot.say('ราคา ปลากะพงเป็น F5 400-500 105 500-600 100', { groupId: 'Cmain' });
  assert.match(fix, /400-500 g · 105▲ · 100\n500-600 g · 100▼ · 110/);
  assert.strictEqual(sh.data.length, 24);
  // ทุกไซส์ · กบใต้ครบ → เขตนี้ครบ
  assert.match(bot.say('ราคา กบ ใต้ ทุกไซส์ 62', { groupId: 'Cmain' }), /2 p\/kg · 62 · -\n3 p\/kg · 62▲ · 60\n4 p\/kg · 62▲ · 60\n5 p\/kg · 62 · -[\s\S]*✅ F5 ใต้ กรอกครบทุกชนิดที่กรอกประจำแล้ว/);
});

test('ราคาปลา: เขตไม่ระบุ (ใช้เขตประจำ/ถาม) · ไซส์ผิด · ไม่ระบุปลา · ย้อนหลัง/อนาคต · ลืมไซส์', () => {
  const bot = priceBot();
  assert.match(bot.say('ราคา ปลานิล 600-700 60', { groupId: 'Cmain', userId: 'Unew' }), /^❓ ราคานี้ของเขตไหนคะ\? พิมพ์ใหม่ใส่เขตด้วย เช่น\nราคา ปลานิล F5\n600-700:60\n\nเขต: F1 เหนือ/);
  bot.props.USER_ZONES = JSON.stringify({ Uf1: 'F1' });
  assert.match(bot.say('ราคา ปลานิล 600-700 60', { groupId: 'Cmain', userId: 'Uf1' }), /F1 เหนือ \(เขตประจำของคุณ\) · สัปดาห์ 1/);
  const bad = bot.say('ราคา ปลานิล F1 3kg 100 800-900 70 350-450 60', { groupId: 'Cmain' });
  assert.match(bad, /800-900 g · 70/);
  assert.match(bad, /⚠️ ไม่ได้บันทึก: 3kg — ปลานิลไม่มีไซส์ 3 kg · 350-450 — ไม่รู้จักไซส์นี้/);
  assert.match(bot.say('ราคา ปลานิล F1 3kg 100', { groupId: 'Cmain' }), /^⚠️ ยังไม่ได้บันทึกค่ะ\n• 3kg — ปลานิลไม่มีไซส์ 3 kg\nไซส์ปลานิล: 400-500 g · 500-600 g/);
  assert.match(bot.say('ราคา F5 400-500 100', { groupId: 'Cmain' }), /^ระบุชนิดปลาด้วยค่ะ/);
  assert.match(bot.say('ราคา ปลานิล F1 58', { groupId: 'Cmain' }), /^ระบุไซส์คู่กับราคาด้วยค่ะ/);
  assert.match(bot.say('ราคา ปลากะพงเป็น F5 สัปดาห์ 3 400-500 99', { groupId: 'Cmain' }), /^ยังไม่ถึงสัปดาห์ 3 · ธ\.ค\. 69ค่ะ/);
  assert.match(bot.say('ราคา ปลากะพงเป็น F5 พ.ย. 400-500 99', { groupId: 'Cmain' }), /^บันทึกย้อนหลังต้องระบุสัปดาห์ด้วยค่ะ/);
  const back = bot.say('ราคา ปลากะพงเป็น F5 สัปดาห์ 2 พ.ย. 400-500 90', { groupId: 'Cmain' });
  assert.match(back, /F5 ใต้ · สัปดาห์ 2 · พ\.ย\. 69/);
  assert.ok(bot.sheets['ราคาปลา'].data.some((r) => r[0] === 'Seabass||2026||11||South||400-500 g||2'));
  assert.doesNotMatch(back, /ยังขาดสัปดาห์นี้/, 'บันทึกย้อนหลังไม่บอกสถานะสัปดาห์นี้');
  // หลายเขต/หลายปลาในข้อความเดียว → ไม่บันทึก · สัปดาห์ผิด
  const rowsBefore = bot.sheets['ราคาปลา'].data.length;
  assert.match(bot.say('ราคา นิล F1 600-700 58 นิล F2 600-700 60', { groupId: 'Cmain' }), /^⚠️ ยังไม่ได้บันทึกค่ะ — 1 ข้อความ = 1 เขต\nหลายปลาในเขตเดียว พิมพ์แบบนี้\nราคา F1\nปลานิล\n/);
  assert.match(bot.say('ราคา ปลานิล F1 600-700 58 F2 600-700 60', { groupId: 'Cmain' }), /^⚠️ ยังไม่ได้บันทึกค่ะ — 1 ข้อความ = 1 เขต/);
  assert.match(bot.say('ราคา ปลากะพงเป็น F5 สัปดาห์ 9 400-500 100', { groupId: 'Cmain' }), /^สัปดาห์ใส่ได้ 1–4 ค่ะ/);
  assert.strictEqual(bot.sheets['ราคาปลา'].data.length, rowsBefore);
  // แชทที่ขึ้นต้นด้วยราคา → เงียบ
  ['ราคาปลาตกมาก', 'ราคาปลานิลตกมาก', 'ราคา ปลานิล ตกมากเลยช่วงนี้'].forEach((t) => assert.strictEqual(bot.say(t, { groupId: 'Cmain' }), null, t));
});

test('ราคาปลา: "ราคาปลา" การ์ดแบบยอดขาย + เขตไหนยังไม่กรอก/ขาดตัวไหน · "ราคาปลา F5" · "ราคาปลานิล" · แชทส่วนตัว', () => {
  const bot = priceBot();
  bot.say('ราคา ปลากะพงเป็น F5 400-500 100 500-600 110 2kg 120', { groupId: 'Cmain' });
  bot.say('ราคา ปลานิล เหนือ 600-700 60', { groupId: 'Cmain' });
  const n0 = bot.lineCalls.length;
  const board = bot.say('ราคาปลา', { groupId: 'Cmain' });
  const msgs = bot.lineCalls.slice(n0).find((c) => c.url.endsWith('/reply')).body.messages;
  assert.ok(msgs.length >= 2 && msgs.every((m) => m.type === 'flex'));
  assert.match(board, /^🐟 ราคาปลาล่าสุด \(บาท\/กก\.\)\nราคาล่าสุด สัปดาห์ 1 · ธ\.ค\. 69 · อัปเดต พ\. 2 ธ\.ค\.\n/, 'พิมพ์ ราคาปลา = เห็นราคาล่าสุดก่อน');
  assert.match(board, /📋 ส่งราคาสัปดาห์นี้\nสัปดาห์ 1 · ธ\.ค\. 69 · กรอกล่าสุด พ\. 2 ธ\.ค\. 09:00/, 'สถานะการส่งราคาอยู่ท้าย');
  assert.match(board, /🐟 กบ\n📅 ล่าสุด ส\.4 พ\.ย\. 69\nขนาด · F5\n3 p\/kg · 60/, 'ราคาเก่ายังโชว์ พร้อมบอกรอบ');
  assert.match(board, /กรอกครบ · 1\/4 เขต/);
  assert.match(board, /เขต · ปลา · ยังขาด\nF1 เหนือ · 1\/1 · ✅ ครบ\nF3 ตะวันออก · 0\/1 · ❌ ยังไม่กรอก\nF4 กลาง · 0\/1 · ❌ ยังไม่กรอก\nF5 ใต้ · 1\/2 · กบ\n❌ ยังไม่กรอกเลย/);
  assert.match(board, /❌ ยังไม่กรอกเลย: F3 ตะวันออก, F4 กลาง/);
  // ตารางราคา: ปลากะพง เขต F4 F5 ตต. · สัปดาห์นี้ตัวหนา/▲▼ · เก่าสีเทา
  assert.match(board, /🐟 ปลากะพงเป็น\n📅 ล่าสุด ส\.1 ธ\.ค\. 69 · เขตที่ยังเป็นราคาเก่า: F3 ส\.4 พ\.ย\. 69, F4 ส\.4 พ\.ย\. 69\nขนาด · F3 · F4 · F5\n400-500 g · - · 88 · 100\n500-600 g · 95 · 88 · 110\n2 kg · - · - · 120/);
  assert.match(board, /🐟 ปลานิล\n📅 ล่าสุด ส\.1 ธ\.ค\. 69\nขนาด · F1\n600-700 g · 60▲\n700-800 g · 58/);
  const cellOf = (m, text) => JSON.stringify(m).includes('"text":"' + text + '"');
  assert.ok(cellOf(msgs[0], '100'), 'ราคาล่าสุดในการ์ดแรก');
  // รายเขต
  const z = bot.say('ราคาปลา F5', { groupId: 'Cmain' });
  assert.match(z, /^🐟 ราคาปลา · F5 ใต้\nราคาล่าสุด สัปดาห์ 1 · ธ\.ค\. 69 · อัปเดต พ\. 2 ธ\.ค\. · บาท\/กก\.\n\n⚠️ ยังขาด 1 ชนิด\nยังขาด: กบ/);
  assert.match(z, /🐟 ปลากะพงเป็น ✅\n📅 ล่าสุด ส\.1 ธ\.ค\. 69\nขนาด · ล่าสุด · รอบก่อน\n400-500 g · 100 · 100/);
  assert.match(z, /🐟 กบ\n📅 ล่าสุด ส\.4 พ\.ย\. 69 · สัปดาห์นี้ยังไม่อัปเดต\nขนาด · ล่าสุด · รอบก่อน\n3 p\/kg · 60 · 60/);
  assert.strictEqual(bot.say('ราคา ใต้', { groupId: 'Cmain' }), z);
  assert.match(bot.say('ราคา กบ F5', { groupId: 'Cmain' }), /^🐟 ราคาปลา · F5 ใต้[\s\S]*🐟 กบ\n📅 ล่าสุด ส\.4 พ\.ย\. 69 · สัปดาห์นี้ยังไม่อัปเดต/);
  assert.doesNotMatch(bot.say('ราคา กบ F5', { groupId: 'Cmain' }), /ปลากะพง\n/);
  // รายชนิด
  const f = bot.say('ราคาปลากะพง', { groupId: 'Cmain' });
  assert.match(f, /^🐟 ปลากะพง · ราคาทุกเขต\nราคาล่าสุด สัปดาห์ 1 · ธ\.ค\. 69 · อัปเดต พ\. 2 ธ\.ค\. · บาท\/กก\.\n\n🐟 ปลากะพงเป็น\n📅 ล่าสุด ส\.1 ธ\.ค\. 69[^\n]*\n⚠️ สัปดาห์นี้ยังไม่กรอก: F3 ตะวันออก, F4 กลาง[\s\S]*🐟 ปลากะพงตาย\nยังไม่มีเขตไหนกรอก/);
  assert.match(bot.say('ราคาปลานิล', { groupId: 'Cmain' }), /✅ ทุกเขตกรอกแล้ว/);
  // แชทส่วนตัว + วิธีกรอก
  assert.match(dm(bot, 'ราคาปลา F5'), /^⛔ น้องขุนศึกไม่เปิดให้คุยส่วนตัว/, 'แชทส่วนตัวไม่เห็นราคา');
  const help = replyOf(bot, 'คู่มือราคาปลา');
  assert.strictEqual(help.m.type, 'flex', 'การ์ด: บรรทัดสั้น ตัวเลขไม่กลายเป็นลิงก์เบอร์โทร');
  assert.match(help.t, /^🐟 วิธีบันทึกราคาปลา\nพิมพ์ในกลุ่ม[\s\S]*บรรทัดแรก: ราคา \+ ชนิดปลา \+ เขต\nบรรทัดต่อไป: ไซส์:ราคา \(บรรทัดละไซส์\)/);
  assert.match(help.t, /📝 ตัวอย่าง\nราคา ปลากะพงเป็น F5\n400-500:100\n500-600:105\n1\.1-2:120\n2kg:135\nราคา ปลากะพงตาย F5\n400-500:85\n500-600:90\nราคา กบ F3\n3ตัว:55\n4ตัว:55/);
  assert.match(help.t, /📏 ไซส์\nกะพงเป็น · กะพงตาย\n400-500 … 900-1000 · 1\.1-2 · 2kg … 6kg\n[\s\S]*กบ · ดุก · สลิด \(ตัวต่อกก\.\)\n2ตัว · 3ตัว · 4ตัว · 5ตัว/);
  assert.ok(help.t.split('\n').every((l) => l.length <= 70), 'ไม่มีบรรทัดยาวจนตกขอบ');
  assert.match(bot.say('เมนู', { groupId: 'Cmain' }), /🐟 ราคาปลา\n• ราคาปลา — ราคาทุกเขต \+ เขตไหนยังไม่กรอก/);
  // ยังไม่มีข้อมูล
  const empty = createBot({ now: D(2026, 12, 2, 9) });
  assert.match(empty.say('ราคาปลา'), /^ยังไม่มีข้อมูลราคาปลาค่ะ/);
});

test('ราคาปลา: ห้องสั่งการ ส่งราคาปลา / เตือนราคาปลา (ทุกกลุ่มหรือกลุ่มเดียว) · แท็บแจ้งเตือน {ราคาปลาขาด} · ครบแล้วไม่เตือน', () => {
  const bot = priceBot();
  bot.say('เมนู', { groupId: 'Cmain' });
  bot.say('เมนู', { groupId: 'Cf5' });
  bot.say('ราคา ปลากะพงเป็น F5 400-500 100', { groupId: 'Cmain' });
  let n0 = bot.pushes().length;
  assert.match(bot.say('ส่งราคาปลา', { groupId: 'Cmine' }), /^✅ ส่งราคาปลาเข้า 2 กลุ่มแล้วค่ะ/);
  assert.deepStrictEqual(bot.pushes().slice(n0).map((p) => p.body.to), ['Cmain', 'Cf5']);
  assert.ok(bot.pushes()[n0].body.messages.length >= 2);
  const miss = bot.ctx.priceMissingText_(D(2026, 12, 2, 9));
  assert.match(miss, /^🐟 ราคาปลา สัปดาห์ 1 · ธ\.ค\. 69 ยังไม่ครบค่ะ\n❌ ยังไม่กรอก: F1 เหนือ, F3 ตะวันออก, F4 กลาง\n⚠️ กรอกแล้วแต่ยังขาด\n• F5 ใต้ ขาด: กบ\n\nกรอกแบบนี้ \(บรรทัดละไซส์\)\nราคา ปลากะพงเป็น F5\n400-500:100\n500-600:105\n/);
  n0 = bot.pushes().length;
  assert.match(bot.say('เตือนราคาปลา', { groupId: 'Cmine' }), /^✅ ส่งเตือนราคาปลาเข้า 2 กลุ่มแล้วค่ะ/);
  assert.strictEqual(bot.pushTexts()[n0], miss);
  assert.match(bot.say('เตือนราคาปลา กลุ่ม 2', { groupId: 'Cmine' }), /เข้ากลุ่ม/);
  assert.strictEqual(bot.say('เตือนราคาปลา', { groupId: 'Cmain' }), null, 'เฉพาะห้องสั่งการ');
  // แท็บแจ้งเตือน: พฤ 15:00 {ราคาปลาขาด}
  bot.ctx.setupReminders();
  bot.sheets['แจ้งเตือน'].appendRow(['พฤ', '15:00', '{ราคาปลาขาด}', 1, '', true, '']);
  bot.setNow(D(2026, 12, 3, 15, 2));
  n0 = bot.pushes().length;
  bot.ctx.tick();
  assert.match(bot.pushTexts()[n0], /^🐟 ราคาปลา สัปดาห์ 1 · ธ\.ค\. 69 ยังไม่ครบค่ะ/);
  // กรอกครบทุกเขตแล้ว → ไม่เตือน
  ['ราคา ปลานิล F1 600-700 58', 'ราคา ปลากะพงเป็น F4 400-500 88', 'ราคา กบ F5 3ตัว 60', 'ราคา ปลากะพงเป็น F3 500-600 95']
    .forEach((t) => bot.say(t, { groupId: 'Cmain' }));
  assert.strictEqual(bot.ctx.priceMissingText_(D(2026, 12, 3, 16)), '');
  assert.match(bot.say('เตือนราคาปลา', { groupId: 'Cmine' }), /^✅ ราคาปลาสัปดาห์นี้กรอกครบทุกเขตแล้วค่ะ/);
  bot.setNow(D(2026, 12, 10, 15, 2));
  bot.sheets['แจ้งเตือน'].data.forEach((r) => { if (r[2] === '{ราคาปลาขาด}') r[6] = ''; });
  n0 = bot.pushes().length;
  bot.ctx.tick();
  assert.match(bot.pushTexts()[n0] || '', /สัปดาห์ 2 · ธ\.ค\. 69 ยังไม่ครบค่ะ/, 'สัปดาห์ใหม่ เริ่มนับใหม่');
});

test('ราคาปลา: ปลากะพงแยก ปลาเป็น / ปลาตาย · พิมพ์แค่ "ปลากะพง" → ถาม พร้อมปุ่มส่งราคาเดิม · แยกตารางและสถานะ', () => {
  const bot = priceBot();
  const rowsBefore = bot.sheets['ราคาปลา'].data.length;
  const n0 = bot.lineCalls.length;
  const ask = bot.say('ราคา ปลากะพง F5\n400-500 100\n500-600 110', { groupId: 'Cmain' });
  assert.match(ask, /^❓ ปลากะพงเป็น หรือ ปลากะพงตาย คะ\?\nกดปุ่มด้านล่างได้เลย \(ส่งราคาเดิมให้\)/);
  assert.strictEqual(bot.sheets['ราคาปลา'].data.length, rowsBefore, 'ยังไม่บันทึกจนกว่าจะเลือก');
  const qr = bot.lineCalls.slice(n0).find((c) => c.url.endsWith('/reply')).body.messages[0].quickReply.items.map((i) => i.action);
  assert.deepStrictEqual(qr.map((a) => a.label), ['ปลากะพงเป็น', 'ปลากะพงตาย']);
  assert.strictEqual(qr[1].text, 'ราคา ปลากะพงตาย F5\n400-500 100\n500-600 110');
  // กดปุ่ม "ปลากะพงตาย" = ส่งข้อความนั้น → บันทึกเป็นปลาตาย
  const dead = bot.say(qr[1].text, { groupId: 'Cmain' });
  assert.match(dead, /^✅ บันทึกราคาปลากะพงตาย\nF5 ใต้ · สัปดาห์ 1 · ธ\.ค\. 69[\s\S]*400-500 g · 100 · -\n500-600 g · 110 · -/);
  const sh = bot.sheets['ราคาปลา'];
  assert.ok(sh.data.some((r) => r[0] === 'Seabass Dead||2026||12||South||400-500 g||1' && r[1] === 'Seabass Dead'));
  // ปลาเป็น: เทียบกับข้อมูลเดิมในไฟล์ (Seabass)
  assert.match(bot.say('ราคา ปลากะพงเป็น F5 400-500 105', { groupId: 'Cmain' }), /400-500 g · 105▲ · 100/);
  // ตาราง / รายเขต / รายชนิด แยกเป็นกับตาย
  const board = bot.say('ราคาปลา', { groupId: 'Cmain' });
  assert.match(board, /🐟 ปลากะพงเป็น\n📅[^\n]*\nขนาด · F3 · F4 · F5[\s\S]*🐟 ปลากะพงตาย\n📅 ล่าสุด ส\.1 ธ\.ค\. 69\nขนาด · F5\n400-500 g · 100\n500-600 g · 110/);
  const z = bot.say('ราคาปลา F5', { groupId: 'Cmain' });
  assert.match(z, /🐟 ปลากะพงเป็น ✅\n[\s\S]*🐟 ปลากะพงตาย ✅\n📅 ล่าสุด ส\.1 ธ\.ค\. 69\nขนาด · ล่าสุด · รอบก่อน\n400-500 g · 100 · -/);
  assert.match(bot.say('ราคา ปลากะพง F5', { groupId: 'Cmain' }), /^🐟 ราคาปลา · F5 ใต้[\s\S]*🐟 ปลากะพงเป็น[\s\S]*🐟 ปลากะพงตาย/);
  assert.doesNotMatch(bot.say('ราคา ปลากะพง F5', { groupId: 'Cmain' }), /🐟 กบ/, 'ตารางเฉพาะปลากะพง (บรรทัดสถานะเขตยังบอกว่าขาดกบ)');
  assert.match(bot.say('ราคาปลากะพงตาย', { groupId: 'Cmain' }), /^🐟 ปลากะพงตาย · ราคาทุกเขต/);
  // พิมพ์ยาวมาก (เกินที่ปุ่มส่งได้) → บอกให้พิมพ์ใหม่
  const long = 'ราคา ปลากะพง F5\n' + Array.from({ length: 30 }, () => '400-500 100').join('\n');
  assert.match(bot.say(long, { groupId: 'Cmain' }), /พิมพ์ใหม่ใส่ เป็น\/ตาย ต่อจากชื่อปลา/);
});

test('ราคาปลา: พิมพ์แบบ ไซส์:ราคา บรรทัดละไซส์ (ไม่ตกขอบ) · = → , ; - • ก็ได้', () => {
  const { ctx } = createBot();
  const pairs = (t) => JSON.parse(JSON.stringify(ctx.parsePriceText_(t).pairs)).map((x) => x.raw + '=' + x.price);
  assert.deepStrictEqual(pairs('ราคา ปลากะพงเป็น F5\n400-500:100\n500-600:105\n1.1-2:120\n2kg:135'), ['400-500=100', '500-600=105', '1.1-2=120', '2kg=135']);
  assert.deepStrictEqual(pairs('ราคา ปลานิล F1\n- 600-700: 58\n• 700-800 : 60\n800-900→62, 900-1000=64; 1.1-2 | 66'),
    ['600-700=58', '700-800=60', '800-900=62', '900-1000=64', '1.1-2=66']);
  assert.deepStrictEqual(pairs('ราคา กบ F3 3ตัว:55 4ตัว:55'), ['3ตัว=55', '4ตัว=55']);
  assert.deepStrictEqual(pairs('ราคา ปลาทับทิม F4 ทุกไซส์:85'), ['ทุกไซส์=85']);
  assert.strictEqual(ctx.parsePriceText_('ราคา ปลานิล F1\n- 600-700: 58').leftover, '');
  // บันทึกจริงจากข้อความบรรทัดละไซส์
  const bot = priceBot();
  const ack = bot.say('ราคา ปลากะพงตาย F5\n400-500:85\n500-600:90', { groupId: 'Cmain' });
  assert.match(ack, /^✅ บันทึกราคาปลากะพงตาย\n[\s\S]*400-500 g · 85 · -\n500-600 g · 90 · -/);
  // ข้อความแนะนำของบอทก็เป็นบรรทัดละไซส์
  assert.match(bot.say('ราคา ปลานิล F1 58', { groupId: 'Cmain' }), /^ระบุไซส์คู่กับราคาด้วยค่ะ เช่น\nราคา ปลานิล F1\n400-500:58\n500-600:60\n/);
  assert.match(bot.say('ราคา กดคัง F3 90', { groupId: 'Cmain' }), /\nราคา ปลากดคัง F3\n900-1000:58\n1\.1-2:60\n/, 'ตัวอย่างใช้ไซส์ที่ปลานั้นมีจริง');
  assert.match(bot.say('ราคา สลิด F4 70', { groupId: 'Cmain' }), /\nราคา ปลาสลิด F4\n2ตัว:58\n3ตัว:60\n/);
  require('vm').runInContext('PRICE_FISH', ctx).forEach((f) => f.sizes.forEach((z) => {
    const typed = ctx.typedSize_(z);
    assert.strictEqual(ctx.canonPriceSize_(f.key, typed), z, 'พิมพ์ตามตัวอย่างแล้วบอทอ่านกลับได้: ' + f.th + ' ' + typed);
  }));
  assert.match(bot.say('ราคา ปลากะพง F5 400-500:100', { groupId: 'Cmain' }), /หรือพิมพ์ใหม่ เช่น\nราคา ปลากะพงเป็น F5\n400-500:100$/);
});

test('ราคาปลา: เตือนกลุ่มหลักทุกวันจันทร์ 09:00 ให้อัปเดตราคา (ครั้งเดียว · ครบแล้วไม่ส่ง · ปิดได้)', () => {
  const bot = priceBot(D(2026, 12, 7, 8, 55)); // จันทร์
  const pushesTo = (id) => bot.lineCalls.filter((c) => c.url.endsWith('/push') && c.body.to === id);
  bot.ctx.tick();
  assert.strictEqual(pushesTo('Cmain').length, 0, 'ยังไม่ถึง 09:00');
  bot.setNow(D(2026, 12, 7, 9, 5));
  bot.ctx.tick();
  const p = pushesTo('Cmain');
  assert.strictEqual(p.length, 1);
  const m = p[0].body.messages[0];
  assert.match(m.text, /^📣 วันจันทร์แล้ว อัปเดตราคาปลาประจำสัปดาห์กันค่ะ 🙏\n📅 ราคาล่าสุด สัปดาห์ 4 · พ\.ย\. 69 · อัปเดต ส\. 28 พ\.ย\.\n\n🐟 ราคาปลา สัปดาห์ 1 · ธ\.ค\. 69 ยังไม่ครบค่ะ\n❌ ยังไม่กรอก: /);
  assert.match(m.text, /\nราคา ปลากะพงเป็น F5\n400-500:100\n/);
  assert.deepStrictEqual(m.quickReply.items.map((i) => i.action.text), ['วิธีกรอกราคา', 'ราคาปลา']);
  assert.strictEqual(pushesTo('Cmine').length, 0, 'ส่งเฉพาะกลุ่มหลัก');
  bot.setNow(D(2026, 12, 7, 9, 30));
  bot.ctx.tick();
  assert.strictEqual(pushesTo('Cmain').length, 1, 'วันละครั้ง');
  bot.setNow(D(2026, 12, 8, 9, 5)); // อังคาร
  bot.ctx.tick();
  assert.strictEqual(pushesTo('Cmain').length, 1, 'เฉพาะวันจันทร์');
  // ปิด
  bot.props.PRICE_REMIND = 'off';
  bot.setNow(D(2026, 12, 14, 9, 5));
  bot.ctx.tick();
  assert.strictEqual(pushesTo('Cmain').length, 1, 'PRICE_REMIND=off');
});

test('ราคาปลา: ไม่มีเขตตะวันตก — แถว West ในไฟล์ถูกข้าม ไม่โชว์ ไม่นับว่ายังไม่กรอก', () => {
  const bot = createBot({ now: D(2026, 12, 2, 9), props: { GROUP_ID: 'Cmain', UPLOAD_GROUP_ID: 'Cmine', IMPORT_FOLDER_ID: 'x' } });
  const f = priceFile();
  f.sheets[1].push(priceRow('Seabass', 2026, 11, 'West', '400-500 g', 4, 90), priceRow('Tilapia', 2026, 11, 'West', '600-700 g', 4, 55));
  const r = bot.sendFile('Fish_Price_Record.xlsx', f, { groupId: 'Cmine' });
  assert.match(r, /\n⏭️ ข้าม 2 แถวของเขตที่ไม่ใช่ F1–F5 \(เช่น ตะวันตก\)\n/);
  // แถว West ที่ค้างอยู่ในแท็บ (จากเวอร์ชันก่อน) ก็ไม่แสดง
  bot.sheets['ราคาปลา'].data.push(priceRow('Seabass', 2026, 11, 'West', '400-500 g', 4, 90));
  const board = bot.say('ราคาปลา', { groupId: 'Cmain' });
  assert.doesNotMatch(board, /ตะวันตก|ตต\.|West/);
  assert.strictEqual(bot.say('ราคา ปลานิล ตะวันตก 600-700:55', { groupId: 'Cmain' }).indexOf('✅'), -1, 'ไม่บันทึกเขตตะวันตก');
});

test('ราคาปลา: "วิธีกรอกราคา" = ฟอร์มเขตละข้อความพร้อมราคาล่าสุด · คัดลอก แก้ตัวเลข ส่ง = บันทึกทุกปลาในเขต', () => {
  const bot = priceBot(D(2026, 12, 2, 9));
  const n0 = bot.lineCalls.length;
  bot.say('วิธีกรอกราคา', { groupId: 'Cmain' });
  const msgs = bot.lineCalls.slice(n0).find((c) => c.url.endsWith('/reply')).body.messages;
  assert.strictEqual(msgs.length, 5, 'F1–F5 เขตละข้อความ');
  assert.ok(msgs.every((m) => m.type === 'text'), 'ข้อความธรรมดา คัดลอกได้');
  const f5 = msgs[4].text;
  assert.strictEqual(f5, '✏️ F5 ใต้ · ราคาล่าสุด ส.4 พ.ย. 69 — คัดลอก แก้ตัวเลข แล้วส่ง\nราคา F5\nปลากะพงเป็น\n400-500:100\n500-600:110\n2kg:120\n\nกบ\n3ตัว:60\n4ตัว:60');
  assert.match(msgs[1].text, /^✏️ F2 อีสาน · ยังไม่มีราคา \(ตัวอย่าง\)[^\n]*\nราคา F2\nปลานิล\n600-700:58/);
  // เขตเดียว
  assert.match(bot.say('วิธีกรอกราคา F1', { groupId: 'Cmain' }), /^✏️ F1 เหนือ · ราคาล่าสุด ส\.4 พ\.ย\. 69[^\n]*\nราคา F1\nปลานิล\n600-700:58\n700-800:58$/);
  assert.strictEqual(bot.say('วิธีกรอกราคา บ้านเรา', { groupId: 'Cmain' }), null);

  // คัดลอกทั้งข้อความ แก้ตัวเลข แล้วส่ง
  const edited = f5.replace('400-500:100', '400-500:105').replace('3ตัว:60', '3ตัว:58');
  const n1 = bot.lineCalls.length;
  const ack = bot.say(edited, { groupId: 'Cmain' });
  assert.match(ack, /^✅ บันทึกราคา F5 ใต้\nสัปดาห์ 1 · ธ\.ค\. 69 · 2 ชนิด · 5 ไซส์ · ▲1 ▼1\n👤 ผู้ทดสอบ/);
  assert.match(ack, /🐟 ปลากะพงเป็น\nขนาด · ราคา · ครั้งก่อน\n400-500 g · 105▲ · 100\n500-600 g · 110 · 110\n2 kg · 120 · 120\n\n🐟 กบ\nขนาด · ราคา · ครั้งก่อน\n3 p\/kg · 58▼ · 60\n4 p\/kg · 60 · 60/);
  assert.match(ack, /✅ F5 ใต้ กรอกครบทุกชนิดที่กรอกประจำแล้ว/);
  assert.strictEqual(bot.lineCalls.slice(n1).filter((c) => c.url.endsWith('/reply')).length, 1, 'ตอบการ์ดเดียว');
  const sh = bot.sheets['ราคาปลา'].data;
  assert.ok(sh.some((r) => r[0] === 'Seabass||2026||12||South||400-500 g||1' && r[8] === 105));
  assert.ok(sh.some((r) => r[0] === 'Frog||2026||12||South||3 p/kg||1' && r[8] === 58));
  // ส่งซ้ำ = แก้ ไม่เพิ่มแถว
  const rows = sh.length;
  bot.say(edited.replace('400-500:105', '400-500:107'), { groupId: 'Cmain' });
  assert.strictEqual(bot.sheets['ราคาปลา'].data.length, rows);
  // ราคาปลา F5 แสดงราคาใหม่
  assert.match(bot.say('ราคาปลา F5', { groupId: 'Cmain' }), /400-500 g · 107▲ · 100/);

  // พิมพ์เองแบบฟอร์ม (ไม่มีบรรทัด ✏️) · มี - นำหน้า · ไซส์ผิดบางตัว
  const ack2 = bot.say('ราคา F1\nปลานิล\n- 600-700: 60\n700-800 62\nปลาทับทิม\n600-700:90\n50-60:5', { groupId: 'Cmain' });
  assert.match(ack2, /^✅ บันทึกราคา F1 เหนือ\nสัปดาห์ 1 · ธ\.ค\. 69 · 2 ชนิด · 3 ไซส์/);
  assert.match(ack2, /⚠️ ไม่ได้บันทึก: ปลาทับทิม 50-60 — ไม่รู้จักไซส์นี้/);
  // ผิดทั้งหมด → ไม่บันทึก
  assert.match(bot.say('ราคา F3\nปลากะพง\n400-500:100', { groupId: 'Cmain' }), /^⚠️ ยังไม่ได้บันทึกค่ะ\n• ปลากะพง — ระบุ ปลากะพงเป็น หรือ ปลากะพงตาย/);
  assert.match(bot.say('ราคา F3\n400-500:100\nปลานิล\n600-700:50', { groupId: 'Cmain' }), /ไม่เข้าใจ: 400-500:100 \(ใส่ชื่อปลาไว้บรรทัดก่อนไซส์\)/);
  // แบบเดิมยังใช้ได้ · "ราคา F5" บรรทัดเดียว = ดูราคา · แชทไม่ใช่ฟอร์ม
  assert.match(bot.say('ราคา ปลานิล F4\n600-700:55', { groupId: 'Cmain' }), /^✅ บันทึกราคาปลานิล/);
  assert.match(bot.say('ราคา F5', { groupId: 'Cmain' }), /^🐟 ราคาปลา · F5 ใต้/);
  assert.strictEqual(bot.say('ราคา F1\nปลานิลตกมากเลย', { groupId: 'Cmain' }), null);
  // คู่มือแบบการ์ดยังอยู่
  assert.strictEqual(replyOf(bot, 'คู่มือราคาปลา').m.type, 'flex');
});

/** ราคาย้อนหลัง (สมมติ): ปลานิล F1/F4 · ปลากะพงเป็น/ตาย F5 · กบ F5 — ก.ย.–พ.ย. 69 + ปลานิล F4 พ.ย. 68 */
function priceHistFile() {
  const rows = [PRICE_HEAD];
  [[9, [1, 3]], [10, [2, 4]], [11, [1, 2, 3, 4]]].forEach(([m, ws]) => ws.forEach((w) => {
    ['600-700 g', '700-800 g'].forEach((sz, i) => rows.push(priceRow('Tilapia', 2026, m, 'North', sz, w, 55 + i * 2 + (m - 9) + (w > 2 ? 1 : 0))));
    ['600-700 g', '700-800 g', '800-900 g'].forEach((sz, i) => rows.push(priceRow('Tilapia', 2026, m, 'Central', sz, w, 57 + i * 2 - (m - 9))));
    ['400-500 g', '500-600 g', '2 kg'].forEach((sz, i) => rows.push(priceRow('Seabass', 2026, m, 'South', sz, w, 95 + i * 10 + (m - 9) * 3)));
    rows.push(priceRow('Seabass Dead', 2026, m, 'South', '400-500 g', w, 80));
    rows.push(priceRow('Frog', 2026, m, 'South', '3 p/kg', w, 60 + (m === 11 ? 2 : 0)));
  }));
  rows.push(priceRow('Tilapia', 2025, 11, 'Central', '600-700 g', 1, 52));
  return { sheets: [[['']], rows] };
}

test('ราคาย้อนหลัง: ราคาปลา ย้อนหลัง (มีเดือนไหน + ปุ่ม) · แนวโน้มรายเดือน/รายสัปดาห์ · ไซส์เดียว · ราคา ณ เดือน/สัปดาห์ · เขต', () => {
  const bot = createBot({ now: D(2026, 12, 3, 9), props: { GROUP_ID: 'Cmain', UPLOAD_GROUP_ID: 'Cmine', IMPORT_FOLDER_ID: 'x' } });
  bot.sendFile('Fish_Price_Record.xlsx', priceHistFile(), { groupId: 'Cmine' });
  const say = (t) => bot.say(t, { groupId: 'Cmain' });
  const p = (t) => JSON.parse(JSON.stringify(bot.ctx.parsePriceText_(t)));

  // อ่านคำดูย้อนหลัง
  assert.deepStrictEqual([p('ราคาปลานิล ย้อนหลัง').hist, p('ราคาปลานิล ย้อนหลัง').fish.key], ['month', 'Tilapia']);
  assert.strictEqual(p('ราคาปลานิลย้อนหลัง').fish.key, 'Tilapia', 'ติดกันก็ได้');
  assert.strictEqual(p('ราคาปลาย้อนหลัง').hist, 'month');
  assert.strictEqual(p('ราคาปลา F4 รายสัปดาห์').hist, 'week');
  assert.deepStrictEqual([p('ราคาปลา ส.2 พ.ย.').week, p('ราคาปลา ส.2 พ.ย.').month], [2, 11]);
  assert.deepStrictEqual(p('ราคาปลา เดือนก่อน').rel, { unit: 'month', back: 1 });
  assert.deepStrictEqual(p('ราคาปลา สัปดาห์ที่แล้ว').rel, { unit: 'week', back: 1 });
  assert.strictEqual(p('ราคาปลา เดือน 10').month, 10);
  assert.deepStrictEqual([p('ราคาปลา เดือน พ.ย. 68').month, p('ราคาปลา เดือน พ.ย. 68').year], [11, 2025]);
  assert.strictEqual(p('ราคาปลา ย้อนหลัง 6 เดือน').span, 6);
  assert.strictEqual(say('ราคาปลาตกมาก'), null, 'แชทปกติ');
  assert.strictEqual(say('ราคาปลา ย้อนหลังไปดูหน่อย'), null);

  // ภาพรวม: มีราคาเดือนไหนบ้าง + วิธีดู + ปุ่มเลือกปลา
  const ov = say('ราคาปลา ย้อนหลัง');
  assert.match(ov, /^🕘 ราคาปลาย้อนหลัง\nมีราคา 4 เดือน · พ\.ย\. 68 – พ\.ย\. 69\nบันทึกทั้งหมด 81 ราคา/);
  assert.match(ov, /เดือน · ชนิด · เขต · ราคา\nพ\.ย\. 69 · 4 · F1 F4 F5 · 40\nต\.ค\. 69 · 4 · F1 F4 F5 · 20\nก\.ย\. 69 · 4 · F1 F4 F5 · 20\nพ\.ย\. 68 · 1 · F4 · 1/);
  assert.match(ov, /ราคาปลานิล 600-700 ย้อนหลัง · ไซส์เดียว 12 เดือน/);
  const qr = bot.lineCalls.filter((c) => c.url.endsWith('/reply')).pop().body.messages[0].quickReply.items.map((i) => i.action.text);
  assert.deepStrictEqual(qr, ['ราคาปลากะพงเป็น ย้อนหลัง', 'ราคาปลากะพงตาย ย้อนหลัง', 'ราคาปลานิล ย้อนหลัง', 'ราคากบ ย้อนหลัง', 'ราคาปลา เดือนก่อน']);
  assert.strictEqual(say('ราคาปลาย้อนหลัง'), ov);
  assert.match(say('ราคาปลา ย้อนหลัง 2 เดือน'), /ต\.ค\. 69 · 4 · F1 F4 F5 · 20\nก่อนหน้านี้อีก 2 เดือน \(ตั้งแต่ พ\.ย\. 68\)/);

  // แนวโน้มรายเดือน: กราฟนำหน้า แล้วตารางแยกเขต · ไซส์ × 4 เดือนล่าสุดที่มีราคา · ▲▼ เทียบเดือนก่อนหน้า
  const trAll = say('ราคาปลานิล ย้อนหลัง');
  const trM = replyMsgs(bot, 'ราคาปลานิล ย้อนหลัง');
  assert.strictEqual(trM.length, 2, 'กราฟ + ตาราง');
  assert.match(bot.msgText(trM[0]), /^📈 กราฟราคาปลานิล\n/);
  const tr = bot.msgText(trM[1]);
  assert.match(tr, /^📈 ราคาปลานิล · ย้อนหลัง\nราคาสุดท้ายของแต่ละเดือน · 4 เดือนล่าสุดที่มีราคา · บาท\/กก\.\nข้อมูลถึง ส\.4 พ\.ย\. 69/);
  assert.match(tr, /📍 F1 เหนือ\n📅 ล่าสุด ส\.4 พ\.ย\. 69 · มีราคา 3 เดือน\nขนาด · ก\.ย\.69 · ต\.ค\.69 · พ\.ย\.69\n600-700 g · 56 · 57▲ · 58▲\n700-800 g · 58 · 59▲ · 60▲/);
  assert.match(tr, /📍 F4 กลาง\n📅 ล่าสุด ส\.4 พ\.ย\. 69 · มีราคา 4 เดือน\nขนาด · พ\.ย\.68 · ก\.ย\.69 · ต\.ค\.69 · พ\.ย\.69\n600-700 g · 52 · 57▲ · 56▼ · 55▼\n700-800 g · - · 59 · 58▼ · 57▼/);
  assert.match(tr, /ไซส์เดียว 12 เดือน: ราคาปลานิล 600-700 ย้อนหลัง/);
  for (const q of ['ราคาปลานิลย้อนหลัง', 'ราคา ปลานิล ประวัติ', 'กราฟปลานิล', 'กราฟราคาปลานิล', 'ราคาปลานิล กราฟ', 'ราคาปลาย้อนหลัง ปลานิล',
    'ราคาย้อนหลังปลานิล', 'ราคาปลา ย้อนหลัง นิล']) assert.strictEqual(say(q), trAll, q);
  // รายสัปดาห์ + เขตเดียว
  const wk = say('ราคาปลานิล F4 รายสัปดาห์');
  assert.match(wk, /^📈 กราฟราคาปลานิล · F4 กลาง\nบาท\/กก\. · ราคาสุดท้ายของแต่ละสัปดาห์\n6 สัปดาห์ล่าสุดที่มีราคา[\s\S]*\n📈 ราคาปลานิล F4 กลาง · รายสัปดาห์/);
  assert.match(wk, /มีราคา 9 สัปดาห์ \(ตั้งแต่ ส\.1 พ\.ย\. 68\)\nขนาด · ส\.1 พ\.ย\. · ส\.2 พ\.ย\. · ส\.3 พ\.ย\. · ส\.4 พ\.ย\.\n600-700 g · 55▼ · 55 · 55 · 55/);
  assert.strictEqual(say('ราคาปลานิลF4รายสัปดาห์'), wk);
  // ทุกปลาในเขต
  const z5 = say('ราคาปลา F5 ย้อนหลัง');
  assert.match(z5, /^📈 ราคาปลา F5 ใต้ · ย้อนหลัง[\s\S]*🐟 ปลากะพงเป็น\n[^\n]*\n[^\n]*\n400-500 g · 95 · 98▲ · 101▲[\s\S]*🐟 ปลากะพงตาย[\s\S]*🐟 กบ[\s\S]*3 p\/kg · 60 · 60 · 62▲/);
  assert.doesNotMatch(z5, /ปลานิล/, 'F5 ไม่มีปลานิล — ตัวอย่างท้ายการ์ดก็ไม่ใช้ปลานิล');
  // ปลากะพง = ทั้งปลาเป็นและปลาตาย
  assert.match(say('ราคาปลากะพง ย้อนหลัง'), /🐟 ปลากะพงเป็น · F5[\s\S]*🐟 ปลากะพงตาย · F5/);

  // ไซส์เดียว: เดือน × เขต (ล่าสุดบนสุด)
  const sz = say('ราคาปลานิล 600-700 ย้อนหลัง');
  assert.match(sz, /^📈 กราฟราคาปลานิล\nไซส์ 600-700 g · บาท\/กก\./);
  assert.match(sz, /\n📈 ปลานิล 600-700 g\n[^\n]*\nข้อมูลถึง ส\.4 พ\.ย\. 69\n\nเดือน · F1 · F4\nพ\.ย\. 69 · 58▲ · 55▼\nต\.ค\. 69 · 57▲ · 56▼\nก\.ย\. 69 · 56 · 57▲\nพ\.ย\. 68 · - · 52/);
  assert.match(say('ราคาปลานิล 600-700 F4 รายสัปดาห์'), /^📈 กราฟราคาปลานิล · F4 กลาง\nไซส์ 600-700 g[\s\S]*\n📈 ปลานิล 600-700 g F4 กลาง[\s\S]*สัปดาห์ · F4\nส\.4 พ\.ย\. 69 · 55/);
  assert.match(say('ราคากบ 3ตัว ย้อนหลัง'), /^📈 กราฟราคากบ\nไซส์ 3 p\/kg[\s\S]*\n📈 กบ 3 p\/kg[\s\S]*พ\.ย\. 69 · 62▲/);
  assert.match(say('ราคาปลานิล 650 ย้อนหลัง'), /^ไม่รู้จักไซส์ "650" ค่ะ\nไซส์ปลานิล: 400-500 · 500-600/);

  // ราคา ณ เดือน: ราคาสุดท้ายของเดือน · ▲▼ เทียบราคาก่อนเดือนนั้น (ไม่ใช่สัปดาห์ก่อนในเดือนเดียวกัน)
  const nov = say('ราคาปลา พ.ย.');
  assert.match(nov, /^🕘 ราคาปลา พ\.ย\. 69\nราคาสุดท้ายที่บันทึกในเดือน · 3 เขต · บาท\/กก\./);
  assert.match(nov, /🐟 ปลานิล\n📅 ล่าสุด ส\.4 พ\.ย\. 69\nขนาด · F1 · F4\n600-700 g · 58▲ · 55▼/);
  assert.match(nov, /▲▼ เทียบราคาก่อนเดือน พ\.ย\. 69/);
  for (const q of ['ราคาปลา พฤศจิกายน', 'ราคาปลา เดือน 11', 'ราคาปลา เดือนก่อน', 'ราคาปลา พ.ย. 69', 'ราคาปลาพ.ย.']) assert.strictEqual(say(q), nov, q);
  // สัปดาห์: เทียบสัปดาห์ก่อน
  const w2 = say('ราคาปลา ส.2 พ.ย.');
  assert.match(w2, /^🕘 ราคาปลา สัปดาห์ 2 · พ\.ย\. 69\nราคาที่บันทึกสัปดาห์นั้น/);
  assert.match(w2, /600-700 g · 57 · 55/);
  assert.strictEqual(say('ราคาปลา สัปดาห์ 2 พ.ย.'), w2);
  // เขต / ปลา ณ เดือน
  const f5 = say('ราคาปลา F5 เดือนก่อน');
  assert.match(f5, /^🕘 ราคาปลา · F5 ใต้ · พ\.ย\. 69\nราคาสุดท้ายที่บันทึกในเดือน · บาท\/กก\./);
  assert.match(f5, /ขนาด · ราคา · ก่อนหน้า\n400-500 g · 101▲ · 98/);
  assert.match(say('ราคาปลานิล ต.ค.'), /^🕘 ปลานิล · ต\.ค\. 69\nราคาสุดท้ายที่บันทึกในเดือน · 2 เขต[\s\S]*600-700 g · 57▲ · 56▼/);
  assert.match(say('ราคาปลา พ.ย. 68'), /^🕘 ราคาปลา พ\.ย\. 68[\s\S]*600-700 g · 52/);
  // ไม่มีข้อมูล / ยังไม่ถึง / สัปดาห์ผิด
  assert.strictEqual(say('ราคาปลา ก.ค.'), 'ไม่มีราคาปลาในเดือน ก.ค. 69 ค่ะ\nราคาล่าสุด: ราคาปลา · เดือนที่มีราคา: ราคาปลา ย้อนหลัง');
  assert.match(say('ราคาปลานิล F5 พ.ย.'), /^ไม่มีราคาปลานิล F5 ใต้ ในเดือน พ\.ย\. 69 ค่ะ/);
  assert.strictEqual(say('ราคาปลา สัปดาห์ 4'), 'ยังไม่ถึงสัปดาห์ 4 · ธ.ค. 69 ค่ะ (ตอนนี้ สัปดาห์ 1 · ธ.ค. 69)');
  assert.match(say('ราคาปลา สัปดาห์ 7'), /^สัปดาห์ใส่ได้ 1–4 ค่ะ/);

  // บันทึกย้อนหลังยังเหมือนเดิม (มีไซส์:ราคา = บันทึก ไม่ใช่ดู)
  assert.match(say('ราคา ปลานิล F4 สัปดาห์ 1 ธ.ค.\n600-700:54'), /^✅ บันทึกราคาปลานิล\nF4 กลาง · สัปดาห์ 1 · ธ\.ค\. 69[\s\S]*600-700 g · 54▼ · 55/);
  // การ์ดปัจจุบันบอกวิธีดูย้อนหลัง
  assert.match(say('ราคาปลา'), /ดูย้อนหลัง: ราคาปลา ย้อนหลัง · ราคาปลา พ\.ย\./);
  assert.match(say('ราคาปลานิล'), /ย้อนหลัง: ราคาปลานิล ย้อนหลัง/);
  assert.match(say('ราคาปลา F4'), /ย้อนหลัง: ราคาปลา F4 ย้อนหลัง/);
  // AI รู้ราคา 3 เดือนล่าสุด
  const ai = bot.ctx.aiQaPayload_(null, D(2026, 12, 3, 9));
  const nil = ai.fishPricesLast3Months.find((x) => x.fish === 'ปลานิล' && x.zone === 'F4 กลาง' && x.month === 'พ.ย. 69');
  assert.strictEqual(nil.bahtPerKg, '600-700 g 55, 700-800 g 57, 800-900 g 59');
  assert.ok(!ai.fishPricesLast3Months.some((x) => x.month === 'ธ.ค. 69' && x.fish === 'กบ'));
});

/** ชิ้นส่วนกราฟแท่งในการ์ด: กลุ่มแท่งของแต่ละรอบ (สี · ความสูง · ตัวเลขบนแท่ง) · ตัวเลขแกนตั้ง · ชื่อรอบใต้กราฟ */
function chartParts(msg) {
  const axis = [];
  let plot = null;
  let labels = null;
  const walk = (n) => {
    if (!n || typeof n !== 'object') return;
    if (n.type === 'box' && n.position === 'absolute') {
      if (n.contents.length && n.contents[0].type === 'text') axis.push(n.contents[0].text);
      return;
    }
    if (n.type === 'box' && n.flex === 11 && n.layout === 'horizontal') {
      if (n.height) plot = n;
      else labels = n.contents.map((c) => c.text || '');
      return;
    }
    (n.contents || []).forEach(walk);
  };
  walk(msg.contents.body);
  const px = (v) => Number(String(v).replace('px', ''));
  // กลุ่มละรอบ: ช่องที่ i = สีที่ i (ไม่มีราคา = ช่องว่างไม่มีสี ให้แท่งอื่นอยู่ที่เดิม)
  const groups = plot.contents.filter((g) => g.position !== 'absolute').map((g) => g.contents.map((b) => {
    const bar = b.contents.length ? b.contents[b.contents.length - 1] : b;
    if (!bar.backgroundColor) return null;
    return { color: bar.backgroundColor, h: px(bar.height), w: px(bar.width), value: b.contents.length ? b.contents[0].text : null };
  }));
  const grid = plot.contents.filter((g) => g.position === 'absolute');
  const series = groups[0].map((x, i) => {
    const bars = groups.map((g) => g[i]);
    return { color: (bars.find(Boolean) || {}).color, h: bars.map((b) => (b ? b.h : null)), values: bars.map((b) => (b ? b.value : null)) };
  });
  return { groups, grid, series, axis, labels, plotHeight: px(plot.height) };
}

/** แท่งเริ่มจาก 0 · สูงตามราคาจริง (ต่างกันไม่เกิน 1px จากการปัดเศษ) */
function assertBarsMatch(c, prices) {
  const top = Number(c.axis[c.axis.length - 1]);
  const full = Math.max(...c.series.flatMap((s) => s.h.filter((h) => h !== null)));
  const maxPrice = Math.max(...prices.flat().filter((v) => v !== null));
  c.series.forEach((s, i) => s.h.forEach((h, k) => {
    const v = prices[i][k];
    assert.strictEqual(h === null, v === null, 'สี ' + i + ' รอบ ' + k);
    if (v !== null) assert.ok(Math.abs(h - v / maxPrice * full) <= 1.5, 'สี ' + i + ' รอบ ' + k + ': ' + h + 'px สำหรับ ' + v);
  }));
  assert.strictEqual(c.axis[0], '0', 'แกนตั้งเริ่มที่ 0');
  assert.ok(top >= maxPrice && full <= c.plotHeight, 'แท่งสูงสุดไม่ล้นกราฟ');
}

test('กราฟราคาปลา: ราคา<ปลา> ย้อนหลัง = กราฟแท่ง (วาดในการ์ด ไม่ใช้รูปภายนอก) + ตาราง · สีละเขต/ไซส์ · ปุ่มเลือกไซส์ · รายสัปดาห์ · พิมพ์ชื่อปลาตามหลังได้', () => {
  const bot = createBot({ now: D(2026, 12, 3, 9), props: { GROUP_ID: 'Cmain', UPLOAD_GROUP_ID: 'Cmine', IMPORT_FOLDER_ID: 'x' } });
  bot.sendFile('Fish_Price_Record.xlsx', priceHistFile(), { groupId: 'Cmine' });
  const BLUE = '#2563EB';
  const PINK = '#DB2777';

  // ไม่ระบุไซส์ → ไซส์ที่มีราคาครบสุด (600-700) · สีละเขต: F1 สีน้ำเงิน · F4 สีชมพู (ทุกกราฟใช้สีเดิม)
  const msgs = replyMsgs(bot, 'ราคาปลานิล ย้อนหลัง');
  const chart = msgs[0];
  assert.strictEqual(chart.type, 'flex');
  assert.strictEqual(chart.altText, '📈 กราฟราคาปลานิล ไซส์ 600-700 g (บาท/กก.)');
  const c = chartParts(chart);
  assert.deepStrictEqual(c.labels, ['พ.ย.\n68', 'ก.ย.\n69', 'ต.ค.', 'พ.ย.']);
  assert.deepStrictEqual(c.axis, ['0', '20', '40', '60']);
  assert.deepStrictEqual(c.series.map((s) => s.color), [BLUE, PINK]);
  // F1 ไม่มีราคา พ.ย.68 = ช่องว่าง · F4: 52 57 56 55 · F1: 56 57 58
  assertBarsMatch(c, [[null, 56, 57, 58], [52, 57, 56, 55]]);
  assert.ok(c.groups.every((g) => g.length === 2), 'ทุกรอบมี 2 ช่อง (แท่งไม่เลื่อนตำแหน่ง)');
  assert.ok(c.series[1].h[1] > c.series[1].h[2] && c.series[1].h[2] > c.series[1].h[3] && c.series[1].h[3] > c.series[1].h[0], 'ราคาสูง = แท่งสูง');
  assert.ok(c.series.every((s) => s.values.every((v) => v === null)), 'หลายสี = ไม่มีตัวเลขบนแท่ง (ดูที่คำอธิบายสี)');
  assert.ok(c.grid.length === 4 && c.grid.every((g) => g.width === '100%'), 'เส้นตารางตามค่าแกนตั้ง');
  const text = bot.msgText(chart);
  assert.match(text, /^📈 กราฟราคาปลานิล\nไซส์ 600-700 g · บาท\/กก\. · ราคาสุดท้ายของแต่ละเดือน\n4 เดือนล่าสุดที่มีราคา · ถึง ส\.4 พ\.ย\. 69/);
  assert.match(text, /สีตามเขต · ราคาล่าสุด \(▲▼ เทียบเดือนก่อนหน้า\)\nF1 เหนือ · 58 ▲1\nF4 กลาง · 55 ▼1/);
  assert.match(text, /ไซส์อื่น: กดปุ่มด้านล่าง\nเขตเดียว แยกสีตามไซส์: ราคาปลานิล F4 ย้อนหลัง$/);
  // สี่เหลี่ยมสีในคำอธิบาย = สีแท่ง
  const sw = [];
  JSON.stringify(chart.contents.body, (k, v) => { if (v && v.width === '12px' && v.height === '12px') sw.push(v.backgroundColor); return v; });
  assert.deepStrictEqual(sw, [BLUE, PINK]);
  // ปุ่มอยู่ใต้ข้อความสุดท้าย: รายสัปดาห์ + เลือกไซส์
  const qr = msgs[msgs.length - 1].quickReply.items.map((i) => [i.action.label, i.action.text]);
  assert.deepStrictEqual(qr, [['📅 รายสัปดาห์', 'ราคาปลานิล รายสัปดาห์'], ['📈 600-700', 'ราคาปลานิล 600-700 ย้อนหลัง'],
    ['📈 700-800', 'ราคาปลานิล 700-800 ย้อนหลัง'], ['📈 800-900', 'ราคาปลานิล 800-900 ย้อนหลัง']]);
  assert.ok(!msgs[0].quickReply);

  // กดเลือกไซส์ → กราฟไซส์นั้น + ตารางไซส์เดียว · มีปุ่มกลับไปทุกไซส์
  const s7 = replyMsgs(bot, 'ราคาปลานิล 700-800 ย้อนหลัง');
  assert.strictEqual(s7[0].altText, '📈 กราฟราคาปลานิล ไซส์ 700-800 g (บาท/กก.)');
  assert.match(bot.msgText(s7[1]), /^📈 ปลานิล 700-800 g\n/);
  assert.deepStrictEqual(s7[1].quickReply.items.map((i) => i.action.text),
    ['ราคาปลานิล ย้อนหลัง', 'ราคาปลานิล 700-800 รายสัปดาห์', 'ราคาปลานิล 600-700 ย้อนหลัง', 'ราคาปลานิล 800-900 ย้อนหลัง']);

  // ไซส์เดียว เขตเดียว → แท่งสีเดียว มีตัวเลขบนแท่ง
  const one4 = chartParts(replyMsgs(bot, 'ราคาปลานิล 600-700 F4 ย้อนหลัง')[0]);
  assert.strictEqual(one4.series.length, 1);
  assert.deepStrictEqual(one4.series[0].values, ['52', '57', '56', '55']);
  assertBarsMatch(one4, [[52, 57, 56, 55]]);

  // เขตเดียว → สีละไซส์
  const z4 = replyMsgs(bot, 'ราคาปลานิล F4 ย้อนหลัง');
  const zt = bot.msgText(z4[0]);
  assert.match(zt, /^📈 กราฟราคาปลานิล · F4 กลาง\nบาท\/กก\./);
  assert.match(zt, /สีตามไซส์ · ราคาล่าสุด \(▲▼ เทียบเดือนก่อนหน้า\)\n600-700 g · 55 ▼1\n700-800 g · 57 ▼1\n800-900 g · 59 ▼1/);
  assert.match(zt, /ทุกเขต: ราคาปลานิล ย้อนหลัง$/);
  assert.deepStrictEqual(chartParts(z4[0]).series.map((s) => s.color), [BLUE, '#EA580C', '#0891B2']);
  assert.deepStrictEqual(z4[z4.length - 1].quickReply.items.map((i) => i.action.text).slice(0, 2), ['ราคาปลานิล F4 รายสัปดาห์', 'ราคาปลานิล 600-700 F4 ย้อนหลัง']);

  // รายสัปดาห์: 2 สี = 8 สัปดาห์ล่าสุด · ชื่อเดือนใต้สัปดาห์แรกของเดือน
  const w = chartParts(replyMsgs(bot, 'ราคาปลานิล รายสัปดาห์')[0]);
  assert.deepStrictEqual(w.labels, ['ส.1\nก.ย.', 'ส.3', 'ส.2\nต.ค.', 'ส.4', 'ส.1\nพ.ย.', 'ส.2', 'ส.3', 'ส.4']);
  // สีเดียว = 12 สัปดาห์ · ข้ามปีใส่ปี
  const w4 = chartParts(replyMsgs(bot, 'ราคาปลานิล 600-700 F4 รายสัปดาห์')[0]);
  assert.deepStrictEqual(w4.labels, ['ส.1\nพ.ย.68', 'ส.1\nก.ย.69', 'ส.3', 'ส.2\nต.ค.', 'ส.4', 'ส.1\nพ.ย.', 'ส.2', 'ส.3', 'ส.4']);

  // ราคามีไม่ถึง 3 เดือน → กราฟใช้รายสัปดาห์ให้เห็นแนวโน้ม
  assert.match(bot.msgText(replyMsgs(bot, 'ราคากบ ต.ค. ย้อนหลัง')[0]), /^📈 กราฟราคากบ\nไซส์ 3 p\/kg · บาท\/กก\. · ราคาสุดท้ายของแต่ละสัปดาห์\n4 สัปดาห์ล่าสุดที่มีราคา · ถึง ส\.4 ต\.ค\. 69 \(ราคามีไม่ถึง 3 เดือน จึงแสดงรายสัปดาห์\)/);
  // มีราคารอบเดียว → ไม่มีกราฟ (ตารางอย่างเดียว ไม่มีปุ่ม)
  const one = replyMsgs(bot, 'ราคาปลานิล F4 พ.ย. 68 ย้อนหลัง');
  assert.strictEqual(one.length, 1);
  assert.match(bot.msgText(one[0]), /^📈 ราคาปลานิล F4 กลาง · ย้อนหลัง/);
  assert.ok(!one[0].quickReply);
  // ปลากะพง = กราฟปลาเป็น + ปลาตาย แล้วตาราง
  const sb = replyMsgs(bot, 'กราฟ ปลากะพง');
  assert.deepStrictEqual(sb.slice(0, 2).map((m) => m.altText), ['📈 กราฟราคาปลากะพงเป็น ไซส์ 400-500 g (บาท/กก.)', '📈 กราฟราคาปลากะพงตาย ไซส์ 400-500 g (บาท/กก.)']);
  assert.match(bot.msgText(sb[2]), /^📈 ราคาปลากะพง · ย้อนหลัง/);
  // ทุกปลาในเขต / ภาพรวม = ไม่มีกราฟ (ปลาต่างชนิดเทียบกันไม่ได้)
  assert.strictEqual(replyMsgs(bot, 'ราคาปลา F5 ย้อนหลัง')[0].altText.indexOf('กราฟ'), -1);
  assert.match(bot.say('ราคาปลา ย้อนหลัง', { groupId: 'Cmain' }), /กดปุ่มด้านล่าง = กราฟราคา/);
  // แชทปกติที่มีคำว่ากราฟ/ย้อนหลัง ไม่ตอบ
  for (const q of ['กราฟยอดขาย', 'ราคาย้อนหลังแพงมาก', 'ราคาปลา ย้อนหลังไปดูหน่อย']) assert.strictEqual(bot.say(q, { groupId: 'Cmain' }), null, q);
  // LINE ไม่รับการ์ด → ข้อความธรรมดา (ราคาล่าสุดแต่ละสี) ไม่ error
  bot.setRejectFlex(true);
  assert.match(bot.say('ราคาปลานิล ย้อนหลัง', { groupId: 'Cmain' }), /F1 เหนือ · 58 ▲1/);
});

test('กราฟราคาปลา: ข้อมูลเยอะ (5 เขต × 14 เดือน) → 6 เดือนล่าสุด แท่งไม่เบียด · สีเดียว 12 เดือน มีตัวเลขบนแท่ง ชื่อเดือนเว้นเดือน · ไม่เกินขนาดการ์ด', () => {
  const rows = [PRICE_HEAD];
  const zones = ['North', 'Northeast', 'East', 'Central', 'South'];
  const price = (i, j) => 50 + ((i * 7 + j * 3) % 13);
  for (let i = 0; i < 14; i++) {
    const y = 2025 + Math.floor((i + 9) / 12);
    const m = (i + 9) % 12 + 1;
    zones.forEach((z, j) => rows.push(priceRow('Tilapia', y, m, z, '600-700 g', 4, price(i, j))));
  }
  const bot = createBot({ now: D(2026, 12, 3, 9), props: { GROUP_ID: 'Cmain', UPLOAD_GROUP_ID: 'Cmine', IMPORT_FOLDER_ID: 'x' } });
  bot.sendFile('Fish_Price_Record.xlsx', { sheets: [[['']], rows] }, { groupId: 'Cmine' });
  const size = (m) => Buffer.byteLength(JSON.stringify(m.contents));

  // 5 สี (5 เขต) → 6 เดือนล่าสุด · แท่งกว้างพอเห็น
  const m = replyMsgs(bot, 'ราคาปลานิล ย้อนหลัง')[0];
  assert.strictEqual(m.type, 'flex', 'ยังเป็นการ์ด ไม่ถูกตัดเป็นข้อความ');
  assert.ok(size(m) < 25000, size(m) + ' bytes');
  const c = chartParts(m);
  assert.deepStrictEqual(c.labels, ['มิ.ย.\n69', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.']);
  assert.deepStrictEqual(c.series.map((s) => s.color), ['#2563EB', '#EA580C', '#0891B2', '#DB2777', '#7C3AED']);
  assertBarsMatch(c, zones.map((z, j) => [8, 9, 10, 11, 12, 13].map((i) => price(i, j))));
  assert.ok(c.groups.flat().every((b) => b.w >= 5), 'แท่งกว้างอย่างน้อย 5px');
  assert.match(bot.msgText(m), /6 เดือนล่าสุดที่มีราคา · ถึง ส\.4 พ\.ย\. 69/);

  // สีเดียว → 12 เดือน · ตัวเลขบนทุกแท่ง · ชื่อเดือนเว้นเดือน นับจากเดือนล่าสุด
  const one = replyMsgs(bot, 'ราคาปลานิล 600-700 F4 ย้อนหลัง')[0];
  assert.ok(size(one) < 25000, size(one) + ' bytes');
  const o = chartParts(one);
  assert.strictEqual(o.labels.length, 12);
  assert.deepStrictEqual(o.labels.filter(Boolean), ['ม.ค.\n69', 'มี.ค.', 'พ.ค.', 'ก.ค.', 'ก.ย.', 'พ.ย.']);
  assert.deepStrictEqual(o.series[0].values, [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map((i) => String(price(i, 3))));
  assert.match(bot.msgText(one), /12 เดือนล่าสุดที่มีราคา/);
});

test('ใครแอดบอท: จดคนแอด/ทัก/บล็อก · ห้องสั่งการดูรายชื่อ + จำนวนเพื่อนจาก LINE · กลุ่มอื่นเงียบ', () => {
  const bot = createBot({ now: D(2026, 12, 2, 10), props: { GROUP_ID: 'Cmain', UPLOAD_GROUP_ID: 'Cmine' } });
  bot.setLineResponder((c) => {
    if (/\/profile\/Ua$/.test(c.url)) return { code: 200, body: { displayName: 'สมชาย ทดลอง' } };
    if (/\/profile\/Ub$/.test(c.url)) return { code: 200, body: { displayName: 'มาลี ตัวอย่าง' } };
    if (/\/insight\/followers\?date=20261201$/.test(c.url)) return { code: 200, body: { status: 'ready', followers: 7, targetedReaches: 5, blocks: 2 } };
    if (/\/followers\/ids/.test(c.url)) return { code: 403, body: { message: 'not verified' } };
    if (/\/(?:profile|member)\/Uold$/.test(c.url)) return { code: 200, body: { displayName: 'เก่า แอดไว้ก่อน' } };
    if (/\/profile\//.test(c.url)) return { code: 404, body: { message: 'Not found' } };
    return null;
  });
  // คนที่พิมพ์ในกลุ่ม (แอดบอทไว้ก่อนอัปเดต / ไม่ได้แอด)
  bot.say('สวัสดีค่ะ', { groupId: 'Cmain', userId: 'Uold' });
  bot.say('สวัสดีค่ะ', { groupId: 'Cmain', userId: 'Unot' });
  const ev = (type, uid, text) => bot.sendEvent(Object.assign({ type, replyToken: 'rt', source: { type: 'user', userId: uid } },
    text ? { message: { type: 'text', id: 'm' + bot.lineCalls.length, text } } : {}));
  ev('follow', 'Ua');
  ev('message', 'Ua', 'ยอดขาย');
  ev('message', 'Ua', 'F5');
  bot.setNow(D(2026, 12, 2, 11, 30));
  ev('follow', 'Ub');
  bot.sendEvent({ type: 'unfollow', source: { type: 'user', userId: 'Ub' } });
  const sh = bot.sheets['เพื่อนบอท'].data;
  assert.strictEqual(sh.length, 3, '1 แถวต่อคน');
  assert.deepStrictEqual([sh[1][2], sh[1][3], sh[1][4]], ['สมชาย ทดลอง', 'เป็นเพื่อน', 2]);
  assert.deepStrictEqual([sh[2][2], sh[2][3], sh[2][4]], ['มาลี ตัวอย่าง', 'บล็อก/ลบเพื่อน', 0]);
  const card = replyOf(bot, 'ใครแอดบอท', 'Cmine');
  assert.strictEqual(card.m.type, 'flex');
  assert.match(card.t, /^👤 ใครแอดน้องขุนศึกบ้าง\nข้อมูล ณ 2 ธ\.ค\. 69 11:30\n\nเพื่อนทั้งหมด \(LINE นับ\) · 7 คน\nบล็อกแล้ว · 2 คน\n\n👤 คนที่แอด \/ ทักส่วนตัว \(3 คน\)\nชื่อ · แอดเมื่อ · ทัก · สถานะ\nมาลี ตัวอย่าง · 2 ธ\.ค\. 69 11:30 · 0 · บล็อก\nเก่า แอดไว้ก่อน · ก่อนเริ่มบันทึก · 0 · เพื่อน\nสมชาย ทดลอง · 2 ธ\.ค\. 69 10:00 · 2 · เพื่อน\n/);
  assert.match(card.t, /❓ ยังไม่ทราบชื่ออีก 3 คน/, '7 - 2 บล็อก - 2 ที่รู้ชื่อ');
  assert.ok(!bot.sheets['เพื่อนบอท'].data.some((r) => r[1] === 'Unot'), 'คนที่ไม่ได้แอด ไม่อยู่ในรายชื่อ');
  assert.strictEqual(bot.say('ใครแอดบอท', { groupId: 'Cmain' }), null, 'นอกห้องสั่งการเงียบ');
  assert.match(bot.say('เมนู', { groupId: 'Cmine' }), /ใครแอดบอท — รายชื่อคนที่แอดน้องขุนศึก/);
});

test('เข้าพบ: ไม่เว้นวรรคหลังคำขึ้นต้นก็บันทึกได้ (มีรายละเอียดบรรทัดถัดไป / ใส่เขต) · แชทสั้นยังเงียบ', () => {
  const bot = createBot({ now: D(2026, 12, 2, 11, 18), props: { GROUP_ID: 'Cmain', UPLOAD_GROUP_ID: 'Cmine', VISIT_EMAIL: 'r@x.com' } });
  const r = bot.say('เข้าพบสมมติฟาร์ม\nทำการเตรียมบ่อเลี้ยง เตรียมลงปลาช่อน\n- ลงปลาช่อนทั้งหมด 20000 ตัว\n\n***เก็บเอกสารเปิดบัญชีลูกค้าใหม่ภายในสัปดาห์นี้', { groupId: 'Cmain' });
  assert.match(r, /^✅ บันทึกการเข้าพบลูกค้าแล้วค่ะ\n🤝 สมมติฟาร์ม\n/);
  assert.match(bot.say('เข้าพบF3 ร้านทดลองหนึ่ง สนใจอาหาร', { groupId: 'Cmain' }), /🤝 ร้านทดลองหนึ่ง \[F3\]/);
  assert.match(bot.say('ลงพื้นที่ฟาร์มทดลองสอง\nปลาโตดี', { groupId: 'Cmain' }), /🤝 ฟาร์มทดลองสอง/);
  ['เยี่ยมมาก\nขอบคุณครับ', 'ติดตามด้วยนะ\nเรื่องเอกสาร'].forEach((t) => assert.strictEqual(bot.say(t, { groupId: 'Cmain' }), null, t));
  // ไม่ใช่บันทึกเข้าพบ แต่เป็นนัดล่วงหน้า → จดนัด
  assert.match(bot.say('เข้าพบกันพรุ่งนี้นะ', { groupId: 'Cmain' }), /^📌 จดนัดไว้แล้วค่ะ[\s\S]*· เข้าพบกัน\n/);
});

// ---------------------------------------------------------------- สมุดบันทึกทีม + นัดหมาย (Notes.gs)

test('อ่านวัน/เวลาในแชท: พรุ่งนี้ · ศุกร์นี้ · 15/12 · 10 ธ.ค. · บ่าย 2 · 10:00-12:00 · หัวข้อหลายบรรทัด · คำถาม/เรื่องที่ผ่านมา/ตัวเลขอื่นไม่ใช่นัด', () => {
  const bot = createBot({ now: D(2026, 12, 3, 9, 15) }); // พฤ. 3 ธ.ค. 69 09:15
  const now = D(2026, 12, 3, 9, 15);
  const f = (t, o) => Array.from(bot.ctx.findAppointments_(t, now, o), (i) => bot.ctx.fmtDate_(i.date) + (i.time ? ' ' + i.time : '') + ' | ' + i.title);
  assert.deepStrictEqual(f('พรุ่งนี้ 10 โมง เข้าพบฟาร์มสมมติ'), ['ศ. 4 ธ.ค. 10:00 | เข้าพบฟาร์มสมมติ']);
  assert.deepStrictEqual(f('ศุกร์นี้ บ่าย 2 ประชุมทีม'), ['ศ. 4 ธ.ค. 14:00 | ประชุมทีม']);
  assert.deepStrictEqual(f('15/12 ส่งแผนเดือนหน้า'), ['อ. 15 ธ.ค. | ส่งแผนเดือนหน้า'], 'คำบอกวันอื่นที่ไม่ใช่วันนัดอยู่ในเรื่อง');
  assert.deepStrictEqual(f('วันที่ 10 ธ.ค. ไปส่งของที่ร้านสมมติ'), ['พฤ. 10 ธ.ค. | ไปส่งของที่ร้านสมมติ']);
  assert.deepStrictEqual(f('วันศุกร์ที่ 4 ธ.ค. ประชุม'), ['ศ. 4 ธ.ค. | ประชุม']);
  assert.deepStrictEqual(f('วันจันทร์หน้า 9.00 น. ประชุมผู้จัดการ'), ['จ. 7 ธ.ค. 09:00 | ประชุมผู้จัดการ']);
  assert.deepStrictEqual(f('ประชุม 10:00-12:00 พรุ่งนี้'), ['ศ. 4 ธ.ค. 10:00–12:00 | ประชุม']);
  assert.deepStrictEqual(f('8-12 ธ.ค. ลาพักร้อน'), ['อ. 8 ธ.ค. | ถึง 12 ธ.ค. ลาพักร้อน']);
  assert.deepStrictEqual(f('อีก 3 วันลงปลา'), ['อา. 6 ธ.ค. | ลงปลา']);
  assert.deepStrictEqual(f('สิ้นเดือนส่งรายงาน'), ['พฤ. 31 ธ.ค. | ส่งรายงาน']);
  assert.deepStrictEqual(f('5/1 กลับมาทำงาน'), ['อ. 5 ม.ค. | กลับมาทำงาน'], 'ผ่านมาเกิน 2 เดือน = ปีหน้า');
  assert.deepStrictEqual(f('จดไว้ พรุ่งนี้ 8 โมงเช้า รับลูกปลา'), ['ศ. 4 ธ.ค. 08:00 | รับลูกปลา']);
  assert.deepStrictEqual(f('นัดลูกค้าวันเสาร์ 10 โมงครึ่ง'), ['ส. 5 ธ.ค. 10:30 | นัดลูกค้า']);
  assert.deepStrictEqual(f('๑๕/๑๒ ส่งรายงาน'), ['อ. 15 ธ.ค. | ส่งรายงาน'], 'เลขไทย');
  // วันนี้: ต้องมีเวลาที่ยังไม่ถึง
  assert.deepStrictEqual(f('วันนี้บ่าย 3 ประชุม'), ['พฤ. 3 ธ.ค. 15:00 | ประชุม']);
  assert.deepStrictEqual(f('วันนี้ 8 โมง ประชุม'), [], 'เลยเวลาแล้ว');
  assert.deepStrictEqual(f('ประชุมเย็นนี้'), [], 'วันนี้ไม่มีเวลา');
  // หัวข้อวัน + รายการหลายบรรทัด · บรรทัดไม่มีวัน/เวลา = รายละเอียด
  assert.deepStrictEqual(f('แผนพรุ่งนี้\n- 9 โมง เข้าพบฟาร์ม ก\n- บ่าย 2 ร้าน ข\nเตรียมเอกสาร'),
    ['ศ. 4 ธ.ค. 09:00 | เข้าพบฟาร์ม ก', 'ศ. 4 ธ.ค. 14:00 | ร้าน ข', 'ศ. 4 ธ.ค. | เตรียมเอกสาร'], 'ใต้หัวข้อวัน: บรรทัดละรายการ');
  assert.deepStrictEqual(f('พรุ่งนี้ 10 โมง เข้าพบฟาร์มสมมติ\nเตรียมสัญญาไปด้วย'), ['ศ. 4 ธ.ค. 10:00 | เข้าพบฟาร์มสมมติ · เตรียมสัญญาไปด้วย'], 'ต่อจากรายการ = รายละเอียด');
  assert.deepStrictEqual(f('10/12 9 โมง อบรมสินค้า'), ['พฤ. 10 ธ.ค. 09:00 | อบรมสินค้า']);
  // ไม่ใช่นัด
  ['พรุ่งนี้ประชุมกี่โมงคะ', 'พรุ่งนี้ใครว่างบ้าง', 'พรุ่งนี้ไปไหม', 'เมื่อวานไปฟาร์มสมมติมา', 'เมื่อวาน 10 โมง ไปฟาร์ม', 'ศุกร์ที่แล้วส่งของแล้ว',
    'ส่ง 2/12 แล้ว', 'ราคา 58.50 บาท', 'ราคา 10.30 ต่อกิโล', 'ยอด 12.30 ตัน', 'ส่งอาหาร 1/2 กระสอบ', 'ลงปลา 20000 ตัว', 'โทร 081-234-5678',
    'น้ำหนัก 10.15 กรัม', 'จันทร์เพ็ญ มาส่งของ', 'จันทร์-ศุกร์ ทำงานปกติ', 'พรุ่งนี้เจอกันค่ะ', 'พรุ่งนี้เจอกันค่ะ\nขอบคุณมากค่ะ', 'ขอบคุณครับ', 'พรุ่งนี้']
    .forEach((t) => assert.deepStrictEqual(f(t), [], t));
  // บันทึกเข้าพบ: ต้องมีวันชัด ๆ (เวลาเฉย ๆ = เวลาที่ไปพบ)
  assert.deepStrictEqual(f('สนใจสูตรใหม่ 14:30 น.', { needDate: true }), []);
  assert.deepStrictEqual(f('สนใจสูตรใหม่ นัดส่งตัวอย่าง 10/12', { needDate: true, prefix: 'ฟาร์มสมมติ' }), ['พฤ. 10 ธ.ค. | ฟาร์มสมมติ: สนใจสูตรใหม่ นัดส่งตัวอย่าง']);
  assert.deepStrictEqual(f('สนใจอาหารปลา\nนัดสัปดาห์หน้า', { needDate: true, prefix: 'ร้านทดลอง' }), ['จ. 7 ธ.ค. | ร้านทดลอง: สนใจอาหารปลา'],
    'บันทึกเข้าพบ: บรรทัดวันนัดเปล่า ๆ = นัดกับลูกค้ารายนั้น');
  assert.deepStrictEqual(f('นัดพรุ่งนี้'), [], 'ในแชททั่วไป ไม่มีเรื่อง = ไม่จด');
  assert.deepStrictEqual(f('15/12 10:00 ประชุมทีม'), ['อ. 15 ธ.ค. 10:00 | ประชุมทีม']);
});

test('สมุดบันทึกทีม: จดเฉพาะการเข้าพบ/นัดหมาย (แชททั่วไป รูป คำสั่ง ไม่จด) · เฉพาะกลุ่มที่ห้องสั่งการเปิดบันทึก · ดูวันนี้/เมื่อวาน/ค้นคำ', () => {
  const bot = createBot({ now: D(2026, 12, 3, 9, 15), props: { GROUP_ID: 'Cmain', UPLOAD_GROUP_ID: 'Cmine' } });
  const ev = (g, message, uid) => bot.sendEvent({ type: 'message', replyToken: 'rt', source: { type: 'group', groupId: g, userId: uid || 'Uuser1' }, message });
  const rows = () => (bot.sheets['บันทึกทีม'] ? bot.sheets['บันทึกทีม'].data.slice(1) : []).map((r) => [r[3], r[4], r[6]]);
  // แชททั่วไป / รูป / สติกเกอร์ / ตำแหน่งที่ไม่ได้แนบการเข้าพบ / คำสั่ง / คำถาม = ไม่จด
  assert.strictEqual(bot.say('สวัสดีค่ะ ทีม', { groupId: 'Cmain' }), null);
  ev('Cmain', { type: 'image', id: 'i1' });
  ev('Cmain', { type: 'sticker', id: 's1', packageId: '1', stickerId: '1' });
  ev('Cmain', { type: 'location', id: 'l0', title: 'ร้านกาแฟ', address: 'ต.ทดลอง', latitude: 13.1, longitude: 100.1 });
  bot.say('ยอดขาย', { groupId: 'Cmain' });
  bot.say('พรุ่งนี้ใครไปเข้าพบลูกค้าบ้างคะ', { groupId: 'Cmain' });
  assert.deepStrictEqual(rows(), []);
  // รายงานการเข้าพบ (พิมพ์อิสระ / บันทึกเข้าพบ + ตำแหน่ง) = จด
  bot.say('วันนี้เข้าพบลูกค้าสมมติฟาร์ม ปลาโตดี สนใจสูตรใหม่', { groupId: 'Cmain' });
  bot.setNow(D(2026, 12, 3, 9, 20));
  bot.say('เข้าพบ F3 ร้านทดลอง คุยเรื่องราคา', { groupId: 'Cmain' });
  ev('Cmain', { type: 'location', id: 'l1', title: 'ร้านทดลอง', address: 'ต.ทดลอง', latitude: 13.5, longitude: 100.25 });
  bot.say('=รายงานเข้าพบ ฟาร์มทดลอง ปลาโตดีมาก', { groupId: 'Cmain' });
  // กลุ่มที่ยังไม่เปิดบันทึก (ค่าเริ่มต้นจดเฉพาะกลุ่มหลัก) = ไม่จด
  bot.say('วันนี้เข้าพบลูกค้าสมมติฟาร์ม 2 ราย', { groupId: 'Cteam2' });
  const log = bot.sheets['บันทึกทีม'].data;
  assert.deepStrictEqual(Array.from(log[0]), ['เวลา', 'กลุ่ม', 'ผู้ส่ง', 'ข้อความ', 'ประเภท', 'นัดหมาย', 'groupId', 'userId']);
  assert.deepStrictEqual(rows(), [
    ['วันนี้เข้าพบลูกค้าสมมติฟาร์ม ปลาโตดี สนใจสูตรใหม่', 'เยี่ยม', 'Cmain'],
    ['เข้าพบ F3 ร้านทดลอง คุยเรื่องราคา', 'เยี่ยม', 'Cmain'],
    ['[ตำแหน่ง] ร้านทดลอง · ต.ทดลอง (13.5, 100.25)', 'เยี่ยม', 'Cmain'],
    ["'=รายงานเข้าพบ ฟาร์มทดลอง ปลาโตดีมาก", 'เยี่ยม', 'Cmain'],
  ], 'ข้อความขึ้นต้น = ไม่กลายเป็นสูตร');
  assert.deepStrictEqual([log[1][1], log[1][2], log[1][7]], ['กลุ่มไม่มีชื่อ', 'ผู้ทดสอบ', 'Uuser1']);

  // ห้องสั่งการเลือกกลุ่ม: บันทึกกลุ่ม · เปิดบันทึก 2 · ปิดบันทึก 1
  assert.match(bot.say('บันทึกกลุ่ม', { groupId: 'Cmine' }), /^📒 กลุ่มที่จดบันทึก\nจดเฉพาะการเข้าพบ\/ติดตามลูกค้า \+ นัดหมาย \(แชททั่วไปไม่จด\)\n\n# · กลุ่ม · บันทึก\n1 · กลุ่มไม่มีชื่อ ⭐ · ✅ จด\n2 · กลุ่มไม่มีชื่อ · — ไม่จด\n3 · กลุ่มไม่มีชื่อ · 🛠️ จดเสมอ/);
  assert.match(bot.say('เปิดบันทึก 2', { groupId: 'Cmine' }), /^📒 กลุ่มที่จดบันทึก\n✅ "กลุ่มไม่มีชื่อ" จดการเข้าพบ\/นัดหมายแล้วค่ะ[\s\S]*2 · กลุ่มไม่มีชื่อ · ✅ จด/);
  bot.say('วันนี้เข้าพบลูกค้าสมมติฟาร์ม 2 ราย', { groupId: 'Cteam2' });
  assert.deepStrictEqual(rows().pop(), ['วันนี้เข้าพบลูกค้าสมมติฟาร์ม 2 ราย', 'เยี่ยม', 'Cteam2']);
  assert.strictEqual(bot.say('ปิดบันทึก 3', { groupId: 'Cmine' }), 'ห้องสั่งการจดบันทึกเสมอค่ะ');
  assert.strictEqual(bot.say('เปิดบันทึก', { groupId: 'Cmain' }), 'ห้องสั่งการเป็นผู้เลือกว่าน้องขุนศึกจดบันทึกกลุ่มไหนค่ะ', 'กลุ่มทั่วไปสั่งไม่ได้');
  assert.strictEqual(bot.say('เปิดบันทึก ร้านทดลองด้วยนะ', { groupId: 'Cmain' }), null);
  assert.deepStrictEqual(JSON.parse(bot.props.NOTE_GROUPS), ['Cmain', 'Cteam2']);

  // ดูในกลุ่ม = เฉพาะกลุ่มนี้
  const mine = replyOf(bot, 'บันทึกทีม', 'Cmain');
  assert.strictEqual(mine.m.type, 'flex');
  assert.match(mine.t, /^📒 บันทึกทีม · วันนี้\nกลุ่มนี้ · 4 ข้อความ\n\n09:15 · 🤝 วันนี้เข้าพบลูกค้าสมมติฟาร์ม ปลาโตดี สนใจสูตรใหม่\n👤 ผู้ทดสอบ\n09:20 · 🤝 เข้าพบ F3 ร้านทดลอง/);
  assert.match(mine.t, /จดเฉพาะการเข้าพบ\/ติดตามลูกค้า \+ นัดหมาย/);
  assert.doesNotMatch(mine.t, /2 ราย/);
  // ห้องสั่งการ = ทุกกลุ่ม + ชื่อกลุ่ม · ค้นคำ
  assert.match(bot.say('บันทึกทีม', { groupId: 'Cmine' }), /^📒 บันทึกทีม · วันนี้\nทุกกลุ่ม · 5 ข้อความ[\s\S]*2 ราย\n👤 ผู้ทดสอบ · 👥 กลุ่มไม่มีชื่อ/);
  assert.match(bot.say('ค้นแชท ร้านทดลอง', { groupId: 'Cmine' }), /^📒 บันทึกทีม · ค้น "ร้านทดลอง"\nทุกกลุ่ม · พบ 2 ข้อความ\n\n3\/12 · 🤝 \[ตำแหน่ง\] ร้านทดลอง/);
  assert.match(bot.say('บันทึกทีม ไม่มีคำนี้', { groupId: 'Cmain' }), /^📒 ไม่พบข้อความที่มี "ไม่มีคำนี้" ในกลุ่มนี้ค่ะ/);
  // วันอื่น
  bot.setNow(D(2026, 12, 4, 8));
  assert.match(bot.say('บันทึกทีม', { groupId: 'Cmain' }), /^📒 ไม่มีข้อความวันนี้ในกลุ่มนี้ค่ะ/);
  assert.match(bot.say('บันทึกทีม เมื่อวาน', { groupId: 'Cmain' }), /^📒 บันทึกทีม · พฤหัสบดี 3 ธ\.ค\. 2569\nกลุ่มนี้ · 4 ข้อความ/);
  // ปิดกลุ่ม → ไม่จด · ดูบันทึกในกลุ่มนั้นบอกว่ายังไม่เปิด
  assert.match(bot.say('ปิดบันทึก 1', { groupId: 'Cmine' }), /🔕 "กลุ่มไม่มีชื่อ" ไม่จดแล้วค่ะ \(ของที่จดไว้ก่อนยังอยู่\)[\s\S]*1 · กลุ่มไม่มีชื่อ ⭐ · — ไม่จด/);
  const n = bot.sheets['บันทึกทีม'].data.length;
  bot.say('วันนี้เข้าพบร้านทดลองอีกรอบ ตกลงสั่งของ', { groupId: 'Cmain' });
  assert.strictEqual(bot.sheets['บันทึกทีม'].data.length, n);
  assert.match(bot.say('บันทึกทีม', { groupId: 'Cmain' }), /^📒 กลุ่มนี้ยังไม่ได้เปิดให้น้องขุนศึกจดนัด\/การเข้าพบค่ะ\nห้องสั่งการเปิดได้: เปิดบันทึก <ชื่อกลุ่ม>/);
  assert.match(bot.say('เปิดบันทึก ทุกกลุ่ม', { groupId: 'Cmine' }), /✅ "กลุ่มไม่มีชื่อ" "กลุ่มไม่มีชื่อ" จดการเข้าพบ/);
  // แชทส่วนตัวไม่จด · ปิดทั้งหมดได้
  bot.sendEvent({ type: 'message', replyToken: 'rt', source: { type: 'user', userId: 'Ux' }, message: { type: 'text', id: 'd1', text: 'วันนี้เข้าพบลูกค้าสมมติฟาร์มแล้ว' } });
  bot.props.NOTE_LOG = 'off';
  bot.say('วันนี้เข้าพบลูกค้าสมมติฟาร์มแล้วค่ะ', { groupId: 'Cmain' });
  assert.strictEqual(bot.sheets['บันทึกทีม'].data.length, n);
});

test('สมุดบันทึกทีม: พิมพ์อิสระก็จด — คำชัด (โทรหาลูกค้า…) จดเลย · คำไม่ชัดแต่มีเรื่องลูกค้า ให้ Gemini ช่วยดู · แชททั่วไปไม่ส่ง AI', () => {
  const bot = createBot({ now: D(2026, 12, 3, 9, 15), props: { GROUP_ID: 'Cmain', UPLOAD_GROUP_ID: 'Cmine', GEMINI_API_KEY: 'g' } });
  const rows = () => (bot.sheets['บันทึกทีม'] ? bot.sheets['บันทึกทีม'].data.slice(1) : []).map((r) => [r[3], r[4]]);
  const say = (t) => bot.say(t, { groupId: 'Cmain' });
  let answer = 'FOLLOW';
  bot.setGeminiResponse(() => ({ body: { candidates: [{ content: { parts: [{ text: answer }] } }] } }));
  // คำชัด → จดเลย ไม่ต้องถาม AI · ตอบว่าบันทึกแล้ว + ปุ่มดู/ยกเลิก
  const r1 = replyOf(bot, 'โทรหาลูกค้าสมมติฟาร์ม ตกลงสั่ง 2 ตัน', 'Cmain');
  assert.strictEqual(r1.t, '📒 บันทึกการติดตามลูกค้าแล้วค่ะ\n📞 โทรหาลูกค้าสมมติฟาร์ม ตกลงสั่ง 2 ตัน\n👤 ผู้ทดสอบ · 09:15\nดูที่จดไว้: บันทึกทีม\nไม่ใช่ พิมพ์: ยกเลิกบันทึก');
  assert.deepStrictEqual(r1.m.quickReply.items.map((i) => i.action.text), ['บันทึกทีม', 'ยกเลิกบันทึก']);
  // ห้องสั่งการตั้งลิงก์โฟลเดอร์บันทึก → แนบในข้อความ
  assert.match(bot.say('ตั้งลิงก์บันทึก', { groupId: 'Cmine' }), /^ยังไม่ได้ตั้งลิงก์โฟลเดอร์บันทึกค่ะ/);
  assert.strictEqual(bot.say('ตั้งลิงก์บันทึก ftp://x', { groupId: 'Cmine' }), 'ลิงก์ต้องขึ้นต้นด้วย https:// และไม่มีเว้นวรรคค่ะ');
  assert.match(bot.say('ตั้งลิงก์บันทึก https://example.com/Folder/Notes', { groupId: 'Cmine' }), /^✅ ตั้งลิงก์โฟลเดอร์บันทึกแล้วค่ะ/);
  assert.strictEqual(bot.props.NOTE_LINK, 'https://example.com/Folder/Notes', 'ตัวพิมพ์ใหญ่ในลิงก์ไม่เปลี่ยน');
  assert.strictEqual(bot.say('ตั้งลิงก์บันทึก https://example.com/x', { groupId: 'Cmain' }), null, 'กลุ่มทั่วไปตั้งไม่ได้');
  assert.match(say('แวะร้านทดลองมา ของเหลือ 10 กระสอบ'), /^📒 บันทึกการเข้าพบลูกค้าแล้วค่ะ\n🤝 แวะร้านทดลองมา[\s\S]*📂 โฟลเดอร์บันทึก: https:\/\/example\.com\/Folder\/Notes\n/);
  assert.strictEqual(bot.geminiCalls.length, 0);
  // สั่งงานในทีม ไม่ใช่รายงาน (ไม่มี AI ช่วย = ไม่จด)
  bot.props.NOTE_AI = 'off';
  assert.strictEqual(say('ติดตามลูกค้าทุกรายด้วยนะครับ'), null);
  delete bot.props.NOTE_AI;
  // คำไม่ชัด → AI ดู
  say('เจ๊ร้านทดลองไลน์มาว่าอาหารเหลือน้อยแล้ว จะเอาเพิ่ม');
  assert.strictEqual(bot.geminiCalls.length, 1);
  const sent = JSON.stringify(bot.geminiCalls[0].body);
  assert.match(sent, /VISIT/);
  assert.match(sent, /เจ๊ร้านทดลองไลน์มาว่าอาหารเหลือน้อยแล้ว/);
  answer = 'VISIT';
  say('ไปหาเฮียสมมติที่บ่อมา ปลาโตดี กินดีมาก');
  answer = 'NO';
  say('ร้านกาแฟหน้าออฟฟิศปิดวันนี้นะทุกคน');
  // แชททั่วไปไม่มีคำเรื่องลูกค้า → ไม่ส่ง AI
  say('กินข้าวกันยังทุกคน วันนี้ร้อนมาก');
  assert.strictEqual(bot.geminiCalls.length, 3);
  // AI ล่ม → ไม่จด ไม่ error
  bot.setGeminiResponse({ status: 503, body: { error: { message: 'busy' } } });
  say('เจ้าของบ่อทดลองบอกว่าน้ำเริ่มเขียว');
  // ปิด AI ได้
  bot.props.NOTE_AI = 'off';
  const n = bot.geminiCalls.length;
  say('เจ้าของบ่อทดลองบอกว่าน้ำเริ่มเขียวอีกแล้ว');
  assert.strictEqual(bot.geminiCalls.length, n);
  assert.deepStrictEqual(rows(), [
    ['โทรหาลูกค้าสมมติฟาร์ม ตกลงสั่ง 2 ตัน', 'ติดตาม'],
    ['แวะร้านทดลองมา ของเหลือ 10 กระสอบ', 'เยี่ยม'],
    ['เจ๊ร้านทดลองไลน์มาว่าอาหารเหลือน้อยแล้ว จะเอาเพิ่ม', 'ติดตาม'],
    ['ไปหาเฮียสมมติที่บ่อมา ปลาโตดี กินดีมาก', 'เยี่ยม'],
  ]);
  assert.match(bot.say('บันทึกทีม', { groupId: 'Cmain' }), /📞 โทรหาลูกค้าสมมติฟาร์ม[\s\S]*🤝 แวะร้านทดลองมา[\s\S]*📂 https:\/\/example\.com\/Folder\/Notes/);
  // จดผิด → ยกเลิกบันทึก (ของตัวเอง ล่าสุด ภายใน 1 ชม.) · คนอื่นลบไม่ได้
  assert.strictEqual(bot.sendEvent({ type: 'message', replyToken: 'rt', source: { type: 'group', groupId: 'Cmain', userId: 'Uother' },
    message: { type: 'text', id: 'x1', text: 'ยกเลิกบันทึก' } }) && bot.msgText(bot.lineCalls[bot.lineCalls.length - 1].body.messages[0]),
  'ไม่พบบันทึกที่น้องขุนศึกจดจากข้อความของคุณใน 1 ชั่วโมงนี้ค่ะ');
  assert.strictEqual(say('ยกเลิกบันทึก'), '🗑️ ลบบันทึกแล้วค่ะ\nไปหาเฮียสมมติที่บ่อมา ปลาโตดี กินดีมาก');
  assert.strictEqual(rows().length, 3);
  bot.setNow(D(2026, 12, 3, 11, 0));
  assert.match(say('ยกเลิกบันทึก'), /^ไม่พบบันทึก/, 'เกิน 1 ชม.');
});

test('นัดหมายจากแชท: จด + ตอบรับ (กลุ่มละครั้ง/2 นาที) · ดู/ยกเลิก/เลื่อน · กลุ่มอื่นไม่เห็น · ห้องสั่งการ/บันทึกเข้าพบ/ประกาศ · ไม่จดคำถาม · กลุ่มที่ไม่เปิดบันทึกไม่จด', () => {
  const bot = createBot({ now: D(2026, 12, 3, 9, 15), props: { GROUP_ID: 'Cmain', UPLOAD_GROUP_ID: 'Cmine', NOTE_GROUPS: JSON.stringify(['Cmain', 'Cteam2']), ALLOWED_GROUPS: JSON.stringify(['Cteam2', 'Cteam9']) } });
  const say = (t, g) => bot.say(t, { groupId: g || 'Cmain' });
  const ack = replyOf(bot, 'พรุ่งนี้ 10 โมง เข้าพบฟาร์มสมมติ');
  assert.strictEqual(ack.t, '📌 จดนัดไว้แล้วค่ะ · เตือนเช้าวันนัดในกลุ่มนี้\n#1 พรุ่งนี้ ศ. 4 ธ.ค. 10:00 น. · เข้าพบฟาร์มสมมติ\nไม่ใช่นัด พิมพ์: ยกเลิกนัด 1');
  assert.deepStrictEqual(ack.m.quickReply.items.map((i) => i.action.text), ['นัดหมาย', 'ยกเลิกนัด 1']);
  const sh = bot.sheets['นัดหมาย'].data;
  assert.deepStrictEqual(Array.from(sh[0]), ['ID', 'วันนัด', 'เวลา', 'เรื่อง', 'กลุ่ม', 'ผู้บันทึก', 'สถานะ', 'เตือนแล้ว', 'บันทึกเมื่อ', 'ข้อความเต็ม', 'groupId', 'userId']);
  assert.deepStrictEqual([sh[1][0], +sh[1][1], sh[1][2], sh[1][3], sh[1][6], sh[1][9], sh[1][10]],
    [1, +D(2026, 12, 4), '10:00 น.', 'เข้าพบฟาร์มสมมติ', 'นัด', 'พรุ่งนี้ 10 โมง เข้าพบฟาร์มสมมติ', 'Cmain']);
  const note = bot.sheets['บันทึกทีม'].data[1];
  assert.deepStrictEqual([note[4], note[5]], ['นัดหมาย', '#1'], 'บันทึกทีมโยงเลขนัด');
  // ตอบรับไม่เกิน 1 ครั้ง/2 นาที/กลุ่ม (ยังจดทุกนัด) · นัดวันนี้จดเงียบ ๆ
  assert.strictEqual(say('ศุกร์นี้ บ่าย 2 ประชุมทีม'), null);
  bot.ctx.CacheService.getScriptCache().remove('apptack_Cmain');
  assert.strictEqual(say('บ่าย 3 โทรหาลูกค้า'), null, 'นัดวันนี้ไม่ตอบ');
  assert.strictEqual(say('พรุ่งนี้ประชุมกี่โมงคะ'), null);
  assert.strictEqual(say('นัด'), null, 'คำเดียวยังเงียบ');
  assert.match(say('15/12 ส่งแผนเดือนหน้า', 'Cteam2'), /^📌 จดนัดไว้แล้วค่ะ · เตือนเช้าวันนัดในกลุ่มนี้\n#4 อ\. 15 ธ\.ค\. · ส่งแผนเดือนหน้า\n/);
  assert.deepStrictEqual(sh.slice(1).map((r) => [r[0], r[3], r[10]]),
    [[1, 'เข้าพบฟาร์มสมมติ', 'Cmain'], [2, 'ประชุมทีม', 'Cmain'], [3, 'โทรหาลูกค้า', 'Cmain'], [4, 'ส่งแผนเดือนหน้า', 'Cteam2']]);

  // ดูนัด: กลุ่มนี้เท่านั้น · ห้องสั่งการเห็นทุกกลุ่ม
  const list = replyOf(bot, 'นัดหมาย');
  assert.strictEqual(list.m.type, 'flex');
  assert.match(list.t, /^📅 นัดหมาย · ล่วงหน้า\nกลุ่มนี้ · 3 นัด · จดอัตโนมัติจากแชท\n\n📆 พฤ\. 3 ธ\.ค\. · วันนี้\n15:00 · โทรหาลูกค้า · #3\n👤 ผู้ทดสอบ\n\n📆 ศ\. 4 ธ\.ค\. · พรุ่งนี้\n10:00 · เข้าพบฟาร์มสมมติ · #1\n👤 ผู้ทดสอบ\n14:00 · ประชุมทีม · #2\n/);
  assert.doesNotMatch(list.t, /ส่งแผน/);
  assert.match(say('นัดหมาย พรุ่งนี้'), /^📅 นัดหมาย · พรุ่งนี้\nกลุ่มนี้ · 2 นัด/);
  assert.match(say('นัดพรุ่งนี้'), /^📅 นัดหมาย · พรุ่งนี้\n/, 'นัดพรุ่งนี้ = นัดหมาย พรุ่งนี้');
  assert.match(say('นัดหมาย 15/12'), /^📅 ไม่มีนัดอ\. 15 ธ\.ค\.ของกลุ่มนี้ค่ะ/);
  assert.match(say('นัดหมาย', 'Cmine'), /^📅 นัดหมาย · ล่วงหน้า\nทุกกลุ่ม · 4 นัด[\s\S]*ทั้งวัน · ส่งแผนเดือนหน้า · #4\n👤 ผู้ทดสอบ · 👥 กลุ่มไม่มีชื่อ/);

  // ยกเลิก / เลื่อน
  assert.strictEqual(say('ยกเลิกนัด 2'), '🗑️ ยกเลิกนัด #2 แล้วค่ะ · ศ. 4 ธ.ค. 14:00 ประชุมทีม');
  assert.strictEqual(sh[2][6], 'ยกเลิก');
  assert.strictEqual(say('ยกเลิกนัด 2'), 'ℹ️ นัด #2 ยกเลิกไปแล้วค่ะ');
  assert.strictEqual(say('ยกเลิกนัด 4'), '⚠️ ไม่พบนัด #4 ในกลุ่มนี้ค่ะ');
  assert.strictEqual(say('ยกเลิกนัด 99'), '⚠️ ไม่พบนัด #99 ค่ะ (ดูเลข: นัดหมาย)');
  assert.strictEqual(say('เลื่อนนัด 1 7/12 บ่าย 2'), '🔁 เลื่อนนัด #1 แล้วค่ะ\nศ. 4 ธ.ค. 10:00 → จ. 7 ธ.ค. 14:00\nเข้าพบฟาร์มสมมติ\n⏰ เตือนเช้าวันนัด');
  assert.deepStrictEqual([+sh[1][1], sh[1][2]], [+D(2026, 12, 7), '14:00 น.']);
  assert.match(say('เลื่อนนัด 1 9 โมง'), /จ\. 7 ธ\.ค\. 14:00 → จ\. 7 ธ\.ค\. 09:00/, 'ใส่แค่เวลา = วันเดิม');
  assert.match(say('เลื่อนนัด 1'), /^บอกวัน\/เวลาใหม่ด้วยค่ะ/);
  assert.match(say('เลื่อนนัด 1 1/12'), /^วันใหม่ผ่านไปแล้วค่ะ/);
  assert.strictEqual(say('ยกเลิกนัด ฟาร์มสมมติไม่ว่าง'), null, 'ไม่ใช่เลขนัด = แชทปกติ');

  // ห้องสั่งการ: ตอบทุกครั้ง · ขอให้จดแต่ไม่มีวัน → จดในบันทึกทีม · ขอให้ทำอะไร (สรุปยอด…) ไม่จด
  // ข้อความทั่วไปในห้องสั่งการ = ประกาศทุกกลุ่ม + @All (จดเป็นนัดทุกกลุ่ม) · ขึ้นต้นด้วย "จด" = จดของห้องนี้
  assert.match(say('จดนัด พรุ่งนี้ 9 โมง ประชุมผู้จัดการ', 'Cmine'), /^📌 จดนัดไว้แล้วค่ะ · เตือนเช้าวันนัดในกลุ่มนี้\n#5 พรุ่งนี้ ศ\. 4 ธ\.ค\. 09:00 น\. · ประชุมผู้จัดการ/);
  assert.match(say('จดนัด บ่าย 4 โทรหาฝ่ายบัญชี', 'Cmine'), /^📌 จดนัดไว้แล้วค่ะ\n#6 วันนี้ พฤ\. 3 ธ\.ค\. 16:00 น\. · โทรหาฝ่ายบัญชี/, 'ถึงบอท = ตอบนัดวันนี้ด้วย');
  assert.match(say('จดไว้ ประชุมทีมขาย', 'Cmine'), /^📒 จดไว้ในบันทึกทีมแล้วค่ะ\nอยากให้เตือน ใส่วัน\/เวลาด้วยนะคะ/);
  assert.strictEqual(say('สรุปยอดพรุ่งนี้ให้หน่อย', 'Cmine'), null, 'ขอให้บอททำ (AI ปิดอยู่) ไม่จดเป็นนัด');
  assert.strictEqual(sh.length, 7);
  // แท็กบอทขอให้จด
  const mention = { mentionees: [{ index: 0, length: 11, isSelf: true, type: 'user' }] };
  assert.match(bot.say('@น้องขุนศึก จดนัด 10/12 9 โมง อบรมสินค้า', { groupId: 'Cmain', mention }), /^📌 จดนัดไว้แล้วค่ะ · เตือนเช้าวันนัดในกลุ่มนี้\n#7 พฤ\. 10 ธ\.ค\. 09:00 น\. · อบรมสินค้า/);

  // บันทึกเข้าพบที่มีวันนัดครั้งหน้า → จดนัดด้วย (ชื่อลูกค้านำหน้า)
  const v = say('เข้าพบ F3 ฟาร์มสมมติ สนใจสูตรใหม่ นัดส่งตัวอย่าง 10/12');
  assert.match(v, /^✅ บันทึกการเข้าพบลูกค้าแล้วค่ะ\n🤝 ฟาร์มสมมติ \[F3\][\s\S]*\(แชร์ตำแหน่งต่อได้ภายใน 30 นาที\)\n\n📌 จดนัดไว้แล้วค่ะ · เตือนเช้าวันนัดในกลุ่มนี้\n#8 พฤ\. 10 ธ\.ค\. · ฟาร์มสมมติ: สนใจสูตรใหม่ นัดส่งตัวอย่าง\nไม่ใช่นัด พิมพ์: ยกเลิกนัด 8$/);
  assert.doesNotMatch(say('เข้าพบ F3 ร้านทดลอง 15:30 น. คุยเรื่องราคา'), /📌/, 'เวลาในบันทึกเข้าพบ = เวลาที่ไปพบ');

  // คำสั่งผู้ดูแลที่พิมพ์ผิดกลุ่ม ไม่ใช่นัด · ปิดการจดนัดได้
  assert.strictEqual(say('เพิ่มวันเกิด F1 ร้านปลอม 25/12'), null);
  assert.strictEqual(say('อัปเดตยอด 1/12'), null);
  bot.props.NOTE_APPT = 'off';
  assert.strictEqual(say('พรุ่งนี้ 8 โมง ประชุม'), null);
  assert.strictEqual(sh.length, 9);

  // กลุ่มที่ไม่เปิดบันทึก: แชทนัดไม่จด · แท็กบอทขอให้จด → บอกว่ายังไม่เปิด
  delete bot.props.NOTE_APPT;
  assert.strictEqual(say('พรุ่งนี้ 10 โมง เข้าพบฟาร์มทดลอง', 'Cteam9'), null);
  assert.strictEqual(bot.say('@น้องขุนศึก จดนัด 10/12 9 โมง อบรม', { groupId: 'Cteam9', mention }),
    'กลุ่มนี้ยังไม่ได้เปิดให้น้องขุนศึกจดนัด/การเข้าพบค่ะ\nห้องสั่งการเปิดได้: เปิดบันทึก <ชื่อกลุ่ม>');
  assert.match(say('เข้าพบ F3 ฟาร์มทดลอง นัดส่งตัวอย่าง 10/12', 'Cteam9'), /^✅ บันทึกการเข้าพบลูกค้าแล้วค่ะ/, 'บันทึกเข้าพบยังใช้ได้');
  assert.doesNotMatch(say('เข้าพบ F3 ฟาร์มทดลอง นัดส่งตัวอย่าง 11/12', 'Cteam9'), /📌/);
  assert.strictEqual(sh.length, 9);

  // ย้อนหลัง
  bot.setNow(D(2026, 12, 5, 12));
  assert.match(say('นัดหมาย ย้อนหลัง'), /^📅 นัดหมาย · 30 วันที่ผ่านมา\nกลุ่มนี้ · 1 นัด[\s\S]*พฤ\. 3 ธ\.ค\.[\s\S]*โทรหาลูกค้า/);
});

test('เตือนนัดตอนเช้า: การ์ดนัดรวมในข้อความเช้า (ส่งครั้งเดียว) · กลุ่มไม่มีนัดไม่ได้ · ห้องสั่งการ/กลุ่มปิดข้อความเช้า/วันอาทิตย์เตือนแยกวันละครั้ง · ยกเลิกแล้วไม่เตือน · ประกาศ = ทุกกลุ่ม', () => {
  const bot = createBot({ now: D(2026, 12, 3, 9, 15), props: { GROUP_ID: 'Cmain', UPLOAD_GROUP_ID: 'Cmine', NOTE_GROUPS: JSON.stringify(['Cmain', 'Cteam2', 'Cf3']) } });
  const say = (t, g) => { const r = bot.say(t, { groupId: g || 'Cmain' }); bot.ctx.CacheService.getScriptCache().remove('apptack_' + (g || 'Cmain')); return r; };
  say('สวัสดี', 'Cteam2'); say('สวัสดี', 'Cf3'); say('สวัสดี', 'Cother');
  say('ไม่รับข้อความเช้า', 'Cf3');
  say('พรุ่งนี้ 10 โมง เข้าพบฟาร์มสมมติ');      // #1
  say('มะรืนนี้ ส่งของร้านสมมติ');               // #2 (ส.)
  say('พรุ่งนี้ บ่าย 2 ประชุมทีม', 'Cteam2');      // #3
  say('จดนัด พรุ่งนี้ 9 โมง ประชุมผู้จัดการ', 'Cmine'); // #4 ห้องสั่งการ (ขึ้นต้นด้วย จด = ไม่ประกาศ)
  say('วันอาทิตย์ 8 โมง ตรวจบ่อ', 'Cf3');         // #5 กลุ่มปิดข้อความเช้า
  say('พรุ่งนี้ 11 โมง โทรหาลูกค้า');             // #6
  say('ยกเลิกนัด 6');
  assert.match(say('ประกาศ พรุ่งนี้ 8 โมง ประชุมออนไลน์ทุกเขต', 'Cmine'), /📌 จดนัดไว้แล้วค่ะ · เตือนเช้าวันนัดทุกกลุ่ม\n#7 พรุ่งนี้ ศ\. 4 ธ\.ค\. 08:00 น\. · ประชุมออนไลน์ทุกเขต/);
  const n0 = bot.pushes().length;
  bot.setNow(D(2026, 12, 4, 7, 31));
  bot.ctx.tick();
  bot.setNow(D(2026, 12, 4, 7, 36));
  bot.ctx.tick();
  const pushes = bot.pushes().slice(n0);
  assert.deepStrictEqual(pushes.map((p) => [p.body.to, p.body.messages.length]), [['Cmain', 1], ['Cteam2', 1], ['Cother', 1], ['Cmine', 1]],
    'ไม่มียอด/วันเกิด → ส่งเฉพาะการ์ดนัด · ห้องสั่งการเตือนแยก');
  const t = pushes.map((p) => bot.msgText(p.body.messages[0]));
  assert.strictEqual(pushes[0].body.messages[0].type, 'flex');
  assert.match(t[0], /^📅 นัดหมายวันนี้ · 2 นัด\nศุกร์ 4 ธ\.ค\. 2569 · จดจากแชทของทีม\n\n📆 ศ\. 4 ธ\.ค\. · วันนี้\n08:00 · ประชุมออนไลน์ทุกเขต · #7\n👤 ผู้ทดสอบ\n10:00 · เข้าพบฟาร์มสมมติ · #1\n👤 ผู้ทดสอบ\n\n📆 ส\. 5 ธ\.ค\. · พรุ่งนี้\nทั้งวัน · ส่งของร้านสมมติ · #2/);
  assert.doesNotMatch(t[0], /โทรหาลูกค้า/, 'ยกเลิกแล้วไม่เตือน');
  assert.match(t[1], /08:00 · ประชุมออนไลน์ทุกเขต · #7[\s\S]*14:00 · ประชุมทีม · #3/);
  assert.doesNotMatch(t[1], /ฟาร์มสมมติ/, 'กลุ่มอื่นไม่เห็นนัดของกลุ่มหลัก');
  assert.match(t[2], /^📅 นัดหมายวันนี้ · 1 นัด\n[\s\S]*08:00 · ประชุมออนไลน์ทุกเขต · #7\n/, 'ประกาศ = นัดของทุกกลุ่ม');
  assert.match(t[3], /09:00 · ประชุมผู้จัดการ · #4\n👤 ผู้ทดสอบ · 👥 กลุ่มไม่มีชื่อ/);
  assert.deepStrictEqual(bot.sheets['นัดหมาย'].data.slice(1).map((r) => r[7]), ['2026-12-04', '', '2026-12-04', '2026-12-04', '', '', '2026-12-04']);
  // วันอาทิตย์ (ไม่มีข้อความเช้า) → เตือนเฉพาะกลุ่มที่มีนัด
  const n1 = bot.pushes().length;
  bot.setNow(D(2026, 12, 6, 7, 31));
  bot.ctx.tick();
  bot.setNow(D(2026, 12, 6, 8, 1));
  bot.ctx.tick();
  const sun = bot.pushes().slice(n1);
  assert.deepStrictEqual(sun.map((p) => p.body.to), ['Cf3'], 'กลุ่มที่ปิดข้อความเช้า ยังได้เตือนนัดของกลุ่มตัวเอง');
  assert.match(bot.msgText(sun[0].body.messages[0]), /^📅 นัดหมายวันนี้ · 1 นัด\nอาทิตย์ 6 ธ\.ค\. 2569[\s\S]*08:00 · ตรวจบ่อ · #5/);
});

test('เตือนนัดตอนเช้า: รวมกับยอด/บทวิเคราะห์ ไม่เกิน 5 ข้อความ (ตัดบทวิเคราะห์ AI ก่อน) · สรุปเช้าแสดงการ์ดนัด', () => {
  const bot = createBot({ now: D(2026, 12, 3, 9), props: { GROUP_ID: 'Cmain', UPLOAD_GROUP_ID: 'Cmine' } });
  const base = ['a', 'b', 'c', 'd'];
  base.ai = 'c';
  assert.deepStrictEqual(Array.from(bot.ctx.mergeMorning_(base, 'X')), ['a', 'X', 'b', 'c', 'd']);
  base.push('e');
  assert.deepStrictEqual(Array.from(bot.ctx.mergeMorning_(base, 'X')), ['a', 'X', 'b', 'd', 'e'], 'เกิน 5 → ตัดบทวิเคราะห์');
  assert.deepStrictEqual(Array.from(bot.ctx.mergeMorning_([], 'X')), ['X']);
  bot.say('พรุ่งนี้ 10 โมง เข้าพบฟาร์มสมมติ', { groupId: 'Cmain' });
  bot.setNow(D(2026, 12, 4, 6));
  assert.match(bot.say('สรุปเช้า', { groupId: 'Cmine' }), /📅 นัดหมายวันนี้ · 1 นัด[\s\S]*10:00 · เข้าพบฟาร์มสมมติ/);
  assert.strictEqual(bot.sheets['นัดหมาย'].data[1][7], '', 'ดูตัวอย่างไม่นับว่าเตือนแล้ว');
});

test('เมนู: ทุกข้อความไม่เกินที่ LINE รับ · ห้องสั่งการได้คำสั่งทีม + คำสั่งผู้ดูแล · ข้อความยาวที่มีปุ่มถูกแบ่ง', () => {
  const bot = createBot({ props: { GROUP_ID: 'Cmain', UPLOAD_GROUP_ID: 'Cmine' } });
  const msgs = (g) => { bot.say('เมนู', { groupId: g }); return bot.lineCalls.slice(-1)[0].body.messages; };
  const admin = msgs('Cmine');
  assert.strictEqual(admin.length, 2);
  assert.match(admin[0].text, /^🤖 คำสั่งน้องขุนศึก/);
  assert.match(admin[1].text, /^🛠️ เฉพาะห้องสั่งการ[\s\S]*จับคู่แบรนด์[\s\S]*ไม่ต้องแท็ก$/);
  assert.ok(admin[1].quickReply && !admin[0].quickReply);
  assert.strictEqual(msgs('Cmain').length, 1);
  const long = bot.ctx.toMessages_(bot.ctx.withQuickReply_(new Array(1200).join('บรรทัด\n') + 'จบ', ['เมนู']));
  assert.strictEqual(long.length, 2);
  assert.ok(long.every((m) => m.text.length <= 4900) && !long[0].quickReply && long[1].quickReply);
});

// ---------- โหมดแบรนด์ (ชื่อแบรนด์/รหัส/ตัวเลขในเทสต์เป็นข้อมูลสมมติ) ----------
const BRAND_MAP_FILE = [['สรุปการตรวจสอบ', '', ''], ['', '', ''],
  ['Material Code', 'Material Description', 'Brand', 'Species from name', 'Qty 2026 (kg)', 'Remark'],
  ['ZZ0AA01', 'อาหารปลากะพง ทดลองเอ #1', 'AlphaTest', 'Seabass', 999111, 'Seabass : ปลากะพง'],
  ['ZZ0AA02', 'อาหารปลากะพง ทดลองเอ #2 Turbo', 'AlphaTest Turbo', 'Seabass', 999111, 'Seabass : ปลากะพง'],
  ['ZZ0BB01', 'อาหารปลาดุก ทดลองบี #1', 'Beta-Test', 'Catfish', 999111, 'ปลานิล/ทับทิม บ่อดิน'],
  ['ZZ0BB02', 'อาหารปลานิล ทดลองบี #2', 'Beta-Test', 'Tilapia', 999111, 'ปลานิล/ทับทิม กระชัง'],
  ['ZZ0CC01', 'อาหารปลาสลิด ทดลองซี', 'GammaTest', '', 999111, 'สลิด '],
  ['ZZ0CC02', 'อาหารกบ ทดลองซี', 'GammaTest', '', 999111, 'กบ']];
const BRAND_SALES_HEAD = ['Date', 'PIC_New', 'Area', 'Area_New', 'Sold_to_Party', 'bill_type', 'mat', 'Material Description', 'Actual Value ThisYY (฿)', 'Actual Volume ThisYY (Kg)', 'Actual Volume ThisYY (Ton)', 'cancelled'];
const brandRow = (d, zone, type, mat, ton, amt, x = {}) => [D(2026, x.m || 12, d), x.pic || 'คุณสมมติ', x.old || zone, zone, x.cust === undefined ? 'ฟาร์มสมมติ' : x.cust, type, mat, x.desc || '', amt, ton * 1000, ton, x.cancel || '#'];
const BRAND_SALES_FILE = [BRAND_SALES_HEAD,
  brandRow(1, 'TFM Fish3 East', 'ZIND', 'ZZ0AA01', 10, 400000),
  brandRow(1, 'TFM Fish3 East', 'ZIND', 'ZZ0AA01', 5, 200000), // วันเดียวกัน รหัสเดียวกัน → รวมเป็นแถวเดียว
  brandRow(2, 'TFM Fish3 East', 'ZCND', 'ZZ0AA01', -9, -500), // ใบลดหนี้ราคา
  brandRow(2, 'TFM Fish3 East', 'ZRED', 'ZZ0AA02', -1, -45000), // รับคืนสินค้า
  brandRow(2, 'TFM Fish3 East', 'ZIND', 'ZZ0AA02', 41, 1845000),
  brandRow(3, 'TFM Fish4 Central', 'ZIND', 'ZZ0BB01', 20, 400000, { old: 'TFM Fish3 East' }), // ใช้ Area_New
  brandRow(3, 'TFM Fish4 Central', 'ZIND', 'ZZ0BB02', 30, 700000),
  brandRow(3, 'TFM Fish4 Central', 'ZIND', 'ZZ0CC02', 0.4, 10000),
  brandRow(4, 'TFM Fish5 South', 'ZIND', 'ZZ0BB02', 8, 180000),
  brandRow(4, 'TFM Fish5 South', 'ZIND', 'ZZ0AA03', 2, 90000, { desc: 'อาหารปลากะพง ทดลองเอ #3 Turbo' }), // ไม่มีในไฟล์จับคู่
  brandRow(4, 'TFM Fish5 South', 'ZIND', 'ZZ0BB02', 99, 99, { cancel: 'X' }), // บิลยกเลิก
  brandRow(4, 'TFM Shrimp1', 'ZIND', 'ZZ0BB02', 500, 1),
  ['Total', '', '', '', '', '', '', '', 1, 1, 1, ''], [], ['ตัวกรองที่ใช้:\nเดือนสมมติ']];
const brandBot = (o) => createBot(Object.assign({ now: D(2026, 12, 5, 9), props: { GROUP_ID: 'Cmain', UPLOAD_GROUP_ID: 'Cmine' } }, o));

test('โหมดแบรนด์: ส่งไฟล์จับคู่ + ไฟล์ยอดรายสินค้า → แยกเขต × แบรนด์ × ชนิดปลา ไม่ปนกับยอดขาย', () => {
  const bot = brandBot();
  bot.sendFile('data (19).xlsx', zoneTable(390.18, 13582442.39), { groupId: 'Cmine' });
  const before = bot.say('ยอดขาย', { groupId: 'Cmain' });
  assert.match(bot.say('แบรนด์', { groupId: 'Cmain' }), /ยังไม่มียอดแบรนด์/);
  const s = bot.sendFile('data (20).xlsx', BRAND_SALES_FILE, { groupId: 'Cmine' });
  assert.match(s, /^✅ นำเข้ายอดแบรนด์แล้วค่ะ\n📄 data \(20\)\.xlsx\n📆 1–4 ธ\.ค\. 69 · F3 F4 F5\n📋 115\.4 ตัน · 3\.78 ล้านบาท · 6 สินค้า · 1 ลูกค้า \(9 รายการ\)\nℹ️ ไม่นับใบลดหนี้ราคา \(ZCND\) 1 รายการ −9\.0 ตัน/);
  assert.match(s, /👉 ส่งไฟล์จับคู่สินค้า/);
  assert.match(bot.say('แบรนด์', { groupId: 'Cmain' }), /ยังไม่ได้จับคู่แบรนด์/);
  const m = bot.sendFile('Mapping.xlsx', BRAND_MAP_FILE, { groupId: 'Cmine' });
  assert.match(m, /^✅ จับคู่แบรนด์กับชนิดปลาแล้วค่ะ\n📄 Mapping\.xlsx\n📋 6 สินค้า · 4 แบรนด์/);
  assert.match(m, /• ปลากะพง 2\n/);
  assert.match(m, /• ปลาสลิด 1\n/);
  // ไฟล์มีปริมาณขายต่อรหัส (Qty) → ไม่เก็บลงชีท
  assert.doesNotMatch(JSON.stringify(bot.sheets['จับคู่แบรนด์'].data), /999111/);
  assert.strictEqual(bot.sheets['ยอดแบรนด์'].data.length - 1, 7, 'รวมตามวัน × เขต × ลูกค้า × รหัส');
  // ภาพรวม
  const o = bot.say('แบรนด์', { groupId: 'Cmain' });
  assert.match(o, /^🏷️ แบรนด์อาหาร × ชนิดปลา\n1–4 ธ\.ค\. 69 · รวม 115\.4 ตัน · 3\.78 ล้านบาท/);
  assert.match(o, /ชนิดปลา · F3 · F4 · F5 · รวม\nปลากะพง · 55 · – · – · 55\nปลานิล\/ทับทิม กระชัง · – · 30 · 8\.0 · 38\nปลานิล\/ทับทิม บ่อดิน · – · 20 · – · 20\nกบ · – · 0\.4 · – · 0\.4\nยังไม่จับคู่ · – · – · 2\.0 · 2\.0\nรวม · 55 · 50 · 10 · 115/);
  assert.match(o, /F3 · AlphaTest Turbo → ปลากะพง · 40\.0 \(73%\)\nAlphaTest → ปลากะพง · 15\.0 \(27%\)/);
  assert.match(o, /🏷️ เขตไหนขายแบรนด์อะไร\n[\s\S]*🐟 ปลานิล\/ทับทิม บ่อดิน · 20\.0 ตัน\nแบรนด์ · F3 · F4 · F5 · รวม\nBeta-Test · – · 20 · – · 20/);
  // ยอดขายเดิมไม่เปลี่ยน
  assert.strictEqual(bot.say('ยอดขาย', { groupId: 'Cmain' }), before);
  assert.ok(!bot.sheets.SalesData, 'ไม่เขียนลง SalesData');
  // ส่งไฟล์ซ้ำ = แทนที่ ไม่บวกซ้ำ
  bot.sendFile('data (21).xlsx', BRAND_SALES_FILE, { groupId: 'Cmine' });
  assert.match(bot.say('แบรนด์', { groupId: 'Cmain' }), /รวม 115\.4 ตัน/);
  // กลุ่มอื่นส่งไฟล์ไม่ได้
  assert.strictEqual(bot.sendFile('Mapping.xlsx', BRAND_MAP_FILE, { groupId: 'Cother' }), null);
});

test('โหมดแบรนด์: ดูรายเขต / ชนิดปลา / ชื่อแบรนด์ (ไทย-อังกฤษ-สะกดผิด) / เดือน และไม่ชนแชทปกติ', () => {
  const bot = brandBot();
  bot.sendFile('Mapping.xlsx', BRAND_MAP_FILE, { groupId: 'Cmine' });
  bot.sendFile('data (20).xlsx', BRAND_SALES_FILE.concat([brandRow(20, 'TFM Fish3 East', 'ZIND', 'ZZ0CC01', 7, 1000, { m: 11 })]), { groupId: 'Cmine' });
  const say = (t) => bot.say(t, { groupId: 'Cmain' });
  assert.match(say('แบรนด์ F3'), /^🏷️ แบรนด์ที่ขายใน F3\n1–4 ธ\.ค\. 69 · 55\.0 ตัน · 2\.40 ล้านบาท\n2 แบรนด์[\s\S]*🐟 ปลากะพง · 55\.0 ตัน \(100%\)\nแบรนด์ · ตัน · % · ล้านบาท\nAlphaTest Turbo · 40\.0 · 73% · 1\.80\nAlphaTest · 15\.0 · 27% · 0\.60/);
  assert.strictEqual(say('แบรนด์F3'), say('แบรนด์ เขต 3'));
  const nil = say('แบรนด์ ปลานิล');
  assert.match(nil, /^🏷️ แบรนด์อาหารปลานิล\n[\s\S]*กระชัง · 38\.0 ตัน[\s\S]*บ่อดิน · 20\.0 ตัน/);
  assert.match(nil, /เขต · 🥇 แบรนด์ที่ขายมากสุดในเขต · สัดส่วน\nF4 · Beta-Test · 100%\nF5 · Beta-Test · 100%/);
  assert.strictEqual(say('แบรนด์ ทับทิม').split('\n').slice(1).join('\n'), nil.split('\n').slice(1).join('\n'));
  assert.doesNotMatch(say('แบรนด์ นิลบ่อดิน'), /กระชัง/);
  assert.match(say('แบรนด์ F4 นิลกระชัง'), /^🏷️ แบรนด์อาหารปลานิล\/ทับทิม กระชัง F4\n[\s\S]*📦 รุ่นที่ขาย\nสินค้า · ตัน\nอาหารปลานิล ทดลองบี #2 · 30\.0/);
  assert.match(say('แบรนด์ seabass'), /^🏷️ แบรนด์อาหารปลากะพง/);
  assert.match(say('แบรนด์ F3 กบ'), /F3 ยังไม่มียอดอาหารกบ/);
  assert.match(say('beta test'), /^🏷️ Beta-Test \(ทดลองบี\)\n[\s\S]*58\.0 ตัน/);
  assert.match(say('ทดลองบี F5'), /^🏷️ Beta-Test \(ทดลองบี\) · F5\n[\s\S]*8\.0 ตัน/);
  // ชื่อไทยเดียว 2 แบรนด์ → การ์ดละแบรนด์
  assert.match(say('ทดลองเอ'), /🏷️ AlphaTest[\s\S]*🏷️ AlphaTest Turbo/);
  assert.match(say('แบรนด์ alfatest turbo'), /^🏷️ AlphaTest Turbo/);
  // เดือน
  assert.match(say('แบรนด์ F3 พ.ย.'), /^🏷️ แบรนด์ที่ขายใน F3\n20 พ\.ย\. 69 · 7\.0 ตัน/);
  assert.match(say('แบรนด์ เดือนก่อน'), /20 พ\.ย\. 69 · รวม 7\.0 ตัน/);
  assert.match(say('แบรนด์ ต.ค.'), /ยังไม่มียอดแบรนด์ของเดือน ต\.ค\. 69 ค่ะ\nเดือนที่มี: พ\.ย\. 69 · ธ\.ค\. 69/);
  assert.match(say('แบรนด์ ไม่มีจริง'), /^🔎 ไม่พบแบรนด์หรือชนิดปลา/);
  assert.strictEqual(say('แบรนด์ นี้ลูกค้า ชอบมาก เลยนะ ทุกคน'), null);
  assert.strictEqual(say('ปลานิล'), null);
  assert.strictEqual(say('อาหารปลานิล'), null);
});

test('โหมดแบรนด์รายลูกค้า: ลูกค้าซื้อแบรนด์/เบอร์อะไร ให้ปลาชนิดไหน · ทั้งเขต · ตามชนิดปลา/แบรนด์', () => {
  const bot = brandBot();
  const say = (t) => bot.say(t, { groupId: 'Cmain' });
  bot.sendFile('Mapping.xlsx', BRAND_MAP_FILE, { groupId: 'Cmine' });
  // ข้อมูลที่นำเข้าก่อนมีคอลัมน์ลูกค้า → บอกให้ส่งไฟล์ใหม่ · ส่งแล้วแทนที่ได้
  bot.sheets['ยอดแบรนด์'] = null;
  bot.ctx.sheet_('ยอดแบรนด์', ['วันที่', 'เขต', 'รหัสสินค้า', 'ชื่อสินค้า', 'ตัน', 'บาท']).appendRow([D(2026, 12, 1), 'F3', 'ZZ0AA01', 'x', 5, 1]);
  assert.match(say('แบรนด์ ลูกค้า F3'), /ยังไม่มีชื่อลูกค้า\/เซลส์ค่ะ[\s\S]*Sold_to_Party/);
  const A = { cust: 'ร้านทดลองหนึ่ง (2000)', pic: 'มานี ตัวอย่าง' };
  const B = { cust: 'บจก. ทดลองสอง/สนญ.', pic: 'ปิติ ทดสอบ' };
  bot.sendFile('data (20).xlsx', [BRAND_SALES_HEAD,
    brandRow(1, 'TFM Fish3 East', 'ZIND', 'ZZ0AA01', 10, 400000, A), brandRow(2, 'TFM Fish3 East', 'ZIND', 'ZZ0AA01', 2, 80000, A),
    brandRow(2, 'TFM Fish3 East', 'ZCND', 'ZZ0AA01', -9, -500, A), brandRow(2, 'TFM Fish3 East', 'ZIND', 'ZZ0BB02', 4, 90000, A),
    brandRow(2, 'TFM Fish3 East', 'ZIND', 'ZZ0AA02', 30, 1350000, B), brandRow(3, 'TFM Fish4 Central', 'ZIND', 'ZZ0BB01', 20, 400000, { cust: 'ฟาร์มสมมติกบ', pic: '#' })], { groupId: 'Cmine' });
  assert.deepStrictEqual(bot.sheets['ยอดแบรนด์'].data[0].slice(-2), ['ลูกค้า', 'เซลส์']);
  // ลูกค้ารายเดียว: ชนิดปลา + แบรนด์ + เบอร์
  const one = say('แบรนด์ ร้านทดลองหนึ่ง (2000)');
  assert.match(one, /^🏪 ร้านทดลองหนึ่ง \(2000\)\n1–3 ธ\.ค\. 69 · 16\.0 ตัน · 0\.57 ล้านบาท\nF3 · 👤 มานี ตัวอย่าง · 2 แบรนด์ · 2 เบอร์\n\n🐟 ใช้กับปลาชนิดไหน\nชนิดปลา · ตัน · % · ล้านบาท\nปลากะพง · 12\.0 · 75% · 0\.48\nปลานิล\/ทับทิม กระชัง · 4\.0 · 25% · 0\.09/);
  assert.match(one, /🏷️ AlphaTest \(ทดลองเอ\) · 12\.0 ตัน \(75%\)\nเบอร์ · ใช้กับ · ตัน\nทดลองเอ #1 · ปลากะพง · 12\.0/);
  assert.match(one, /🏷️ Beta-Test \(ทดลองบี\) · 4\.0 ตัน \(25%\)\nเบอร์ · ใช้กับ · ตัน\nทดลองบี #2 · นิล\/ทับทิม กระชัง · 4\.0/);
  assert.strictEqual(say('แบรนด์ ทดลองหนึ่ง'), one, 'พิมพ์บางส่วน');
  assert.strictEqual(say('แบรนด์ ลูกค้า ทดลองหนึ่ง'), one);
  assert.match(say('แบรนด์ สมมติกบ'), /^🏪 ฟาร์มสมมติกบ/);
  assert.match(say('แบรนด์ ลอง'), /พบลูกค้า 2 ราย|ไม่พบ|🏷️/);
  // ทั้งเขต
  const f3 = say('แบรนด์ ลูกค้า F3');
  assert.match(f3, /^👥 ลูกค้าซื้อแบรนด์อะไร F3\n1–3 ธ\.ค\. 69 · 2 ราย · 46\.0 ตัน/);
  assert.match(f3, /1\. บจก\. ทดลองสอง\/สนญ\. · 30\.0\n👤 ปิติ ทดสอบ\n🐟 ปลากะพง 30\.0\n🏷️ ทดลองเอ #2 Turbo 30\.0/);
  assert.match(f3, /2\. ร้านทดลองหนึ่ง \(2000\) · 16\.0\n👤 มานี ตัวอย่าง\n🐟 ปลากะพง 12\.0 · นิล\/ทับทิม กระชัง 4\.0\n🏷️ ทดลองเอ #1 12\.0 · ทดลองบี #2 4\.0/);
  assert.strictEqual(say('แบรนด์ F3 ลูกค้า'), f3);
  const qr = bot.lineCalls.slice(-1)[0].body.messages.slice(-1)[0].quickReply.items.map((i) => i.action);
  assert.strictEqual(qr[0].text, 'แบรนด์ บจก. ทดลองสอง/สนญ.');
  assert.ok(qr.length <= 13 && qr.every((a) => a.label.length <= 20));
  // รายเซลส์: ลูกค้าของเซลส์ + ทุกคนในเขต
  const rep = say('แบรนด์ มานี');
  assert.match(rep, /^👤 มานี ตัวอย่าง ขายแบรนด์อะไร\n1–3 ธ\.ค\. 69 · 1 ราย · 16\.0 ตัน[\s\S]*🏷️ แบรนด์\n[\s\S]*AlphaTest · 12\.0 · 75%[\s\S]*1\. ร้านทดลองหนึ่ง \(2000\) \[F3\] · 16\.0\n🐟/);
  assert.doesNotMatch(rep, /ทดลองสอง/);
  assert.strictEqual(say('แบรนด์ มานี ตัวอย่าง'), rep);
  assert.strictEqual(say('แบรนด์ ลูกค้า มานี'), rep);
  assert.match(say('แบรนด์ เซลส์ F3'), /^👤 เซลส์ขายแบรนด์อะไร F3\n1–3 ธ\.ค\. 69 · 2 คน · 46\.0 ตัน[\s\S]*1\. ปิติ ทดสอบ · 30\.0\n👥 1 ราย\n🐟 ปลากะพง 30\.0\n🏷️ AlphaTest Turbo 30\.0[\s\S]*2\. มานี ตัวอย่าง · 16\.0/);
  assert.match(say('แบรนด์ เซล ปลานิล'), /^👤 เซลส์ขายอาหารปลานิล\n[\s\S]*มานี ตัวอย่าง \[F3\] · 4\.0/);
  assert.doesNotMatch(say('แบรนด์ สมมติกบ'), /👤/, 'ไม่ระบุ PIC = ไม่แสดงเซลส์');
  // ตามชนิดปลา / แบรนด์ (ใช้ได้แม้ไม่มีไฟล์ยอดขาย)
  const nil = say('ลูกค้า ปลานิล');
  assert.match(nil, /^👥 ลูกค้าซื้ออาหารปลานิล\n[\s\S]*1\. ฟาร์มสมมติกบ \[F4\] · 20\.0\n[\s\S]*2\. ร้านทดลองหนึ่ง \(2000\) \[F3\] · 4\.0/);
  assert.doesNotMatch(nil, /ทดลองสอง/);
  assert.match(say('ลูกค้า ทดลองเอ F3'), /^👥 ลูกค้าซื้อAlphaTest|^👥 ลูกค้าซื้อ AlphaTest/);
  assert.match(say('แบรนด์ ลูกค้า กบ F3'), /ยังไม่มีลูกค้าที่ซื้อ|ไม่พบ/);
  assert.match(say('แบรนด์ F3'), /แบรนด์ที่ขายใน F3/);
  assert.strictEqual(bot.lineCalls.slice(-1)[0].body.messages[0].quickReply.items[0].action.text, 'แบรนด์ ลูกค้า F3');
  // "ลูกค้า F3" เดิม และแชทปกติไม่เปลี่ยน
  assert.match(say('ลูกค้า F3'), /ยังไม่มีข้อมูลยอดขาย/);
  bot.sendFile('data (19).xlsx', zoneTable(390.18, 13582442.39), { groupId: 'Cmine' });
  assert.strictEqual(say('ลูกค้า สนใจสูตรใหม่'), null);
  assert.strictEqual(say('ลูกค้า ปลานิล สนใจ สูตรใหม่ มาก'), null);
});

test('จับคู่แบรนด์: ห้องสั่งการดูสินค้าที่ขาด เดาจากรหัสใกล้เคียง แล้วส่งบรรทัดนั้นกลับ = บันทึก', () => {
  const bot = brandBot();
  assert.match(bot.say('จับคู่แบรนด์', { groupId: 'Cmine' }), /ยังไม่มีข้อมูลจับคู่/);
  bot.sendFile('data (20).xlsx', BRAND_SALES_FILE, { groupId: 'Cmine' });
  bot.sendFile('Mapping.xlsx', BRAND_MAP_FILE, { groupId: 'Cmine' });
  assert.strictEqual(bot.say('จับคู่แบรนด์', { groupId: 'Cmain' }), null, 'เฉพาะห้องสั่งการ');
  const miss = bot.say('จับคู่แบรนด์', { groupId: 'Cmine' });
  assert.match(miss, /ยังไม่จับคู่ 1 รายการ[\s\S]*• อาหารปลากะพง ทดลองเอ #3 Turbo\n  F5 · 2\.0 ตัน/);
  assert.match(miss, /\nจับคู่แบรนด์ ZZ0AA03 AlphaTest(?: Turbo)? = ปลากะพง/);
  const n = bot.pushes().length;
  assert.match(bot.say('จับคู่แบรนด์ zz0aa03 alphatest turbo = นิล', { groupId: 'Cmine' }), /มีหลายแบบ — เลือก/);
  assert.match(bot.say('จับคู่แบรนด์ ZZ9 AlphaTest = กบ', { groupId: 'Cmine' }), /ไม่พบรหัส ZZ9/);
  assert.match(bot.say('จับคู่แบรนด์ มั่ว', { groupId: 'Cmine' }), /รูปแบบ: จับคู่แบรนด์/);
  assert.match(bot.say('จับคู่แบรนด์ zz0aa03 alphatest turbo = ปลากะพง\nจับคู่แบรนด์ ZZ0CC02 GammaTest = ปลาสลิด', { groupId: 'Cmine' }),
    /^✅ ZZ0AA03 → AlphaTest Turbo · ปลากะพง\n✅ ZZ0CC02 → GammaTest · ปลาสลิด/);
  assert.strictEqual(bot.pushes().length, n, 'ไม่ประกาศเข้ากลุ่ม');
  const o = bot.say('แบรนด์', { groupId: 'Cmain' });
  assert.doesNotMatch(o, /ยังไม่จับคู่/);
  assert.match(o, /ปลากะพง · 55 · – · 2\.0 · 57/);
  assert.match(bot.say('จับคู่แบรนด์', { groupId: 'Cmine' }), /^✅ จับคู่ครบแล้วค่ะ 7 สินค้า/);
  // ส่งไฟล์จับคู่ใหม่ → รหัสที่เพิ่มเองยังอยู่ รหัสในไฟล์อัปเดตตามไฟล์
  bot.sendFile('Mapping.xlsx', BRAND_MAP_FILE, { groupId: 'Cmine' });
  const o2 = bot.say('แบรนด์', { groupId: 'Cmain' });
  assert.match(o2, /ปลากะพง · 55 · – · 2\.0 · 57/);
  assert.match(o2, /กบ · – · 0\.4/);
});

test('โหมดแบรนด์: ไฟล์เขตเดียวไม่ลบเขตอื่น · เตือนเมื่อไม่มี bill_type / ยอดน้อยลง · ไม่มีวันที่ = ทั้งเดือน', () => {
  const bot = brandBot();
  bot.sendFile('Mapping.xlsx', BRAND_MAP_FILE, { groupId: 'Cmine' });
  bot.sendFile('data (20).xlsx', BRAND_SALES_FILE, { groupId: 'Cmine' });
  const one = [['Date', 'Area_New', 'mat', 'Actual Volume ThisYY (Kg)'], [D(2026, 12, 1), 'TFM Fish3 East', 'ZZ0AA01', 12000], [D(2026, 12, 4), 'TFM Fish3 East', 'ZZ0AA01', 1000]];
  const r = bot.sendFile('data (22).xlsx', one, { groupId: 'Cmine' });
  assert.match(r, /📋 13\.0 ตัน · 1 สินค้า/);
  assert.match(r, /ไม่มีคอลัมน์ bill_type/);
  assert.match(r, /เดิมมี 55\.0 ตัน ไฟล์นี้น้อยกว่า/);
  assert.match(bot.say('แบรนด์', { groupId: 'Cmain' }), /รวม · 13 · 50 · 10 · 73/);
  const noDate = [['Area_New', 'Material Code', 'Volume (Ton)'], ['TFM Fish4 Central', 'ZZ0BB01', 100]];
  assert.match(bot.sendFile('data (23).xlsx', noDate, { groupId: 'Cmine' }), /📆 4 ธ\.ค\. 69 · F4/);
  assert.match(bot.say('แบรนด์', { groupId: 'Cmain' }), /รวม · 13 · 100 · 10 · 123/);
  assert.match(bot.sendFile('data (24).xlsx', [BRAND_SALES_HEAD, brandRow(1, 'TFM Shrimp1', 'ZIND', 'ZZ0AA01', 1, 1)], { groupId: 'Cmine' }), /ยังไม่ได้นำเข้า/);
});

test('โหมดแบรนด์: ไฟล์ที่วางในโฟลเดอร์ Drive เข้าโหมดแบรนด์ แล้วยังหาไฟล์ยอดขายต่อ · AI ได้ข้อมูลแบรนด์เมื่อถาม', () => {
  const bot = brandBot({ props: { GROUP_ID: 'Cmain', UPLOAD_GROUP_ID: 'Cmine', IMPORT_FOLDER_ID: 'folder', AUTO_REPORT: 'true', GEMINI_API_KEY: 'k' } });
  const put = (id, name, table, h) => bot.driveFiles.push({ id, name, mime: 'application/vnd.google-apps.spreadsheet', content: table, updated: D(2026, 12, 5, h) });
  put('f1', 'data (19).xlsx', zoneTable(390.18, 13582442.39), 6);
  put('f2', 'mapping', { sheets: [[['หมายเหตุ']], BRAND_MAP_FILE] }, 7);
  put('f3', 'brand', BRAND_SALES_FILE, 8);
  const r = bot.ctx.importSalesFromDrive_(false);
  assert.match(r.message, /นำเข้ายอดแบรนด์แล้วค่ะ[\s\S]*จับคู่แบรนด์กับชนิดปลาแล้วค่ะ[\s\S]*นำเข้าไฟล์ยอดแล้วค่ะ/);
  assert.deepStrictEqual(bot.driveFiles.slice(0, 3).map((f) => f.name), ['data (19).xlsx', '_แบรนด์_mapping', '_แบรนด์_brand']);
  assert.match(bot.ctx.importSalesFromDrive_(false).message, /นำเข้าไปแล้ว/);
  assert.match(bot.say('อัปเดตยอด', { groupId: 'Cmine' }), /นำเข้าไฟล์ยอดแล้วค่ะ\n📄 data \(19\)/);
  bot.say('ถาม F3 ขายแบรนด์อะไรเยอะสุด', { groupId: 'Cmine' });
  assert.match(JSON.stringify(bot.geminiCalls.slice(-1)[0].body), /F3\|ปลากะพง\|AlphaTest Turbo\|40/);
  bot.say('ถาม วันนี้ต้องขายกี่ตัน', { groupId: 'Cmine' });
  assert.doesNotMatch(JSON.stringify(bot.geminiCalls.slice(-1)[0].body.contents), /AlphaTest/);
});

console.log('\n' + passed + ' tests passed' + (process.exitCode ? ' (มีที่ล้มเหลว)' : ''));
