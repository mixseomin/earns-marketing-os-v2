// THƯ VIỆN KIỂU MÁY của Studio 2 — các kiểu đặt / chạy máy có tên trong ngành, mỗi kiểu: mô tả, khi dùng, các pha theo thời gian shot,
// ví dụ video (cùng nguồn vi-du-yt của thư viện điện ảnh studio.on.tc) và CÔNG THỨC dựng máy từ đường đi của nhân vật.
// Thuần JS, không DOM: studio2.js gọi để áp vào shot + vẽ demo; AI chat gọi theo key (thao tác "kieu").
// Kiểu mở cảnh đặt máy PHÍA TRƯỚC hướng đi (nhân vật đi về phía máy, thấy mặt); khung cảnh nằm sau nhân vật.
// Toạ độ: cm, x phải, y sâu, z lên — như mb-chung.js. Công thức nhận ctx = { p(u) → [x, y] chỗ nhân vật, canh: [x, y] giữa khung cảnh, mat: độ cao mặt cm }.

const r = Math.round;
const chuan = (x, y) => { const L = Math.hypot(x, y) || 1; return [x / L, y / L]; };
/** hướng đi của nhân vật (đầu → cuối); đứng yên thì lấy hướng từ khung cảnh về nhân vật */
function huongDi(ctx) { const a = ctx.p(0), b = ctx.p(1); if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 20) return chuan(b[0] - a[0], b[1] - a[1]); return chuan(a[0] - ctx.canh[0], a[1] - ctx.canh[1]); }
/** hướng MẶT nhân vật lúc kết shot (ctx.f(u) từ huongTai) — kiểu cần thấy mặt đặt máy phía trước mặt; không có hướng thì lấy hướng đi */
function huongMat(ctx) { return ctx.f ? chuan(...ctx.f(1)) : huongDi(ctx); }
/** chỗ cách điểm q: lui sau theo hướng d một đoạn sau, sang bên phải một đoạn ben, cao z */
const cach = (q, d, sau, ben, z) => [r(q[0] - d[0] * sau - d[1] * ben), r(q[1] - d[1] * sau + d[0] * ben), r(z)];
const ngam = (q, z) => [r(q[0]), r(q[1]), r(z)];

export const NHOM_KIEU = [
  { key: 'mo_dau', ten: 'Mở cảnh / giới thiệu' },
  { key: 'theo', ten: 'Đi theo nhân vật' },
  { key: 'cam_xuc', ten: 'Cảm xúc / nhấn' },
  { key: 'ket', ten: 'Kết cảnh' },
  { key: 'hanh_dong', ten: 'Hành động / siêu anh hùng' },
  { key: 'khac', ten: 'Kỹ thuật khác (theo thể loại)' },
];

export const KIEU_MAY = [
  { key: 'thiet_lap', nhom: 'mo_dau', ten: 'Toàn cảnh giới thiệu', nganh: 'Establishing shot (static)', yt: 'vai.thiet_lap',
    mo_ta: 'Một khung toàn cảnh cao, đứng yên — cho người xem biết ở đâu, lúc nào, không khí ra sao. Nhân vật nhỏ trong khung hoặc chưa ai chú ý tới.',
    khi_dung: 'Shot đầu tập / đầu bối cảnh mới; cắt sang shot gần ở shot sau.',
    pha: [[0, 1, 'Máy đứng yên trên cao nhìn cả khung cảnh']],
    dung(ctx) { const d = huongMat(ctx), q = ctx.p(0.5), g = [(q[0] + ctx.canh[0]) / 2, (q[1] + ctx.canh[1]) / 2];
      return { dat: cach(g, d, -650, -250, 480), nhin: ngam(g, 100), dat_den: null, nhin_den: null, khoa: null, noi: null, nham: null }; } },

  { key: 'cau_xuong', nhom: 'mo_dau', ten: 'Cẩu hạ vào cảnh', nganh: 'Crane down / descending establishing', yt: 'chuyen_dong.cau_xuong',
    mo_ta: 'Máy bắt đầu cao trên khung cảnh rồi hạ dần xuống ngang tầm người, điểm ngắm trượt từ khung cảnh về nhân vật. Mở cảnh trang trọng, cổ tích.',
    khi_dung: 'Mở đầu có không khí (tuyết rơi, phố đêm, lễ hội) rồi đưa người xem về nhân vật chính.',
    pha: [[0, 0.6, 'Máy hạ dần, vẫn nhìn khung cảnh'], [0.6, 1, 'Xuống ngang tầm người, ngắm vào nhân vật']],
    dung(ctx) { const d = huongMat(ctx), q = ctx.p(1);
      return { dat: cach(q, d, -520, -120, 520), nhin: ngam(ctx.canh, 120), khoa: [{ u: 0.6, dat: cach(q, d, -330, -90, 230) }], noi: null,
        dat_den: cach(q, d, -220, -60, ctx.mat + 20), nhin_den: ngam(q, ctx.mat), nham: null }; } },

  { key: 'lo_dien', nhom: 'mo_dau', ten: 'Lướt cảnh rồi bắt lấy nhân vật', nganh: 'Reveal → pick-up → follow', yt: 'chuyen_dong.theo',
    mo_ta: 'Máy trôi chậm qua khung cảnh, chưa để ý ai; nhân vật đi vào khung, máy "bắt" lấy (lia êm sang) rồi đi theo luôn. Giới thiệu nhân vật như một phần của thế giới.',
    khi_dung: 'Nhân vật đang đi trong bối cảnh đông / rộng; muốn nối liền giới thiệu bối cảnh với nhân vật trong một shot.',
    pha: [[0, 0.45, 'Máy trôi chậm, nhìn khung cảnh'], [0.45, 0.6, 'Bắt lấy nhân vật — điểm ngắm lia êm sang'], [0.6, 1, 'Bám và đi theo nhân vật, hạ dần tầm']],
    dung(ctx) { const d = huongMat(ctx), q0 = ctx.p(0.45), q1 = ctx.p(1);
      return { dat: cach(q0, d, -520, -260, 480), nhin: ngam(ctx.canh, 110), khoa: [{ u: 0.4, dat: cach(q0, d, -460, -220, 400), nhin: ngam([(ctx.canh[0] * 2 + q0[0]) / 3, (ctx.canh[1] * 2 + q0[1]) / 3], 110) }], noi: null,
        dat_den: cach(q1, d, -200, -110, ctx.mat + 40), nhin_den: ngam(q1, ctx.mat), nham: ctx.ten, nham_tu: 0.45 }; } },

  { key: 'day_vao_mo', nhom: 'mo_dau', ten: 'Toàn cảnh rồi đẩy vào', nganh: 'Establishing push-in', yt: 'chuyen_dong.day_vao',
    mo_ta: 'Giữ toàn cảnh một lúc cho người xem nhìn bối cảnh, rồi máy tiến thẳng chậm vào nhân vật tới cỡ trung cận.',
    khi_dung: 'Từ "thế giới" vào "một người trong thế giới đó"; nhịp chậm, cảm xúc.',
    pha: [[0, 0.35, 'Đứng yên toàn cảnh'], [0.35, 1, 'Đẩy chậm vào nhân vật, dừng ở cỡ trung (ngang ngực)']],
    dung(ctx) { const d = huongMat(ctx), q = ctx.p(1), dat = cach(ctx.p(0.35), d, -460, -140, 300);
      return { dat, nhin: ngam(ctx.canh, 110), khoa: [{ u: 0.35, dat, nhin: ngam(ctx.canh, 110) }], noi: 'dung',
        dat_den: cach(q, d, -280, -80, ctx.mat), nhin_den: ngam(q, ctx.mat), nham: null }; } },

  { key: 'theo_sau', nhom: 'theo', ten: 'Theo sau lưng', nganh: 'Follow shot (behind)', yt: 'chuyen_dong.theo',
    mo_ta: 'Máy đi sau lưng nhân vật, giữ khoảng cách đều; người xem bước cùng nhân vật vào nơi họ đi tới.',
    khi_dung: 'Nhân vật đi vào nơi mới, đi trong đám đông, hồi hộp không biết phía trước có gì.',
    pha: [[0, 1, 'Máy giữ khoảng ~2 m sau lưng, bám nhân vật']],
    dung(ctx) { const d = huongDi(ctx), a = ctx.p(0), b = ctx.p(1);
      return { dat: cach(a, d, 220, -30, ctx.mat + 30), nhin: ngam(a, ctx.mat), dat_den: cach(b, d, 220, -30, ctx.mat + 30), nhin_den: ngam(b, ctx.mat), khoa: null, noi: null, nham: ctx.ten, nham_tu: null }; } },

  { key: 'dan_truoc', nhom: 'theo', ten: 'Lùi trước mặt', nganh: 'Leading shot (backward tracking)', yt: 'chuyen_dong.theo',
    mo_ta: 'Máy đi lùi phía trước, nhìn thẳng mặt nhân vật đang bước tới — thấy rõ nét mặt khi đi.',
    khi_dung: 'Nhân vật vừa đi vừa nghĩ / nói, cảm xúc trên mặt là chính.',
    pha: [[0, 1, 'Máy lùi đều trước mặt, giữ cỡ trung']],
    dung(ctx) { const d = huongDi(ctx), a = ctx.p(0), b = ctx.p(1);
      return { dat: cach(a, d, -180, 20, ctx.mat + 5), nhin: ngam(a, ctx.mat), dat_den: cach(b, d, -180, 20, ctx.mat + 5), nhin_den: ngam(b, ctx.mat), khoa: null, noi: null, nham: ctx.ten, nham_tu: null }; } },

  { key: 'truot_canh', nhom: 'theo', ten: 'Trượt song song', nganh: 'Trucking / side tracking', yt: 'chuyen_dong.truot_ngang',
    mo_ta: 'Máy đi ngang song song với nhân vật, nhìn từ bên hông; cảnh nền trôi qua phía sau.',
    khi_dung: 'Đi dọc phố / hành lang, cho thấy quãng đường và bối cảnh trôi qua.',
    pha: [[0, 1, 'Máy chạy song song bên hông, cách ~2,5 m']],
    dung(ctx) { const d = huongDi(ctx), a = ctx.p(0), b = ctx.p(1);
      return { dat: cach(a, d, 0, -250, ctx.mat), nhin: ngam(a, ctx.mat), dat_den: cach(b, d, 0, -250, ctx.mat), nhin_den: ngam(b, ctx.mat), khoa: null, noi: null, nham: ctx.ten, nham_tu: null }; } },

  { key: 'vong_cung', nhom: 'cam_xuc', ten: 'Vòng cung quanh', nganh: 'Arc shot', yt: 'chuyen_dong.cung',
    mo_ta: 'Máy đi vòng cung quanh nhân vật, điểm ngắm luôn vào họ — khoảnh khắc nhận ra, quyết định, cảm xúc dâng.',
    khi_dung: 'Nhân vật đứng / đi chậm ở khoảnh khắc quan trọng.',
    pha: [[0, 1, 'Máy vòng ~90° quanh nhân vật']],
    dung(ctx) { const d = huongDi(ctx), q = ctx.p(0.5), R = 200, o = (g) => { const a = Math.atan2(d[1], d[0]) + Math.PI + (g * Math.PI) / 180; return [r(q[0] + Math.cos(a) * R), r(q[1] + Math.sin(a) * R), r(ctx.mat + 10)]; };
      return { dat: o(-120), nhin: ngam(ctx.p(0), ctx.mat), khoa: [{ u: 0.5, dat: o(-165) }], noi: null, dat_den: o(-210), nhin_den: ngam(ctx.p(1), ctx.mat), nham: ctx.ten, nham_tu: null }; } },

  { key: 'day_cham', nhom: 'cam_xuc', ten: 'Đẩy chậm vào mặt', nganh: 'Slow push-in', yt: 'chuyen_dong.day_vao',
    mo_ta: 'Máy tiến rất chậm vào mặt nhân vật suốt shot — người xem bị kéo vào suy nghĩ của họ.',
    khi_dung: 'Khoảnh khắc nhận ra, nghe tin, quyết định.',
    pha: [[0, 1, 'Từ trung cảnh tiến dần tới cận mặt']],
    dung(ctx) { const d = huongMat(ctx), a = ctx.p(0), b = ctx.p(1);
      return { dat: cach(a, d, -300, 40, ctx.mat + 5), nhin: ngam(a, ctx.mat), dat_den: cach(b, d, -110, 20, ctx.mat), nhin_den: ngam(b, ctx.mat), khoa: null, noi: null, nham: ctx.ten, nham_tu: null }; } },

  { key: 'tinh', nhom: 'cam_xuc', ten: 'Máy đứng yên', nganh: 'Locked-off static', yt: 'chuyen_dong.tinh',
    mo_ta: 'Máy không động — để diễn xuất và bố cục tự nói. Nhân vật đi trong khung, máy không theo.',
    khi_dung: 'Hài đúng nhịp, chính kịch, khoảnh khắc lặng.',
    pha: [[0, 1, 'Máy đứng yên ngang tầm người']],
    dung(ctx) { const d = huongDi(ctx), q = ctx.p(0.5);
      return { dat: cach(q, d, -100, -320, ctx.mat), nhin: ngam(q, ctx.mat), dat_den: null, nhin_den: null, khoa: null, noi: null, nham: null }; } },

  { key: 'lui_ra', nhom: 'ket', ten: 'Lùi ra hé lộ', nganh: 'Pull-out reveal', yt: 'chuyen_dong.lui_ra',
    mo_ta: 'Bắt đầu gần nhân vật rồi lùi xa dần, hé lộ khung cảnh quanh họ — cô đơn, nhỏ bé, kết cảnh.',
    khi_dung: 'Shot cuối cảnh / cuối tập.',
    pha: [[0, 0.2, 'Giữ gần mặt'], [0.2, 1, 'Lùi xa và cao dần, hé lộ bối cảnh']],
    dung(ctx) { const d = huongMat(ctx), q = ctx.p(0.2), b = ctx.p(1), g = cach(q, d, -140, 20, ctx.mat);
      return { dat: g, nhin: ngam(ctx.p(0), ctx.mat), khoa: [{ u: 0.2, dat: g }], noi: 'dung', dat_den: cach(b, d, -600, 150, 360), nhin_den: ngam(b, 60), nham: ctx.ten, nham_tu: null }; } },

  { key: 'cau_len', nhom: 'ket', ten: 'Cẩu lên xa dần', nganh: 'Crane up / drone rise', yt: 'chuyen_dong.drone_len',
    mo_ta: 'Máy bay lên cao và lùi xa khỏi nhân vật — kết thúc, buông, chiến thắng hoặc cô độc.',
    khi_dung: 'Shot kết tập, chuyển sang thời gian / nơi khác.',
    pha: [[0, 1, 'Từ tầm người bay lên cao, nhân vật nhỏ dần']],
    dung(ctx) { const d = huongDi(ctx), a = ctx.p(0), b = ctx.p(1);
      return { dat: cach(a, d, 180, -60, ctx.mat + 20), nhin: ngam(a, ctx.mat), dat_den: cach(b, d, 420, -140, 700), nhin_den: ngam(b, 0), khoa: null, noi: null, nham: ctx.ten, nham_tu: null }; } },

  // HÀNH ĐỘNG / SIÊU ANH HÙNG (anh 03/12/2026): ctx.z(u) = độ cao nhân vật (bay), thiếu thì 0
  { key: 'xoay_cham', nhom: 'hanh_dong', ten: 'Xoáy quanh khoảnh khắc đứng hình', nganh: 'Bullet-time orbit (The Matrix)', yt: 'chuyen_dong.cung',
    mo_ta: 'Máy quét nhanh nửa vòng 180° quanh nhân vật ở khoảnh khắc đỉnh (đáp đất, tung chiêu), điểm ngắm khoá vào họ.',
    khi_dung: 'Khoảnh khắc đỉnh của pha hành động — nên kèm dáng "Đáp đất" hoặc "Phóng lửa".',
    pha: [[0, 1, 'Máy quét 180° quanh nhân vật, ngang tầm ngực']],
    dung(ctx) { const d = huongDi(ctx), q = ctx.p(0.5), z = ctx.z?.(0.5) ?? 0, R = 170, o = (g) => { const a = Math.atan2(d[1], d[0]) + (g * Math.PI) / 180; return [r(q[0] + Math.cos(a) * R), r(q[1] + Math.sin(a) * R), r(z + ctx.mat * 0.75)]; };
      return { dat: o(-90), nhin: ngam(q, z + ctx.mat * 0.7), khoa: [{ u: 0.33, dat: o(-30) }, { u: 0.66, dat: o(30) }], noi: null, dat_den: o(90), nhin_den: ngam(q, z + ctx.mat * 0.7), nham: ctx.ten, nham_tu: null }; } },
  { key: 'giat_vao', nhom: 'hanh_dong', ten: 'Giật vào mặt', nganh: 'Crash zoom / snap push-in', yt: 'chuyen_dong.day_vao',
    mo_ta: 'Máy lao vút từ toàn cảnh vào cận mặt trong tích tắc rồi đứng yên — sốc, phát hiện, sức mạnh bùng lên.',
    khi_dung: 'Ngay lúc nhân vật nhận ra / sức mạnh thức tỉnh.',
    pha: [[0, 0.15, 'Toàn cảnh, giữ'], [0.15, 0.3, 'Lao vút vào cận mặt'], [0.3, 1, 'Giữ cận mặt']],
    dung(ctx) { const dm = huongMat(ctx), a = ctx.p(0), z = ctx.z?.(0) ?? 0, xa = cach(a, dm, -520, 30, z + ctx.mat), gan = cach(a, dm, -75, 5, z + ctx.mat);
      return { dat: xa, nhin: ngam(a, z + ctx.mat), khoa: [{ u: 0.15, dat: xa }, { u: 0.3, dat: gan, noi: 'dung' }], noi: 'thang', dat_den: gan, nhin_den: ngam(ctx.p(1), (ctx.z?.(1) ?? 0) + ctx.mat), nham: ctx.ten, nham_tu: null }; } },
  { key: 'bam_bay', nhom: 'hanh_dong', ten: 'Bám theo người đang bay', nganh: 'Aerial chase / follow-flight', yt: 'chuyen_dong.theo',
    mo_ta: 'Máy bay song song, chếch sau nhân vật, cùng độ cao suốt đường bay — thấy tốc độ và thành phố lướt bên dưới.',
    khi_dung: 'Nhân vật bật 🕊 Bay, có đường đi + độ cao.',
    pha: [[0, 1, 'Máy bám chếch sau, ngang độ cao người bay']],
    dung(ctx) { const d = huongDi(ctx), o = (u) => { const q = ctx.p(u); return cach(q, d, 220, -140, (ctx.z?.(u) ?? 0) + ctx.mat * 0.6 + 40); };
      return { dat: o(0), nhin: ngam(ctx.p(0), (ctx.z?.(0) ?? 0) + ctx.mat * 0.5), khoa: [{ u: 0.5, dat: o(0.5) }], noi: null, dat_den: o(1), nhin_den: ngam(ctx.p(1), (ctx.z?.(1) ?? 0) + ctx.mat * 0.5), nham: ctx.ten, nham_tu: null }; } },
  { key: 'nguoc_hung', nhom: 'hanh_dong', ten: 'Ngước nhìn người hùng', nganh: 'Hero low-angle shot', yt: 'vai.thiet_lap',
    mo_ta: 'Máy đặt sát đất, ngước lên nhân vật, tiến chậm vào — nhân vật trông cao lớn, quyền năng.',
    khi_dung: 'Xuất hiện, tạo dáng anh hùng, sau cú đáp đất.',
    pha: [[0, 1, 'Từ sát đất ngước lên, tiến chậm']],
    dung(ctx) { const dm = huongMat(ctx), a = ctx.p(0), b = ctx.p(1), z0 = ctx.z?.(0) ?? 0, z1 = ctx.z?.(1) ?? 0;
      return { dat: cach(a, dm, -260, 50, z0 + 25), nhin: ngam(a, z0 + ctx.mat * 0.95), dat_den: cach(b, dm, -170, 35, z1 + 30), nhin_den: ngam(b, z1 + ctx.mat * 0.95), khoa: null, noi: null, nham: ctx.ten, nham_tu: null }; } },

  // KỸ THUẬT KHÁC theo thư viện điện ảnh studio.on.tc (dien-anh-nganh.ts › chuyen_dong.*) — các kiểu dựng được bằng chỗ máy + điểm ngắm
  { key: 'pov_di', nhom: 'khac', ten: 'Mắt nhân vật (POV đi)', nganh: 'POV walk', yt: 'chuyen_dong.pov_di',
    mo_ta: 'Máy ở ngay mắt nhân vật, đi theo đường của họ, nhìn về phía trước — người xem thành nhân vật. Kinh dị, phiêu lưu, tình cảm (nhìn người yêu).',
    khi_dung: 'Nhân vật khám phá nơi lạ, đi trong bóng tối, nhìn thấy điều gì đó.', pha: [[0, 1, 'Máy là mắt nhân vật, đi theo đường']],
    dung(ctx) { const d = huongDi(ctx), o = (u) => { const q = ctx.p(u); return [r(q[0] + d[0] * 12), r(q[1] + d[1] * 12), r((ctx.z?.(u) ?? 0) + ctx.mat + 8)]; }, t = (u) => { const q = ctx.p(u); return ngam([q[0] + d[0] * 400, q[1] + d[1] * 400], (ctx.z?.(u) ?? 0) + ctx.mat); };
      return { dat: o(0), nhin: t(0), khoa: [{ u: 0.5, dat: o(0.5), nhin: t(0.5) }], noi: null, dat_den: o(1), nhin_den: t(1), nham: null, nham_tu: null }; } },
  { key: 'tu_tren_xuong', nhom: 'khac', ten: 'Nhìn thẳng từ trên xuống xoay', nganh: 'Top-down rotating (God’s eye)', yt: 'chuyen_dong.xoay_tren_xuong',
    mo_ta: 'Máy treo thẳng trên đầu nhìn xuống, xoay chậm — nhân vật nhỏ bé, lạc lõng, định mệnh. Chính kịch, kinh dị, kết cảnh.',
    khi_dung: 'Nhân vật nằm / ngồi một mình, khoảnh khắc buông xuôi.', pha: [[0, 1, 'Từ trên cao nhìn thẳng xuống, xoay chậm']],
    dung(ctx) { const q = ctx.p(0.5), z = (ctx.z?.(0.5) ?? 0) + 520, o = (g) => [r(q[0] + Math.cos(g) * 6), r(q[1] + Math.sin(g) * 6), r(z)];
      return { dat: o(0), nhin: ngam(q, 0), khoa: [{ u: 0.5, dat: o(Math.PI / 2) }], noi: null, dat_den: o(Math.PI), nhin_den: ngam(q, 0), nham: null, nham_tu: null }; } },
  { key: 'qua_tien_canh', nhom: 'khac', ten: 'Trượt qua tiền cảnh', nganh: 'Foreground pass / wipe reveal', yt: 'chuyen_dong.vuot_tien_canh',
    mo_ta: 'Máy trượt ngang sát một vật ở tiền cảnh rồi lộ nhân vật phía sau — hé lộ, theo dõi lén, tình cảm (nhìn trộm).',
    khi_dung: 'Mở cảnh, nhìn trộm, đổi góc nhìn.', pha: [[0, 1, 'Trượt ngang, tiền cảnh lướt qua khung']],
    dung(ctx) { const d = huongMat(ctx), q = ctx.p(0.5);
      return { dat: cach(q, d, -260, 160, ctx.mat), nhin: ngam(q, ctx.mat), dat_den: cach(q, d, -260, -160, ctx.mat), nhin_den: ngam(q, ctx.mat), khoa: null, noi: null, nham: ctx.ten, nham_tu: null }; } },
  { key: 'lia_nhanh', nhom: 'khac', ten: 'Lia vụt giữa hai người', nganh: 'Whip pan', yt: 'chuyen_dong.lia_qua_lai',
    mo_ta: 'Máy đứng yên, điểm ngắm giật vụt từ nhân vật sang khung cảnh / người kia — hài, hành động, đối đầu.',
    khi_dung: 'Phản ứng bất ngờ, đối đáp nhanh, chuyển chú ý.', pha: [[0, 0.4, 'Giữ nhân vật'], [0.4, 0.5, 'Lia vụt'], [0.5, 1, 'Giữ chỗ mới']],
    dung(ctx) { const d = huongMat(ctx), a = ctx.p(0), m = cach(a, d, -320, -220, ctx.mat), n0 = ngam(a, ctx.mat), n1 = ngam(ctx.canh, ctx.mat);
      return { dat: m, nhin: n0, khoa: [{ u: 0.4, dat: m, nhin: n0 }, { u: 0.5, dat: m, nhin: n1, noi: 'dung' }], noi: 'thang', dat_den: m, nhin_den: n1, nham: null, nham_tu: null }; } },
  { key: 'nghieng_len', nhom: 'khac', ten: 'Ngước từ chân lên mặt', nganh: 'Tilt up reveal', yt: 'chuyen_dong.nghieng_len',
    mo_ta: 'Máy đứng yên, điểm ngắm đi từ chân lên mặt nhân vật — giới thiệu nhân vật ngầu, bí ẩn, quyền lực.',
    khi_dung: 'Nhân vật xuất hiện lần đầu.', pha: [[0, 1, 'Ngắm từ chân lên mặt']],
    dung(ctx) { const d = huongMat(ctx), a = ctx.p(0), z = ctx.z?.(0) ?? 0;
      return { dat: cach(a, d, -230, 30, z + ctx.mat * 0.55), nhin: ngam(a, z + 15), dat_den: cach(a, d, -230, 30, z + ctx.mat * 0.55), nhin_den: ngam(a, z + ctx.mat), khoa: null, noi: null, nham: null, nham_tu: null }; } },
  { key: 'cam_tay_run', nhom: 'khac', ten: 'Máy cầm tay rung', nganh: 'Handheld', yt: 'chuyen_dong.cam_tay',
    mo_ta: 'Máy cầm tay theo sát, chòng chành nhẹ — chân thực, hoảng loạn, tài liệu, hành động.',
    khi_dung: 'Cảnh căng thẳng, rượt đuổi, cãi vã.', pha: [[0, 1, 'Theo sát, rung nhẹ']],
    dung(ctx) { const d = huongMat(ctx), o = (u, j) => { const q = ctx.p(u); return cach(q, d, -150 + j * 6, 25 + j * 8, (ctx.z?.(u) ?? 0) + ctx.mat + j * 5); };
      return { dat: o(0, 0), nhin: ngam(ctx.p(0), ctx.mat), khoa: [0.2, 0.4, 0.6, 0.8].map((u, i) => ({ u, dat: o(u, i % 2 ? 1 : -1) })), noi: null, dat_den: o(1, 0), nhin_den: ngam(ctx.p(1), ctx.mat), nham: ctx.ten, nham_tu: null }; } },
  { key: 'drone_lui', nhom: 'khac', ten: 'Flycam lùi lên cao', nganh: 'Drone pull-back', yt: 'chuyen_dong.drone_lui',
    mo_ta: 'Máy lùi ra sau và lên cao liên tục, nhân vật nhỏ dần giữa bối cảnh rộng — sử thi, kết, cô đơn.',
    khi_dung: 'Kết cảnh lớn, mở bối cảnh hùng vĩ.', pha: [[0, 1, 'Lùi + lên cao']],
    dung(ctx) { const d = huongMat(ctx), a = ctx.p(0), b = ctx.p(1);
      return { dat: cach(a, d, -200, 0, ctx.mat + 40), nhin: ngam(a, ctx.mat * 0.8), dat_den: cach(b, d, -900, 0, 900), nhin_den: ngam(b, 0), khoa: null, noi: null, nham: ctx.ten, nham_tu: null }; } },
];

export const kieuTheoKey = (k) => KIEU_MAY.find((x) => x.key === k) || null;
/** dữ liệu ví dụ YouTube (chép từ vi-du-yt.ts của studio — cùng chapter) */
export const VI_DU = {
  'vai.thiet_lap': { yt: 'AyML8xuKfoc', tu: 84, den: 161, ten: 'The establishing shot — StudioBinder' },
  'chuyen_dong.cau_xuong': { yt: 'heJ9hWNb10g', tu: 433, den: 551, ten: 'Crane & Jib — Spectre (2015)' },
  'chuyen_dong.theo': { yt: 'IiyBo-qLDeM', tu: 1063, den: 1165, ten: 'Tracking — StudioBinder' },
  'chuyen_dong.day_vao': { yt: 'IiyBo-qLDeM', tu: 427, den: 545, ten: 'Push In — StudioBinder' },
  'chuyen_dong.truot_ngang': { yt: 'IiyBo-qLDeM', tu: 1165, den: 1240, ten: 'Trucking — StudioBinder' },
  'chuyen_dong.cung': { yt: 'IiyBo-qLDeM', tu: 1240, den: 1367, ten: 'Arc — StudioBinder' },
  'chuyen_dong.tinh': { yt: 'IiyBo-qLDeM', tu: 78, den: 192, ten: 'Static Shots — StudioBinder' },
  'chuyen_dong.lui_ra': { yt: 'IiyBo-qLDeM', tu: 545, den: 624, ten: 'Pull Out — StudioBinder' },
  'chuyen_dong.drone_len': { yt: 'heJ9hWNb10g', tu: 1021, den: 1112, ten: 'Drones — Bohemian Rhapsody (2018)' },
};
