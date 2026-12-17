import assert from 'node:assert';
import { gomChiAi, moCua, nenCua, vnd } from './chi-ai-gom';
assert.equal(nenCua('fal:anthropic/claude-sonnet-5.5'), 'fal');
assert.equal(nenCua('ckey:duc121026ab/claude-sonnet-5-5'), 'ckey');
assert.equal(nenCua('claude-haiku-5-5'), 'anthropic');
assert.equal(nenCua('gpt-4o-mini'), 'openai');
assert.equal(nenCua(null), 'không rõ');
assert.equal(moCua('fal:anthropic/claude-sonnet-5.5'), 'claude-sonnet-5-5');
assert.equal(moCua('ckey:duc121026ab/claude-sonnet-5-5'), 'claude-sonnet-5-5', 'người bán ckey bỏ → cùng dòng với fal');
assert.equal(moCua('fal:fal-ai/meshy/v7.1/multi-image-to-3d'), 'meshy/v7-1/multi-image-to-3d');
assert.equal(moCua('elevenlabs-donk:eleven_v3'), moCua('fal:elevenlabs/eleven-v3').replace('elevenlabs/', ''));
assert.equal(moCua('donk:claude-opus-5-5'), 'claude-opus-5-5');
const g = gomChiAi([
  { d: '2026-12-17', model: 'fal:anthropic/claude-sonnet-5.5', n: 3, loi: 1, usd: 1 },
  { d: '2026-12-17', model: 'ckey:x/claude-sonnet-5-5', n: 2, loi: 0, usd: 0.5 },
  { d: '2026-12-16', model: 'donk:claude-opus-5-5', n: 10, loi: 0, usd: 0.2 },
  { d: '2026-12-01', model: 'fal:x', n: 1, loi: 0, usd: 99 },   // ngoài kỳ
], '2026-12-17', 7, 1);
assert.deepEqual(g.ngay.length, 7); assert.equal(g.ngay.at(-1), '2026-12-17'); assert.equal(g.ngay[0], '2026-12-11');
assert.equal(g.tong.n, 15, 'dòng ngoài kỳ không tính'); assert.ok(Math.abs(g.tong.usd - 1.7) < 1e-9);
assert.ok(Math.abs(g.tong.homNay - 1.5) < 1e-9); assert.ok(Math.abs(g.tong.homQua - 0.2) < 1e-9);
assert.deepEqual(g.nenChinh, ['fal']);
const h = g.theoNgay.at(-1)!; assert.equal(h.fal, 1); assert.equal(h.khac, 0.5, 'nền ngoài nhóm chính gộp khác');
assert.equal(g.theoNgay[0]!.tong, 0, 'ngày 0đ vẫn có cột');
assert.equal(g.mo[0]!.mo, 'claude-sonnet-5-5'); assert.equal(g.mo[0]!.nen.length, 2);
assert.equal(vnd(1), '26.000₫'); assert.equal(vnd(100), '2,6 tr₫'); assert.equal(vnd(0.001), '<100₫'); assert.equal(vnd(0), '0₫');
console.log('chi-ai-gom: đạt');
