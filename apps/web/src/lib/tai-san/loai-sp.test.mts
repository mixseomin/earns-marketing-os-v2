import assert from 'node:assert';
import { gomSanPham, loaiSp } from './loai-sp';

assert.equal(loaiSp('kdp', 'htuan82', 'paperback', 'Sudoku Book'), 'sach');
assert.equal(loaiSp('etsy', 'FrontPorchZ', 'pdf', 'Printable Word Search'), 'sach');
assert.equal(loaiSp('gumroad', 'frontporchpuzzles', null, 'Puzzle Pack'), 'sach');
assert.equal(loaiSp('gumroad', 'codecrate', 'digital-product', 'Prompt Toolkit'), 'tai_lieu_so');
assert.equal(loaiSp('gumroad', 'codecrate', null, 'ImageCrate — AI Image SEO Optimizer for WordPress'), 'plugin');
assert.equal(loaiSp('wordpress.org', '', 'wordpress-plugin', 'MilitaryCalc BAH Map (WP plugin)'), 'plugin');
assert.equal(loaiSp('app-store', 'htuan82', null, 'Giỗ Chạp'), 'app');
assert.equal(loaiSp('ms-store', '', null, 'Sidecue'), 'app');
assert.equal(loaiSp('udemy', '', null, 'AI Essentials on AWS'), 'course');
assert.equal(loaiSp('cgtrader', '', '3D print model', 'Jali Star Ring - Pierced Khatam Band - US 5-12 - Print Ready'), 'mo_hinh_3d');
assert.equal(loaiSp('mql5-market', '', null, 'Hedge Manager Pro'), 'phan_mem');
assert.equal(loaiSp('rapidapi', '', null, 'Website Traffic Analytics API'), 'api');
assert.equal(loaiSp('astrolas', '', null, 'Premium'), 'saas');
assert.equal(loaiSp('chaturbate', '', 'content', 'x'), null);
assert.equal(loaiSp('stripcash', '', null, 'x'), null);
assert.equal(loaiSp('la-hoac', '', null, 'x'), 'khac');

const sp = (ten: string, phu: string | null = null) => ({ khoa: ten, ten, anh: null, ma: null, phu, url: null, trangThai: 'dang_ban' as const, gia: null, views7d: null, don: null, tien: null, ky: '30n' as const, canhBao: null, ghiChu: null });
const shop = (khoa: string, loai: 'mos' | 'san', ds: ReturnType<typeof sp>[]) => ({ khoa, ten: khoa, loai, url: null, sp: ds, tien: null, ky: '30n' as const, loi: null, ghiChu: null });
const r = gomSanPham([shop('mos:mellowstep', 'mos', [sp('Áo')]), shop('udemy:', 'san', [sp('Khoá A'), sp('Khoá B')]), shop('stripcash:', 'san', [sp('Aff')])]);
assert.equal(r.dong.length, 2);
assert.equal(r.boQua, 2);
assert.equal(r.dong[0]!.loai, 'course');
assert.equal(r.dong[0]!.s.sp.length, 0);
console.log('loai-sp: ok');
