// Kiểm mẫu kênh mới (mau-kenh.html) trên ĐỀ THẬT của ba kênh: cảnh luân phiên đủ, chữ không quá trần ô của trang, bảng ô có đúng đáp án,
// tiếng / ảnh tĩnh nằm trong thời lượng, sổ mẫu khai đúng trang.
//   node_modules/.bin/tsx apps/xuong-video/src/lib/xuong-video/may-dung-kenh.test.mts
import assert from 'node:assert';
import { readFileSync, existsSync } from 'node:fs';
import { amKenh, anhKenh, cauKenh, chonCanh, daiKenh, rutO, DUR, SO_O, type MauKenh } from './may-dung-kenh';
import { BO_DUNG } from './mau-dung';

const doc = (u: string) => JSON.parse(readFileSync(new URL(u, import.meta.url), 'utf8'));
const DE: Record<MauKenh, unknown[]> = {
  'scam-or-real': doc('../../../mau/may/scam-or-real.json'),
  'before-you-land': doc('../../../mau/may/before-you-land.json'),
  'do-chu-mot-dung': (doc('../../../../../scripts/ke-hoach-goc/fp-goc.json') as { de: unknown }[]).map((x) => x.de),
};

for (const [mau, ds] of Object.entries(DE) as [MauKenh, unknown[]][]) {
  assert.ok(ds.length > 5, `${mau}: có đề thật`);
  const dem = new Map<string, number>();
  for (const de of ds) {
    const canh = chonCanh(mau, de), c = cauKenh(mau, de) as Record<string, unknown>;
    dem.set(canh, (dem.get(canh) ?? 0) + 1);
    assert.strictEqual(c.canh, canh); assert.strictEqual(chonCanh(mau, de), canh, 'chọn cảnh cố định theo đề');
    assert.strictEqual(c.DAI, DUR[canh] + 0.5); assert.strictEqual(daiKenh(mau, de), c.DAI);
    assert.ok(typeof c.site === 'string' && (c.site as string).length > 3 && typeof c.cta === 'string', `${mau}: có site + cta`);
    if (typeof c.cau === 'string') assert.ok(c.cau.length <= 95, `${canh}: câu ${c.cau.length} ký tự`);
    if (typeof c.ly_do === 'string') assert.ok(c.ly_do.length <= 121, `${canh}: lý do quá dài`);
    if (Array.isArray(c.hang)) for (const h of c.hang as string[]) assert.ok(h.length <= 14, `esfA hàng "${h}" quá 14 ô`);
    if (Array.isArray(c.co_ly)) assert.ok((c.co_ly as string[]).length <= 3);
    if (mau === 'do-chu-mot-dung') {
      const o = c.o as string[], d = de as { o: string[]; cho: number };
      assert.ok(o.length === Math.min(SO_O, d.o.length) && o.filter((w) => w === d.o[d.cho]).length === 1, 'bảng 12 ô, đúng một ô đáp án');
      assert.strictEqual(o[c.cho as number], d.o[d.cho], 'ô đúng vẫn là đáp án');
      assert.deepStrictEqual(rutO(de as never), { o, cho: c.cho }, 'rút ô cố định');
    }
    const am = amKenh(mau, de).join(' ');
    assert.ok(am.includes(`d=${DUR[canh] + 0.5}`) && !/NaN|undefined/.test(am), 'tiếng đúng thời lượng');
    for (const x of anhKenh(mau, de)) { const [cx, cy, cw, ch] = x.cat; assert.ok(cx >= 0 && cy >= 0 && cx + cw <= 1080 && cy + ch <= 1920 && x.t > 0 && x.t <= DUR[canh], 'ảnh tĩnh trong khung, trong thời lượng'); }
  }
  assert.ok(dem.size >= 2, `${mau}: luân phiên ít nhất 2 cảnh (${[...dem.keys()]})`);
  const sc = BO_DUNG[mau].shotCode!;
  assert.ok(sc.trang === 'mau-kenh.html' && existsSync(new URL(`../../../scripts/shot-code/${sc.trang}`, import.meta.url)), `${mau}: sổ mẫu trỏ mau-kenh.html`);
  console.log(`${mau}: ${ds.length} đề · ${[...dem].map(([k, n]) => `${k} ${n}`).join(' · ')}`);
}
console.log('may-dung-kenh: ok');
