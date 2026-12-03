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
