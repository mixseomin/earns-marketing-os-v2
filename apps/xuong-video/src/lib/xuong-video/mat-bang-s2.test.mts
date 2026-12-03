// node_modules/.bin/tsx apps/xuong-video/src/lib/xuong-video/mat-bang-s2.test.mts
import assert from 'node:assert';
import { mbMoi, veShotTuMb, sachSet, apPatch, khoiS2, canhBaoMb } from './mat-bang-s2';
const nv = [{ id: 1, ten: 'Mai', loai: 'nhan_vat' }, { id: 2, ten: 'Bà', loai: 'nhan_vat' }, { id: 3, ten: 'Que diêm', loai: 'dao_cu' }, { id: 4, ten: 'Phố', loai: 'boi_canh' }];
// shot chưa có ai đứng ở đâu: hai người quay vào nhau, đồ trước người đầu, máy trước nhóm theo cỡ cảnh
const m = mbMoi({ nhan_vat: [1, 2, 3, 4], ky_thuat: { co_canh: 'ms' } }, nv, () => null);
assert.deepStrictEqual(m.vi_tri.map((v) => v.ten), ['Mai', 'Bà', 'Que diêm']);
assert.strictEqual(m.vi_tri[0]!.huong, 60); assert.strictEqual(m.vi_tri[1]!.huong, 300);
assert.strictEqual(m.dat[1], -260); assert.strictEqual(m.nhin[0], 0);
// người đã có chỗ ở shot gần nhất: đứng y chỗ đó
const m2 = mbMoi({ nhan_vat: [1] }, nv, (t) => (t === 'Mai' ? { ten: 'Mai', tam: [500, 700, 0], huong: 90 } : null));
assert.deepStrictEqual(m2.vi_tri[0]!.tam, [500, 700, 0]); assert.strictEqual(m2.nhin[0], 500);
// khung 2D: Mai bên trái màn, Bà bên phải, cả hai quay mặt (không quay lưng); quay Bà ra sau → quay lưng
const kn = nv.map((x, i) => ({ ...x, khoi_3d: khoiS2(x, i) }));
const s = veShotTuMb({ nhan_vat: [1, 2, 3] }, m, kn, { doc: true });
assert.deepStrictEqual(s.nguoi.map((n) => n.ten).sort(), ['Bà', 'Mai']);
const xMai = s.nguoi.find((n) => n.ten === 'Mai')!.x, xBa = s.nguoi.find((n) => n.ten === 'Bà')!.x;
assert.ok(xMai < 0.5 && xBa > 0.5, `Mai trái (${xMai}), Bà phải (${xBa})`);
assert.ok(s.nguoi.every((n) => !n.lung)); assert.deepStrictEqual(s.khai, ['Que diêm']);
const p = apPatch(m, { vi_tri: [{ ten: 'Bà', huong: 180 }] }); assert.ok(p.ok);
assert.ok(p.ok && veShotTuMb({ nhan_vat: [1, 2] }, p.m, kn, { doc: true }).nguoi.find((n) => n.ten === 'Bà')!.lung);
// người ra sau máy → không vẽ
const p2 = apPatch(m, { vi_tri: [{ ten: 'Mai', tam: [0, -900] }] }); assert.ok(p2.ok && veShotTuMb({}, p2.m, kn, { doc: true }).nguoi.length === 1);
assert.ok(!apPatch(m, { vi_tri: [{ ten: 'Ai đó', tam: [0, 0] }] }).ok); assert.ok(!apPatch(m, { ong_kinh: 5 }).ok);
// bộ set: đồ thiếu cỡ / thiếu tên bị từ chối, đồ đúng được làm sạch
assert.ok(!sachSet([{ ten: 'Bàn', co: [100, 60], tam: [0, 0, 0] }]).ok);
assert.ok(!sachSet([{ ten: '', co: [1, 1, 1], tam: [0, 0, 0] }]).ok);
const ss = sachSet([{ ten: 'Bàn', co: [120, 60, 75], tam: [10, 20, 0], xoay: 450, mau: 'xanh', hinh: 'la' }]);
assert.ok(ss.ok && ss.vat[0]!.ten === 'Bàn' && (ss.vat[0] as { xoay: number }).xoay === 90 && (ss.vat[0] as { mau: string }).mau === '#8a8f9c' && (ss.vat[0] as { hinh: string }).hinh === 'hop');
// đầu / cuối shot: Mai đi sang phải tới chỗ kết, máy đứng yên → lúc kết Mai ở bên phải màn; bỏ chỗ kết (null) = đứng yên
const d1 = apPatch(m, { vi_tri: [{ ten: 'Mai', den: [50, 0], huong_den: 0, nhin_ai: 'Bà', nhip: [{ u: 0.5, p: [0, -50] }] }], dat_den: [0, -200], chuyen_may: 'day_vao' });
assert.ok(d1.ok); const kt = d1.ok ? veShotTuMb({ nhan_vat: [1, 2] }, d1.m, kn, { doc: true, luc: 'ket' }) : null;
assert.ok(kt!.nguoi.find((n) => n.ten === 'Mai')!.x > 0.6, 'lúc kết Mai sang phải'); assert.ok(d1.ok && d1.m.vi_tri[0]!.nhip!.length === 1 && d1.m.dat_den![2] === m.dat[2]);
const d2 = d1.ok ? apPatch(d1.m, { vi_tri: [{ ten: 'Mai', den: null, nhip: null, nhin_ai: null }], dat_den: null, chuyen_may: null }) : null;
assert.ok(d2?.ok && d2.m.vi_tri[0]!.den === undefined && d2.m.vi_tri[0]!.nhip === undefined && d2.m.vi_tri[0]!.nhin_ai === undefined && d2.m.dat_den === undefined && d2.m.chuyen_may === undefined);
assert.ok(!apPatch(m, { vi_tri: [{ ten: 'Mai', nhin_ai: 'Mai' }] }).ok);
const v1 = apPatch(m, { ve: [{ d: [[0, 0], [10, 10], ['x', 1] as unknown as number[]], mau: '#ff0000' }, { d: [[1, 1]] }] }); assert.ok(v1.ok && v1.m.ve!.length === 1 && v1.m.ve![0]!.d.length === 2);
// cảnh báo (không sửa): máy lúc cuối 9 m xa + cao 7,4 m trong shot 4 giây (shot 1 tập 8673) → 2 cảnh báo; trong mức thường → không báo
const m1 = { dat: [-691, -327, 155], nhin: [0, 0, 140], ong_kinh: 35, vi_tri: [], dat_den: [-415, -1144, 739] } as never;
const b1 = canhBaoMb(m1, 4); assert.strictEqual(b1.length, 2, b1.join(' | ')); assert.deepStrictEqual((m1 as { dat_den: number[] }).dat_den, [-415, -1144, 739]);
assert.deepStrictEqual(canhBaoMb({ dat: [0, -300, 150], nhin: [0, 0, 140], ong_kinh: 35, vi_tri: [{ ten: 'A', tam: [0, 0, 0], den: [100, 0, 0] }], dat_den: [0, -200, 150] } as never, 4), []);
// máy ngắm người từ sau gáy → cảnh báo; từ trước mặt → không
assert.ok(canhBaoMb({ dat: [0, 300, 150], nhin: [0, 0, 120], ong_kinh: 35, vi_tri: [{ ten: 'Bé', tam: [0, 0, 0], huong: 0 }] } as never, 4).some((x) => x.includes('phía sau')));
assert.ok(!canhBaoMb({ dat: [0, -300, 150], nhin: [0, 0, 120], ong_kinh: 35, vi_tri: [{ ten: 'Bé', tam: [0, 0, 0], huong: 0 }] } as never, 4).some((x) => x.includes('phía sau')));
assert.ok(canhBaoMb({ dat: [0, -300, 150], nhin: [0, 0, 120], ong_kinh: 35, vi_tri: [{ ten: 'Bé', tam: [0, 0, 0], huong: 90 }] } as never, 4).some((x) => x.includes('nghiêng')));
// khoá máy giữa shot: sắp theo u, u ngoài (0,1) bị từ chối, null bỏ hết, đường qua khoá tính vào quãng máy đi
{ const m0 = { dat: [0, -300, 150], nhin: [0, 0, 120], ong_kinh: 35, vi_tri: [] } as never;
  const k = apPatch(m0, { khoa: [{ u: 0.7, dat: [0, -100] }, { u: 0.3, dat: [100, -200, 160], nhin: [0, 0, 150] }] }); assert.ok(k.ok && k.m.khoa!.map((x) => x.u).join() === '0.3,0.7' && k.m.khoa![1]!.dat[2] === 150);
  assert.ok(!apPatch(m0, { khoa: [{ u: 1, dat: [0, 0] }] }).ok);
  const k2 = apPatch(k.ok ? k.m : m0, { khoa: null }); assert.ok(k2.ok && !k2.m.khoa);
  assert.ok(canhBaoMb({ ...(m0 as object), khoa: [{ u: 0.5, dat: [2000, -300, 150] }] } as never, 4).some((x) => x.startsWith('Máy đi'))); }
{ const m0 = { dat: [0, -300, 150], nhin: [0, 0, 120], ong_kinh: 35, vi_tri: [] } as never;
  const k = apPatch(m0, { noi: 'dung', khoa: [{ u: 0.5, dat: [0, -100], noi: 'thang' }, { u: 0.8, dat: [0, -50], noi: 'xau' as never }] });
  assert.ok(k.ok && k.m.noi === 'dung' && k.m.khoa![0]!.noi === 'thang' && !k.m.khoa![1]!.noi);
  const k2 = apPatch(k.ok ? k.m : m0, { noi: null }); assert.ok(k2.ok && !k2.m.noi); }
{ const m0 = { dat: [0, -300, 150], nhin: [0, 0, 120], ong_kinh: 35, vi_tri: [{ ten: 'Bé', tam: [0, 0, 0], huong: 0 }] } as never;
  const k = apPatch(m0, { vi_tri: [{ ten: 'Bé', noi: 'thang', den: [100, 0], nhip: [{ u: 0.5, p: [50, 50], noi: 'dung' }] }] });
  assert.ok(k.ok && (k.m.vi_tri[0] as { noi?: string }).noi === 'thang' && (k.m.vi_tri[0]!.nhip![0] as { noi?: string }).noi === 'dung'); }
console.log('mat-bang-s2: đạt');

// đặt điểm ngắm bằng toạ độ = thôi bám người cũ
{ const r = apPatch({ dat: [0, 0, 150], nhin: [0, 100, 150], ong_kinh: 35, nham: 'Cô Bé', vi_tri: [] } as never, { nhin: [5, 500, 120] }); assert.ok(r.ok && !(r.m as { nham?: string }).nham, 'nhin mới phải bỏ nham'); }
{ const r = apPatch({ dat: [0, 0, 150], nhin: [0, 100, 150], ong_kinh: 35, nham: 'Cô Bé', vi_tri: [] } as never, { dat: [1, 1, 150] }); assert.ok(r.ok && (r.m as { nham?: string }).nham === 'Cô Bé', 'chỉ dời máy thì giữ nham'); }
// dáng mở / kết của người (studio2 tu-the.js)
{ const m0 = { dat: [0, -300, 150], nhin: [0, 0, 120], ong_kinh: 35, vi_tri: [{ ten: 'Bé', tam: [0, 0, 0], huong: 0 }] } as never;
  const k = apPatch(m0, { vi_tri: [{ ten: 'Bé', dang: 'dung', dang_den: 'ngoi_bo_goi', dang_tu: 0.3, dang_xong: 0.9 }] }); const v = (k.ok ? k.m.vi_tri[0] : {}) as { dang?: string; dang_den?: string; dang_tu?: number };
  assert.ok(k.ok && v.dang === 'dung' && v.dang_den === 'ngoi_bo_goi' && v.dang_tu === 0.3, 'lưu dáng');
  assert.ok(!apPatch(m0, { vi_tri: [{ ten: 'Bé', dang: 'Ngồi ghế' }] }).ok, 'mã dáng lạ bị từ chối');
  assert.ok(!apPatch(m0, { vi_tri: [{ ten: 'Bé', dang_tu: 0.8, dang_xong: 0.5 }] }).ok, 'khoảng ngược bị từ chối');
  const k2 = apPatch(k.ok ? k.m : m0, { vi_tri: [{ ten: 'Bé', dang_den: null }] }); assert.ok(k2.ok && !(k2.m.vi_tri[0] as { dang_den?: string }).dang_den, 'bỏ dáng kết'); }
console.log('dáng: đạt');
// GẮN CHA–CON (gan.js): con bọ bò tay → cổ rồi chui vào ngực; đoạn chồng / tự gắn / cha không có bị từ chối; null bỏ
{ const g = apPatch(m, { vi_tri: [{ ten: 'Mai', doan: [{ cha: 'Bà', diem: [{ k: 'tay_p' }, { k: 'co', mat: 'tren' }], tu: 0, den: 0.7, bam: true }, { cha: 'Bà', diem: [{ k: 'nguc' }], tu: 0.7, den: 1, tt: 'trong' }] }] });
  assert.ok(g.ok); const v = g.ok && (g.m.vi_tri.find((x) => x.ten === 'Mai') as { doan?: { tt?: string; diem: { mat?: string }[] }[] }); assert.equal(v && v.doan?.length, 2); assert.equal(v && v.doan?.[1]?.tt, 'trong'); assert.equal(v && v.doan?.[0]?.diem[1]?.mat, 'tren');
  assert.ok(!apPatch(m, { vi_tri: [{ ten: 'Mai', doan: [{ cha: 'Bà', diem: [{ k: 'tay_p' }], tu: 0, den: 0.6 }, { cha: 'Bà', diem: [{ k: 'co' }], tu: 0.5, den: 1 }] }] }).ok);
  assert.ok(!apPatch(m, { vi_tri: [{ ten: 'Mai', doan: [{ cha: 'Mai', diem: [{ k: 'tay_p' }], tu: 0, den: 1 }] }] }).ok);
  assert.ok(!apPatch(m, { vi_tri: [{ ten: 'Mai', doan: [{ cha: 'Ai đó', diem: [{ k: 'tay_p' }], tu: 0, den: 1 }] }] }).ok);
  const b = g.ok && apPatch(g.m, { vi_tri: [{ ten: 'Mai', doan: null }] }); assert.ok(b && b.ok && !('doan' in (b.m.vi_tri.find((x) => x.ten === 'Mai') ?? {}))); }
console.log('gắn cha–con: đạt');
