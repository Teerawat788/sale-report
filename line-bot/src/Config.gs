/**
 * การตั้งค่าบอท — ค่าที่เป็นความลับ/เปลี่ยนบ่อยเก็บใน Script Properties
 * (Project Settings > Script Properties) ดูรายละเอียดใน README.md
 *
 *  LINE_CHANNEL_ACCESS_TOKEN  (จำเป็น) token ของ Messaging API channel
 *  BOT_USER_ID                (แนะนำ)  Bot user ID (Uxxxx) ใช้กรอง webhook ปลอม
 *  GROUP_ID                   ตั้งให้อัตโนมัติเมื่อพิมพ์ "ลงทะเบียน" ในกลุ่ม
 *  SHEET_ID                   ว่างได้ถ้าสคริปต์ผูกกับ Google Sheet
 *  CALENDAR_ID                ว่าง = ปฏิทินหลักของเจ้าของสคริปต์
 *  DASHBOARD_URL              URL ของ dashboard.json
 *  MORNING_HOUR               ชั่วโมงส่งสรุปเช้า (ค่าเริ่มต้น 7)
 *  WORK_DAYS                  วันทำงาน 0=อา..6=ส (ค่าเริ่มต้น 1,2,3,4,5,6)
 *  BRIEF_ENABLED / REVIEW_ENABLED / REMINDER_ENABLED  true|false
 *  REMIND_BEFORE_MIN          เตือนก่อนนัดกี่นาที (ค่าเริ่มต้น 30)
 *  BIRTHDAY_SHEET_ID          Google Sheet วันเกิดลูกค้า (แจ้งทุกเช้า)
 *  BIRTHDAY_DAYS_AHEAD        แจ้งล่วงหน้ากี่วัน (ค่าเริ่มต้น 7) / BIRTHDAY_ENABLED true|false
 *  MORNING_TIME / MORNING_DAYS ข้อความเช้า (ค่าเริ่มต้น 07:30 / 1,2,3,4,5,6 = จ.–ส.)
 *  UPLOAD_GROUP_ID            กลุ่มสำหรับส่งไฟล์ยอด (ตั้งด้วยคำสั่ง "กลุ่มอัปโหลด")
 *  AUTO_REPORT                true = มีไฟล์ใหม่ในโฟลเดอร์ Drive แล้วส่งรายงานเข้ากลุ่มหลักทันที (ค่าเริ่มต้น false)
 *  AI_ANALYSIS                (ไม่บังคับ) true = แนบบทวิเคราะห์ AI ท้ายรายงานยอด + คำสั่ง "วิเคราะห์" (ค่าเริ่มต้นปิด)
 *  LEGACY_COMMANDS            (ไม่บังคับ) true = เปิดคำสั่งงาน/นัด/งานประจำแบบเดิม (ค่าเริ่มต้นปิด กันคำทั่วไปทำให้บอทตอบ)
 *  REPORT_LINK                (ไม่บังคับ) ลิงก์ 1: ไฟล์รายงานการเข้าพบลูกค้า (คำสั่ง "ดูรายงาน")
 *  RESULT_LINK                (ไม่บังคับ) ลิงก์ 2: ไฟล์กรอกผลการเลี้ยงปลา (คำสั่ง "ผลการเลี้ยง")
 *  FRY_LINK                   (ไม่บังคับ) ลิงก์ 3: ไฟล์กรอกข้อมูลลูกปลา (คำสั่ง "ข้อมูลลูกปลา")
 *  SCHEDULE_LINK              (ไม่บังคับ) ลิงก์ 4: ไฟล์จดบันทึกกำหนดการ (คำสั่ง "ไฟล์กำหนดการ") · "ลิงก์" = ทุกไฟล์
 *                             ตั้งลิงก์ผ่านแชทในห้องสั่งการ: ตั้งลิงก์ เข้าพบ|ผลการเลี้ยง|ลูกปลา|กำหนดการ|บันทึก https://…
 *  APPT_EMAIL                 (ไม่บังคับ) อีเมลรับนัดใหม่ (หัวข้อ NKS-APPT, JSON) → Power Automate เพิ่มแถวในไฟล์กำหนดการ
 *  PRICE_EMAIL                (ไม่บังคับ) อีเมลรับแถวราคาปลาที่บันทึกจากแชท → Power Automate อัปเดตไฟล์ Fish_Price_Record.xlsx บน OneDrive
 *  PRICE_REMIND_TIME          (ไม่บังคับ) เวลาเตือนกลุ่มหลักให้อัปเดตราคาปลา (ค่าเริ่มต้น 09:00) · PRICE_REMIND_DAYS วัน (1 = จันทร์) · PRICE_REMIND = off ปิด
 *  VISIT_EMAIL                (ไม่บังคับ) อีเมลที่รับบันทึกการเข้าพบทุกครั้ง → Power Automate เพิ่มแถวในไฟล์ Excel
 *  NOTE_GROUPS                (บอทจัดการเอง) กลุ่มที่จดการเข้าพบ/นัดหมาย — สั่งด้วย เปิดบันทึก / ปิดบันทึก (ยังไม่ตั้ง = กลุ่มหลัก · ห้องสั่งการจดเสมอ)
 *  NOTE_LOG                   (ไม่บังคับ) off = ไม่จดลงชีท "บันทึกทีม" (จดเฉพาะการเข้าพบ/ติดตามลูกค้า + นัดหมาย · แชททั่วไปไม่จด · ไม่จดแชทส่วนตัว)
 *  NOTE_LINK                  (ตั้งในห้องสั่งการ: ตั้งลิงก์บันทึก <ลิงก์>) ลิงก์โฟลเดอร์เก็บบันทึก แนบในข้อความ "บันทึกแล้ว"
 *  NOTE_AI                    (ไม่บังคับ) off = ไม่ให้ AI (Gemini) ช่วยดูว่าข้อความที่พิมพ์อิสระเป็นการเข้าพบ/ติดตามลูกค้าไหม (ใช้แค่คำที่ตั้งไว้)
 *  NOTE_APPT                  (ไม่บังคับ) off = ไม่จับวัน/เวลาล่วงหน้าในแชทเป็นนัด (ชีท "นัดหมาย" · เตือนเช้าวันนัด)
 *  NOTE_ACK                   (ไม่บังคับ) off = จดเงียบ ๆ ไม่ตอบ "📌 จดนัดไว้แล้วค่ะ" / "📒 บันทึก…แล้วค่ะ" ในกลุ่ม (แท็กบอท/ห้องสั่งการยังตอบ)
 *  AUTO_ANNOUNCE              (ไม่บังคับ) false = ข้อความทั่วไปในห้องสั่งการไม่ส่งทุกกลุ่ม (กลับไปเป็นถามบอท) · สั่งในแชท: ประกาศอัตโนมัติ ปิด/เปิด
 *  ANNOUNCE_TAG_ALL           (ไม่บังคับ) false = ประกาศไม่ใส่ @All ให้เอง
 *  ANNOUNCE_GROUPS            (ไม่บังคับ) กลุ่มที่รับประกาศประจำ — ตั้งจากแชท: กลุ่มประกาศ 2 3 · กลุ่มประกาศ ทุกกลุ่ม
 *  NOTE_SHEET_ID              (ไม่บังคับ) Google Sheet แยกสำหรับบันทึกทีม/นัดหมาย (ว่าง = สเปรดชีตเดียวกับยอดขาย)
 *  LAST_APPT_REMIND           (บอทจัดการเอง) วันที่เตือนนัดตอนเช้าล่าสุด
 *  ALLOWED_GROUPS             (บอทจัดการเอง) กลุ่มที่ห้องสั่งการอนุญาต นอกจากกลุ่มหลัก + ห้องสั่งการ — สั่งด้วย อนุญาตกลุ่ม / ยกเลิกกลุ่ม
 *                             กลุ่มอื่น: บอทแจ้งไม่อนุญาต ออกจากกลุ่ม และแจ้งห้องสั่งการ · ไม่คุยส่วนตัว (1:1) กับใครเลย
 *  ALL_GROUPS                 (ไม่บังคับ) false = ข้อความที่บอทส่งเอง (ข้อความเช้า · ส่งยอด/ประกาศจากห้องสั่งการ · แจ้งเตือน) ส่งเฉพาะกลุ่มหลัก
 *                             (ค่าเริ่มต้น: ทุกกลุ่มที่มีน้องขุนศึก ยกเว้นห้องสั่งการ — MORNING_ALL_GROUPS = false ก็ได้ผลเหมือนกัน)
 *  KNOWN_GROUPS               (บอทจัดการเอง) กลุ่มที่น้องขุนศึกอยู่ + กลุ่มที่พิมพ์ "ไม่รับข้อความเช้า" — ดู/ปิดได้ด้วยคำสั่ง "กลุ่ม"
 *  LOCK_GROUPS                (ไม่บังคับ) true = ตอบเฉพาะกลุ่มหลัก + ห้องสั่งการ (ค่าเริ่มต้น: ทุกกลุ่มที่มีบอทใช้คำสั่งทีมได้)
 *  GEMINI_API_KEY             (ไม่บังคับ) เปิด AI ด้วย Google Gemini (aistudio.google.com) / GEMINI_MODEL
 *  ANTHROPIC_API_KEY          (ไม่บังคับ) เปิด AI ด้วย Claude / AI_PROVIDER = gemini | claude
 *  FILE_DATE_LAG_DAYS         วันที่ข้อมูล = วันที่ส่งไฟล์ − N วัน (ค่าเริ่มต้น 1 = ยอดถึงเมื่อวาน)
 *  IMPORT_FOLDER_ID           โฟลเดอร์ Google Drive ที่วางไฟล์ export จาก Power BI
 *  HOLIDAYS                   วันหยุดที่ไม่นับเป็นวันทำงาน เช่น 5/12/2026,10/12/2026 — ตั้งจาก LINE ได้: วันหยุด 5/12 10/12 (ห้องสั่งการ)
 *  DATE_ORDER                 DMY (ค่าเริ่มต้น) หรือ MDY ถ้าเดาจากไฟล์ไม่ได้
 */
const CONFIG = {
  DASHBOARD_URL: 'https://raw.githubusercontent.com/teerawat788/sale-report/main/dashboard.json',
  DASHBOARD_PAGE: 'https://teerawat788.github.io/sale-report/',
  EVENT_DEFAULT_MINUTES: 60,
  REMIND_BEFORE_MIN: 30,
  MORNING_HOUR: 7,
  REVIEW_DAY: 5,      // ศุกร์
  REVIEW_HOUR: 16,
  WORK_DAYS: '1,2,3,4,5,6',
};

function prop_(key, def) {
  const v = PropertiesService.getScriptProperties().getProperty(key);
  return v === null || v === undefined || v === '' ? def : v;
}

function setProp_(key, value) {
  PropertiesService.getScriptProperties().setProperty(key, String(value));
}

function flag_(key, def) {
  return String(prop_(key, def === undefined ? 'true' : String(def))).toLowerCase() === 'true';
}

/** แยกไว้เป็นฟังก์ชันเพื่อให้ทดสอบโดยกำหนดเวลาได้ */
function now_() {
  return new Date();
}
