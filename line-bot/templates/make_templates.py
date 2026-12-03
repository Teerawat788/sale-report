"""สร้างไฟล์ Excel แม่แบบ 2 ไฟล์ สำหรับวางบน OneDrive / Google Drive
  1. บันทึกการเข้าพบลูกค้า.xlsx  (ตาราง VisitLog — Power Automate เพิ่มแถวจากอีเมล NKS-VISIT)
  2. จดบันทึกกำหนดการ.xlsx      (ตาราง Schedule — Power Automate เพิ่มแถวจากอีเมล NKS-APPT)
ใช้: python3 make_templates.py  (ต้องมี openpyxl) — ไม่มีข้อมูลจริงในไฟล์
"""
import os
from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.worksheet.table import Table, TableStyleInfo

OUT = os.path.dirname(os.path.abspath(__file__))
FONT = 'Tahoma'
NAVY = '1F3A5F'
ROWS = 3000  # แถวที่มีตัวเลือก (dropdown)
ZONES = ['F1 เหนือ', 'F2 อีสาน', 'F3 ตะวันออก', 'F4 กลาง', 'F5 ใต้']
thin = Side(style='thin', color='D1D5DB')
ACTS = ['เข้าพบ', 'เข้าพบ (ลูกค้าใหม่)', 'ติดตาม', 'ติดตาม (ลูกค้าใหม่)', 'ติดตามผลการเลี้ยง', 'โทร/ไลน์',
        'ส่งของ/ส่งตัวอย่าง', 'เสนอราคา', 'เก็บเงิน', 'อื่น ๆ']


def header(ws, cols):
    for i, (name, width, _) in enumerate(cols, 1):
        c = ws.cell(row=1, column=i, value=name)
        c.font = Font(name=FONT, bold=True, color='FFFFFF', size=11)
        c.fill = PatternFill('solid', fgColor=NAVY)
        c.alignment = Alignment(horizontal='center', vertical='center', wrap_text=True)
        c.border = Border(bottom=thin)
        ws.column_dimensions[c.column_letter].width = width
    ws.row_dimensions[1].height = 34
    ws.freeze_panes = 'A2'
    # แถวว่าง 1 แถว ให้ตารางมีที่เพิ่มข้อมูล + รูปแบบเซลล์ต่อแถว
    for i, (_, _, fmt) in enumerate(cols, 1):
        c = ws.cell(row=2, column=i)
        c.font = Font(name=FONT, size=10)
        c.alignment = Alignment(vertical='top', wrap_text=True)
        if fmt:
            c.number_format = fmt
    for r in range(3, ROWS + 2):
        for i, (_, _, fmt) in enumerate(cols, 1):
            if fmt:
                ws.cell(row=r, column=i).number_format = fmt


def table(ws, name, ncol):
    last = ws.cell(row=1, column=ncol).column_letter
    t = Table(displayName=name, ref='A1:%s2' % last)
    t.tableStyleInfo = TableStyleInfo(name='TableStyleLight9', showRowStripes=True)
    ws.add_table(t)


def choices(ws, col_letter, ref, prompt):
    dv = DataValidation(type='list', formula1=ref, allow_blank=True, showErrorMessage=False)
    dv.promptTitle = 'เลือกจากรายการ'
    dv.prompt = prompt
    ws.add_data_validation(dv)
    dv.add('%s2:%s%d' % (col_letter, col_letter, ROWS + 1))


def list_sheet(wb, lists):
    ws = wb.create_sheet('ตัวเลือก')
    for i, (title, items) in enumerate(lists, 1):
        c = ws.cell(row=1, column=i, value=title)
        c.font = Font(name=FONT, bold=True, color='FFFFFF')
        c.fill = PatternFill('solid', fgColor=NAVY)
        ws.column_dimensions[c.column_letter].width = 24
        for r, v in enumerate(items, 2):
            ws.cell(row=r, column=i, value=v).font = Font(name=FONT)
    return ws


def guide(wb, title, lines):
    ws = wb.create_sheet('วิธีใช้', 0)
    ws.column_dimensions['A'].width = 110
    ws['A1'] = title
    ws['A1'].font = Font(name=FONT, bold=True, size=16, color=NAVY)
    for r, line in enumerate(lines, 3):
        c = ws.cell(row=r, column=1, value=line)
        bold = line.startswith('■')
        c.font = Font(name=FONT, size=11, bold=bold, color=NAVY if bold else '111827')
        c.alignment = Alignment(wrap_text=True, vertical='top')
    ws.sheet_view.showGridLines = False


def summary(wb, title, sheet, rows, cols_hdr):
    ws = wb.create_sheet('สรุป')
    ws['A1'] = title
    ws['A1'].font = Font(name=FONT, bold=True, size=14, color=NAVY)
    for i, h in enumerate(cols_hdr, 1):
        c = ws.cell(row=3, column=i, value=h)
        c.font = Font(name=FONT, bold=True, color='FFFFFF')
        c.fill = PatternFill('solid', fgColor=NAVY)
        c.alignment = Alignment(horizontal='center')
        ws.column_dimensions[c.column_letter].width = 22 if i == 1 else 16
    for r, row in enumerate(rows, 4):
        for i, v in enumerate(row, 1):
            c = ws.cell(row=r, column=i, value=v)
            c.font = Font(name=FONT, bold=(row[0] == 'รวม'))
            if i > 1:
                c.alignment = Alignment(horizontal='center')
    return ws


# ------------------------------------------------------------ 1. บันทึกการเข้าพบลูกค้า
def visit_file():
    wb = Workbook()
    ws = wb.active
    ws.title = 'บันทึกการเข้าพบ'
    cols = [  # (หัวคอลัมน์, ความกว้าง, รูปแบบ)
        ('วันที่', 12, 'dd/mm/yyyy'), ('เวลา', 8, '@'), ('เขต', 12, None), ('ลูกค้า', 26, None),
        ('ประเภทลูกค้า', 14, None), ('กิจกรรม', 16, None), ('รายละเอียด', 46, None),
        ('สิ่งที่ต้องทำต่อ', 30, None), ('นัดครั้งถัดไป', 13, 'dd/mm/yyyy'), ('ผู้บันทึก', 16, None),
        ('ตำแหน่ง (ลิงก์แผนที่)', 22, None), ('ที่มา', 12, None),
    ]
    header(ws, cols)
    table(ws, 'VisitLog', len(cols))
    list_sheet(wb, [
        ('เขต', ZONES),
        ('ประเภทลูกค้า', ['ฟาร์ม', 'ร้านค้า', 'ตัวแทนจำหน่าย', 'บริษัท/โรงงาน', 'อื่น ๆ']),
        ('กิจกรรม', ACTS),
        ('ที่มา', ['บอท LINE', 'กรอกเอง']),
    ])
    choices(ws, 'C', "='ตัวเลือก'!$A$2:$A$6", 'เขต F1–F5')
    choices(ws, 'E', "='ตัวเลือก'!$B$2:$B$6", 'ฟาร์ม / ร้านค้า / ตัวแทน …')
    choices(ws, 'F', "='ตัวเลือก'!$C$2:$C$%d" % (len(ACTS) + 1), 'เข้าพบ / ติดตาม …')
    choices(ws, 'L', "='ตัวเลือก'!$D$2:$D$3", 'บอท LINE / กรอกเอง')
    # ค่าที่บอทส่ง: เข้าพบ / ติดตาม / เข้าพบ (ลูกค้าใหม่) / ติดตาม (ลูกค้าใหม่) — นับแบบขึ้นต้นด้วยคำ
    acts = [('เข้าพบ', 'เข้าพบ*'), ('ติดตาม', 'ติดตาม*'), ('ลูกค้าใหม่', '*ลูกค้าใหม่*')]
    rows = []
    for z in ZONES:
        zk = z.split()[0] + '*'  # บอทส่ง "F3" · เลือกเอง "F3 ตะวันออก" — นับทั้งสองแบบ
        rows.append([z, "=COUNTIF('บันทึกการเข้าพบ'!C:C,\"%s\")" % zk] +
                    ["=COUNTIFS('บันทึกการเข้าพบ'!C:C,\"%s\",'บันทึกการเข้าพบ'!F:F,\"%s\")" % (zk, a) for _, a in acts])
    rows.append(['รวม', '=SUM(B4:B8)'] + ['=SUM(%s4:%s8)' % (c, c) for c in 'CDE'])
    summary(wb, 'สรุปการเข้าพบ/ติดตามลูกค้า (นับทุกแถว — กรองช่วงวันที่ในชีทบันทึกได้)', 'บันทึกการเข้าพบ', rows,
            ['เขต', 'ทั้งหมด'] + [a for a, _ in acts])
    guide(wb, '📂 บันทึกการเข้าพบลูกค้า — ทีมปลา', [
        '■ ใช้ทำอะไร',
        'เก็บทุกครั้งที่เข้าพบ / ติดตามลูกค้า รวมทุกเขต — 1 แถว = 1 ครั้ง',
        'บอทน้องขุนศึกเพิ่มแถวให้เองเมื่อพิมพ์ในกลุ่ม LINE เช่น  เข้าพบ F3 ฟาร์ม… สนใจสูตรใหม่  (ต้องตั้ง Power Automate ตามด้านล่าง)',
        'กรอกเองได้ด้วย: พิมพ์ต่อท้ายตารางในชีท "บันทึกการเข้าพบ" — ช่อง เขต / ประเภทลูกค้า / กิจกรรม / ที่มา มีให้เลือก',
        '',
        '■ คอลัมน์',
        'วันที่ · เวลา · เขต (F1–F5) · ลูกค้า · ประเภทลูกค้า · กิจกรรม · รายละเอียด · สิ่งที่ต้องทำต่อ · นัดครั้งถัดไป · ผู้บันทึก · ตำแหน่ง · ที่มา',
        '',
        '■ ให้บอทเพิ่มแถวอัตโนมัติ (Power Automate — ทำครั้งเดียว)',
        '1) วางไฟล์นี้ใน OneDrive/SharePoint ของทีม',
        '2) Power Automate → สร้าง flow "When a new email arrives (V3)" ตัวกรอง Subject มีคำว่า NKS-VISIT',
        '3) เพิ่ม "Parse JSON" ใช้ Body ของอีเมล (สคีมา: date, time, zone, customer, activity, detail, reporter)',
        '4) เพิ่ม "Add a row into a table" → เลือกไฟล์นี้ ตาราง VisitLog แล้วจับคู่:',
        '     วันที่ = date · เวลา = time · เขต = zone · ลูกค้า = customer · กิจกรรม = activity · รายละเอียด = detail · ผู้บันทึก = reporter · ที่มา = บอท LINE',
        '5) ใน Apps Script ของบอท ใส่ Script Property VISIT_EMAIL = อีเมลที่ flow ฟังอยู่',
        '',
        '■ เปิดไฟล์จาก LINE',
        'ห้องสั่งการพิมพ์:  ตั้งลิงก์ เข้าพบ https://…(ลิงก์แชร์ของไฟล์นี้)',
        'จากนั้นทุกกลุ่มพิมพ์  ไฟล์เข้าพบ  หรือ  ดูรายงาน  → บอทเด้งปุ่มเปิดไฟล์',
        '',
        '■ ข้อควรระวัง',
        'อย่าเปลี่ยนชื่อตาราง (VisitLog) หรือชื่อหัวคอลัมน์ — flow ใช้ชื่อเหล่านี้ · แชร์ไฟล์เฉพาะคนในทีม',
    ])
    path = os.path.join(OUT, 'บันทึกการเข้าพบลูกค้า.xlsx')
    wb.active = 1
    wb.save(path)
    return path


# ------------------------------------------------------------ 2. จดบันทึกกำหนดการ
def schedule_file():
    wb = Workbook()
    ws = wb.active
    ws.title = 'กำหนดการ'
    cols = [
        ('เลขนัด', 9, '0'), ('วันนัด', 12, 'dd/mm/yyyy'), ('เวลา', 9, '@'), ('กำหนดการ / เรื่อง', 40, None),
        ('ลูกค้า / สถานที่', 24, None), ('เขต', 12, None), ('ผู้รับผิดชอบ', 16, None), ('กลุ่ม LINE', 18, None),
        ('สถานะ', 12, None), ('ผลหลังนัด', 34, None), ('ผู้บันทึก', 16, None), ('บันทึกเมื่อ', 16, 'dd/mm/yyyy hh:mm'),
    ]
    header(ws, cols)
    table(ws, 'Schedule', len(cols))
    statuses = ['นัด', 'เสร็จแล้ว', 'เลื่อน', 'ยกเลิก']
    list_sheet(wb, [('เขต', ZONES), ('สถานะ', statuses)])
    choices(ws, 'F', "='ตัวเลือก'!$A$2:$A$6", 'เขต F1–F5')
    choices(ws, 'I', "='ตัวเลือก'!$B$2:$B$5", 'นัด / เสร็จแล้ว / เลื่อน / ยกเลิก')
    rows = [[s, "=COUNTIF('กำหนดการ'!I:I,\"%s\")" % s] for s in statuses]
    rows.append(['รวม', '=SUM(B4:B7)'])
    rows.append(['นัดวันนี้', "=COUNTIF('กำหนดการ'!B:B,TODAY())"])
    rows.append(['นัด 7 วันข้างหน้า', "=COUNTIFS('กำหนดการ'!B:B,\">=\"&TODAY(),'กำหนดการ'!B:B,\"<\"&TODAY()+7,'กำหนดการ'!I:I,\"นัด\")"])
    summary(wb, 'สรุปกำหนดการ', 'กำหนดการ', rows, ['สถานะ', 'จำนวน'])
    guide(wb, '📅 จดบันทึกกำหนดการ — ทีมปลา', [
        '■ ใช้ทำอะไร',
        'เก็บนัดหมาย / กำหนดการของทีม — 1 แถว = 1 นัด · ใช้ดูล่วงหน้าและติดตามผลหลังนัด',
        'บอทน้องขุนศึกจดนัดจากแชทเอง เมื่อพิมพ์วัน/เวลาข้างหน้าในกลุ่ม เช่น  พรุ่งนี้ 10 โมง เข้าพบฟาร์ม…  แล้วเตือนเช้าวันนัด',
        'ตั้ง Power Automate ตามด้านล่าง → นัดที่บอทจดจะเพิ่มแถวในไฟล์นี้ให้เอง (สถานะเริ่มต้น = นัด)',
        'หลังนัด: แก้ช่อง สถานะ (เสร็จแล้ว / เลื่อน / ยกเลิก) และเขียน ผลหลังนัด ในไฟล์ได้เลย',
        '',
        '■ คอลัมน์',
        'เลขนัด (ตรงกับเลขในบอท #12) · วันนัด · เวลา · กำหนดการ/เรื่อง · ลูกค้า/สถานที่ · เขต · ผู้รับผิดชอบ · กลุ่ม LINE · สถานะ · ผลหลังนัด · ผู้บันทึก · บันทึกเมื่อ',
        '',
        '■ ให้บอทเพิ่มแถวอัตโนมัติ (Power Automate — ทำครั้งเดียว)',
        '1) วางไฟล์นี้ใน OneDrive/SharePoint ของทีม',
        '2) Power Automate → flow "When a new email arrives (V3)" ตัวกรอง Subject มีคำว่า NKS-APPT',
        '3) "Parse JSON" ใช้ Body ของอีเมล (สคีมา: id, date, time, title, group, by, status, recorded)',
        '4) "Add a row into a table" → ไฟล์นี้ ตาราง Schedule แล้วจับคู่:',
        '     เลขนัด = id · วันนัด = date · เวลา = time · กำหนดการ / เรื่อง = title · กลุ่ม LINE = group · ผู้บันทึก = by · สถานะ = status · บันทึกเมื่อ = recorded',
        '5) ใน Apps Script ของบอท ใส่ Script Property APPT_EMAIL = อีเมลที่ flow ฟังอยู่',
        '',
        '■ เปิดไฟล์จาก LINE',
        'ห้องสั่งการพิมพ์:  ตั้งลิงก์ กำหนดการ https://…(ลิงก์แชร์ของไฟล์นี้)',
        'จากนั้นทุกกลุ่มพิมพ์  ไฟล์กำหนดการ  หรือ  กำหนดการ  → บอทเด้งปุ่มเปิดไฟล์ · ดูนัดในแชท: นัดหมาย',
        '',
        '■ ข้อควรระวัง',
        'อย่าเปลี่ยนชื่อตาราง (Schedule) หรือชื่อหัวคอลัมน์ — flow ใช้ชื่อเหล่านี้ · ยกเลิก/เลื่อนนัดในบอท ไม่แก้ไฟล์ให้ — แก้ช่องสถานะเอง',
    ])
    path = os.path.join(OUT, 'จดบันทึกกำหนดการ.xlsx')
    wb.active = 1
    wb.save(path)
    return path


if __name__ == '__main__':
    for p in (visit_file(), schedule_file()):
        print('wrote', p)
