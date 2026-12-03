// THƯ VIỆN DÁNG NGƯỜI (tư thế) của Studio 2 (anh 03/12/2026: "điều chỉnh vị trí, động tác cho cô bé như quay đầu, đứng ngồi… chọn đầu 1 kiểu, cuối 1 kiểu thì khi play sẽ nhìn thấy").
// Mỗi dáng = góc các khớp của ma-nơ-canh có khớp (mb3d.js › nguoiKhop). Một người trong shot mang:
//   vi_tri[].dang      dáng lúc MỞ shot (thiếu = đứng)
//   vi_tri[].dang_den  dáng lúc KẾT shot (thiếu = giữ dáng mở)
//   vi_tri[].dang_tu / dang_xong  khoảng chuyển (phần của shot, mặc định 0.2 → 0.8), chuyển êm (smoothstep)
// Khớp (hệ của ma-nơ-canh: người nhìn +z, trái người = +x, y lên), khai bằng góc độ [rx, ry, rz] thứ tự YXZ (dangTai trả quaternion):
//   than / nguc rx+ = cúi người tới trước · co / dau rx+ = cúi đầu, ry+ = quay sang TRÁI người
//   vai_t / vai_p rx− = đưa tay ra TRƯỚC, rz (t +, p −) = dang tay sang ngang · khuyu rx− = gập khuỷu
//   dui_t / dui_p rx− = đưa đùi ra trước (ngồi = −90) · goi rx+ = gập gối
// Hông tự hạ cho chân / gối / mông chạm sàn → ngồi, quỳ không phải khai độ cao.
// Đoạn MOCAP thật (kho studio.on.tc, CMU) là dáng loại 'mc': khung khớp theo thời gian, nạp từ ./tu-the/mc.json (scripts/tu-the-mocap.mjs dựng).

export const KHOP = ['hong', 'than', 'nguc', 'co', 'dau', 'vai_t', 'khuyu_t', 'vai_p', 'khuyu_p', 'dui_t', 'goi_t', 'dui_p', 'goi_p'];

/** hai bên đối xứng: khai bên trái, bên phải tự lật (ry, rz đổi dấu) */
const doi = (o) => { const r = { ...o }; for (const [k, v] of Object.entries(o)) if (k.endsWith('_t')) { const p = k.slice(0, -2) + '_p'; if (!(p in o)) r[p] = [v[0], -(v[1] || 0), -(v[2] || 0)]; } return r; };

export const NHOM_DANG = [
  { key: 'dung', ten: 'Đứng' },
  { key: 'dau', ten: 'Đầu / ánh nhìn' },
  { key: 'tay', ten: 'Tay' },
  { key: 'ngoi', ten: 'Ngồi / quỳ' },
  { key: 'cam_xuc', ten: 'Cảm xúc' },
  { key: 'hanh_dong', ten: 'Hành động / siêu anh hùng' },
  { key: 'doi_thoai', ten: 'Đối thoại / đời thường' },
  { key: 'tinh_cam', ten: 'Tình cảm' },
  { key: 'kinh_di', ten: 'Kinh dị / hồi hộp' },
  { key: 'hai', ten: 'Hài' },
  { key: 'mc', ten: 'Chuyển động thật (mocap)' },
];

export const DANG = [
  { key: 'dung', nhom: 'dung', ten: 'Đứng thẳng', mo_ta: 'Đứng tự nhiên, tay buông hai bên.', khop: doi({ vai_t: [0, 0, 5] }) },
  { key: 'dung_nghi', nhom: 'dung', ten: 'Đứng nghỉ, dồn một chân', mo_ta: 'Dồn trọng lượng sang một chân, hông lệch nhẹ, thả lỏng.', khop: { hong: [0, 0, 4], than: [0, 0, -3], vai_t: [3, 0, 6], vai_p: [3, 0, -8], khuyu_p: [-12, 0, 0], dui_t: [0, 0, 2], dui_p: [-8, 0, -5], goi_p: [14, 0, 0] } },
  { key: 'buoc_di', nhom: 'dung', ten: 'Đi bộ (bước chân chạy)', loai: 'chu_ky', mo_ta: 'Vòng bước chân: chân và tay đưa xen kẽ, số bước theo quãng đường người đi trong shot (đứng yên thì bước tại chỗ).', khop: buocTai(0.25) },
  { key: 'cui_nhat', nhom: 'dung', ten: 'Cúi xuống nhặt', mo_ta: 'Gập người, khuỵu gối, tay với xuống đất.', khop: doi({ than: [55, 0, 0], nguc: [15, 0, 0], dau: [-20, 0, 0], vai_t: [-55, 0, 8], khuyu_t: [-10, 0, 0], dui_t: [-45, 0, 0], goi_t: [60, 0, 0] }) },

  { key: 'quay_trai', nhom: 'dau', ten: 'Quay đầu sang trái', mo_ta: 'Đầu và vai xoay sang trái người, mắt nhìn ngang.', khop: doi({ vai_t: [0, 0, 5], nguc: [0, 20, 0], co: [0, 25, 0], dau: [0, 50, 0] }) },
  { key: 'quay_phai', nhom: 'dau', ten: 'Quay đầu sang phải', mo_ta: 'Đầu và vai xoay sang phải người.', khop: doi({ vai_t: [0, 0, 5], nguc: [0, -20, 0], co: [0, -25, 0], dau: [0, -50, 0] }) },
  { key: 'ngoai_lai', nhom: 'dau', ten: 'Ngoái lại sau lưng', mo_ta: 'Xoay cả thân trên ngoái nhìn ra sau (qua vai trái).', khop: doi({ vai_t: [0, 0, 6], than: [0, 25, 0], nguc: [0, 30, 0], co: [0, 25, 0], dau: [0, 40, 0] }) },
  { key: 'cui_dau', nhom: 'dau', ten: 'Cúi đầu nhìn xuống', mo_ta: 'Cằm sát ngực, mắt nhìn xuống đất — buồn, ngượng, nhìn đồ trong tay.', khop: doi({ vai_t: [0, 0, 4], co: [15, 0, 0], dau: [32, 0, 0] }) },
  { key: 'ngang_len', nhom: 'dau', ten: 'Ngẩng nhìn lên', mo_ta: 'Ngửa đầu nhìn lên cao — trời, cửa sổ, người cao hơn.', khop: doi({ vai_t: [0, 0, 5], nguc: [-6, 0, 0], co: [-15, 0, 0], dau: [-32, 0, 0] }) },

  { key: 'chia_tay', nhom: 'tay', ten: 'Chìa tay mời (đưa diêm)', mo_ta: 'Tay phải đưa thẳng ra trước như mời mua, tay trái giữ đồ trước bụng.', khop: { than: [6, 0, 0], vai_p: [-72, 0, -4], khuyu_p: [-12, 0, 0], vai_t: [-28, 0, -6], khuyu_t: [-85, 0, 0], dau: [-5, 0, 0] } },
  { key: 'om_do', nhom: 'tay', ten: 'Ôm đồ trước ngực', mo_ta: 'Hai tay gập ôm hộp / bó đồ sát ngực.', khop: doi({ vai_t: [-22, 0, -8], khuyu_t: [-118, 0, 0], dau: [8, 0, 0] }) },
  { key: 'ho_tay', nhom: 'tay', ten: 'Hơ tay sưởi', mo_ta: 'Hai bàn tay đưa ra trước ngực gần nhau như hơ lửa que diêm.', khop: doi({ than: [8, 0, 0], vai_t: [-58, 0, -12], khuyu_t: [-62, 0, 0], dau: [14, 0, 0] }) },
  { key: 'vay_tay', nhom: 'tay', ten: 'Vẫy tay', mo_ta: 'Tay phải giơ cao vẫy chào / gọi.', khop: { vai_t: [0, 0, 5], vai_p: [-10, 0, -150], khuyu_p: [-35, 0, 0], dau: [0, -6, 0] } },
  { key: 'gio_hai_tay', nhom: 'tay', ten: 'Giơ hai tay với lên', mo_ta: 'Hai tay vươn lên cao, ngẩng nhìn — với tới ảo ảnh, bà nội.', khop: doi({ vai_t: [-160, 0, 12], khuyu_t: [-10, 0, 0], co: [-10, 0, 0], dau: [-25, 0, 0] }) },

  { key: 'ngoi_ghe', nhom: 'ngoi', ten: 'Ngồi ghế', mo_ta: 'Ngồi trên ghế / bậc cao ngang gối, tay đặt lên đùi.', khop: doi({ vai_t: [-22, 0, 4], khuyu_t: [-48, 0, 0], dui_t: [-88, 0, 3], goi_t: [88, 0, 0] }) },
  { key: 'ngoi_bet', nhom: 'ngoi', ten: 'Ngồi bệt dưới đất', mo_ta: 'Ngồi thẳng trên nền, chân duỗi ra trước, tay chống sau.', khop: doi({ than: [-10, 0, 0], vai_t: [48, 0, 18], khuyu_t: [-6, 0, 0], dui_t: [-84, 0, 4], goi_t: [6, 0, 0] }) },
  { key: 'ngoi_bo_goi', nhom: 'ngoi', ten: 'Ngồi bó gối co ro', mo_ta: 'Ngồi bệt nép góc tường, co gối sát ngực, hai tay ôm gối, cúi đầu — lạnh, cô đơn.', khop: doi({ than: [22, 0, 0], nguc: [12, 0, 0], co: [12, 0, 0], dau: [18, 0, 0], vai_t: [-55, 0, -6], khuyu_t: [-70, 0, 0], dui_t: [-125, 0, 6], goi_t: [140, 0, 0] }) },
  { key: 'ngoi_ho_tay', nhom: 'ngoi', ten: 'Ngồi bệt hơ tay', mo_ta: 'Ngồi co gối nép tường, hai bàn tay đưa ra trước mặt hơ ngọn lửa nhỏ, cúi nhìn lửa.', khop: doi({ than: [16, 0, 0], co: [10, 0, 0], dau: [14, 0, 0], vai_t: [-62, 0, -14], khuyu_t: [-70, 0, 0], dui_t: [-118, 0, 6], goi_t: [128, 0, 0] }) },
  { key: 'quy', nhom: 'ngoi', ten: 'Quỳ hai gối', mo_ta: 'Quỳ thẳng lưng trên hai gối, tay buông.', khop: doi({ vai_t: [-8, 0, 5], dui_t: [-4, 0, 0], goi_t: [92, 0, 0] }) },
  { key: 'quy_mot_goi', nhom: 'ngoi', ten: 'Quỳ một gối', mo_ta: 'Gối phải chạm đất, chân trái co phía trước.', khop: { vai_t: [-20, 0, 5], khuyu_t: [-40, 0, 0], vai_p: [-5, 0, -5], dui_t: [-88, 0, 0], goi_t: [90, 0, 0], dui_p: [-6, 0, 0], goi_p: [96, 0, 0] } },

  { key: 'co_ro_lanh', nhom: 'cam_xuc', ten: 'Co ro vì lạnh', mo_ta: 'Rụt vai, khoanh tay ôm lấy người, hơi khom — rét giữa trời tuyết.', khop: doi({ than: [12, 0, 0], nguc: [6, 0, 0], co: [6, 0, 0], dau: [12, 0, 0], vai_t: [-28, 0, -12], khuyu_t: [-100, -80, 0], dui_t: [0, 0, -2], goi_t: [6, 0, 0] }) },
  { key: 'u_ru', nhom: 'cam_xuc', ten: 'Ủ rũ, vai sụp', mo_ta: 'Vai trĩu xuống, đầu cúi, tay buông thõng — thất vọng, không ai mua.', khop: doi({ than: [10, 0, 0], nguc: [10, 0, 0], co: [14, 0, 0], dau: [24, 0, 0], vai_t: [-18, 0, 3] }) },
  { key: 'khoc', nhom: 'cam_xuc', ten: 'Khóc, tay che mặt', mo_ta: 'Hai bàn tay đưa lên che mặt, đầu cúi.', khop: doi({ than: [8, 0, 0], co: [12, 0, 0], dau: [20, 0, 0], vai_t: [-62, 0, -20], khuyu_t: [-135, 0, 0] }) },
  { key: 'so_hai', nhom: 'cam_xuc', ten: 'Sợ hãi lùi lại', mo_ta: 'Ngả người ra sau, hai tay co lên trước ngực che chắn.', khop: doi({ than: [-10, 0, 0], dau: [-6, 0, 0], vai_t: [-40, 0, -10], khuyu_t: [-110, 0, 0], dui_t: [6, 0, 0], goi_t: [14, 0, 0] }) },
  // HÀNH ĐỘNG / SIÊU ANH HÙNG (anh 03/12/2026 "bản siêu anh hùng thì sao"): dáng chuẩn của thể loại — bay thì bật 🕊 Bay + đặt Cao ở khoá
  { key: 'bay_ngang', nhom: 'hanh_dong', ten: 'Bay ngang (vươn tay trước)', mo_ta: 'Thân nằm ngang lướt tới, tay phải vươn thẳng trước đầu, tay trái ép sát thân, chân duỗi — kiểu bay siêu anh hùng. Kèm 🕊 Bay + độ cao.', khop: { hong: [78, 0, 0], than: [6, 0, 0], co: [-40, 0, 0], dau: [-30, 0, 0], vai_p: [-178, 0, -4], khuyu_p: [-4, 0, 0], vai_t: [8, 0, 6], khuyu_t: [-6, 0, 0], dui_t: [6, 0, 2], goi_t: [8, 0, 0], dui_p: [2, 0, -2], goi_p: [4, 0, 0] } },
  { key: 'bay_len', nhom: 'hanh_dong', ten: 'Phóng lên (hai tay giơ thẳng)', mo_ta: 'Hai tay giơ thẳng qua đầu, người duỗi dài, mũi chân chúc xuống — cất cánh bay lên.', khop: doi({ vai_t: [-176, 0, 6], khuyu_t: [-4, 0, 0], co: [-12, 0, 0], dau: [-20, 0, 0], dui_t: [4, 0, 2], goi_t: [6, 0, 0] }) },
  { key: 'dap_dat', nhom: 'hanh_dong', ten: 'Đáp đất một gối (superhero landing)', mo_ta: 'Gối phải chạm đất, chân trái co, nắm tay phải chống xuống đất, tay trái dang ra sau, đầu ngẩng — cú đáp kinh điển.', khop: { than: [38, 0, 0], nguc: [10, 0, 0], co: [-22, 0, 0], dau: [-26, 0, 0], vai_p: [-40, 0, -6], khuyu_p: [-8, 0, 0], vai_t: [30, 0, 40], khuyu_t: [-10, 0, 0], dui_t: [-80, 0, 6], goi_t: [110, 0, 0], dui_p: [18, 0, -4], goi_p: [112, 0, 0] } },
  { key: 'tao_dang', nhom: 'hanh_dong', ten: 'Tạo dáng anh hùng (chống hông)', mo_ta: 'Đứng dạng chân, hai tay chống hông, ưỡn ngực, cằm hơi ngẩng — xuất hiện, chiến thắng.', khop: doi({ nguc: [-6, 0, 0], co: [-6, 0, 0], dau: [-8, 0, 0], vai_t: [-10, 0, 42], khuyu_t: [-105, 0, 0], dui_t: [0, 0, 10] }) },
  { key: 'the_thu', nhom: 'hanh_dong', ten: 'Thế thủ (sẵn sàng đánh)', mo_ta: 'Chùng gối, chân trước chân sau, hai nắm tay đưa lên trước mặt.', khop: { than: [10, 0, 0], dau: [-6, 0, 0], vai_t: [-58, 0, -8], khuyu_t: [-110, 0, 0], vai_p: [-40, 0, 6], khuyu_p: [-120, 0, 0], dui_t: [-28, 0, 4], goi_t: [30, 0, 0], dui_p: [16, 0, -6], goi_p: [24, 0, 0] } },
  { key: 'dam', nhom: 'hanh_dong', ten: 'Đấm thẳng', mo_ta: 'Tay phải đấm thẳng ra trước ngang vai, tay trái thu về sát cằm, thân xoay theo cú đấm.', khop: { than: [6, -14, 0], nguc: [0, -16, 0], vai_p: [-88, 0, -4], khuyu_p: [-2, 0, 0], vai_t: [-50, 0, -10], khuyu_t: [-125, 0, 0], dui_t: [-24, 0, 4], goi_t: [20, 0, 0], dui_p: [14, 0, -4], goi_p: [10, 0, 0] } },
  { key: 'phong_lua', nhom: 'hanh_dong', ten: 'Phóng lửa (hai tay đẩy ra)', mo_ta: 'Hai cánh tay đẩy thẳng ra trước, bàn tay sát nhau, chân trụ vững — tung chiêu, phóng lửa que diêm.', khop: doi({ than: [8, 0, 0], vai_t: [-86, 0, -14], khuyu_t: [-6, 0, 0], dui_t: [-18, 0, 6], goi_t: [16, 0, 0] }) },
  // THEO THỂ LOẠI (anh 03/12/2026 "bổ sung một lượt cho các dạng phim khác nhau")
  { key: 'khoanh_tay', nhom: 'doi_thoai', ten: 'Khoanh tay', mo_ta: 'Hai tay khoanh trước ngực — nghe, nghi ngờ, giữ khoảng cách.', khop: doi({ vai_t: [-35, 0, -14], khuyu_t: [-112, -70, 0] }) },
  { key: 'chi_tay', nhom: 'doi_thoai', ten: 'Chỉ tay', mo_ta: 'Tay phải chỉ thẳng ra trước — buộc tội, ra lệnh, chỉ đường.', khop: { vai_t: [0, 0, 5], vai_p: [-82, 0, -6], khuyu_p: [-3, 0, 0], than: [4, 0, 0] } },
  { key: 'noi_tay_dien', nhom: 'doi_thoai', ten: 'Nói kèm tay diễn', mo_ta: 'Hai bàn tay ngửa ra trước bụng như đang giải thích.', khop: doi({ vai_t: [-30, 0, 10], khuyu_t: [-70, 30, 0], dau: [-4, 0, 0] }) },
  { key: 'chong_cam', nhom: 'doi_thoai', ten: 'Chống cằm suy nghĩ', mo_ta: 'Tay phải đưa lên cằm, tay trái đỡ khuỷu — trầm ngâm.', khop: { vai_p: [-55, 0, -8], khuyu_p: [-140, 0, 0], vai_t: [-30, 0, -10], khuyu_t: [-100, -60, 0], dau: [6, -8, 0] } },
  { key: 'goi_dien', nhom: 'doi_thoai', ten: 'Nghe điện thoại', mo_ta: 'Tay phải áp lên tai, đầu hơi nghiêng.', khop: { vai_t: [0, 0, 5], vai_p: [-30, 0, -40], khuyu_p: [-150, 0, 0], dau: [0, 0, -8] } },
  { key: 'om_nhau', nhom: 'tinh_cam', ten: 'Ôm (hai tay vòng ra trước)', mo_ta: 'Hai tay vòng ra trước như ôm một người, đầu nghiêng — đặt sát người kia.', khop: doi({ than: [6, 0, 0], vai_t: [-75, 0, -20], khuyu_t: [-70, 0, 0], dau: [4, 18, 0] }) },
  { key: 'nam_tay', nhom: 'tinh_cam', ten: 'Đưa tay nắm tay', mo_ta: 'Tay phải đưa ngang hông ra phía bên như đang nắm tay người đi cạnh.', khop: { vai_t: [0, 0, 5], vai_p: [-12, 0, -22], khuyu_p: [-14, 0, 0] } },
  { key: 'tua_vai', nhom: 'tinh_cam', ten: 'Tựa đầu', mo_ta: 'Đầu nghiêng hẳn sang trái như tựa vai người bên cạnh, tay buông.', khop: doi({ vai_t: [0, 0, 5], co: [0, 0, 14], dau: [6, 10, 22] }) },
  { key: 'ron_ren', nhom: 'kinh_di', ten: 'Rón rén', mo_ta: 'Khom người, gối chùng, hai tay hờ trước ngực, đầu ngó tới — đi trong bóng tối.', khop: doi({ than: [20, 0, 0], co: [-10, 0, 0], dau: [-14, 0, 0], vai_t: [-40, 0, 6], khuyu_t: [-70, 0, 0], dui_t: [-22, 0, 0], goi_t: [36, 0, 0] }) },
  { key: 'bit_mieng', nhom: 'kinh_di', ten: 'Bịt miệng hoảng hốt', mo_ta: 'Hai tay bịt miệng, người ngả ra sau, mắt mở to.', khop: doi({ than: [-8, 0, 0], vai_t: [-50, 0, -18], khuyu_t: [-140, 0, 0], dau: [-6, 0, 0] }) },
  { key: 'nap_sau', nhom: 'kinh_di', ten: 'Nấp sát tường', mo_ta: 'Lưng ép tường, hai tay áp sát hai bên, đầu ngoái sang trái nghe ngóng.', khop: doi({ than: [-4, 0, 0], vai_t: [12, 0, 18], khuyu_t: [-10, 0, 0], co: [0, 30, 0], dau: [0, 40, 0] }) },
  { key: 'gai_dau', nhom: 'hai', ten: 'Gãi đầu ngượng', mo_ta: 'Tay phải gãi sau gáy, đầu cúi lệch — bối rối, xấu hổ.', khop: { vai_t: [0, 0, 5], vai_p: [-150, 0, -30], khuyu_p: [-120, 0, 0], dau: [12, 0, 10] } },
  { key: 'te_nga', nhom: 'hai', ten: 'Té ngửa', mo_ta: 'Ngã ngửa ra đất, hai tay hai chân vung lên.', khop: doi({ hong: [-80, 0, 0], vai_t: [-150, 0, 40], khuyu_t: [-20, 0, 0], dui_t: [-70, 0, 10], goi_t: [30, 0, 0] }) },
  { key: 'nhun_vai', nhom: 'hai', ten: 'Nhún vai "chịu"', mo_ta: 'Hai tay ngửa sang hai bên, vai nhô, đầu nghiêng.', khop: doi({ vai_t: [-10, 0, 30], khuyu_t: [-80, 60, 0], dau: [0, 0, 12] }) },
  { key: 'vui_mung', nhom: 'cam_xuc', ten: 'Vui mừng, dang tay', mo_ta: 'Ngẩng đầu, dang rộng hai tay — gặp lại bà, thấy bữa tiệc.', khop: doi({ than: [-6, 0, 0], co: [-8, 0, 0], dau: [-14, 0, 0], vai_t: [-30, 0, 70], khuyu_t: [-15, 0, 0] }) },
];

/** VÒNG BƯỚC CHÂN (anh 03/12/2026 "áp dáng đi mà preview không thấy bước"): góc khớp ở pha p (0–1 = một vòng = hai bước). Đùi đưa ±24°, gối gập khi chân
 *  đưa ra sau / nhấc lên, tay đưa ngược chân, hông lắc nhẹ. Dùng cho dáng loai 'chu_ky' — số vòng theo quãng đường đi (dangTai). */
function buocTai(p) { const a = 2 * Math.PI * p, s = Math.sin(a), c = Math.cos(a), g = (x) => Math.max(0, x);
  return { hong: [0, 4 * s, 0], than: [4, -3 * s, 0], dui_t: [-24 * s, 0, 0], goi_t: [6 + 38 * g(-c) * g(s + 0.3), 0, 0], dui_p: [24 * s, 0, 0], goi_p: [6 + 38 * g(c) * g(-s + 0.3), 0, 0],
    vai_t: [18 * s, 0, 5], khuyu_t: [-12 - 10 * g(-s), 0, 0], vai_p: [-18 * s, 0, -5], khuyu_p: [-12 - 10 * g(s), 0, 0] }; }
const BUOC_VONG = 110;   // cm cho một vòng (hai bước) của người cao ~130–170
/** số vòng bước trong shot: theo đường đi (tam → nhip → den); đứng yên = 2 vòng (bước tại chỗ) */
function soVong(v) { const ds = [v?.tam, ...(v?.nhip || []).map((q) => q.p), v?.den].filter((p) => Array.isArray(p)); let L = 0; for (let i = 1; i < ds.length; i++) L += Math.hypot(ds[i][0] - ds[i - 1][0], ds[i][1] - ds[i - 1][1]);
  return L > 20 ? Math.max(1, L / BUOC_VONG) : 2; }

/** đoạn mocap thật — nạp từ ./tu-the/mc.json (scripts/tu-the-mocap.mjs): [{ key, ten, mo_ta, giay, vung, khung: [{khớp → quaternion [x,y,z,w]}] }] */
export const MOCAP = [];
let napMc = null;
/** nạp kho mocap (một lần, trước khi dựng) — trả về danh sách đã nạp */
export function napMocap() { if (!napMc) napMc = fetch(new URL('./tu-the/mc.json', import.meta.url)).then((r) => (r.ok ? r.json() : [])).then((ds) => { MOCAP.length = 0; for (const d of ds || []) MOCAP.push({ ...d, nhom: 'mc', loai: 'mc' }); return MOCAP; }).catch(() => MOCAP); return napMc; }

export const dangTheoKey = (k) => (k ? DANG.find((d) => d.key === k) || MOCAP.find((d) => d.key === k) || null : null);
const muot = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

// QUATERNION (cùng công thức three.js, thứ tự YXZ): dáng khai bằng góc độ cho dễ đọc, trộn / nội suy bằng slerp — Euler nhảy ±180° làm lật tay.
const Q0 = [0, 0, 0, 1];
export function quatYXZ(a) { const [x, y, z] = a.map((d) => (d * Math.PI) / 360), c1 = Math.cos(x), c2 = Math.cos(y), c3 = Math.cos(z), s1 = Math.sin(x), s2 = Math.sin(y), s3 = Math.sin(z);
  return [s1 * c2 * c3 + c1 * s2 * s3, c1 * s2 * c3 - s1 * c2 * s3, c1 * c2 * s3 - s1 * s2 * c3, c1 * c2 * c3 + s1 * s2 * s3]; }
function slerp(a, b, t) { let [bx, by, bz, bw] = b, d = a[0] * bx + a[1] * by + a[2] * bz + a[3] * bw; if (d < 0) { bx = -bx; by = -by; bz = -bz; bw = -bw; d = -d; }
  if (d > 0.9995) { const r = [a[0] + (bx - a[0]) * t, a[1] + (by - a[1]) * t, a[2] + (bz - a[2]) * t, a[3] + (bw - a[3]) * t], n = Math.hypot(...r) || 1; return r.map((x) => x / n); }
  const th = Math.acos(d), s = Math.sin(th), wa = Math.sin((1 - t) * th) / s, wb = Math.sin(t * th) / s; return [a[0] * wa + bx * wb, a[1] * wa + by * wb, a[2] * wa + bz * wb, a[3] * wa + bw * wb]; }
const KQ = new WeakMap();
/** khớp (quaternion) của MỘT dáng tại phần t (0–1) — dáng tĩnh đổi từ góc độ (nhớ sẵn); mocap lấy khung theo t, slerp giữa hai khung */
function khopCua(d, t = 0) {
  if (!d) return {};
  if (d.loai === 'chu_ky') { const b = buocTai(t), r = {}; for (const [k, x] of Object.entries(b)) r[k] = quatYXZ(x); return r; }
  if (d.loai !== 'mc') { if (!KQ.has(d)) KQ.set(d, Object.fromEntries(Object.entries(d.khop || {}).map(([k, v]) => [k, quatYXZ(v)]))); return KQ.get(d); }
  const n = d.khung?.length || 0; if (!n) return {};
  const f = Math.min(n - 1, Math.max(0, t * (n - 1))), i = Math.floor(f), j = Math.min(n - 1, i + 1);
  return tron(d.khung[i], d.khung[j], f - i);
}
/** pha trộn hai bộ khớp (quaternion, slerp) */
export function tron(a, b, w) { const r = {}; for (const k of KHOP) { const x = a?.[k], y = b?.[k]; if (!x && !y) continue; r[k] = slerp(x || Q0, y || Q0, w); } return r; }

/** khoảng chuyển dáng trong shot (phần 0–1) */
export const khoangDang = (v) => { const a = v?.dang_tu != null && Number.isFinite(+v.dang_tu) ? +v.dang_tu : 0.2, b = v?.dang_xong != null && Number.isFinite(+v.dang_xong) ? +v.dang_xong : 0.8; return b > a ? [a, b] : [0.2, 0.8]; };

/** KHỚP (quaternion [x,y,z,w]) của người v tại thời điểm u (0 mở shot → 1 kết): dáng mở → dáng kết trong khoảng chuyển.
 *  Mocap ở dáng mở: chạy từ đầu shot tới lúc bắt đầu chuyển. Mocap ở dáng kết: chạy trong khoảng chuyển, xong thì dừng ở khung cuối.
 *  Không đổi dáng mà dáng là mocap: chạy suốt shot. Mocap thân trên: chân lấy theo dáng kia (hoặc đứng). macDinh = dáng khi người không khai. */
export function dangTai(v, u, macDinh) {
  const pha = (d, t) => (d.loai === 'chu_ky' ? khopCua(d, t * soVong(v)) : khopCua(d, t));
  const a = dangTheoKey(v?.dang) || dangTheoKey(macDinh) || DANG[0], b = dangTheoKey(v?.dang_den) || a, [u0, u1] = khoangDang(v);

  if (b === a) return a.loai === 'mc' && a.vung === 'tren' ? { ...khopCua(dangTheoKey(macDinh) || DANG[0]), ...khopCua(a, u) } : pha(a, u);
  const ka = a.loai === 'mc' ? { ...(a.vung === 'tren' ? khopCua(b.loai === 'mc' ? DANG[0] : b) : {}), ...khopCua(a, Math.min(1, u / Math.max(0.01, u0))) } : pha(a, a.loai === 'chu_ky' ? u : 0);
  if (b.loai === 'mc') { const t = Math.min(1, Math.max(0, (u - u0) / (u1 - u0))), kb = { ...(b.vung === 'tren' ? khopCua(a.loai === 'mc' ? DANG[0] : a) : {}), ...khopCua(b, t) }; return tron(ka, kb, muot((u - u0) / ((u1 - u0) * 0.12))); }
  return tron(ka, pha(b, b.loai === 'chu_ky' ? u : 0), muot((u - u0) / (u1 - u0)));
}
/** người có đổi dáng / có mocap trong shot không (animatic cần nhiều khung) */
export const coDongDang = (v) => !!((v?.dang_den && v.dang_den !== (v.dang || 'dung')) || dangTheoKey(v?.dang)?.loai === 'chu_ky' || dangTheoKey(v?.dang_den)?.loai === 'chu_ky' || dangTheoKey(v?.dang)?.loai === 'mc' || dangTheoKey(v?.dang_den)?.loai === 'mc');
