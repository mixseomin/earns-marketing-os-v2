// KHO ĐẠO CỤ GIẤY CẮT (kênh Mabel & Tup): tờ nền xanh do scripts/to-hinh-cat.mts sinh → tach.mjs tách → chép thành do-vat/<ten>.png + kho.json.
// Tập phim gọi đạo cụ bằng TÊN (khuon-tap.mjs › veDoVat), máy viết tập chỉ cần ghi dữ liệu. cam = điểm cầm (tỉ lệ theo ảnh), cao = chiều cao mặc định (px khung 1280×720).
//   node do-vat/dung-kho.mjs   → chép mảnh + ghi kho.json + bảng xem do-vat/bang.png
import { copyFileSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createCanvas, loadImage } from '@napi-rs/canvas';
const G = dirname(fileURLToPath(import.meta.url));
const TO = {
  dovat1: { url: 'https://img.on.tc/xuong-video/giay-cat/8863-dovat1-a8006728.png', manh: ['ban_chai_hong', 'ban_chai_xanh', 'ban_chai_la', 'luoc', 'kem', 'khan', 'bat_ngu_coc', 'thia', 'coc_danh_rang', 'coc_sua', 'tao', 'kem_danh_rang'] },
  dovat2: { url: 'https://img.on.tc/xuong-video/giay-cat/8863-dovat2-bd69b555.png', manh: ['hop_do_choi', 'giay_trai', 'giay_phai', 'quan', 'bong', 'vit_cao_su', 'gau_bong', 'dau_goi', 'khoi_xep', 'ca_voi_bong', 'bot_xa_phong', 'ao', 'sach'] },
  dovat3: { url: 'https://img.on.tc/xuong-video/giay-cat/8863-dovat3-e18e0946.png', manh: ['goi', 'den_pin', 'ung_mua', 'chan', 'binh_tuoi', 'noi', 'chau_hoa', 'muoi_canh', 'o_to', 'ca_rot', 'o', 'hop_but_sap'] },
};
// điểm cầm khác giữa đáy: đồ cầm cán (tay ở 80% chiều cao)
const CAN = new Set(['ban_chai_hong', 'ban_chai_xanh', 'ban_chai_la', 'luoc', 'thia', 'muoi_canh', 'o', 'den_pin', 'kem']);
const CAO = { ban_chai_hong: 150, ban_chai_xanh: 150, ban_chai_la: 150, luoc: 120, thia: 90, kem: 110, muoi_canh: 130, o: 260, hop_do_choi: 220, chan: 160, goi: 140 };
const kho = {};
for (const [to, { url, manh }] of Object.entries(TO)) {
  const m = JSON.parse(readFileSync(join(G, 'to', `t${to.slice(-1)}`, 'manh.json'), 'utf8')).manh;
  if (m.length !== manh.length) throw new Error(`${to}: tách ra ${m.length} mảnh, sổ khai ${manh.length} — xem lại tờ`);
  manh.forEach((ten, i) => {
    // do-vat/sua/<ten>.png = bản đã vá tay (vd táo: xoá dấu ✦ của mô hình) — dựng lại kho không đè mất
    copyFileSync(existsSync(join(G, 'sua', `${ten}.png`)) ? join(G, 'sua', `${ten}.png`) : join(G, 'to', `t${to.slice(-1)}`, m[i].ten), join(G, `${ten}.png`));
    kho[ten] = { tep: `${ten}.png`, to, url, w: m[i].w, h: m[i].h, cam: CAN.has(ten) ? [0.5, 0.8] : [0.5, 1], cao: CAO[ten] ?? 120, duyet: null };
  });
}
const cu = existsSync(join(G, 'kho.json')) ? JSON.parse(readFileSync(join(G, 'kho.json'), 'utf8')) : {};
if (cu._duyet_tg) kho._duyet_tg = cu._duyet_tg;
for (const k in kho) if (cu[k]?.duyet) kho[k].duyet = cu[k].duyet;   // giữ dấu duyệt cũ
writeFileSync(join(G, 'kho.json'), JSON.stringify(kho, null, 1));
// bảng xem: lưới 8 cột, tên dưới mỗi ô
const ds = Object.keys(kho).filter((k) => !k.startsWith('_')), C = 8, O = 200, c = createCanvas(C * O, Math.ceil(ds.length / C) * (O + 30)), x = c.getContext('2d');
x.fillStyle = '#f6efe2'; x.fillRect(0, 0, c.width, c.height); x.font = '18px sans-serif'; x.textAlign = 'center'; x.fillStyle = '#333';
for (const [i, ten] of ds.entries()) {
  const a = await loadImage(join(G, kho[ten].tep)), s = Math.min((O - 20) / a.width, (O - 20) / a.height);
  const ox = (i % C) * O, oy = Math.floor(i / C) * (O + 30);
  x.drawImage(a, ox + (O - a.width * s) / 2, oy + (O - a.height * s) / 2, a.width * s, a.height * s);
  x.fillText(`${i + 1}. ${ten}`, ox + O / 2, oy + O + 20);
}
writeFileSync(join(G, 'bang.png'), c.toBuffer('image/png'));
console.log(`${ds.length} đạo cụ → do-vat/kho.json + do-vat/bang.png`);
