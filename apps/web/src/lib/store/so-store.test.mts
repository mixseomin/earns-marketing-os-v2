import assert from 'node:assert';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { KHUON_NHOM, STORES, lechChuan, nhomStore, shopChuaVaoSo, spCuaStore } from './so-store';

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
const thieuLogo = STORES.filter((s) => lechChuan(s).thieu.length).map((s) => s.ma).sort();
assert.deepEqual(thieuLogo, ['codecrate', 'front-porch-puzzles', 'win-tips'], 'chỉ 3 thương hiệu chưa có logo thật');
const hong = { ...STORES[1]!, nhom: [...STORES[1]!.nhom].reverse(), khau_hieu: '' };
assert.ok(lechChuan(hong).sai.length >= 2, 'lechChuan bắt sai thứ tự + thiếu khẩu hiệu');
assert.ok(KHUON_NHOM.slice(0, 3).every((k) => k.buoc === true), 'triết lý / mô tả / nơi đăng bắt buộc mọi store');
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
assert.deepEqual(rong.slice(0, 2).map((n) => n.ma), ['san-pham', 'social'], 'nhóm sản phẩm + social luôn có');
assert.match(rong[0]!.muc[0]!.ten, /Chưa có/, 'rỗng thì nói rõ chưa có');
const trang = [{ url: 'https://jalistudio.gumroad.com/l/jali-star-ring?x=1', ten: 'Trùng' }, { url: 'https://jalistudio.gumroad.com/l/moi', ten: 'Mới', gia: 9 }];
const g = nhomStore(jali!, ds, trang)[0]!.muc;
assert.deepEqual(g.map((m) => m.ten), ['R', 'R', 'Mới'], 'trang công khai chỉ lấp món sổ bán chưa có');
assert.match(g[2]!.phu!, /\$9/);
// sổ là nguồn duy nhất: shop có sản phẩm mà không store nào nhận → kêu
const ds2 = [...ds, sp('kdp:htuan82', 'https://amazon.com/dp/1'), sp('ms-store:htuan82', 'https://apps.microsoft.com/x')];
const nhieu = { shop: ['kdp:htuan82', 'etsy:x'], url: 'https://kdp.amazon.com' };
assert.deepEqual(spCuaStore(nhieu, ds2).length, 1, 'shop dạng mảng');
assert.deepEqual(shopChuaVaoSo([jali!, nhieu], ds2).map((c) => c.khoa), ['gumroad:makalyn', 'ms-store:htuan82'], 'chỉ báo shop chưa store nào nhận');
const khoaSo = new Set(STORES.flatMap((s) => [s.shop].flat()));
assert.equal(khoaSo.size, STORES.flatMap((s) => [s.shop].flat()).length, 'một khoá shop chỉ thuộc một store');
console.log('so-store: đạt', STORES.length, 'store');
