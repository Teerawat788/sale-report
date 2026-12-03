// ตรวจ Flex Message ให้ตรงสเปกของ LINE (กันส่งแล้ว LINE ตอบ 400) — เข้มกว่าของจริงเล็กน้อยเพื่อความปลอดภัย
const SPACING = /^(none|xs|sm|md|lg|xl|xxl|\d+px)$/;
const PADDING = /^(none|xs|sm|md|lg|xl|xxl|\d+px|\d+%)$/;
const TEXT_SIZE = /^(xxs|xs|sm|md|lg|xl|xxl|3xl|4xl|5xl|\d+px)$/;
const COLOR = /^#[0-9A-Fa-f]{6}([0-9A-Fa-f]{2})?$/;
// ขนาด/ตำแหน่ง: ใช้เลขจำนวนเต็ม px หรือ % (ไม่ใช้ทศนิยมเพื่อความปลอดภัย)
const LENGTH = /^\d+(px|%)$/;
const OFFSET = /^(\d+(px|%)|none|xs|sm|md|lg|xl|xxl)$/;
const KEYS = {
  bubble: ['type', 'size', 'direction', 'header', 'hero', 'body', 'footer', 'styles', 'action'],
  box: ['type', 'layout', 'contents', 'backgroundColor', 'borderColor', 'borderWidth', 'cornerRadius', 'width', 'maxWidth',
    'height', 'maxHeight', 'flex', 'spacing', 'margin', 'paddingAll', 'paddingTop', 'paddingBottom', 'paddingStart',
    'paddingEnd', 'position', 'offsetTop', 'offsetBottom', 'offsetStart', 'offsetEnd', 'action', 'justifyContent', 'alignItems'],
  text: ['type', 'text', 'flex', 'margin', 'size', 'align', 'gravity', 'wrap', 'lineSpacing', 'maxLines', 'weight', 'color',
    'style', 'decoration', 'action', 'adjustMode', 'scaling'],
  separator: ['type', 'margin', 'color'],
  button: ['type', 'action', 'flex', 'margin', 'height', 'style', 'color', 'gravity', 'adjustMode', 'scaling'],
};

function fail(path, msg) { throw new Error('Flex ไม่ถูกต้องที่ ' + path + ': ' + msg); }

function bytes(s) { return Buffer.byteLength(s, 'utf8'); }

function checkKeys(node, type, path) {
  Object.keys(node).forEach((k) => { if (KEYS[type].indexOf(k) < 0) fail(path, 'มี key ที่ LINE ไม่รู้จัก: ' + k); });
}

function checkComponent(node, path, parentLayout) {
  if (!node || typeof node !== 'object') fail(path, 'ไม่ใช่ object');
  if (node.type === 'box') {
    checkKeys(node, 'box', path);
    if (['horizontal', 'vertical', 'baseline'].indexOf(node.layout) < 0) fail(path, 'layout ไม่ถูกต้อง ' + node.layout);
    if (!Array.isArray(node.contents)) fail(path, 'box ต้องมี contents');
    // กล่องว่างได้เฉพาะที่ใช้วาดรูปทรง/เว้นที่ (มีขนาดหรือสี) — แบบเดียวกับตัวอย่าง Flex Simulator ของ LINE
    if (!node.contents.length && node.width === undefined && node.height === undefined && node.flex === undefined &&
      node.backgroundColor === undefined) fail(path, 'box ว่างต้องมีขนาด/สี');
    ['width', 'height', 'maxWidth', 'maxHeight'].forEach((k) => { if (node[k] !== undefined && !LENGTH.test(node[k])) fail(path, k + ' = ' + node[k]); });
    ['offsetTop', 'offsetBottom', 'offsetStart', 'offsetEnd'].forEach((k) => { if (node[k] !== undefined && !OFFSET.test(node[k])) fail(path, k + ' = ' + node[k]); });
    if (node.position !== undefined && ['relative', 'absolute'].indexOf(node.position) < 0) fail(path, 'position = ' + node.position);
    if (node.alignItems !== undefined && ['flex-start', 'center', 'flex-end'].indexOf(node.alignItems) < 0) fail(path, 'alignItems');
    if (node.justifyContent !== undefined && ['flex-start', 'center', 'flex-end', 'space-between', 'space-around', 'space-evenly'].indexOf(node.justifyContent) < 0) fail(path, 'justifyContent');
    ['spacing', 'margin'].forEach((k) => { if (node[k] !== undefined && !SPACING.test(node[k])) fail(path, k + ' = ' + node[k]); });
    ['paddingAll', 'paddingTop', 'paddingBottom', 'paddingStart', 'paddingEnd'].forEach((k) => {
      if (node[k] !== undefined && !PADDING.test(node[k])) fail(path, k + ' = ' + node[k]);
    });
    if (node.backgroundColor !== undefined && !COLOR.test(node.backgroundColor)) fail(path, 'backgroundColor');
    if (node.cornerRadius !== undefined && !SPACING.test(node.cornerRadius)) fail(path, 'cornerRadius = ' + node.cornerRadius);
    if (node.flex !== undefined && !(Number.isInteger(node.flex) && node.flex >= 0)) fail(path, 'flex ต้องเป็นจำนวนเต็ม ≥ 0');
    node.contents.forEach((c, i) => checkComponent(c, path + '.contents[' + i + ']', node.layout));
    return;
  }
  if (node.type === 'text') {
    checkKeys(node, 'text', path);
    if (typeof node.text !== 'string' || !node.text.trim()) fail(path, 'text ว่าง');
    if (node.size !== undefined && !TEXT_SIZE.test(node.size)) fail(path, 'size = ' + node.size);
    if (node.margin !== undefined && !SPACING.test(node.margin)) fail(path, 'margin = ' + node.margin);
    if (node.weight !== undefined && ['regular', 'bold'].indexOf(node.weight) < 0) fail(path, 'weight');
    if (node.align !== undefined && ['start', 'end', 'center'].indexOf(node.align) < 0) fail(path, 'align');
    if (node.gravity !== undefined && ['top', 'bottom', 'center'].indexOf(node.gravity) < 0) fail(path, 'gravity');
    if (node.color !== undefined && !COLOR.test(node.color)) fail(path, 'color = ' + node.color);
    if (node.wrap !== undefined && typeof node.wrap !== 'boolean') fail(path, 'wrap ต้องเป็น boolean');
    if (node.flex !== undefined && !(Number.isInteger(node.flex) && node.flex >= 0)) fail(path, 'flex ต้องเป็นจำนวนเต็ม ≥ 0');
    return;
  }
  if (node.type === 'button') {
    checkKeys(node, 'button', path);
    const a = node.action || {};
    if (a.type !== 'uri' || !/^https:\/\//.test(a.uri || '') || a.uri.length > 1000) fail(path, 'button ต้องมี action uri https ≤1000');
    if (!a.label || a.label.length > 20) fail(path, 'label ปุ่ม 1–20 ตัวอักษร');
    if (/\s/.test(a.uri)) fail(path, 'uri มีช่องว่าง (ต้อง encode)');
    if (node.style !== undefined && ['primary', 'secondary', 'link'].indexOf(node.style) < 0) fail(path, 'style');
    if (node.height !== undefined && ['sm', 'md'].indexOf(node.height) < 0) fail(path, 'height');
    if (node.color !== undefined && !COLOR.test(node.color)) fail(path, 'color');
    if (node.margin !== undefined && !SPACING.test(node.margin)) fail(path, 'margin');
    return;
  }
  if (node.type === 'separator') {
    checkKeys(node, 'separator', path);
    if (parentLayout === 'baseline') fail(path, 'separator ใน baseline ไม่ได้');
    if (node.margin !== undefined && !SPACING.test(node.margin)) fail(path, 'margin');
    if (node.color !== undefined && !COLOR.test(node.color)) fail(path, 'color');
    return;
  }
  fail(path, 'ชนิดไม่รองรับ ' + node.type);
}

function checkBubble(b, path) {
  if (b.type !== 'bubble') fail(path, 'ต้องเป็น bubble');
  checkKeys(b, 'bubble', path);
  if (b.size !== undefined && ['nano', 'micro', 'deca', 'hecto', 'kilo', 'mega', 'giga'].indexOf(b.size) < 0) fail(path, 'size');
  ['header', 'hero', 'body', 'footer'].forEach((k) => { if (b[k]) checkComponent(b[k], path + '.' + k); });
  const size = bytes(JSON.stringify(b));
  if (size > 30000) fail(path, 'ใหญ่เกิน 30KB (' + size + ' bytes)');
}

function checkFlexMessage(m, path) {
  path = path || 'message';
  if (m.type !== 'flex') return;
  Object.keys(m).forEach((k) => { if (['type', 'altText', 'contents', 'quickReply', 'sender'].indexOf(k) < 0) fail(path, 'key ' + k); });
  if (typeof m.altText !== 'string' || !m.altText.trim() || m.altText.length > 400) fail(path, 'altText ต้องมี 1–400 ตัวอักษร');
  const c = m.contents;
  if (c.type === 'carousel') {
    if (!Array.isArray(c.contents) || !c.contents.length || c.contents.length > 12) fail(path, 'carousel 1–12 bubble');
    c.contents.forEach((b, i) => checkBubble(b, path + '.contents[' + i + ']'));
    if (bytes(JSON.stringify(c)) > 50000) fail(path, 'carousel ใหญ่เกิน 50KB');
  } else {
    checkBubble(c, path + '.contents');
  }
}

module.exports = { checkFlexMessage };
