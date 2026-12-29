/** Webhook ของ LINE → แปลงคำสั่ง → ตอบกลับ */

/** ห้องสั่งการสั่งบอทพูดทุกกลุ่ม: ประกาศ / พูด / ส่งแจ้งเตือน / แจ้งเตือน / แจ้งทุกกลุ่ม / ส่งทุกกลุ่ม / ส่งประกาศ */
const ANNOUNCE_WORDS = '(?:ส่ง)?(?:ประกาศ|แจ้งเตือน|แจ้งทุกกลุ่ม)|ส่งทุกกลุ่ม|พูด';
const ANNOUNCE_RE = new RegExp('^\\s*(' + ANNOUNCE_WORDS + ')\\s+([\\s\\S]+)$');
const ANNOUNCE_EMPTY_RE = new RegExp('^\\s*(' + ANNOUNCE_WORDS + ')\\s*$');

function doGet() {
  return ContentService.createTextOutput('Sales LINE bot is running');
}

function doPost(e) {
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const botId = prop_('BOT_USER_ID', '');
    // Apps Script อ่าน header X-Line-Signature ไม่ได้ จึงกรองด้วย destination แทน
    if (botId && body.destination !== botId) {
      console.warn('ข้าม webhook: destination ไม่ตรง ' + body.destination);
    } else {
      (body.events || []).forEach(function (ev) {
        try { handleEvent_(ev); } catch (err) {
          console.error(err && err.stack || err);
          if (ev.replyToken) lineReply_(ev.replyToken, '⚠️ ขออภัยค่ะ เกิดข้อผิดพลาด: ' + (err && err.message || err));
        }
      });
    }
  } catch (err) {
    console.error(err && err.stack || err);
  }
  return ContentService.createTextOutput(JSON.stringify({ ok: true }))
    .setMimeType(ContentService.MimeType.JSON);
}

/** ห้องสั่งการ = กลุ่มอัปโหลด (มีแค่ผู้ดูแลกับบอท) */
function isControlRoom_(source) {
  const up = prop_('UPLOAD_GROUP_ID', '');
  return !!up && (source.groupId === up || source.roomId === up);
}

function chatId_(source) {
  return source.groupId || source.roomId || source.userId;
}

function handleEvent_(ev) {
  const source = ev.source || {};
  const registered = prop_('GROUP_ID', '');

  // ข้อมูลองค์กร: ไม่คุยส่วนตัว · กลุ่มที่ห้องสั่งการไม่ได้อนุญาต → แจ้งไม่อนุญาตแล้วออก (Groups.gs)
  if (guardAccess_(ev)) return;

  // จำกลุ่มที่น้องขุนศึกอยู่ (ข้อความเช้าส่งทุกกลุ่ม) — ถูกเชิญออกจากกลุ่ม = ลืม
  if (ev.type === 'leave') {
    try { forgetGroup_(chatId_(source)); } catch (e) { console.error('ลืมกลุ่มไม่ได้: ' + (e && e.message || e)); }
    return;
  }
  try { rememberGroup_(source); } catch (e) { console.error('จำกลุ่มไม่ได้: ' + (e && e.message || e)); }
  try { rememberSeenUser_(source); } catch (e) { /* ignore */ }
  if (isControlRoom_(source)) { try { rememberAdmin_(source.userId); } catch (e) { /* ignore */ } }


  if (ev.type === 'join') {
    const morning = morningToAllGroups_()
      ? '☀️ ทุกเช้า ' + morningWhenText_() + ' น้องขุนศึกจะส่งสรุปยอด + วันเกิดลูกค้าเข้ากลุ่มนี้ด้วยค่ะ\n' +
        '(กลุ่มนี้ไม่ต้องการ พิมพ์: ไม่รับข้อความเช้า)\n'
      : '';
    lineReply_(ev.replyToken, withQuickReply_(
      '👋 สวัสดีค่ะทีมขาย! น้องขุนศึกเป็นบอทผู้ช่วยของทีมค่ะ\n' +
      (registered ? morning : 'พิมพ์ "ลงทะเบียน" เพื่อให้น้องขุนศึกส่งยอดและแจ้งเตือนเข้ากลุ่มนี้นะคะ\n') +
      (noteGroupOn_(chatId_(source)) ? '📒 กลุ่มนี้น้องขุนศึกจดการเข้าพบ/ติดตามลูกค้า และนัด (วัน/เวลาข้างหน้า) เพื่อเตือนตอนเช้าค่ะ\n' : '') +
      'พิมพ์ "เมนู" เพื่อดูคำสั่งทั้งหมดได้เลยค่ะ', registered ? ['เมนู', 'ยอดขาย'] : ['ลงทะเบียน', 'เมนู']));
    return;
  }
  if (ev.type !== 'message' || !ev.message) return;
  // สมุดบันทึกทีม: จดการเข้าพบ/นัดหมาย ในกลุ่มที่เปิดบันทึก หลังตอบเสร็จ (ไม่ทำให้ตอบช้า) — Notes.gs
  const note = { kind: '', appts: [] };
  try {
    handleMessage_(ev, source, registered, note);
  } finally {
    try { saveTeamNote_(ev, note); } catch (e) { console.error('บันทึกทีม: ' + (e && e.message || e)); }
  }
}

/** ข้อความ → คำสั่ง / บันทึก / ถาม AI · note.kind = ประเภทที่จดลงบันทึกทีม · note.appts = เลขนัดที่จดจากข้อความนี้ */
function handleMessage_(ev, source, registered, note) {
  // แชทส่วนตัว (1:1): ใช้ได้เหมือนในกลุ่ม เฉพาะคนในทีม
  const isDM = source.type === 'user';
  if (isDM && !dmAllowed_(source.userId)) {
    if (ev.message.type === 'text') lineReply_(ev.replyToken, DM_LOCKED_TEXT);
    return;
  }
  const uploadGroup = prop_('UPLOAD_GROUP_ID', '');
  const inOtherGroup = registered && (source.type === 'group' || source.type === 'room') &&
    chatId_(source) !== registered && chatId_(source) !== uploadGroup;
  // กลุ่มอื่นที่มีน้องขุนศึก: ใช้คำสั่งของทีมได้ (ดูยอด/ลูกค้า/เซลส์/วันเกิด/เยี่ยม/ถาม AI)
  // ตั้ง LOCK_GROUPS = true ถ้าต้องการให้ตอบเฉพาะกลุ่มหลัก + ห้องสั่งการ
  const blocked = inOtherGroup && prop_('LOCK_GROUPS', '') === 'true';

  // ส่งไฟล์ Excel/CSV ยอดขายเข้ากลุ่ม → บอทนำเข้าและรายงานทันที
  if (ev.message.type === 'file') {
    if (inOtherGroup || !/\.(xlsx|xls|csv)$/i.test(ev.message.fileName || '')) return;
    if (isDM && uploadGroup && !isAdminUser_(source.userId)) {
      lineReply_(ev.replyToken, 'ℹ️ น้องขุนศึกรับไฟล์ยอดขายจากห้องสั่งการเท่านั้นค่ะ');
      return;
    }
    const r = importLineFile_(ev.message.id, ev.message.fileName);
    if (r && r.brand) {
      lineReply_(ev.replyToken, [r.message].concat(brandAfterImport_()).slice(0, 5));
      return;
    }
    if (r && r.price) {
      lineReply_(ev.replyToken, [r.message].concat(priceBoardMessages_(now_())).slice(0, 5));
      return;
    }
    if (!r) {
      // ห้องสั่งการส่งไฟล์ที่ไม่ใช่ไฟล์ยอด → บอกให้รู้ (กลุ่มอื่นเงียบ)
      if (isControlRoom_(source)) lineReply_(ev.replyToken, 'ℹ️ ไฟล์ "' + ev.message.fileName + '" ไม่ใช่ไฟล์ยอดขายค่ะ (ไม่พบคอลัมน์ตัน/เขต) — ไม่ได้นำเข้านะคะ');
      return;
    }
    const snap = getSalesSnapshot_();
    const out = [r.message].concat(salesMessages_(snap, null));
    const ai = aiSalesComment_(snap);
    if (ai) out.push(ai);
    lineReply_(ev.replyToken, out.slice(0, 5));
    return;
  }
  // แชร์ตำแหน่งหลังบันทึกเยี่ยม → แนบตำแหน่ง
  if (ev.message.type === 'location') {
    if (blocked) return;
    const cust = attachVisitLocation_(source.userId, ev.message, now_());
    if (cust) { note.kind = 'เยี่ยม'; lineReply_(ev.replyToken, '📌 แนบตำแหน่งการเข้าพบ ' + cust + ' แล้วค่ะ'); }
    return;
  }
  if (ev.message.type !== 'text') return;

  // ห้องสั่งการ: "ประกาศ / ส่งแจ้งเตือน <ข้อความ>" → บอทพูดทุกกลุ่มที่เปิดรับ (เก็บบรรทัดใหม่ตามที่พิมพ์ · @All = แท็กทุกคน)
  // (กลุ่มอื่นพิมพ์ "พูด..." เป็นแชทปกติ — ไม่ดักไว้)
  const announce = String(ev.message.text || '').match(ANNOUNCE_RE);
  if (announce && isControlRoom_(source)) {
    announceAll_(announce[2], source, ev.replyToken, note, false);
    return;
  }
  if (isControlRoom_(source) && ANNOUNCE_EMPTY_RE.test(ev.message.text || '')) {
    lineReply_(ev.replyToken, 'พิมพ์ "ประกาศ" หรือ "ส่งแจ้งเตือน" ตามด้วยข้อความนะคะ เช่น\nส่งแจ้งเตือน @All พรุ่งนี้ประชุม 9 โมง');
    return;
  }

  // ห้องสั่งการ / แชทส่วนตัวของผู้ดูแล: เพิ่ม/ลบวันเกิดลูกค้า (พิมพ์หลายบรรทัดได้)
  const bdCmd = String(ev.message.text || '').match(/^\s*(เพิ่มวันเกิด|ลบวันเกิด)([\s\S]*)$/);
  if (bdCmd && (isControlRoom_(source) || (isDM && isAdminUser_(source.userId)))) {
    note.kind = 'คำสั่ง';
    lineReply_(ev.replyToken, bdCmd[1] === 'เพิ่มวันเกิด' ? addBirthdays_(bdCmd[2], now_()) : deleteBirthdays_(bdCmd[2].trim()));
    return;
  }

  // ห้องสั่งการ: แผนงาน (กิจวัตร)
  if (isControlRoom_(source) && /^\s*(แผน|ยกเลิกแผน)/.test(ev.message.text || '')) {
    const planReply = handlePlanCommand_(ev.message.text, now_());
    if (planReply) { note.kind = 'คำสั่ง'; lineReply_(ev.replyToken, planReply); return; }
  }

  const stripped = stripMentions_(ev.message.text, ev.message.mention);

  // บันทึกเยี่ยมลูกค้า: "เยี่ยม <ลูกค้า> <รายละเอียด>"
  const visit = !blocked && parseVisitText_(stripped.multiline);
  if (visit) {
    note.kind = 'เยี่ยม';
    const sender = { userId: source.userId || '', name: lineDisplayName_(source) };
    const zone = logVisit_(sender, visit, now_());
    const icon = visit.type.indexOf('ติดตาม') === 0 ? '📞' : '🤝';
    // นัดครั้งหน้าในบันทึก (เช่น "นัดส่งของ 10/12") → จดเป็นนัด เตือนเช้าวันนั้น
    let apptAck = '';
    if (noteGroupOn_(chatId_(source))) try {
      const saved = noteAppointments_(visit.note || '', { chatId: chatId_(source), source: source, now: now_(), prefix: visit.customer, needDate: true, full: stripped.multiline });
      note.appts = apptIds_(saved);
      const lines = apptAckLines_(saved, now_(), { today: true });
      if (lines.length) apptAck = '\n\n' + lines.join('\n');
    } catch (e) { console.error('จดนัดจากบันทึกเยี่ยม: ' + (e && e.message || e)); }
    const ack = '✅ บันทึกการ' + visit.type.replace(' (ลูกค้าใหม่)', '') + (visit.isNew ? 'ลูกค้าใหม่' : 'ลูกค้า') + 'แล้วค่ะ\n' + icon + ' ' + visit.customer + (zone ? ' [' + zone + ']' : '') +
      '\n👤 ' + sender.name + ' · ' + fmtDate_(now_()) + ' ' + fmtTime_(now_()) +
      (visit.note ? '\n🗒️ ' + truncate_(visit.note.replace(/\n+/g, ' '), 120) : '');
    if (zone) {
      lineReply_(ev.replyToken, ack + '\n(แชร์ตำแหน่งต่อได้ภายใน 30 นาที)' + apptAck);
    } else {
      // ไม่รู้เขต → ถาม พร้อมปุ่ม และสอนวิธีพิมพ์ครั้งหน้า
      lineReply_(ev.replyToken, withQuickReply_(ack + '\n\n❓ ลูกค้านี้อยู่เขตไหนคะ? กดปุ่มด้านล่าง หรือพิมพ์ เขต F3\n' +
        '💡 ครั้งหน้าใส่เขตต่อจากคำขึ้นต้นได้เลย เช่น เข้าพบ F3 ' + visit.customer + apptAck,
        ['เขต F1', 'เขต F2', 'เขต F3', 'เขต F4', 'เขต F5']));
    }
    return;
  }

  // ราคาปลา: "ราคา ปลากะพงเป็น F5\n400-500:100 …" = บันทึก · "ราคาปลา" / "ราคาปลา F5" / "ราคาปลานิล" = ดูราคา
  // ฟอร์มเขต: "ราคา F1" แล้วตามด้วย ชื่อปลา / ไซส์:ราคา หลายปลาในข้อความเดียว (คัดลอกจาก วิธีกรอกราคา)
  const form = !blocked && parsePriceForm_(stripped.multiline);
  if (form) {
    note.kind = 'ราคา';
    lineReply_(ev.replyToken, handlePriceForm_(form, { userId: source.userId || '', name: lineDisplayName_(source) }, now_()));
    return;
  }
  const pm = !blocked && parsePriceText_(stripped.multiline);
  if (pm) {
    const priceReply = handlePriceMessage_(pm, { userId: source.userId || '', name: lineDisplayName_(source) }, now_());
    if (priceReply) { note.kind = pm.pairs.length ? 'ราคา' : 'คำสั่ง'; lineReply_(ev.replyToken, priceReply); return; }
  }

  // ตอบเขตหลังบันทึก: "เขต F3" → ใส่เขตให้รายการล่าสุดที่ยังไม่มีเขต
  const zoneAns = !blocked && stripped.text.match(/^เขต\s*(?:f|fish)?\s*([1-5])$/i);
  if (zoneAns && /f/i.test(stripped.text)) {
    const r = setVisitZone_({ userId: source.userId || '', name: lineDisplayName_(source) }, 'F' + zoneAns[1], now_());
    if (r) { note.kind = 'เยี่ยม'; lineReply_(ev.replyToken, r); return; }
  }

  // คำสั่งปกติ หรือพิมพ์ชื่อเขต (F4) / ชื่อลูกค้า เฉย ๆ
  let parsed = parseCommand_(stripped.text);
  // คำสั่งงาน/นัด/งานประจำ (ฟีเจอร์เดิมที่เลิกใช้) — ปิดไว้ กันคำทั่วไป เช่น "งาน" "วันนี้" "นัด" ทำให้บอทตอบ
  if (parsed && LEGACY_CMDS.indexOf(parsed.cmd) >= 0 && !flag_('LEGACY_COMMANDS', false)) parsed = null;
  // "วิเคราะห์" (บทวิเคราะห์ AI) ปิดไว้ — แท็กบอทแล้วถามยังได้ (ส่งต่อไปถาม AI)
  if (parsed && parsed.cmd === 'aisales' && !aiAnalysisOn_()) parsed = null;
  parsed = parsed || lookupCommand_(stripped.text);
  if (!parsed) {
    // แท็ก @น้องขุนศึก แล้วถาม / ห้องสั่งการพิมพ์อะไรก็ได้ (มี "ถาม" นำหน้าหรือไม่ก็ได้) → AI ตอบจากข้อมูลจริง
    const ask = stripped.text.match(/^ถาม\s+([\s\S]+)$/);
    const toBot = stripped.botMentioned || isControlRoom_(source);
    // ห้องสั่งการพิมพ์ข้อความทั่วไป (วันนี้มีประชุม…) → ส่งทุกกลุ่ม + @All อัตโนมัติ
    // ถามบอท: ถาม … หรือแท็กบอท · ปิด: ประกาศอัตโนมัติ ปิด
    if (isControlRoom_(source) && !blocked && !ask && !stripped.botMentioned && autoAnnounceText_(stripped.multiline)) {
      announceAll_(stripped.multiline, source, ev.replyToken, note, true);
      return;
    }
    // จดนัดจากแชท: มีวัน/เวลาข้างหน้า (พรุ่งนี้ 10 โมง เข้าพบ…) → จด + เตือนเช้าวันนัด (Notes.gs)
    if (!blocked && !isDM && !ask && !ADMIN_TEXT_CMD_RE.test(stripped.text) && noteChat_(stripped.multiline, { source: source, now: now_(), replyToken: ev.replyToken, toBot: toBot, note: note })) return;
    // แชทส่วนตัว = ถามได้เลยไม่ต้องแท็ก (เหมือนห้องสั่งการ) · ไม่มี AI → บอกวิธีพิมพ์แทนการเงียบ
    const question = stripped.botMentioned ? stripped.text
      : isControlRoom_(source) || isDM ? (ask ? ask[1] : aiEnabled_() ? stripped.text : '').trim() : '';
    if (question && !blocked) { note.kind = 'ถามบอท'; lineReply_(ev.replyToken, askBot_(question, now_(), source)); }
    else if (isDM) lineReply_(ev.replyToken, withQuickReply_(DM_UNKNOWN_TEXT, DM_QUICK));
    return;
  }

  // ล็อกให้ใช้ได้เฉพาะกลุ่มที่ลงทะเบียน (แชท 1:1 กับบอทใช้ได้เสมอ)
  const isGroupChat = source.type === 'group' || source.type === 'room';
  if (blocked && parsed.cmd !== 'whoami' && parsed.cmd !== 'register' && parsed.cmd !== 'registerupload') return;

  const ctx = {
    now: now_(),
    source: source,
    mentions: stripped.mentions,
    multiline: stripped.multiline,
    sender: null,
  };
  ctx.senderInfo = function () {
    if (!ctx.sender) ctx.sender = { userId: source.userId || '', name: lineDisplayName_(source) };
    return ctx.sender;
  };

  let reply = runCommand_(parsed, ctx);
  if (reply && parsed.guessedFrom) {
    // เดาชื่อจากที่พิมพ์ผิด → บอกชื่อที่ถูกไว้ด้านบน
    const note = '🔎 พิมพ์ว่า "' + parsed.guessedFrom + '" — ชื่อที่ถูกคือ "' + parsed.argText + '" ค่ะ';
    const list = Array.isArray(reply) ? reply.slice() : [reply];
    if (typeof list[0] === 'string') list[0] = note + '\n\n' + list[0];
    else list.unshift(note);
    reply = list.slice(0, 5);
  }
  if (!reply && isDM && ADMIN_ONLY_CMDS.indexOf(parsed.cmd) >= 0) reply = 'คำสั่งนี้ใช้ได้เฉพาะผู้ดูแลในห้องสั่งการค่ะ';
  if (reply) { note.kind = 'คำสั่ง'; lineReply_(ev.replyToken, reply); return; }
  // "นัดหมาย พรุ่งนี้ ฟาร์มสมมติ" / "บันทึกทีม พรุ่งนี้ประชุม 9 โมง" (ไม่ใช่คำดู) → จดนัดเหมือนแชทปกติ
  if (!blocked && !isDM && (parsed.cmd === 'appts' || parsed.cmd === 'notes')) noteChat_(stripped.multiline, { source: source, now: now_(), replyToken: ev.replyToken, toBot: isControlRoom_(source), note: note });
}

/**
 * ห้องสั่งการ → ส่งข้อความเข้าทุกกลุ่มที่เปิดรับ · ใส่ @All (แท็กทุกคน) ให้เองถ้ายังไม่มี
 * ข้อความมีวัน/เวลา (พรุ่งนี้ประชุม 9 โมง) → จดเป็นนัดของทุกกลุ่ม เตือนเช้าวันนั้น
 */
function announceAll_(text, source, replyToken, note, auto) {
  let body = String(text || '').trim();
  // "ถึง 2 3 ข้อความ" / "ถึง ทีม F3: ข้อความ" = ส่งเฉพาะกลุ่มนี้ครั้งเดียว · ไม่ระบุ = กลุ่มประกาศที่เลือกไว้ (หรือทุกกลุ่ม)
  let only = null;
  const to = body.match(/^ถึง\s+(\d{1,2}(?:[\s,]+\d{1,2})*)(?:\s*:\s*|\s+)([\s\S]+)$/) || body.match(/^ถึง\s+([^:\n]+?)\s*[:\n]\s*([\s\S]+)$/);
  if (to) {
    const r = resolveGroupList_(to[1]);
    if (r.error) { lineReply_(replyToken, r.error + '\n\nยังไม่ได้ส่งค่ะ · รูปแบบ: ถึง 2 3 ข้อความ · ถึง <ชื่อกลุ่ม>: ข้อความ'); return; }
    only = r.all ? null : r.ids;
    body = to[2].trim();
  } else if (announceGroups_().length) {
    only = announceGroups_();
  }
  const withAll = /@all\b/i.test(body) || !flag_('ANNOUNCE_TAG_ALL') ? body : '@All ' + body;
  note.kind = 'ประกาศ';
  const sent = broadcast_([reminderMessage_(withAll)], 'ข้อความ', { only: only, hint: 'ส่งเฉพาะกลุ่ม: ถึง 2 3 ข้อความ · ตั้งกลุ่มประจำ: กลุ่มประกาศ' });
  const saved = noteAppointments_(body.replace(/@\S+/g, ' '), { chatId: APPT_ALL, source: source, now: now_(), full: body });
  note.appts = apptIds_(saved);
  const ack = apptAckLines_(saved, now_(), { all: true, today: true });
  lineReply_(replyToken, sent + (ack.length ? '\n\n' + ack.join('\n') : '') +
    (auto ? '\n\n💡 ห้องนี้พิมพ์อะไร = ส่งทุกกลุ่ม · ถามบอท: ถาม … · ปิด: ประกาศอัตโนมัติ ปิด' : ''));
}

/** ข้อความทั่วไปในห้องสั่งการที่ควรส่งทุกกลุ่ม — ไม่ใช่คำตอบสั้น ๆ / อีโมจิ / คำสั่งที่พิมพ์ไม่ครบ */
function autoAnnounceText_(text) {
  if (!flag_('AUTO_ANNOUNCE')) return false;
  const t = String(text || '').trim();
  if (!/[ก-๙a-z0-9]/i.test(t) || t.replace(/\s/g, '').length < 4) return false;
  // จดเอง (จด… / บันทึก…) = บันทึกทีมของห้องนี้ · ถามบอท / ขอให้บอททำ = AI ตอบ
  if (/^(?:จด|บันทึก|โน้ต|โน๊ต|ช่วย|สรุป|วิเคราะห์|คำนวณ|แนะนำ)/.test(t)) return false;
  if (/(?:ไหม|มั้ย|มั๊ย|หรือเปล่า|รึเปล่า|หรือยัง|อะไร|เท่าไร|เท่าไหร่|ยังไง|อย่างไร|ที่ไหน|เมื่อไร|เมื่อไหร่|หน่อย|\?)\s*(?:ครับ|ค่ะ|คะ|จ้ะ|จ๊ะ|นะ)?\s*$/.test(t)) return false;
  if (/^(?:ok|okay|โอเค\S*|ครับ\S*|ค่ะ|คะ|จ้า|จ้ะ|ได้\S{0,4}|รับทราบ\S*|ขอบคุณ\S*|thx|thanks?|5{3,}|ทดสอบ|test)$/i.test(t)) return false;
  // คำแรกเป็นคำสั่ง (เช่น ตั้งลิงก์ … ที่พิมพ์ไม่ครบ) → ไม่ส่งออกไปทุกกลุ่ม
  const first = t.split(/\s+/)[0].replace(/^[\/!]/, '').toLowerCase();
  const cmd = ALIAS_TO_CMD[first];
  // คำสั่งเดิมที่ปิดไว้ (วันนี้ / พรุ่งนี้ / งาน …) = คำธรรมดา → ส่งได้
  return !cmd || (LEGACY_CMDS.indexOf(cmd) >= 0 && !flag_('LEGACY_COMMANDS', false));
}

/** ห้องสั่งการ: ประกาศอัตโนมัติ เปิด/ปิด — พิมพ์ข้อความทั่วไปแล้วส่งทุกกลุ่ม + @All */
function autoAnnounceCommand_(ctx, argText) {
  if (!adminAllowed_(ctx)) return null;
  const a = String(argText || '').trim();
  if (/^(?:เปิด|on)$/i.test(a)) setProp_('AUTO_ANNOUNCE', 'true');
  else if (/^(?:ปิด|off)$/i.test(a)) setProp_('AUTO_ANNOUNCE', 'false');
  else if (a) return 'พิมพ์ ประกาศอัตโนมัติ เปิด หรือ ประกาศอัตโนมัติ ปิด ค่ะ';
  return flag_('AUTO_ANNOUNCE')
    ? '📣 ประกาศอัตโนมัติ: เปิด\nห้องสั่งการพิมพ์ข้อความทั่วไป (เช่น วันนี้มีประชุม 13:00) → ส่งทุกกลุ่ม + @All ให้เลย\nถามบอทพิมพ์ ถาม … · ปิด: ประกาศอัตโนมัติ ปิด'
    : '🔕 ประกาศอัตโนมัติ: ปิด\nข้อความทั่วไปในห้องสั่งการ = ถามบอท · ส่งทุกกลุ่มพิมพ์ ประกาศ … หรือ ส่งแจ้งเตือน …';
}

/** คำสั่งผู้ดูแล: มีห้องสั่งการแล้ว → ใช้ได้เฉพาะห้องสั่งการ และแชทส่วนตัวของผู้ดูแล */
function adminAllowed_(ctx) {
  if (!prop_('UPLOAD_GROUP_ID', '') || isControlRoom_(ctx.source)) return true;
  return ctx.source.type === 'user' && isAdminUser_(ctx.source.userId);
}

/** คำสั่งผู้ดูแลแบบข้อความ — พิมพ์ในกลุ่มอื่นไม่ใช่นัด (เพิ่มวันเกิด … 5/12) */
const ADMIN_TEXT_CMD_RE = /^(?:เพิ่มวันเกิด|ลบวันเกิด)/;

const LEGACY_CMDS = ['tasks', 'mytasks', 'addtask', 'done', 'deltask', 'movetask', 'today', 'tomorrow', 'week',
  'addevent', 'weekly', 'addweekly', 'weeklydone', 'delweekly', 'review'];

function runCommand_(p, ctx) {
  const now = ctx.now;
  switch (p.cmd) {
    case 'help':
      // ห้องสั่งการ: 2 ข้อความ (คำสั่งทีม + คำสั่งผู้ดูแล) — รวมกันยาวเกินที่ LINE รับ
      return (isControlRoom_(ctx.source) ? [HELP_TEXT] : []).concat(withQuickReply_(isControlRoom_(ctx.source) ? ADMIN_HELP_TEXT : HELP_TEXT,
        ['ยอดขาย', 'ยอดเมื่อวาน', 'ยอดเซลส์', 'ยอดลูกค้า', 'ยอดขาย ย้อนหลัง', 'นัดหมาย', 'บันทึกทีม', 'วันเกิด', 'ดูการเข้าพบ', 'ราคาปลา', 'ดูบันทึก', 'การส่งงาน', 'ลิงก์']));

    case 'register': {
      const id = chatId_(ctx.source);
      const current = prop_('GROUP_ID', '');
      if (ctx.source.type !== 'group' && ctx.source.type !== 'room') return 'ใช้คำสั่งนี้ในกลุ่ม LINE ที่ต้องการให้น้องขุนศึกส่งแจ้งเตือนนะคะ';
      if (current === id) return '✅ กลุ่มนี้ลงทะเบียนไว้แล้วค่ะ';
      if (id === prop_('UPLOAD_GROUP_ID', '')) return '⚠️ กลุ่มนี้เป็นกลุ่มอัปโหลด (ห้องสั่งการ) ค่ะ — พิมพ์ "ลงทะเบียน" ในกลุ่มใหญ่นะคะ';
      if (current) {
        const setMain = 'อยากให้กลุ่มนี้เป็นกลุ่มหลัก: ผู้ดูแลพิมพ์ "กลุ่ม" ในห้องสั่งการ แล้ว ตั้งกลุ่มหลัก <เลข>';
        if (!morningToAllGroups_()) return '⚠️ น้องขุนศึกลงทะเบียนกับกลุ่มอื่นอยู่แล้วค่ะ\n' + setMain;
        const kg = knownGroups_()[id];
        if (kg && kg.off) return '🔕 กลุ่มนี้ปิดรับข้อความของน้องขุนศึกไว้ค่ะ — อยากได้ พิมพ์: รับข้อความเช้า';
        return '✅ กลุ่มนี้ได้รับข้อความเช้าและประกาศของน้องขุนศึกอยู่แล้วค่ะ (ส่งทุกกลุ่มที่มีน้องขุนศึก)\n' + setMain;
      }
      setProp_('GROUP_ID', id);
      return '✅ ลงทะเบียนกลุ่มนี้แล้วค่ะ น้องขุนศึกจะส่งยอดขายกับวันเกิดลูกค้าทุกเช้า 7:30 (จ.–ส.) และแจ้งเตือนตามตารางเข้ากลุ่มนี้นะคะ\nพิมพ์ "เมนู" เพื่อดูคำสั่งได้เลยค่ะ';
    }

    case 'registerupload': {
      const id = chatId_(ctx.source);
      if (ctx.source.type !== 'group' && ctx.source.type !== 'room') return 'ใช้คำสั่งนี้ในกลุ่มที่จะใช้ส่งไฟล์ยอดนะคะ';
      const currentUpload = prop_('UPLOAD_GROUP_ID', '');
      if (currentUpload && currentUpload !== id) return null; // มีห้องสั่งการแล้ว — กลุ่มอื่นเปลี่ยนไม่ได้
      if (id === prop_('GROUP_ID', '')) {
        if (p.argText !== 'ยืนยัน') {
          return '⚠️ กลุ่มนี้เป็นกลุ่มหลักอยู่ค่ะ\n' +
            'ถ้าต้องการเปลี่ยนกลุ่มนี้เป็นกลุ่มอัปโหลด (ห้องสั่งการ) พิมพ์:\nกลุ่มอัปโหลด ยืนยัน\n' +
            'แล้วไปพิมพ์ "ลงทะเบียน" ในกลุ่มใหญ่นะคะ';
        }
        setProp_('GROUP_ID', '');
        setProp_('UPLOAD_GROUP_ID', id);
        return '✅ เปลี่ยนกลุ่มนี้เป็นกลุ่มอัปโหลด (ห้องสั่งการ) แล้วค่ะ\n' +
          '👉 ต่อไป: ไปที่กลุ่มใหญ่ แล้วพิมพ์ "ลงทะเบียน" เพื่อตั้งเป็นกลุ่มหลักนะคะ\n' +
          '(ระหว่างนี้ข้อความเช้าและแจ้งเตือนจะยังไม่ส่งจนกว่าจะลงทะเบียนกลุ่มใหญ่)';
      }
      setProp_('UPLOAD_GROUP_ID', id);
      return '✅ ตั้งกลุ่มนี้เป็นกลุ่มอัปโหลดแล้วค่ะ\nส่งไฟล์ Excel ยอดขายที่นี่ได้เลย น้องขุนศึกจะอัปเดตข้อมูลให้ (ไม่ส่งอะไรเข้ากลุ่มหลักค่ะ)\nในกลุ่มหลักพิมพ์ "ยอดขาย" จะได้ข้อมูลล่าสุดค่ะ';
    }

    case 'whoami':
      if (!adminAllowed_(ctx)) return null;
      return 'chat: ' + chatId_(ctx.source) + '\nuser: ' + (ctx.source.userId || '-');

    case 'sales': {
      if (!p.argText) {
        const all = getSalesSnapshot_();
        const ai = aiSalesComment_(all, true); // ใช้บทวิเคราะห์ที่มีอยู่แล้ว ไม่รอ AI
        return salesMessages_(all, null).concat(ai ? [ai] : []);
      }
      // ดูย้อนหลัง: ยอดขาย ย้อนหลัง · ยอดขาย ต.ค. [F3] · ยอดขาย 15/11 [F3]
      const hist = parseSalesHistoryArg_(p.argText, now);
      if (hist) return salesHistoryReply_(hist, now);
      let snap;
      try { snap = getSalesSnapshot_(); } catch (e) { return null; }
      const team = findTeam_(snap, p.argText);
      if (team) return salesMessages_(snap, team);
      const zoneAsked = /^(?:f|fish|เขต|zone)\s*\d{1,2}$/i.test(String(p.argText).trim());
      if (snap.source !== 'sheet') return zoneAsked ? NO_SHEET_SALES_TEXT : null;
      if (zoneAsked) return 'ไม่มีเขต ' + String(p.argText).trim().toUpperCase() + ' ค่ะ — มีเขต ' +
        snap.teams.map(function (t) { return t.name; }).join(', ') + ' นะคะ';
      const customers = customerNames_(snap);
      const exact = findCustomers_(customers, p.argText, true);
      if (exact.length === 1) return formatCustomerSales_(snap, exact[0]);
      const person = findSalesPerson_(snap, p.argText);
      if (person) return withBrandButton_(formatPersonSales_(snap, person), person.name);
      const found = findCustomers_(customers, p.argText, false);
      if (found.length === 1) return formatCustomerSales_(snap, found[0]);
      if (found.length > 1) {
        return '🔎 พบลูกค้า ' + found.length + ' รายค่ะ — พิมพ์ชื่อให้ตรงขึ้นอีกนิดนะคะ\n' +
          found.slice(0, 15).map(function (n) { return '• ' + n; }).join('\n') + (found.length > 15 ? '\n…' : '');
      }
      // ไม่พบ → เดาชื่อที่ใกล้เคียง (ถ้าไม่มี ให้ AI ช่วยเดา) แล้วบอกให้สะกดให้ถูก
      const sales = uniq_(snap.monthRows.map(function (r) { return r.sales; }));
      let guesses = similarNames_(p.argText, sales, customers, 0.45).slice(0, 3).map(function (x) { return x.name; });
      if (!guesses.length) guesses = aiGuessNames_(p.argText, sales.concat(customers));
      return spellingHelpText_(p.argText, guesses);
    }

    case 'saleshistory': {
      if (p.argText && !/^(?:f|fish|เขต)\s*[1-9]$/i.test(p.argText)) return null;
      return salesHistoryMessages_(now, p.argText);
    }

    case 'nameguess':
      return spellingHelpText_(p.argText, p.args);

    case 'aisales': {
      if (!aiEnabled_()) return isControlRoom_(ctx.source) ? 'ยังไม่ได้เปิดใช้ AI ค่ะ — ใส่ GEMINI_API_KEY ใน Script Properties ก่อนนะคะ' : 'ตอนนี้ยังไม่ได้เปิดใช้ AI ค่ะ';
      const snap = getSalesSnapshot_();
      if (snap.source !== 'sheet') return NO_SHEET_SALES_TEXT;
      return aiSalesComment_(snap) || 'ขออภัยค่ะ AI วิเคราะห์ไม่สำเร็จ ลองใหม่อีกครั้งนะคะ';
    }

    case 'birthday':
      return birthdayCommand_(p.argText, now);

    case 'visits':
      return formatVisits_(p.argText, now);

    case 'reportlink':
      return teamLinksMessage_(['report']);

    case 'resultlink':
      return teamLinksMessage_(['result']);

    case 'pricehelp':
      return priceHelpMessage_();

    case 'priceform': {
      // "วิธีกรอกราคา" = ฟอร์มพร้อมราคาล่าสุด เขตละข้อความ (F1–F5) · "วิธีกรอกราคา F3" = เขตเดียว
      const z = p.argText ? priceZoneFromText_(p.argText) : null;
      if (p.argText && !z) return null;
      return priceFormMessages_(now, z ? [z.key] : null);
    }

    case 'remindprices': {
      if (!isControlRoom_(ctx.source)) return null;
      const sp = splitGroupArg_(p.argText);
      if (sp.error) return sp.error;
      if (sp.rest) return groupNotFoundText_(sp.rest);
      const miss = priceMissingText_(now);
      if (!miss) return readPrices_().length ? '✅ ราคาปลาสัปดาห์นี้กรอกครบทุกเขตแล้วค่ะ ไม่ต้องเตือน' : PRICE_EMPTY_TEXT;
      return sendOrBroadcast_(sp, [miss], 'เตือนราคาปลา');
    }

    case 'sendprices': {
      if (!isControlRoom_(ctx.source)) return null;
      const sp = splitGroupArg_(p.argText);
      if (sp.error) return sp.error;
      if (sp.rest) return groupNotFoundText_(sp.rest);
      const msgs = priceBoardMessages_(now);
      if (typeof msgs[0] === 'string') return msgs[0];
      return sendOrBroadcast_(sp, msgs, 'ราคาปลา');
    }

    case 'frylink':
      return teamLinksMessage_(['fry']);

    case 'schedulelink':
      return teamLinksMessage_(['schedule']);

    case 'announcegroups':
      return announceGroupsCommand_(ctx, p.argText);

    case 'autoannounce':
      return autoAnnounceCommand_(ctx, p.argText);

    case 'setlink':
      return setTeamLinkCommand_(ctx, p.argText);

    case 'visithelp':
      return VISIT_HELP_TEXT;

    case 'formlinks':
      return teamLinkSectionsMessage_();

    case 'viewnotes':
      return notesCommand_(p.argText, ctx, { recent: 7, links: true });

    case 'orders':
      return ordersCard_(ctx.now, isControlRoom_(ctx.source));

    case 'addorder':
      return addOrdersCommand_(ctx, String(ctx.multiline || p.argText).replace(/^\s*[\/!]?สั่งงาน\s*/, ''));

    case 'noteorder':
      return addOrdersCommand_(ctx, String(ctx.multiline || p.argText).replace(/^\s*[\/!]?(?:จดงานส่ง|จดงาน|สั่งงานเงียบ)\s*/, ''), true);

    case 'followorders':
      return followOrdersCommand_(ctx, p.argText);

    case 'orderdone':
      return closeOrdersCommand_(ctx, p.args, ORDER_DONE);

    case 'ordercancel':
      return closeOrdersCommand_(ctx, p.args, ORDER_CANCEL);

    case 'sendformlinks': {
      if (!isControlRoom_(ctx.source)) return null;
      const sp = splitGroupArg_(p.argText);
      if (sp.error) return sp.error;
      if (sp.rest) return groupNotFoundText_(sp.rest);
      const links = teamLinkSectionsMessage_();
      if (typeof links === 'string' && /^ยังไม่ได้ตั้งลิงก์/.test(links)) return links;
      return sendOrBroadcast_(sp, [links], 'ลิงก์ไฟล์ทีม');
    }

    case 'sendvisithelp': {
      if (!isControlRoom_(ctx.source)) return null;
      const sp = splitGroupArg_(p.argText);
      if (sp.error) return sp.error;
      if (sp.rest) return groupNotFoundText_(sp.rest);
      return sendOrBroadcast_(sp, [VISIT_HELP_TEXT], 'วิธีบันทึกการเข้าพบลูกค้า');
    }

    case 'notvisited':
      return formatNotVisited_(p.argText, now);

    case 'sendsales': {
      if (!isControlRoom_(ctx.source)) return null; // ในกลุ่มอื่น "ส่งยอด" เป็นแชทปกติ
      const snap = getSalesSnapshot_();
      if (snap.source === 'none') return NO_SHEET_SALES_TEXT;
      // "ส่งยอด" ทุกกลุ่ม · "ส่งยอด F4" · "ส่งยอด ตัวตึงด้ามขวาน" / "ส่งยอด F5 ตัวตึงด้ามขวาน" = กลุ่มเดียว
      const isZone = function (t) { return !!findTeam_(snap, t) || /^(?:f|fish|เขต)\s*\d$/i.test(t); };
      const sp = splitGroupArg_(p.argText, isZone);
      if (sp.error) return sp.error;
      let msgs;
      if (sp.rest) {
        const team = findTeam_(snap, sp.rest);
        if (!team) return isZone(sp.rest) || sp.group ? 'ไม่พบเขต ' + sp.rest + ' ค่ะ (ใช้ F1–F5)' : groupNotFoundText_(sp.rest);
        msgs = salesMessages_(snap, team);
      } else {
        msgs = salesMessages_(snap, null);
      }
      return sendOrBroadcast_(sp, msgs, 'ยอด' + (sp.rest ? ' ' + sp.rest.toUpperCase() : ''));
    }

    case 'sendbirthday': {
      if (!isControlRoom_(ctx.source)) return null;
      const sp = splitGroupArg_(p.argText, function (t) { return !!parseMonthArg_(t, now); });
      if (sp.error) return sp.error;
      if (sp.rest && !parseMonthArg_(sp.rest, now)) return groupNotFoundText_(sp.rest);
      const bd = birthdayCommand_(sp.rest, now);
      if (!bd) return null;
      return sendOrBroadcast_(sp, [].concat(bd), 'วันเกิดลูกค้า');
    }

    case 'customer':
      return withBrandButton_(formatCustomerSales_(getSalesSnapshot_(), p.argText), p.argText);

    case 'salesday':
    case 'salesrank':
    case 'salescust':
    case 'salesprod': {
      // "ลูกค้า ปลานิล" / "ลูกค้า โปรฟีด F3" = โหมดแบรนด์ (ใช้ยอดรายสินค้า ไม่ต้องมีไฟล์ยอดขาย)
      const feed = p.cmd === 'salescust' && p.args.length && !/^f\d+$/.test(teamKey_(p.argText)) ? customersOfFeed_(p.argText, now) : null;
      if (feed) return feed;
      const snap = getSalesSnapshot_();
      if (snap.source !== 'sheet') return NO_SHEET_SALES_TEXT;
      if (p.cmd === 'salesday') return formatLastDay_(snap);
      if (p.cmd === 'salesrank') return formatSalesRank_(snap);
      if (p.cmd === 'salescust') {
        if (!p.args.length) {
          const top = formatTopBy_(snap, 'customer', '👥 ลูกค้าท็อป', 10);
          return /^👥/.test(top) ? top + '\n\nดูทั้งเขต พิมพ์: ลูกค้า F3' : top;
        }
        const zone = teamKey_(p.argText).toUpperCase();
        if (!/^F\d+$/.test(zone)) return null; // "ลูกค้า ..." ที่ไม่ใช่เขต = แชทปกติ
        if (!snap.teams.some(function (t) { return t.name === zone; })) {
          return 'ไม่มีเขต ' + zone + ' ค่ะ — มีเขต ' + snap.teams.map(function (t) { return t.name; }).join(', ') + ' นะคะ';
        }
        return formatZoneCustomers_(snap, zone);
      }
      return formatTopBy_(snap, 'product', '📦 สินค้าท็อป', 10);
    }

    case 'brand':
      return brandCommand_(p.argText, now);

    case 'mapbrand':
      return mapBrandCommand_(ctx, p.argText);

    case 'importsales': {
      if (!adminAllowed_(ctx)) return null;
      const asOf = p.args[0] ? parseDateToken_(p.args[0], now) : null;
      if (asOf && asOf > startOfDay_(now)) return 'วันที่ของข้อมูลต้องไม่เกินวันนี้นะคะ';
      const r = importSalesFromDrive_(true, asOf);
      if (r.skipped) return 'ℹ️ ' + r.message;
      if (r.brand) return [r.message].concat(brandAfterImport_()).slice(0, 5);
      const snap = getSalesSnapshot_();
      const out = [r.message].concat(salesMessages_(snap, null));
      const ai = aiSalesComment_(snap);
      if (ai) out.push(ai);
      return out.slice(0, 5);
    }

    case 'tasks':
      return formatTaskList_('📋 งานค้าง', openTasks_(), now);

    case 'mytasks': {
      const me = ctx.senderInfo();
      return formatTaskList_('📋 งานของ ' + me.name, openTasks_().filter(function (t) { return isMine_(t, me); }), now);
    }

    case 'addtask': {
      const input = parseTaskInput_(p.argText, now);
      if (!input.text) return 'รูปแบบ: งาน+ <รายละเอียด> [วันที่] [@ผู้รับผิดชอบ]\nเช่น งาน+ ส่งใบเสนอราคาฟาร์ม A พรุ่งนี้ @สมชาย';
      const me = ctx.senderInfo();
      const owners = resolveOwners_(ctx.mentions, input.names, me);
      const id = addTask_(input.text, input.due, owners, me.name);
      return '➕ เพิ่มงาน #' + id + ' ' + input.text +
        '\n👤 ' + owners.map(function (o) { return o.name; }).join(', ') +
        '\n📆 ' + (input.due ? fmtDate_(input.due) : 'ไม่มีกำหนด') +
        '\nปิดงาน: "เสร็จ ' + id + '"';
    }

    case 'done': {
      const r = completeTasks_(parseIds_(p.args), ctx.senderInfo().name);
      const lines = r.done.map(function (t) { return '✅ ปิดงาน #' + t.id + ' ' + t.text; });
      if (r.missing.length) lines.push('ไม่พบงานค้าง #' + r.missing.join(', #'));
      return lines.join('\n');
    }

    case 'deltask': {
      const t = deleteTask_(parseIds_(p.args)[0]);
      return t ? '🗑️ ลบงาน #' + t.id + ' ' + t.text : 'ไม่พบงานนี้';
    }

    case 'movetask': {
      const id = parseIds_(p.args.slice(0, 1))[0];
      const due = p.args[1] ? parseDateToken_(p.args[1], now) : null;
      if (!id || !due) return 'รูปแบบ: เลื่อน <เลขงาน> <วันที่> เช่น เลื่อน 3 ศุกร์ หรือ เลื่อน 3 28/11';
      const t = rescheduleTask_(id, due);
      return t ? '↪️ เลื่อนงาน #' + t.id + ' ' + t.text + ' เป็น ' + fmtDate_(due) : 'ไม่พบงานนี้';
    }

    case 'today': {
      const d = startOfDay_(now);
      return formatAgenda_('📅 นัดวันนี้ ' + fmtDate_(d), getEvents_(d, addDays_(d, 1)));
    }

    case 'tomorrow': {
      const d = addDays_(startOfDay_(now), 1);
      return formatAgenda_('📅 นัดพรุ่งนี้ ' + fmtDate_(d), getEvents_(d, addDays_(d, 1)));
    }

    case 'week': {
      const s = startOfWeek_(now);
      return formatAgendaDays_('📅 นัดสัปดาห์นี้', getEvents_(s, addDays_(s, 7)), s, 7);
    }

    case 'addevent': {
      const ev = parseEventInput_(p.argText, now);
      if (!ev) return 'รูปแบบ: นัด+ <วันที่> [เวลา] <เรื่อง>\nเช่น นัด+ 25/11 14:00-15:00 เยี่ยมฟาร์มคุณสมชาย';
      createEvent_(ev, ctx.mentions, ctx.senderInfo().name);
      return '📅 บันทึกนัดแล้ว\n' + fmtDate_(ev.start) + ' ' +
        (ev.allDay ? 'ทั้งวัน' : fmtTime_(ev.start) + '–' + fmtTime_(ev.end)) + ' ' + ev.title +
        (ctx.mentions.length ? '\n👥 ' + ctx.mentions.map(function (m) { return m.name; }).join(', ') : '');
    }

    case 'weekly':
      return formatWeeklyList_(getWeekly_(), now);

    case 'addweekly': {
      const w = parseWeeklyInput_(p.argText);
      if (!w.text) return 'รูปแบบ: ประจำ+ [วัน] <รายการ> [@ผู้รับผิดชอบ]\nเช่น ประจำ+ จันทร์ ส่งรายงานลูกค้าใหม่ @สมชาย';
      const owners = resolveOwners_(ctx.mentions, w.names, null);
      const id = addWeekly_(w.text, w.dow, owners);
      return '🔁 เพิ่มงานประจำ #' + id + ' ' + w.text + ' (' + weeklyDueLabel_(w.dow) + ')' +
        (owners.length ? '\n👤 ' + owners.map(function (o) { return o.name; }).join(', ') : '');
    }

    case 'weeklydone': {
      const r = checkWeekly_(parseIds_(p.args), ctx.senderInfo().name);
      const lines = r.done.map(function (w) { return '✅ ' + w.text + ' (สัปดาห์นี้)'; });
      if (r.missing.length) lines.push('ไม่พบงานประจำ #' + r.missing.join(', #'));
      return lines.join('\n');
    }

    case 'delweekly': {
      const w = deleteWeekly_(parseIds_(p.args)[0]);
      return w ? '🗑️ ลบงานประจำ #' + w.id + ' ' + w.text : 'ไม่พบงานประจำนี้';
    }

    case 'friends':
      if (!isControlRoom_(ctx.source)) return null;
      return friendsCard_(now);

    case 'allowgroup':
    case 'revokegroup':
      if (!isControlRoom_(ctx.source)) return null;
      return allowGroupCommand_(p.argText, p.cmd === 'allowgroup');

    case 'groups':
      if (!adminAllowed_(ctx)) return null;
      return groupsCard_(now);

    case 'setmain':
      if (!adminAllowed_(ctx)) return null;
      return setMainGroup_(p.argText);

    case 'monthclose':
      return monthCloseCommand_(p.argText, now);

    case 'holidays':
      if (!adminAllowed_(ctx)) return null;
      return p.argText ? editHolidays_(p.argText, now, false) : holidaysText_(now);

    case 'delholiday':
      if (!adminAllowed_(ctx)) return null;
      return editHolidays_(p.argText, now, true);

    case 'morningoff':
      return setMorningOff_(ctx, p.argText, true);

    case 'morningon':
      return setMorningOff_(ctx, p.argText, false);

    case 'brief': {
      if (!adminAllowed_(ctx)) return null; // ตัวอย่างข้อความเช้า (นำเข้าไฟล์ + เรียก AI — ช้า) ใช้ในห้องสั่งการ
      const base = buildMorningMessages_(now);
      const appt = apptMorningPlan_(now).forGroup(prop_('GROUP_ID', ''));
      const msgs = appt ? mergeMorning_(base, appt) : base;
      if (msgs.length) return msgs;
      return flag_('BRIEF_ENABLED') || flag_('BIRTHDAY_ENABLED') ? 'ยังไม่มีข้อมูลยอดขายหรือวันเกิดสำหรับข้อความเช้าค่ะ' : 'ข้อความเช้าปิดอยู่ค่ะ';
    }

    case 'review':
      return buildWeeklyReview_(now);

    case 'appts':
      return apptsCommand_(p.argText, ctx);

    case 'notes':
      return notesCommand_(p.argText, ctx);

    case 'cancelnote':
      return cancelNoteCommand_(ctx);

    case 'notelink':
      return setNoteLinkCommand_(ctx, p.argText);

    case 'notegroups':
      if (!adminAllowed_(ctx)) return null;
      return noteGroupsCard_('');

    case 'noteon':
    case 'noteoff':
      return setNoteGroups_(ctx, p.argText, p.cmd === 'noteon');

    case 'cancelappt':
      return cancelApptCommand_(p.args, ctx);

    case 'moveappt':
      return moveApptCommand_(p.args, ctx);
  }
  return null;
}

/** ข้อความที่ไม่ใช่คำสั่ง: "F4" → ยอดเขต, ชื่อลูกค้า (ตรงรายเดียว) → ยอดลูกค้า, อย่างอื่นเงียบ */
function lookupCommand_(text) {
  const t = String(text || '').trim();
  if (!t || t.length > 60 || /\n/.test(t)) return null;
  if (/^(?:f|fish|เขต|zone)\s*\d{1,2}$/i.test(t)) return { cmd: 'sales', args: [t], argText: t };
  const names = customerIndex_();
  const exact = findCustomers_(names, t, true);
  if (exact.length === 1) return { cmd: 'customer', args: [exact[0]], argText: exact[0] };
  const person = findSalesName_(salesIndex_(), t);
  if (person) return { cmd: 'sales', args: [person], argText: person };
  if (isBrandName_(t)) return { cmd: 'brand', args: [t], argText: t };
  const found = findCustomers_(names, t, false);
  if (found.length === 1) return { cmd: 'customer', args: [found[0]], argText: found[0] };
  if (found.length) return null;
  // พิมพ์ชื่อผิดเล็กน้อย → เดาให้ (เฉพาะข้อความสั้น ๆ คล้ายชื่อ กันชนแชทปกติ)
  if (t.length < 3 || t.length > 40 || t.split(/\s+/).length > 3 || /[?？]|ไหม|มั้ย|ครับ|ค่ะ|คะ|นะ$/.test(t)) return null;
  const near = similarNames_(t, salesIndex_(), names, 0.25);
  if (!near.length) return null;
  const clear = near.length === 1 || near[1].d > near[0].d;
  if (clear) return { cmd: near[0].kind === 'sales' ? 'sales' : 'customer', args: [near[0].name], argText: near[0].name, guessedFrom: t };
  return { cmd: 'nameguess', args: near.slice(0, 3).map(function (x) { return x.name; }), argText: t };
}

const NO_SHEET_SALES_TEXT = 'ยังไม่มีข้อมูลยอดขายของเดือนนี้ค่ะ รอผู้ดูแลอัปเดตไฟล์ยอดก่อนนะคะ';

// เมนูกลุ่มใหญ่ (ทีมขาย) — เฉพาะคำสั่งที่ทีมใช้ได้
const HELP_TEXT = [
  '🤖 คำสั่งน้องขุนศึก',
  '',
  '📊 ยอดขาย',
  '• ยอดขาย — ภาพรวม + F1–F5',
  '• F1–F5 — ยอดเขตนั้น',
  '• ชื่อลูกค้า — ยอดลูกค้ารายนั้น',
  '• ลูกค้า F3 — ลูกค้าทุกรายในเขต',
  "• ชื่อเซลส์ — ยอด + ลูกค้าของเซลส์คนนั้น",
  '  (พิมพ์ชื่อผิดนิดหน่อย น้องขุนศึกเดาให้ค่ะ)',
  '• ยอดเมื่อวาน · ยอดเซลส์ · ยอดลูกค้า',
  '• ปิดเดือน — สรุปยอดปิดเดือน ตัน + ล้านบาท',
  '  (ปิดเดือน ต.ค. · ปิดเดือน F3)',
  '• ยอดขาย ย้อนหลัง — ทุกเดือนที่เก็บไว้',
  '  (ยอดขาย ต.ค. · ยอดขาย 15/11 · ยอดขาย ต.ค. F3)',
  '',
  '🏷️ แบรนด์อาหาร × ชนิดปลา',
  '• แบรนด์ — เขตไหนขายแบรนด์อะไร ให้ปลาชนิดไหน',
  '• แบรนด์ F3 · แบรนด์ ปลานิล · แบรนด์ F4 ปลานิล',
  '• พิมพ์ชื่อแบรนด์ (ไทย/อังกฤษ) — ขายให้ปลาอะไร เขตไหน รุ่นไหน',
  '• แบรนด์ <ชื่อลูกค้า> — ลูกค้าซื้อแบรนด์อะไร เบอร์อะไร ให้ปลาชนิดไหน',
  '• แบรนด์ <ชื่อเซลส์> — ลูกค้าของเซลส์ซื้อแบรนด์/เบอร์อะไร · แบรนด์ เซลส์ F3',
  '• แบรนด์ ลูกค้า F3 — ทุกรายในเขต + เซลส์ที่ดูแล · ลูกค้า ปลานิล · ลูกค้า โปรฟีด F3',
  '  ดูเดือนก่อน ๆ ต่อท้ายเดือน เช่น แบรนด์ F3 พ.ย.',
  '',
  '💬 ถาม AI',
  '• แท็ก @น้องขุนศึก แล้วพิมพ์คำถาม',
  '  เช่น F3 ต้องขายวันละเท่าไหร่ถึงเป้า',
  '',
  '🎂 วันเกิดลูกค้า',
  '• วันเกิด — 30 วันข้างหน้า',
  '• วันเกิด ธ.ค. — ทั้งเดือน',
  '',
  '🤝 บันทึกการเข้าพบลูกค้า',
  '• เข้าพบ / ติดตาม <ลูกค้า> <รายละเอียด>',
  '  เช่น เข้าพบ กบตัวอย่างฟาร์ม สนใจสูตรใหม่',
  '  (แล้วแชร์ตำแหน่งต่อได้)',
  '• ดูการเข้าพบ · ดูการเข้าพบ F4 · ยังไม่ได้เข้าพบ F4',
  '• วิธีบันทึก — อธิบายวิธีพิมพ์แบบละเอียด',
  '',
  '🐟 ราคาปลา',
  '• ราคาปลา — ราคาทุกเขต + เขตไหนยังไม่กรอก',
  '• ราคาปลา F5 · ราคาปลานิล — ดูรายเขต / รายชนิด',
  '• บันทึก: ราคา ปลากะพงเป็น F5',
  '  แล้วบรรทัดละ ไซส์:ราคา เช่น 400-500:100',
  '• วิธีกรอกราคา — ฟอร์มเขตละข้อความ พร้อมราคาล่าสุด',
  '  คัดลอก แก้ตัวเลข แล้วส่ง = บันทึกราคาใหม่',
  '• คู่มือราคาปลา — รายละเอียดการพิมพ์',
  '• ราคาปลา ย้อนหลัง · ราคาปลา พ.ย.',
  '• ราคาปลานิล ย้อนหลัง · กราฟปลานิล — กราฟแท่งสีละเขต',
  '',
  '📒 บันทึกทีม + นัดหมาย (จดการเข้าพบ/ติดตามลูกค้า + นัด ในกลุ่มที่เปิดไว้)',
  '• เล่าเรื่องลูกค้าแบบปกติได้เลย ไม่ต้องจำคำสั่ง เช่น',
  '  โทรหาฟาร์ม… ตกลงสั่ง 2 ตัน · แวะร้าน… ของเหลือ 10 กระสอบ',
  '• พิมพ์นัด/งานล่วงหน้าในกลุ่มได้เลย เช่น',
  '  พรุ่งนี้ 10 โมง เข้าพบลูกค้า · 15/12 ส่งตัวอย่าง',
  '  → น้องขุนศึกจดนัด แล้วเตือนเช้าวันนัดค่ะ',
  '• นัดหมาย · นัดหมาย พรุ่งนี้ · นัดหมาย สัปดาห์หน้า',
  '• ยกเลิกนัด 3 · เลื่อนนัด 3 10/12 บ่าย 2',
  '• บันทึกทีม · บันทึกทีม เมื่อวาน · บันทึกทีม 3/12',
  '• บันทึกทีม <คำ> — ค้นการเข้าพบ/นัดที่จดไว้',
  '• ยกเลิกบันทึก — ลบที่น้องขุนศึกจดผิด (ของตัวเอง ภายใน 1 ชม.)',
  '',
  '🔗 ลิงก์ไฟล์ทีม (OneDrive) — พิมพ์ ลิงก์ = รวม 3 ส่วน',
  '1. 📒 ดูบันทึก — บันทึก 7 วันที่ผ่านมา + ลิงก์ไฟล์บันทึก',
  '   (ไฟล์เข้าพบ · ไฟล์กำหนดการ · โฟลเดอร์บันทึก)',
  '2. 📤 การส่งงาน — งานที่หัวหน้าสั่งไว้ + กำหนดส่ง',
  '   + ลิงก์ข้อมูลลูกปลา / ผลการเลี้ยง',
  '3. ⏰ ติดตามงานค้างส่ง — หัวหน้าทวงงานค้างส่ง น้องขุนศึกแจ้งทุกกลุ่ม + @All',
  '• เปิดไฟล์เดียว: ดูรายงาน (ไฟล์เข้าพบ) · ไฟล์กำหนดการ · ข้อมูลลูกปลา · ผลการเลี้ยง',
  '',
  '⏰ ทุกเช้า 7:30 (จ.–ส.) น้องขุนศึกสรุปยอด + วันเกิด + นัดวันนี้ให้เองค่ะ',
  '   ส่งทุกกลุ่มที่มีน้องขุนศึก · กลุ่มไหนไม่ต้องการ พิมพ์ ไม่รับข้อความเช้า',
  '🔒 ข้อมูลองค์กร: ใช้ได้เฉพาะกลุ่มที่ผู้สั่งการอนุญาต (ไม่คุยส่วนตัว)',
].join('\n');

// เมนูห้องสั่งการ — เพิ่มคำสั่งของผู้ดูแล
const ADMIN_HELP_TEXT = [
  '🛠️ เฉพาะห้องสั่งการ',
  '',
  '📤 ส่งไฟล์ Excel ยอดขายในห้องนี้',
  '• อัปเดตยอด 23/11 — แก้วันที่ของไฟล์ล่าสุด',
  '• สรุปเช้า — ดูตัวอย่างข้อความเช้า',
  '',
  '🏷️ แบรนด์อาหาร — ส่งไฟล์ Excel ในห้องนี้ (บอทแยกเองจากหัวตาราง)',
  '• ไฟล์จับคู่สินค้า (Material Code · Brand · Remark) — ส่งครั้งแรก / เมื่อมีสินค้าใหม่',
  '• ไฟล์ยอดรายสินค้า (Date · Area_New · PIC_New · Sold_to_Party · bill_type · mat · Ton · ฿) — ส่งเมื่ออยากอัปเดต',
  '• จับคู่แบรนด์ — สินค้าที่ยังไม่รู้แบรนด์/ชนิดปลา + วิธีแก้',
  '',
  '🎂 วันเกิดลูกค้า',
  '• เพิ่มวันเกิด F3 ร้านกุ้งทอง 5/12 คุณมะลิ 0812345678',
  '  (หลายรายพิมพ์บรรทัดละราย) · ลบวันเกิด ร้านกุ้งทอง',
  '',
  '📅 วันทำงาน — ดูวันทำงาน/วันหยุด เดือนนี้–เดือนหน้า',
  '• วันหยุด 5/12 10/12 · ลบวันหยุด 10/12',
  '',
  '👥 กลุ่มที่มีน้องขุนศึก',
  '• กลุ่ม — รายชื่อกลุ่ม · ใครได้ข้อความเช้า · โควตาข้อความ',
  '• ปิดข้อความเช้า 2 · เปิดข้อความเช้า 2 (ใส่เลขหรือชื่อกลุ่ม)',
  '  เช่น เปิดข้อความเช้า <ชื่อกลุ่ม>',
  '• ตั้งกลุ่มหลัก 2 — เปลี่ยนกลุ่มหลัก',
  '• อนุญาตกลุ่ม <ชื่อ> · ยกเลิกกลุ่ม <ชื่อ/เลข>',
  '• ใครแอดบอท — รายชื่อคนที่แอดน้องขุนศึก / ทักส่วนตัว',
  '  กลุ่มที่ไม่อนุญาต: น้องขุนศึกแจ้งไม่อนุญาต ออกเอง และแจ้งห้องนี้',
  '',
  '📣 ให้บอทพูดทุกกลุ่ม (กลุ่มหลักก่อน · ยกเว้นกลุ่มที่ปิดไว้)',
  '• พิมพ์ข้อความในห้องนี้ได้เลย เช่น วันนี้มีประชุม 13:00 → ส่งทุกกลุ่ม + @All ให้เอง',
  '  (ถามบอท: ถาม … · ปิด/เปิด: ประกาศอัตโนมัติ ปิด / เปิด)',
  '• ประกาศ / ส่งแจ้งเตือน <ข้อความ> — ส่งทุกกลุ่ม + @All',
  '• เฉพาะกลุ่ม: ถึง 2 3 ข้อความ · ถึง <ชื่อกลุ่ม>: ข้อความ',
  '• กลุ่มประกาศ — เลือกกลุ่มที่รับประกาศประจำ (กลุ่มประกาศ 2 3 · กลุ่มประกาศ ทุกกลุ่ม)',
  '• ส่งยอด · ส่งยอด F4 · ส่งวันเกิด · ส่งวิธีบันทึก · ส่งลิงก์',
  '• ส่งราคาปลา — การ์ดราคา + เขตที่ยังไม่กรอก',
  '• เตือนราคาปลา — ข้อความสั้น: เขตไหนยังไม่กรอก ขาดปลาตัวไหน',
  '  (เตือนอัตโนมัติ: แท็บแจ้งเตือน ใส่ข้อความ {ราคาปลาขาด})',
  '• ส่งเฉพาะกลุ่ม: ใส่ชื่อกลุ่มต่อท้าย เช่น ส่งยอด <ชื่อกลุ่ม>',
  '• ส่งไฟล์ Fish_Price_Record.xlsx ในห้องนี้ = นำเข้าราคาปลา',
  '',
  '📤 งานที่ต้องส่ง',
  '• สั่งงาน ส่งข้อมูลลูกปลา ภายใน 10/12 — จด + แจ้งทุกกลุ่ม @All',
  '  (หลายงานพิมพ์บรรทัดละงาน · มีวันที่ = กำหนดส่ง)',
  '• จดงาน <งาน> — จำไว้ก่อน ยังไม่แจ้งกลุ่ม (พร้อมแล้วพิมพ์ ติดตามงานค้างส่ง)',
  '• การส่งงาน — ดูงานค้างส่ง + ลิงก์',
  '• ติดตามงานค้างส่ง — แจ้งซ้ำทุกกลุ่ม + @All (ติดตามงานค้างส่ง 2 3 = เฉพาะกลุ่ม)',
  '• ส่งครบ 2 · ยกเลิกงาน 2',
  '',
  '🗓️ แผนงานประจำ',
  '• แผน — ดูแผน · แผน <รายการ> — ตั้งแผน',
  '• ยกเลิกแผน',
  '',
  '📒 บันทึกทีม/นัดหมาย — ในห้องนี้เห็นทุกกลุ่ม',
  '• บันทึกกลุ่ม — กลุ่มไหนจด/ไม่จด',
  '• เปิดบันทึก 2 · ปิดบันทึก 2 (ใส่หลายเลข/ชื่อกลุ่ม/ทุกกลุ่ม)',
  '• ตั้งลิงก์บันทึก <ลิงก์โฟลเดอร์> — แนบในข้อความ "บันทึกแล้ว"',
  '• ตั้งลิงก์ เข้าพบ/กำหนดการ/ผลการเลี้ยง/ลูกปลา <ลิงก์>',
  '  ตั้งลิงก์ไฟล์จากมือถือได้ · ตั้งลิงก์ = ดูว่าตั้งอะไรแล้ว',
  '• ประกาศที่มีวัน/เวลา = จดเป็นนัดของทุกกลุ่ม',
  '• จำไว้เฉยๆ ไม่ส่งกลุ่ม: ขึ้นต้นด้วย จด เช่น จดนัด พรุ่งนี้ 10 โมง ประชุม · จด <เรื่อง>',
  '• ไฟล์: ชีท "บันทึกทีม" และ "นัดหมาย" ในสเปรดชีตของบอท',
  '',
  '💬 พิมพ์คำถามได้เลย ไม่ต้องแท็ก',
].join('\n');
