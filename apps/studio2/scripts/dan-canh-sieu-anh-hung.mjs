// tra-repo-ok: dàn cảnh dữ liệu cho một tập cụ thể, dùng lại dien.js + kieu-may.js của Studio 2
// DÀN CẢNH tập 8766 "Cô Bé Bán Diêm - Siêu anh hùng" (anh 03/12/2026 "dàn cảnh từng shot"): người diễn MỘT lần mỗi cảnh (dien.js), máy theo kiểu máy có tên (kieu-may.js).
// In ra đoạn JS gửi /api/xv/ghi (luuDienS2 cho từng cảnh + luuMbS2 phần máy từng shot). Chạy: node apps/studio2/scripts/dan-canh-sieu-anh-hung.mjs > /tmp/x.js
const P = new URL('../public/', import.meta.url).pathname;
const DI = await import(P + 'dien.js'), K = await import(P + 'kieu-may.js'), M = await import(P + 'mb-chung.js');
const TAP = 8766, CB = 'Cô Bé Bán Diêm', BA = 'Bà';
const tay = (cha, k = 'tay_p') => [{ cha, diem: [{ k }], tu: 0, den: 1 }];
// shot: id, tg, cảnh, người / đồ (khuôn vi_tri của shot), kiểu máy + nhân vật chính
const S = [
  { id: 21767, tg: 4, pd: 'Que cuối trong đêm', km: 'cau_xuong', chinh: CB, vt: [{ ten: CB, tam: [-200, 850, 0], huong: 0, dang: 'ngoi_bo_goi', dang_den: 'ngoi_bo_goi' }] },
  { id: 21768, tg: 4, pd: 'Que cuối trong đêm', km: 'day_cham', chinh: CB, vt: [{ ten: CB, tam: [-200, 850, 0], huong: 0, dang: 'ngoi_bo_goi', dang_den: 'cui_dau', dang_tu: 0.3, dang_xong: 0.7 },
      { ten: 'Hộp diêm đỏ', tam: [-180, 820, 0], huong: 0, doan: tay(CB) }, { ten: 'Que diêm', tam: [-220, 820, 0], huong: 0, doan: tay(CB, 'tay_t') }] },
  { id: 21769, tg: 4, pd: 'Que cuối trong đêm', km: 'day_cham', chinh: CB, vt: [{ ten: CB, tam: [-200, 850, 0], huong: 0, dang: 'cui_dau', dang_den: 'ho_tay', dang_tu: 0.15, dang_xong: 0.45 },
      { ten: 'Hộp diêm đỏ', tam: [-180, 820, 0], huong: 0, doan: tay(CB) }, { ten: 'Que diêm', tam: [-220, 820, 0], huong: 0, doan: tay(CB, 'tay_t') }] },
  { id: 21770, tg: 4, pd: 'Hơi ấm trao đi', km: 'bam_bay', chinh: CB, vt: [{ ten: CB, tam: [-200, 850, 0], huong: 0, noi: 'dung', bay: true, den: [250, 500, 420], nhip: [{ u: 0.3, p: [-200, 850, 0] }, { u: 0.55, p: [-120, 760, 160] }], dang: 'ngoi_bo_goi', dang_den: 'bay_len', dang_tu: 0.05, dang_xong: 0.3 }] },
  { id: 21771, tg: 4, pd: 'Hơi ấm trao đi', km: 'bam_bay', chinh: CB, vt: [{ ten: CB, tam: [250, 500, 420], huong: 0, bay: true, den: [-250, 650, 360], nhip: [{ u: 0.5, p: [0, 300, 430] }], dang: 'bay_ngang', dang_den: 'phong_lua', dang_tu: 0.45, dang_xong: 0.7 },
      { ten: 'Que diêm', tam: [0, 0, 0], huong: 0, doan: tay(CB) }] },
  { id: 21772, tg: 4, pd: 'Hơi ấm trao đi', km: 'nguoc_hung', chinh: CB, vt: [{ ten: CB, tam: [-250, 650, 360], huong: 0, bay: true, den: [-250, 450, 0], nhip: [{ u: 0.35, p: [-250, 500, 60], noi: 'dung' }], dang: 'phong_lua', dang_den: 'dap_dat', dang_tu: 0.15, dang_xong: 0.35 },
      { ten: BA, tam: [-250, 280, 0], huong: 180, dang: 'vui_mung', dang_den: 'vui_mung' }, { ten: 'Que diêm cháy dở', tam: [0, 0, 0], huong: 0, doan: tay(CB) }] },
  { id: 21773, tg: 4, pd: 'Về với Bà', km: 'day_cham', chinh: BA, vt: [{ ten: BA, tam: [-250, 280, 0], huong: 180, dang: 'vui_mung', dang_den: 'vui_mung' }] },
  { id: 21774, tg: 4, pd: 'Về với Bà', km: 'tinh', chinh: BA, vt: [{ ten: BA, tam: [-250, 280, 0], huong: 180, dang: 'vui_mung', dang_den: 'om_nhau', dang_tu: 0.4, dang_xong: 0.7 },
      { ten: CB, tam: [-250, 450, 0], huong: 0, den: [-250, 325, 0], dang: 'gio_hai_tay', dang_den: 'om_nhau', dang_tu: 0.4, dang_xong: 0.7, nhin_ai: BA }] },
  { id: 21775, tg: 6, pd: 'Hơi ấm còn lại', km: 'tu_tren_xuong', chinh: CB, vt: [{ ten: CB, tam: [-200, 850, 0], huong: 0, dang: 'ngoi_bo_goi', dang_den: 'ngoi_bo_goi' }, { ten: 'Hộp diêm đỏ', tam: [-150, 800, 0], huong: 30 }] },
  { id: 21776, tg: 6, pd: 'Hơi ấm còn lại', km: 'lui_ra', chinh: CB, vt: [{ ten: CB, tam: [-200, 850, 0], huong: 0, dang: 'ngoi_bo_goi', dang_den: 'ngoi_bo_goi' },
      { ten: 'Que diêm cháy dở', tam: [-120, 790, 0], huong: 0 }, { ten: 'Hộp diêm đỏ', tam: [-150, 800, 0], huong: 30 }] },
];
const out = [], CAO = { [CB]: 130, [BA]: 160 };
for (const pd of [...new Set(S.map((s) => s.pd))]) {
  const ds = S.filter((s) => s.pd === pd), T = ds.reduce((a, s) => a + s.tg, 0); let t = 0;
  const shots = ds.map((s) => { const a = t / T; t += s.tg; return { ...s, a: Math.round(a * 1e4) / 1e4, b: Math.round((t / T) * 1e4) / 1e4 }; });
  const r = DI.tuShots(shots.map((s) => ({ a: s.a, b: s.b, vi_tri: s.vt }))), dien = { vi_tri: r.vi_tri };
  if (r.lech.length) console.error('lệch', pd, JSON.stringify(r.lech));
  const views = Object.fromEntries(shots.map((s) => [s.id, DI.xemShot(dien, s.a, s.b, s.vt.map((v) => v.ten))]));
  out.push({ ham: 'luuDienS2', args: [TAP, `pd:${pd}`, dien, views] });
  for (const s of shots) { const v = views[s.id].find((x) => x.ten === s.chinh), f = (u) => { const h = (M.huongTai(v, u) * Math.PI) / 180; return [Math.sin(h), -Math.cos(h)]; };
    const ctx = { ten: s.chinh, p: (u) => M.choTai(v, u).slice(0, 2), z: (u) => M.choTai(v, u)[2] ?? 0, canh: [0, 1000], mat: Math.round((CAO[s.chinh] || 130) * 0.92), f };
    const p = K.kieuTheoKey(s.km).dung(ctx); if (!('nham_tu' in p)) p.nham_tu = null; p.chuyen_may = null;
    out.push({ ham: 'luuMbS2', args: [s.id, p], ten: `${s.id} ${s.km}` }); }
}
console.log(`window.__dc = []; (async () => { for (const x of ${JSON.stringify(out)}) { const r = await fetch('/api/xv/ghi', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ham: x.ham, args: x.args }) }); window.__dc.push((x.ten || x.args[1]) + ' → ' + (await r.text()).slice(0, 120)); } window.__dc.push('XONG'); })(); 1`);
