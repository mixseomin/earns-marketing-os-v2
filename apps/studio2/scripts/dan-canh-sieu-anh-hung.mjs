// tra-repo-ok: dàn cảnh dữ liệu cho một tập cụ thể, dùng lại dien.js + kieu-may.js của Studio 2
// DÀN CẢNH tập 8766 "Cô Bé Bán Diêm - Siêu anh hùng" (anh 03/12/2026 "dàn cảnh từng shot"): người diễn MỘT lần mỗi cảnh (dien.js), máy theo kiểu máy có tên (kieu-may.js).
// In ra đoạn JS gửi /api/xv/ghi (luuDienS2 cho từng cảnh + luuMbS2 phần máy từng shot). Chạy: node apps/studio2/scripts/dan-canh-sieu-anh-hung.mjs > /tmp/x.js
const P = new URL('../public/', import.meta.url).pathname;
const DI = await import(P + 'dien.js'), K = await import(P + 'kieu-may.js'), M = await import(P + 'mb-chung.js');
const TAP = 8766, CB = 'Cô Bé Bán Diêm', BA = 'Bà';
const tay = (cha, k = 'tay_p') => [{ cha, diem: [{ k }], tu: 0, den: 1 }];
// shot: id, tg, cảnh, người / đồ (khuôn vi_tri của shot), kiểu máy + nhân vật chính
// DÀN THEO PHÉP THỬ XEM KHÔNG TIẾNG (mute test — anh 03/12/2026 "chỉ diễn không cần lời mà vẫn phải hiểu, cảm được"): mỗi shot một nhịp chuyện bằng HÌNH —
// ai bỏ rơi ai (người qua đường ngó lơ), vì sao (lũ trẻ co ro), sức mạnh làm gì (quả cầu lửa tới lũ trẻ → chúng bật dậy), cái giá (rạng sáng em bất động, đứa trẻ quỳ bên).
const T1 = 'Đứa trẻ 1', T2 = 'Đứa trẻ 2', Q1 = 'Người qua đường 1', Q2 = 'Người qua đường 2', LUA = 'Ngọn lửa diêm', CAU = 'Quả cầu lửa';
const tre = (dang = 'co_ro_lanh', den = dang, x = {}) => [{ ten: T1, tam: [270, 860, 0], huong: 200, dang, dang_den: den, ...x }, { ten: T2, tam: [340, 880, 0], huong: 190, dang, dang_den: den, ...x }];
const an = (cha, tu, den) => ({ cha, diem: [{ k: 'nguc' }], tu, den, tt: 'trong' });
const may = (dat, nhin, dat_den, nhin_den, ong_kinh = 35) => ({ ong_kinh, dat, nhin, dat_den: dat_den ?? null, nhin_den: nhin_den ?? null, khoa: null, noi: null, nham: null, nham_tu: null, chuyen_may: null });
const S = [
  // 1 · bị ngó lơ: em chìa diêm mời, người lớn đi lướt qua không nhìn, em rũ vai. Lũ trẻ co ro phía xa (gieo trước)
  { id: 21767, tg: 4, pd: 'Que cuối trong đêm', chinh: CB, may: may([-20, 300, 190], [-40, 760, 95], [-40, 380, 150], [-80, 760, 90], 24), vt: [{ ten: CB, tam: [-200, 760, 0], huong: 340, dang: 'chia_tay', dang_den: 'u_ru', dang_tu: 0.55, dang_xong: 0.85, nhin_ai: Q1 },
      { ten: 'Hộp diêm đỏ', tam: [-180, 740, 0], huong: 0, doan: tay(CB) },
      { ten: Q1, tam: [-700, 600, 0], huong: 90, den: [500, 560, 0], dang: 'buoc_di', dang_den: 'buoc_di' }, { ten: Q2, tam: [650, 650, 0], huong: 270, den: [-550, 640, 0], dang: 'buoc_di', dang_den: 'buoc_di' }, ...tre()] },
  // 2 · em ngồi xuống góc tường, ngoái nhìn lũ trẻ co ro bên kia hẻm (máy sau vai em, thấy lũ trẻ)
  { id: 21768, tg: 4, pd: 'Que cuối trong đêm', chinh: CB, may: may([-340, 700, 110], [100, 880, 60], [-330, 755, 90], [130, 880, 55], 24), vt: [{ ten: CB, tam: [-200, 760, 0], huong: 0, den: [-200, 850, 0], dang: 'u_ru', dang_den: 'ngoi_bo_goi', dang_tu: 0.1, dang_xong: 0.45, nhin_ai_den: T1 },
      { ten: 'Hộp diêm đỏ', tam: [-180, 820, 0], huong: 0, doan: tay(CB) }, { ten: 'Que diêm', tam: [-220, 820, 0], huong: 0, doan: tay(CB, 'tay_t') }, ...tre()] },
  // 3 · quẹt que cuối: ngọn lửa sáng trong tay, lũ trẻ ngẩng lên nhìn ánh lửa
  { id: 21769, tg: 4, pd: 'Que cuối trong đêm', chinh: CB, may: may([-170, 640, 80], [-200, 850, 62], [-185, 740, 70], [-205, 850, 62], 35), vt: [{ ten: CB, tam: [-200, 850, 0], huong: 0, dang: 'ngoi_bo_goi', dang_den: 'ngoi_ho_tay', dang_tu: 0.15, dang_xong: 0.4, nhin_ai: T1 },
      { ten: 'Que diêm', tam: [-220, 820, 0], huong: 0, doan: tay(CB, 'tay_t') }, { ten: LUA, tam: [-220, 820, 0], huong: 0, doan: [{ ...an(CB, 0, 0.3), diem: [{ k: 'tay_t' }] }, { cha: CB, diem: [{ k: 'tay_t' }], tu: 0.3, den: 1 }] },
      ...tre('co_ro_lanh', 'ngang_len', { dang_tu: 0.45, dang_xong: 0.7, nhin_ai_den: CB })] },
  // 4 · lửa thức tỉnh: em đứng dậy rồi vút lên khỏi góc tường (máy sát đất ngước lên), lũ trẻ ngước theo
  { id: 21770, tg: 4, pd: 'Hơi ấm trao đi', chinh: CB, may: may([-110, 620, 25], [-200, 840, 110], [-60, 470, 40], [-30, 620, 360], 24), vt: [{ ten: CB, tam: [-200, 850, 0], huong: 0, noi: 'dung', bay: true, den: [0, 600, 380], nhip: [{ u: 0.3, p: [-200, 850, 0] }, { u: 0.55, p: [-160, 800, 140] }], dang: 'ngoi_ho_tay', dang_den: 'bay_len', dang_tu: 0.05, dang_xong: 0.3 },
      { ten: LUA, tam: [0, 0, 0], huong: 0, doan: tay(CB) }, ...tre('ngang_len', 'ngang_len', { nhin_ai: CB })] },
  // 5 · em lượn trên hẻm, phóng quả cầu lửa xuống lũ trẻ — chúng bật dậy dang tay vui mừng (nhân quả trong CÙNG một khung)
  { id: 21771, tg: 4, pd: 'Hơi ấm trao đi', chinh: CB, may: may([110, 400, 150], [210, 780, 170], null, null, 24), vt: [{ ten: CB, tam: [0, 600, 380], huong: 0, bay: true, den: [120, 640, 260], dang: 'bay_ngang', dang_den: 'phong_lua', dang_tu: 0.25, dang_xong: 0.45, nhin_ai: T1 },
      { ten: CAU, tam: [130, 640, 260], huong: 0, noi: 'dung', nhip: [{ u: 0.45, p: [130, 640, 260] }], den: [300, 860, 50], doan: [{ ...an(CB, 0, 0.45) }] },
      ...tre('ngang_len', 'vui_mung', { dang_tu: 0.75, dang_xong: 0.95, nhin_ai: CB })] },
  // 6 · em đáp đất trước lũ trẻ; trong ánh lửa tàn, Bà hiện ra
  { id: 21772, tg: 4, pd: 'Hơi ấm trao đi', chinh: CB, may: may([-260, 470, 55], [100, 470, 95], null, null, 24), vt: [{ ten: CB, tam: [120, 640, 260], huong: 0, bay: true, den: [100, 560, 0], dang: 'phong_lua', dang_den: 'dap_dat', dang_tu: 0.1, dang_xong: 0.35 },
      { ten: BA, tam: [100, 380, 0], huong: 180, dang: 'vui_mung', dang_den: 'vui_mung', doan: [an(CB, 0, 0.55)] }, { ten: 'Que diêm cháy dở', tam: [0, 0, 0], huong: 0, doan: tay(CB) }, ...tre('vui_mung', 'vui_mung', { nhin_ai: CB })] },
  // 7 · Bà dang tay đón
  { id: 21773, tg: 4, pd: 'Về với Bà', chinh: BA, may: may([110, 600, 140], [100, 380, 138], [105, 520, 142], [100, 380, 140], 50), vt: [{ ten: BA, tam: [100, 380, 0], huong: 180, dang: 'vui_mung', dang_den: 'vui_mung' }] },
  // 8 · em chạy tới, hai bà cháu ôm nhau
  { id: 21774, tg: 4, pd: 'Về với Bà', chinh: BA, may: may([-250, 470, 115], [100, 470, 100], null, null, 35), vt: [{ ten: BA, tam: [100, 380, 0], huong: 180, dang: 'vui_mung', dang_den: 'om_nhau', dang_tu: 0.4, dang_xong: 0.7 },
      { ten: CB, tam: [100, 560, 0], huong: 0, den: [100, 425, 0], dang: 'buoc_di', dang_den: 'om_nhau', dang_tu: 0.45, dang_xong: 0.7, nhin_ai: BA }] },
  // 9 · rạng sáng — sự thật: em ngồi bất động ở góc tường cũ, hộp diêm mở, que cháy dở
  { id: 21775, tg: 6, pd: 'Hơi ấm còn lại', km: 'tu_tren_xuong', chinh: CB, vt: [{ ten: CB, tam: [-200, 850, 0], huong: 0, dang: 'ngoi_bo_goi', dang_den: 'ngoi_bo_goi' }, { ten: 'Hộp diêm đỏ', tam: [-140, 790, 0], huong: 30 }, { ten: 'Que diêm cháy dở', tam: [-110, 800, 0], huong: 0 }] },
  // 10 · đứa trẻ được sưởi ấm đi tới, quỳ xuống bên em; đứa nhỏ đứng nhìn — hơi ấm còn lại
  { id: 21776, tg: 6, pd: 'Hơi ấm còn lại', chinh: CB, may: may([120, 560, 140], [-40, 850, 55], [140, 470, 170], [-20, 850, 55], 24), vt: [{ ten: CB, tam: [-200, 850, 0], huong: 0, dang: 'ngoi_bo_goi', dang_den: 'ngoi_bo_goi' },
      { ten: 'Que diêm cháy dở', tam: [-110, 800, 0], huong: 0 }, { ten: 'Hộp diêm đỏ', tam: [-140, 790, 0], huong: 30 },
      { ten: T1, tam: [270, 860, 0], huong: 260, den: [-110, 830, 0], dang: 'buoc_di', dang_den: 'quy_mot_goi', dang_tu: 0.6, dang_xong: 0.8, nhin_ai: CB }, { ten: T2, tam: [340, 880, 0], huong: 260, dang: 'dung', dang_den: 'cui_dau', dang_tu: 0.6, dang_xong: 0.9, nhin_ai: CB }] },
];
const out = [], CAO = { [CB]: 128, [BA]: 158 };
for (const pd of [...new Set(S.map((s) => s.pd))]) {
  const ds = S.filter((s) => s.pd === pd), T = ds.reduce((a, s) => a + s.tg, 0); let t = 0;
  const shots = ds.map((s) => { const a = t / T; t += s.tg; return { ...s, a: Math.round(a * 1e4) / 1e4, b: Math.round((t / T) * 1e4) / 1e4 }; });
  const r = DI.tuShots(shots.map((s) => ({ a: s.a, b: s.b, vi_tri: s.vt }))), dien = { vi_tri: r.vi_tri };
  if (r.lech.length) console.error('lệch', pd, JSON.stringify(r.lech));
  const views = Object.fromEntries(shots.map((s) => [s.id, DI.xemShot(dien, s.a, s.b, s.vt.map((v) => v.ten))]));
  out.push({ ham: 'luuDienS2', args: [TAP, `pd:${pd}`, dien, views] });
  for (const s of shots) { const v = views[s.id].find((x) => x.ten === s.chinh), f = (u) => { const h = (M.huongTai(v, u) * Math.PI) / 180; return [Math.sin(h), -Math.cos(h)]; };
    const ctx = { ten: s.chinh, p: (u) => M.choTai(v, u).slice(0, 2), z: (u) => M.choTai(v, u)[2] ?? 0, canh: [0, 1000], mat: Math.round((CAO[s.chinh] || 130) * 0.92), f };
    const p = s.may || K.kieuTheoKey(s.km).dung(ctx); if (!('nham_tu' in p)) p.nham_tu = null; p.chuyen_may = null;
    out.push({ ham: 'luuMbS2', args: [s.id, p], ten: `${s.id} ${s.km || 'máy riêng'}` }); }
}
console.log(`window.__dc = []; (async () => { for (const x of ${JSON.stringify(out)}) { const r = await fetch('/api/xv/ghi', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ham: x.ham, args: x.args }) }); window.__dc.push((x.ten || x.args[1]) + ' → ' + (await r.text()).slice(0, 120)); } window.__dc.push('XONG'); })(); 1`);
