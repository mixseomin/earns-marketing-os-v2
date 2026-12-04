// node apps/xuong-video/scripts/lich-su/trich-nguon.test.mjs
import assert from 'node:assert';
import { khopNguon, suaTrich, phang } from './trich-nguon.mjs';

const NGUON = `In January 1917 Germany resumed unrestricted submarine warfare. Arthur Zimmermann sent a coded message to Mexico.
The proposal offered Mexico the return of Texas, New Mexico and Arizona. Public outrage followed the publication of the Zimmermann Telegram intercepted by British intelligence and passed to Washington.
Congress declared war on April 6, 1917.`;
const P = phang(NGUON);

// ca thật YNT 20261205-2: trich diễn đạt lại → không khớp, máy thay bằng câu nguồn
const tap = { cau: [
  { chu: 'a', su_that: [{ gia_tri: 'interception', trich: 'The Zimmermann telegram was intercepted by British intelligence.' }] },
  { chu: 'b', su_that: [{ gia_tri: 'April 6', trich: 'Congress declared war on April 6, 1917.' }] },
  { chu: 'c', su_that: [{ gia_tri: 'moon', trich: 'The astronauts landed on the moon with great fanfare.' }] },
] };
assert.equal(khopNguon(tap.cau[0].su_that[0].trich, P), false);
const ghi = suaTrich(tap, NGUON);
assert.equal(ghi.length, 1, ghi.join('\n'));
assert.ok(tap.cau[0].su_that[0].trich.includes('intercepted by British intelligence'));
assert.equal(khopNguon(tap.cau[0].su_that[0].trich, P), true);
// trich đã đúng thì giữ nguyên
assert.equal(tap.cau[1].su_that[0].trich, 'Congress declared war on April 6, 1917.');
// không có trong nguồn → để nguyên cho kiểm báo (không bịa nguồn)
assert.equal(tap.cau[2].su_that[0].trich, 'The astronauts landed on the moon with great fanfare.');
assert.equal(khopNguon(tap.cau[2].su_that[0].trich, P), false);
// trich quá ngắn (< 3 từ nội dung) không đoán
const t2 = { cau: [{ su_that: [{ trich: 'Zimmermann sent' }] }] }; suaTrich(t2, NGUON); assert.equal(t2.cau[0].su_that[0].trich, 'Zimmermann sent');
console.log('✓ trich-nguon: 7 kiểm đạt');
