import assert from 'node:assert';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { STORES, nhomStore, spCuaStore } from './so-store';

const jali = STORES.find((s) => s.ma === 'jali-studio');
assert.ok(jali, 'có store jali-studio');
assert.ok(!STORES.some((s) => s.ma.startsWith('_')), 'bỏ khoá ghi chú');
const pub = fileURLToPath(new URL('../../../public', import.meta.url));
for (const s of STORES) {
  assert.ok(existsSync(pub + s.logo), `thiếu logo ${s.logo}`);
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
assert.equal(nhomStore(jali!, [])[0]!.ma, 'triet-ly', 'không sản phẩm thì không có nhóm sống');
console.log('so-store: đạt', STORES.length, 'store');
