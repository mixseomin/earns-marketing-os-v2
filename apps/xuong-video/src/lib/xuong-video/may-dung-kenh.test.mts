// Kiểm mẫu kênh mới (mau-kenh.html) trên ĐỀ THẬT của ba kênh: cảnh luân phiên đủ, chữ không quá trần ô của trang, bảng ô có đúng đáp án,
// tiếng / ảnh tĩnh nằm trong thời lượng, sổ mẫu khai đúng trang.
//   node_modules/.bin/tsx apps/xuong-video/src/lib/xuong-video/may-dung-kenh.test.mts
import assert from 'node:assert';
import { readFileSync, existsSync } from 'node:fs';
import { amKenh, anhKenh, baCach, CANH, cauKenh, chonCanh, daiKenh, rutO, DUR, SO_O, type MauKenh } from './may-dung-kenh';
import { xoayMau } from './xoay-mau';
import { BO_DUNG } from './mau-dung';

const doc = (u: string) => JSON.parse(readFileSync(new URL(u, import.meta.url), 'utf8'));
const DE: Record<MauKenh, unknown[]> = {
  'scam-or-real': doc('../../../mau/may/scam-or-real.json'),
  'before-you-land': doc('../../../mau/may/before-you-land.json'),
  'do-chu-mot-dung': (doc('../../../../../scripts/ke-hoach-goc/fp-goc.json') as { de: unknown }[]).map((x) => x.de),
  // đề thật lat-dap-an một câu (lam-tuong / cau-do) của các máy — chép từ xv_may_video 05/12/2026
  'lat-dap-an': doc('../../../mau/may/lat-dap-an-mau.json'),
};

for (const [mau, ds] of Object.entries(DE) as [MauKenh, unknown[]][]) {
  assert.ok(ds.length > 5, `${mau}: có đề thật`);
  const dem = new Map<string, number>();
  assert.ok(CANH[mau].length >= (mau === 'lat-dap-an' ? 4 : 5), `${mau}: sổ cảnh đủ để xoay`);
  // ÉP từng cảnh lên từng đề thật: chữ nào cũng phải vừa ô của mọi cảnh (vì xoay mẫu sẽ gán bất kỳ cảnh nào)
  for (const de0 of ds) for (const canhEp of CANH[mau]) {
    const de = { ...(de0 as object), canh_kenh: canhEp };
    const canh = chonCanh(mau, de), c = cauKenh(mau, de) as Record<string, unknown>;
    assert.strictEqual(canh, canhEp, 'canh_kenh được tôn trọng');
    dem.set(canh, (dem.get(canh) ?? 0) + 1);
    assert.strictEqual(c.canh, canh);
    assert.strictEqual(c.DAI, DUR[canh] + 0.5); assert.strictEqual(daiKenh(mau, de), c.DAI);
    assert.ok(typeof c.site === 'string' && (c.site as string).length > 3 && typeof c.cta === 'string', `${mau}: có site + cta`);
    if (typeof c.cau === 'string') assert.ok(c.cau.length <= 95, `${canh}: câu ${c.cau.length} ký tự`);
    if (typeof c.ly_do === 'string') assert.ok(c.ly_do.length <= 121, `${canh}: lý do quá dài`);
    if (Array.isArray(c.hang)) for (const h of c.hang as string[]) assert.ok(h.length <= 14, `esfA hàng "${h}" quá 14 ô`);
    if (Array.isArray(c.co_ly)) assert.ok((c.co_ly as string[]).length <= 3);
    if (typeof c.dap === 'string') assert.ok(c.dap.length <= 10, `${canh}: dấu đáp án "${c.dap}" quá 10`);
    if (Array.isArray(c.nut)) assert.ok((c.nut as string[]).length === 2 && [0, 1].includes(c.chon as number));
    for (const k of ['nhan', 'dau']) if (typeof c[k] === 'string') assert.ok((c[k] as string).length <= 40, `${canh}: ${k} quá dài`);
    if (mau === 'do-chu-mot-dung' && !['fpA', 'fpB'].includes(canh)) {
      const d = de0 as { o: string[]; cho: number }, b = baCach(de0 as never);
      assert.ok(b.ds.length === 3 && new Set(b.ds).size === 3 && b.ds[b.dung] === d.o[d.cho], 'ba cách viết, đúng một đáp án');
      if (canh !== 'esfB') assert.strictEqual(c.dap, d.o[d.cho]);
      if (canh === 'rbrB') assert.strictEqual((c.nut as string[])[c.chon as number], d.o[d.cho], 'nút bấm là đáp án đúng');
    }
    if (mau === 'do-chu-mot-dung' && ['fpA', 'fpB'].includes(canh)) {
      const o = c.o as string[], d = de0 as { o: string[]; cho: number };
      assert.ok(o.length === Math.min(SO_O, d.o.length) && o.filter((w) => w === d.o[d.cho]).length === 1, 'bảng 12 ô, đúng một ô đáp án');
      assert.strictEqual(o[c.cho as number], d.o[d.cho], 'ô đúng vẫn là đáp án');
      assert.deepStrictEqual(rutO(de0 as never), { o, cho: c.cho }, 'rút ô cố định');
    }
    const am = amKenh(mau, de).join(' ');
    assert.ok(am.includes(`d=${DUR[canh] + 0.5}`) && !/NaN|undefined/.test(am), 'tiếng đúng thời lượng');
    for (const x of anhKenh(mau, de)) { const [cx, cy, cw, ch] = x.cat; assert.ok(cx >= 0 && cy >= 0 && cx + cw <= 1080 && cy + ch <= 1920 && x.t > 0 && x.t <= DUR[canh], 'ảnh tĩnh trong khung, trong thời lượng'); }
  }
  // băm (đề chưa gắn cảnh) vẫn rải trên đề thật
  for (const de of ds) dem.set(chonCanh(mau, de), (dem.get(chonCanh(mau, de)) ?? 0) + 1);
  assert.ok(dem.size >= 3, `${mau}: băm rải ít nhất 3 cảnh (${[...dem.keys()]})`);
  const sc = BO_DUNG[mau].shotCode!;
  assert.ok(sc.trang === 'mau-kenh.html' && existsSync(new URL(`../../../scripts/shot-code/${sc.trang}`, import.meta.url)), `${mau}: sổ mẫu trỏ mau-kenh.html`);
  console.log(`${mau}: ${ds.length} đề · ${[...dem].map(([k, n]) => `${k} ${n}`).join(' · ')}`);
}
// XOAY MẪU: mô phỏng N lượt sản xuất liên tiếp của một máy → chênh lệch giữa cảnh dùng nhiều / ít nhất ≤ 1; không lặp liền
for (const ds of [CANH['do-chu-mot-dung'], CANH['scam-or-real'], ['a', 'b'], Array.from({ length: 40 }, (_, i) => `m${i}`)] as readonly string[][]) {
  const lich: string[] = [];
  for (let i = 0; i < ds.length * 3 + 1; i++) lich.unshift(xoayMau(ds, lich.slice(0, 60)));
  const dem = ds.map((m) => lich.filter((x) => x === m).length);
  assert.ok(Math.max(...dem) - Math.min(...dem) <= 1, `xoay đều: ${dem}`);
  for (let i = 1; i < lich.length; i++) assert.notStrictEqual(lich[i], lich[i - 1], 'không hai lượt liền cùng cảnh');
}
// thêm mẫu mới giữa chừng → mẫu mới được chọn ngay; lịch sử toàn cảnh cũ (6 video fp cùng fpA) → lượt kế không phải fpA
assert.strictEqual(xoayMau(['a', 'b', 'moi'], ['a', 'b', 'a', 'b']), 'moi');
assert.notStrictEqual(xoayMau(CANH['do-chu-mot-dung'], ['fpA', 'fpA', 'fpA', 'fpB', 'fpB', 'fpA']), 'fpA');
const sau6: string[] = []; for (let i = 0; i < 6; i++) sau6.unshift(xoayMau(CANH['do-chu-mot-dung'], sau6));
assert.strictEqual(new Set(sau6).size, 6, `6 video liên tiếp = 6 cảnh khác nhau (${sau6})`);
assert.throws(() => xoayMau([], []));
console.log('may-dung-kenh: ok');

// mốc shot co theo cảnh: shot cuối không bao giờ vượt độ dài video thật (05/12/2026)
{
  const { shotsKenh, daiKenh, CANH } = await import('./may-dung-kenh');
  for (const c of CANH['scam-or-real']) {
    const de = { canh_kenh: c }, ds = shotsKenh('scam-or-real', de, [{ tu: 0, den: 4 }, { tu: 4, den: 8 }, { tu: 8, den: 11.5 }]);
    assert.ok(ds.at(-1)!.den <= daiKenh('scam-or-real', de) + 1e-9, `${c}: shot cuối ${ds.at(-1)!.den} > ${daiKenh('scam-or-real', de)}`);
  }
  console.log('✓ shotsKenh co mốc theo cảnh');
}
