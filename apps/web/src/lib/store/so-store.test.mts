import assert from 'node:assert';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { KHUON_NHOM, STORES, lechChuan, nhomStore, shopChuaVaoSo, spCuaStore, nhomSx, QUY_TRINH, mauSx, mucChiSo, nhomConcept } from './so-store';

const jali = STORES.find((s) => s.ma === 'jali-studio');
assert.ok(jali, 'có store jali-studio');
assert.ok(!STORES.some((s) => s.ma.startsWith('_')), 'bỏ khoá ghi chú');
const pub = fileURLToPath(new URL('../../../public', import.meta.url));
// KHUÔN STORE: mọi store trong sổ đúng khuôn (sai = lỗi sổ, phải sửa); chỉ được THIẾU tài sản chưa tồn tại (logo / bộ nhận diện)
for (const s of STORES) {
  const l = lechChuan(s);
  assert.deepEqual(l.sai, [], `${s.ma} lệch khuôn: ${l.sai.join('; ')}`);
  assert.ok(l.thieu.every((t) => ['logo', 'bộ nhận diện'].includes(t)), `${s.ma}: thiếu lạ ${l.thieu}`);
}
const thieu = STORES.filter((s) => lechChuan(s).thieu.length).map((s) => s.ma);
assert.deepEqual(thieu, [], 'mọi store đủ khuôn (logo + nhận diện + quy trình)');
const hong = { ...STORES[1]!, nhom: [...STORES[1]!.nhom].reverse(), khau_hieu: '' };
assert.ok(lechChuan(hong).sai.length >= 2, 'lechChuan bắt sai thứ tự + thiếu khẩu hiệu');
assert.ok(KHUON_NHOM.slice(0, 4).every((k) => k.buoc === true), 'triết lý / mô tả / quy trình / nơi đăng bắt buộc mọi store');
for (const s of STORES) {
  if (s.logo) assert.ok(existsSync(pub + s.logo), `thiếu logo ${s.logo}`);
  assert.ok([s.shop].flat().every((k) => /^[a-z0-9.-]+:/.test(k)), `${s.ma}: khoá shop dạng <nền>:<handle>`);
  // Tên nhóm NGẮN (anh góp ý #2055): emoji + tối đa 3 chữ, không "·", ngoặc, nháy — chi tiết để trong mo_ta / mục, không nhét vào tên.
  for (const n of nhomStore(s, [])) {
    const chu = n.ten.replace(/^\P{L}+/u, '').trim();
    assert.ok(!/[·"“”()[\]:—-]/.test(chu) && chu.split(/\s+/).length <= 3, `tên nhóm ${s.ma}/${n.ma} quá dài: "${n.ten}" — rút còn ≤ 3 chữ`);
  }
  for (const n of s.nhom) {
    assert.ok(n.muc.length > 0, `${s.ma}/${n.ma} có mục`);
    for (const m of n.muc) {
      assert.ok(m.chu || m.anh || m.mau, `${s.ma}/${n.ma}/${m.ten} có nội dung`);
      if (m.anh) assert.ok(m.anh.startsWith(`/store/${s.ma}/`), `ảnh ${m.anh} nằm trong public/store/${s.ma}`);
      if (m.anh) assert.ok(existsSync(pub + m.anh), `thiếu tệp ${m.anh}`);
      for (const [, hex] of m.mau ?? []) assert.match(hex, /^#[0-9A-F]{6}$/i);
    }
  }
}

const sp = (khoaShop: string, url: string) => ({ loai: 'mo_hinh_3d', nen: 'gumroad', s: { khoa: khoaShop },
  x: { khoa: 'k' + url, ten: 'R', url, anh: null, trangThai: 'dang_ban', gia: 19, don: 0 } }) as never;
const ds = [sp('gumroad:jalistudio', 'https://x.com/a'), sp('gumroad:makalyn', 'https://jalistudio.gumroad.com/l/jali-star-ring'), sp('gumroad:makalyn', 'https://jalistudio2.gumroad.com/l/x')];
assert.equal(spCuaStore(jali!, ds).length, 2, 'khớp theo khoá shop hoặc link dưới url store, không khớp tiền tố tên');
assert.equal(nhomStore(jali!, ds)[0]!.ma, 'san-pham');
const rong = nhomStore(jali!, []);
assert.deepEqual(rong.slice(0, 4).map((n) => n.ma), ['san-pham', 'day-chuyen', 'concept', 'social'], 'nhóm sản phẩm + dây chuyền + concept + social luôn có');
assert.match(rong[1]!.muc[0]!.ten, /Chưa có/, 'dây chuyền rỗng nói rõ');
// dây chuyền: món chưa bán tách khỏi 🛒, xếp theo chặng
const sx = (t: string, u: string) => { const d = sp('gumroad:jalistudio', u) as { x: Record<string, unknown> }; d.x.trangThai = t; d.x.ten = t; return d as never; };
const dc = nhomStore(jali!, [sx('san_sang', 'https://x/1'), sx('dang_ban', 'https://x/2'), sx('du_kien', 'https://x/3')]);
assert.deepEqual(dc[0]!.muc.map((m) => m.ten), ['dang_ban'], '🛒 chỉ món đang bán');
assert.deepEqual(dc[1]!.muc.map((m) => m.ten), ['du_kien', 'san_sang'], '🏭 theo thứ tự chặng');
assert.equal(dc[1]!.mo_ta, '1 dự kiến · 1 sẵn sàng');
assert.match(rong[0]!.muc[0]!.ten, /Chưa có/, 'rỗng thì nói rõ chưa có');
const trang = [{ url: 'https://jalistudio.gumroad.com/l/jali-star-ring?x=1', ten: 'Trùng' }, { url: 'https://jalistudio.gumroad.com/l/moi', ten: 'Mới', gia: 9 }];
const g = nhomStore(jali!, ds, trang)[0]!.muc;
assert.deepEqual(g.map((m) => m.ten), ['R', 'R', 'Mới'], 'trang công khai chỉ lấp món sổ bán chưa có');
assert.equal(g[2]!.so!['Giá'], '$9');
// sổ là nguồn duy nhất: shop có sản phẩm mà không store nào nhận → kêu
const ds2 = [...ds, sp('kdp:htuan82', 'https://amazon.com/dp/1'), sp('ms-store:htuan82', 'https://apps.microsoft.com/x')];
const nhieu = { shop: ['kdp:htuan82', 'etsy:x'], url: 'https://kdp.amazon.com' };
assert.deepEqual(spCuaStore(nhieu, ds2).length, 1, 'shop dạng mảng');
assert.deepEqual(shopChuaVaoSo([jali!, nhieu], ds2).map((c) => c.khoa), ['gumroad:makalyn', 'ms-store:htuan82'], 'chỉ báo shop chưa store nào nhận');
const khoaSo = new Set(STORES.flatMap((s) => [s.shop].flat()));
assert.equal(khoaSo.size, STORES.flatMap((s) => [s.shop].flat()).length, 'một khoá shop chỉ thuộc một store');
console.log('so-store: đạt', STORES.length, 'store');

// Quy trình: mỗi store có đủ hai mục Sản xuất + Đăng bán, chữ không rỗng
for (const st of STORES) {
  const q = st.nhom.find((n) => n.ma === 'quy-trinh');
  assert.ok(q, `${st.ma} thiếu nhóm quy trình`);
  for (const m of ['Sản xuất', 'Đăng bán']) assert.ok(q!.muc.some((x) => x.ten === m && (x.chu ?? '').length > 10), `${st.ma}: quy trình thiếu mục ${m}`);
}

// Nhật ký SX (anh 05/12/2026): khuôn 9 bước, mỗi mẫu ghi bước nào xong
assert.equal(QUY_TRINH.length, 9, 'khuôn 9 bước');
for (const st of STORES) for (const m of mauSx(st.ma) ?? []) {
  for (const k of Object.keys(m.buoc)) assert.ok(QUY_TRINH.some((b) => b.ma === k), `${m.ma}: bước lạ ${k}`);
  if (m.anh) assert.ok(existsSync(pub + m.anh), `thiếu ảnh mẫu ${m.anh}`);
}
const [nk] = nhomSx('x', QUY_TRINH, [{ ma: 'a', ten: 'A', buoc: { 'phan-tich': { ngay: '01/12', ghi: 'g' } } }]);
assert.match(nk!.muc[0]!.ten, /^Khuôn 9 bước$/);
assert.deepEqual([nk!.muc[1]!.so!['Bước'], nk!.muc[1]!.so!['Bước kế']], ['1/9', 'Brief']);
assert.match(nk!.muc[1]!.chu!, /✅ 1\. Phân tích \(01\/12\): g\n⏳ 2\. Brief/);
assert.deepEqual(nhomSx('khong-co-so'), [], 'store không có sổ SX thì không hiện khối');
assert.deepEqual(nhomStore(jali!, []).map((n) => n.ma).slice(0, 5), ['san-pham', 'day-chuyen', 'concept', 'social', 'nhat-ky-sx']);
const cs = { cap_nhat: '2026-12-05T10:00:00Z', so_mau: 2, da_dang: 1, tb_gio_lich_mo_toi_dang: 7.5, tb_gio_lich_moi_buoc: { dung: 1.2 },
  tong_chi_vnd: 4000, tb_chi_vnd_moi_mau: 2000, tong_loi: 3, tb_loi_moi_mau: 1.5, loi_theo_buoc: { kiem: 2, dang: 1 }, chua_do: ['cu'] };
const mc = mucChiSo(cs);
assert.equal(mc.phu, 'TB 7.5 giờ / mẫu · chi TB 2.000₫ / mẫu · 3 lỗi');
assert.match(mc.chu!, /theo bước: Kiểm 2 · Đăng 1/);
assert.match(mc.chu!, /Chưa đo .*: cu/);
const [nk2] = nhomSx('x', QUY_TRINH, [{ ma: 'a', ten: 'A', buoc: {}, loi: [{ luc: 'x', buoc: 'kiem', nguon: 'máy kiểm', ly_do: 'vách 0,6' }] }], cs);
assert.equal(nk2!.muc[1]!.ten, '📊 Chỉ số SX', 'chỉ số ngay sau khuôn');
assert.equal(nk2!.muc[2]!.so!['Lỗi'], 1);
assert.match(nk2!.muc[2]!.chu!, /✗ kiem \(máy kiểm\): vách 0,6/);
console.log('nhật ký SX: đạt');

// 💡 Concept → máy tự làm: lỗi / đang làm lên đầu, xong + bỏ xuống cuối; câu lỗi đi theo mục để thẻ hiện được
{
  const c = (id: number, trang_thai: import('./so-store').TrangThaiConcept, ket_qua: string | null = null) =>
    ({ id, store_ma: 's', ten: `c${id}`, anh: 'a', nguon: 'nano' as const, nguon_url: null, ma: null, prompt: null, ghi: null, trang_thai, ngay: '06/12/2026', ket_qua, doi_luc: null });
  const n = nhomConcept([c(1, 'xong', 'cgtrader ok'), c(2, 'moi'), c(3, 'loi', 'quá 600s'), c(4, 'bo'), c(5, 'dang_lam'), c(6, 'chon')]);
  assert.deepEqual(n.muc.map((m) => m.concept!.id), [5, 3, 6, 2, 1, 4], 'thứ tự trạng thái concept');
  assert.equal(n.muc[1]!.concept!.ket_qua, 'quá 600s', 'câu lỗi đi theo concept');
  assert.ok(!n.muc[1]!.phu!.includes('quá 600s'), 'câu lỗi không lặp ở dòng phụ');
}

// góp ý #2083: MỌI khối của mọi store đều có cột số; Nơi đăng tách trạng thái / ngày / giá / tài khoản
{
  for (const st of STORES) for (const n of nhomStore(st, [], [], [])) assert.ok(n.muc.some((m) => m.so && Object.keys(m.so).length), 'khối ' + st.ma + '/' + n.ma + ' có cột số');
  const nd = nhomStore(jali!, [], [], []).find((n) => n.ma === 'noi-dang')!;
  const cg = nd.muc.find((m) => m.ten === 'CGTrader')!;
  console.log(JSON.stringify(cg.so), cg.phu);
  assert.equal(cg.so!['Ngày'], '05/12'); assert.equal(cg.so!['Giá'], '$19'); assert.equal(cg.so!['Trạng thái'], 'đã đăng');
  console.log('mọi khối có cột: đạt');
}
