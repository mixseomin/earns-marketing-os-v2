// node_modules/.bin/tsx apps/xuong-video/src/lib/xuong-video/may-de.test.mts — phần thuần của máy sinh đề (không gọi mô hình)
import assert from 'node:assert';
import { xepItTruoc, giuMotMoiKhung, kiemDe, kiemBaiViet, vietBinhLuan, coCamBinhLuan, tieuDeBinhLuan, boGachDai, rapDe, slugDe, MAU_CUA_DANG, vanHeThong, vanNguoiDung, giuHook, GIU_HOOK_TOI_THIEU, timHook, maHookKhop, ghepHook, ghepTieuDe, tachTieuDe, tieuDeGame, loiTruyHinh, catLung } from './may-de';
import { khuonTrung, loiHook, CHU_VIET } from './hook-qc.mjs';

// Bình luận tự nhiên có chứa "visit" không phải lời mời; lời kêu gọi thăm trang vẫn bị chặn.
assert.strictEqual(coCamBinhLuan('Visitors can check the lobby before they visit the room.'), false);
assert.strictEqual(coCamBinhLuan('Visit my page for the full guide.'), true);
assert.strictEqual(coCamBinhLuan('You can check https://example.com for details.'), true);
assert.strictEqual(coCamBinhLuan('That detail matters #travel'), true);
assert.strictEqual(coCamBinhLuan('Thanks @hotelteam for clarifying.'), true);

// Phòng Nội dung chặn bình luận trên kênh tiếng Anh nếu chữ đăng lẫn tiếng Việt.
assert.ok(CHU_VIET.test('Bình luận nêu quan điểm thú vị về cách xưng hô.'), 'phát hiện tiếng Việt trong bình luận');
assert.ok(!CHU_VIET.test('That detail matters to many travelers.'), 'bình luận tiếng Anh không bị nhận nhầm');

assert.strictEqual(tieuDeBinhLuan('Comment: Prague visitors often miss this useful bakery tip. The local bakery has fresh pastries near the station.', ['Comment: Prague visitors often miss this useful metro tip. The metro entrance is beside the station.']), 'Comment: The local bakery has fresh pastries near the station.', 'bỏ câu đầu có cùng khuôn và chọn chi tiết khác');
assert.strictEqual(tieuDeBinhLuan('Free entry at Museumplein makes the Christmas Village an easy stop. What would you try?', ['Comment: Free entry at Museumplein makes the Christmas Village an easy stop.']), 'Comment: What would you try?', 'khi câu có chi tiết trùng, chọn câu tiếp theo hợp lệ');
assert.strictEqual(tieuDeBinhLuan('Free entry at Museumplein makes the Christmas Village an easy stop.', ['Comment: Free entry at Museumplein makes the Christmas Village an easy stop.']), null, 'hết câu khác biệt thì báo không có tiêu đề hợp lệ');
assert.strictEqual(tieuDeBinhLuan('Calling the hotel’s own front desk feels safer than trusting a random 1-800 number. Do you still compare rates elsewhere before booking direct?', ['Comment: Calling the hotel’s own front desk feels safer than trusting a random 1-800 number.']), 'Comment: Do you still compare rates elsewhere before booking direct?', 'không dùng câu mở đầu đã trùng làm tiêu đề khi câu sau còn mới');
assert.strictEqual(tieuDeBinhLuan('Calling the hotel’s own front desk feels safer than trusting a random 1-800 number. Do you still compare rates elsewhere before booking direct?', ['Comment: Calling the hotel’s own front desk feels safer than trusting a random 1-800 number.', 'Comment: Do you still compare rates elsewhere before booking direct?']), null, 'nếu mọi câu đều trùng thì không trả lại câu mở đầu nguồn');
assert.ok((tieuDeBinhLuan('Free entry at Museumplein makes the Christmas Village an easy stop. What would you try?', ['Comment: Free entry at Museumplein makes the Christmas Village an easy stop.']) ?? '').length <= 110, 'tiêu đề nằm trong giới hạn');

assert.strictEqual(boGachDai('Aer wins 2–4 tests — does the newer pack fit?'), 'Aer wins 2-4 tests, does the newer pack fit?', 'chuẩn hoá gạch dài trước khi kiểm câu social');

// BẢN VÁ LỖ 28/11/2026: Phòng Nội dung chặn "cùng khung tên" với 80 tên trước (hook-qc khuonTrung); máy sinh phải so cùng một bộ luật.
assert.ok(khuonTrung('Ever had that night before the NREMT where your brain just... freezes?', ['Ever had that moment where your brain just... freezes?']), 'đổi vài chữ trên khuôn brain freezes = cùng khung');
assert.strictEqual(khuonTrung('PTCE pop quiz: the label says give 10 mL. How much prednisolone does the patient get?', ['Ever had that moment where your brain just... freezes?']), null, 'đề khác hẳn không bị bắt oan');

assert.ok(kiemBaiViet('A practical English answer with the correct link https://example.com/pay and enough text to pass review. '.repeat(15), 'https://example.com/pay').some((l) => /chữ tiếng Việt/.test(l)) === false, 'bài tiếng Anh không bị chặn oan');
assert.ok(kiemBaiViet('A practical English answer. Lương quân nhân varies by rule. https://example.com/pay ' + 'plain '.repeat(220), 'https://example.com/pay').some((l) => /chữ tiếng Việt/.test(l)), 'bài Quora có chữ Việt bị chặn trước khi nạp');

const sp = { ma: 'front-porch-only-one', ten: 'Only ONE', ngach: ['cao-tuoi'], site: 'pickjot.com', link: 'https://pickjot.com/printables/large-print-word-search/', nhan: 'Front Porch Puzzles', mo_ta: 'large print word search puzzles for seniors', book: 'nostalgia' };
const goc = { sp: 1435, id: 37192, loai: 'ai_tinh_huong', ten: 'Đi đường dài bằng ô tô' };
// kiểm luật như Phòng Nội dung
const tot = { mau: 'bai-anh' as const, dang_bai: 'the-chu-tren-anh', de: { truy: 'road trip car', chu: 'Long drive ahead? Hand this to whoever rides shotgun' }, title: 'Long drive ahead? Print a puzzle for whoever rides shotgun', description: 'A long drive gets easier when the passenger has something to do. Print a large print word search before you leave and keep it in the glove box for the next stop. Free page here: https://pickjot.com/printables/large-print-word-search/', nhan: 'Front Porch Puzzles' };
assert.deepStrictEqual(kiemDe(tot), []);
assert.ok(kiemDe({ ...tot, title: 'Front Porch Puzzles has a new page for you today' }).some((l) => /thương hiệu/.test(l)), 'mở bằng tên thương hiệu');
assert.ok(kiemDe({ ...tot, title: 'Too short' }).some((l) => /quá ngắn/.test(l)));
assert.ok(kiemDe({ ...tot, description: 'We delve into a comprehensive tapestry of puzzles — truly seamless and robust for everyone who wants more.' }).some((l) => /từ máy/.test(l)) && kiemDe({ ...tot, description: tot.description + ' — ok' }).some((l) => /gạch/.test(l)));
assert.ok(kiemDe({ ...tot, dang_bai: 'hai-lua-chon', de: { ...tot.de, lua: ['only one'] } }).some((l) => /2 vế/.test(l)));
assert.ok(kiemDe({ ...tot, dang_bai: 'doan-nam-gia', de: { ...tot.de } }).some((l) => /đáp án/.test(l)));
assert.ok(kiemDe({ ...tot, mau: 'canh-dong', de: { truy: 'rain porch', moc: 'short' } }).some((l) => /câu móc trên video/.test(l)));
// slug + ráp dòng nạp
assert.strictEqual(slugDe('the-chu-tren-anh', 37192, 'Long drive ahead? Hand this to whoever'), 'the-chu-tren-anh-37192-long-drive-ahead');
const d = rapDe({ sp, goc, dang_bai: 'hai-lua-chon', mau: 'bai-anh', de: { truy: 'car dashboard', chu: 'Seven hours on the road. Passenger seat gets…', phu: '', lua: ['the phone', 'a printed puzzle'], dap_an: '' }, chu: { title: 'Seven hours on the road. What does the passenger seat get?', description: 'Phones die and car sickness is real. A printed page lasts the whole trip and needs no signal.' } });
assert.strictEqual(d.mau, 'bai-anh'); assert.strictEqual((d.de as { kieu: string }).kieu, 'hai-lua-chon'); assert.deepStrictEqual((d.de as { lua: string[] }).lua, ['the phone', 'a printed puzzle']);
assert.ok(d.dang.description!.endsWith(sp.link) && d.dang.dang_bai === 'hai-lua-chon' && d.dang.goc!.id === 37192 && d.dang.book === 'nostalgia');
const c = rapDe({ sp, goc, dang_bai: 'canh-dong', mau: 'canh-dong', de: { truy: 'rain wooden porch', moc: 'Long drive tomorrow? Pack a puzzle for the passenger', am: 'mua', dai: 10, ket: ['Front Porch Puzzles'] }, chu: { title: 'Rain on the porch, 10 seconds. Where was your longest drive?', description: 'No puzzle today, just the rain. If a long drive is coming, print a page for the passenger seat.' }, dich: 'https://pickjot.com/printables/national-parks-word-search/' });
assert.strictEqual(c.dang.link, 'https://pickjot.com/printables/national-parks-word-search/', 'ô có bài site thì link về bài site'); assert.strictEqual((c.de as { am: string }).am, 'mua');
// máy KHÔNG trang đích (Page chó mèo, 18/12/2026): không link trong chữ, không khoá link, dang.loai 'thuong'; prompt hệ thống không có "Destination page"
{ const spK = { ...sp, link: '', site: null };
  const k = rapDe({ sp: spK, goc, dang_bai: 'canh-dong', mau: 'canh-dong', de: { truy: 'cat window sun', moc: 'Does your cat do this every morning?', am: 'im', dai: 10, ket: [] }, chu: { title: 'Does your cat do this every morning?', description: 'Cats sit in the same sunny spot each day. Where does yours nap?' } });
  assert.strictEqual(k.dang.description, 'Cats sit in the same sunny spot each day. Where does yours nap?', 'không trang đích: chữ đăng không bị nối link rỗng');
  assert.ok(!('link' in k.dang) && (k.dang as { loai?: string }).loai === 'thuong', 'không trang đích: không khoá link, loai thuong');
  assert.ok(!vanHeThong(spK, 'canh-dong').includes('Destination page') && vanHeThong(spK, 'canh-dong').includes('NO website') && vanHeThong(sp, 'canh-dong').includes(`Destination page: ${sp.link}`)); }
assert.strictEqual(MAU_CUA_DANG['top-n'], 'top-n'); assert.strictEqual(MAU_CUA_DANG['doan-nam-gia'], 'bai-anh'); assert.strictEqual(MAU_CUA_DANG['so-sanh'], 'so-sanh'); assert.strictEqual(MAU_CUA_DANG['cau-do-meo'], 'lat-dap-an'); assert.strictEqual(MAU_CUA_DANG['tim-vat-giau'], undefined);
// top-n: tiêu đề phải có số, 3–5 mục có tên + từ khoá ảnh; ráp đề giữ thứ tự mục, nhãn = thương hiệu, slug từ tiêu đề
const deTop = { tieu_de: '3 puzzles that survive a seven hour drive', moc: 'Pack them in the glove box', muc: [{ ten: 'Crossword book', chu: 'Pencil, not pen', truy: 'crossword book car' }, { ten: 'Sudoku pad', chu: '', truy: 'sudoku pad hand' }, { ten: 'Large print word search', chu: 'Readable in a moving car', truy: 'word search puzzle page' }], ket: ['Front Porch Puzzles'], am: 'pho' as const };
const topOk = { mau: 'top-n' as const, dang_bai: 'top-n', de: deTop, title: '3 printed puzzles that survive a seven hour drive', description: 'Phones die halfway. These three printed pages last the whole trip and need no signal. Free pages here: https://pickjot.com/printables/large-print-word-search/', nhan: 'Front Porch Puzzles' };
assert.deepStrictEqual(kiemDe(topOk), []);
assert.ok(kiemDe({ ...topOk, de: { ...deTop, tieu_de: 'Puzzles for a long drive' } }).some((l) => /con số/.test(l)));
assert.ok(kiemDe({ ...topOk, de: { ...deTop, muc: deTop.muc.slice(0, 2) } }).some((l) => /3–5 mục/.test(l)));
const t = rapDe({ sp, goc, dang_bai: 'top-n', mau: 'top-n', de: deTop, chu: { title: topOk.title, description: 'Phones die halfway. Three printed pages last the whole trip.' } });
assert.strictEqual(t.mau, 'top-n'); assert.deepStrictEqual((t.de as { muc: { truy: string }[] }).muc.map((m) => m.truy), ['crossword book car', 'sudoku pad hand', 'word search puzzle page']); assert.strictEqual((t.de as { nhan: string }).nhan, 'Front Porch Puzzles'); assert.ok(!('chu' in (t.de as { muc: object[] }).muc[1]!)); assert.ok(t.slug.startsWith('top-n-37192-3-puzzles'));
assert.ok(vanHeThong(sp, 'ai-con-nho').includes('no em dashes') && vanNguoiDung(goc, 'ai-con-nho', ['x']).includes('TITLES OF EARLIER POSTS'));
const promptDaCoKhung = vanNguoiDung(goc, 'bai-link', [
  "What Hotel Payment Scams DON'T Want You to Know Before You Pay?",
  'Scam or real? This hotel booking says your room cannot be CANCELLED after 24 hours',
]);
assert.ok(promptDaCoKhung.includes('TITLE FRAME DIVERSITY') && promptDaCoKhung.includes('What Hotel Payment Scams') && promptDaCoKhung.includes('Scam or real?'), 'prompt báo cả khung tiêu đề cũ để tránh lặp cấu trúc');
// hook nguyên câu đã là tiêu đề bài cũ → dấu ngay trên dòng hook, không để lời "WORD FOR WORD" mời chép (astrolas 27/11/2026)
{ const h = [{ id: 'kenh:967', chu: 'This powerful blueprint holds the hidden secrets to your Divine Destiny.', ngay: 13, page: 'video thắng' }];
  assert.ok(vanNguoiDung(goc, 'dung-sai', [h[0]!.chu], 'en', h).includes("[ALREADY USED as this machine"), 'hook trùng tiêu đề cũ: dặn đổi chủ thể ngay trên dòng hook');
  assert.ok(!vanNguoiDung(goc, 'dung-sai', [], 'en', h).includes("[ALREADY USED as this machine"), 'hook chưa dùng: không dấu');
}
// hook CÙNG KHUNG với tiêu đề cũ (front-porch 28/11/2026: mọi hook "Only ONE says ___" của kênh) → đánh dấu ĐỔI CẤU TRÚC nhưng VẪN cho chọn mã hook
{ const h = [{ id: 'kenh:270', chu: 'Only ONE says OVERLOOK. Can you spot it in 7 seconds?', ngay: 1439, page: 'video thắng' }];
  const p = vanNguoiDung(goc, 'dung-sai', ['Only ONE says SPRING. Can you spot it in 7 seconds?'], 'en', h, new Set(['kenh:270']));
  assert.ok(p.includes('[SAME FRAME AS AN EARLIER POST'), 'cùng khung: dặn đổi câu trúc ngay trên dòng hook');
  assert.ok(p.includes('kenh:270') && p.includes('SENTENCE SHAPE'), 'vẫn đưa hook + dặn mở đầu khác khung "Only ONE says"');
  assert.ok(!vanNguoiDung(goc, 'dung-sai', [], 'en', h).includes('[SAME FRAME AS AN EARLIER POST'), 'không cùng khung: không dấu');
}
// câu nói: tiếng Việt / Anh bị chặn (khán giả nói tiếng Anh, tên góc tiếng Việt chỉ là nhãn nội bộ)
const cn = { mau: 'cau-noi' as const, dang_bai: 'cau-noi-theo-nuoc', de: { tinh_huong: 'At hotel check-in', ngon_ngu: 'Japanese', truy: 'tokyo hotel desk', cau: [{ ban_ngu: 'チェックイン', doc: 'chekku-in', nghia: 'check in' }, { ban_ngu: '予約', doc: 'yoyaku', nghia: 'reservation' }, { ban_ngu: 'ありがとう', doc: 'arigatou', nghia: 'thanks' }] }, title: 'Say these 3 lines at a Tokyo hotel desk?', description: 'Three short lines for check-in in Japan, with how to say them. https://esimfares.com/', nhan: 'esimfares.com' };
assert.deepStrictEqual(kiemDe(cn), []); assert.ok(kiemDe({ ...cn, de: { ...cn.de, ngon_ngu: 'Vietnamese', cau: [{ ban_ngu: 'Xin chào', doc: 'sin chao', nghia: 'hello' }, { ban_ngu: 'Cảm ơn', doc: 'cam on', nghia: 'thanks' }, { ban_ngu: 'Đặt phòng', doc: 'dat phong', nghia: 'booking' }] } }).some((l) => /tiếng điểm đến/.test(l)));
// chữ đăng tiếng Việt bị chặn (29/10/2026 Sidecue dung-sai-40165 ra tiếng Việt vẫn DUYỆT); góc tiếng Việt → prompt dặn dịch sang tiếng Anh
assert.ok(kiemDe({ ...tot, description: tot.description + ' Hãy kiểm tra giá sau thời gian thử.' }).some((l) => /tiếng Việt/.test(l)), 'chữ tiếng Việt bị chặn');
assert.ok(vanNguoiDung({ ...goc, ten: 'Ngại trả phí đăng ký định kỳ' }, 'dung-sai', []).includes('write EVERYTHING in English'), 'góc tiếng Việt: dặn viết tiếng Anh');
// lồng tiếng giải thích (bước 6, 30/10/2026): dạng → mẫu giai-thich; lời dẫn 3–6 câu, 200–550 ký tự, không link / ký hiệu
assert.equal(MAU_CUA_DANG['giai-thich-giong'], 'giai-thich');
const deGt = { truy: 'ambulance highway night', moc: 'Tanker spill ahead. Your first call?', loi: ['Tanker spill ahead. Your first call?', 'Liquid is pooling across two lanes.', 'The driver is still inside the cab.', 'Most students grab another ambulance first.', 'Wrong: call the hazmat team, because scene safety comes first.'], ket: 'Save this for exam week', canh: [{ truy: 'overturned tanker truck highway', prompt: 'slow push-in on the truck, flashing lights' }, { truy: 'chemical spill on asphalt road', prompt: 'low angle slide over the liquid' }, { truy: 'truck driver inside cab', prompt: 'slow zoom on the driver' }, { truy: 'ambulance arriving highway', prompt: 'ambulance pulls in, lights flashing' }, { truy: 'hazmat team in protective suits', prompt: 'slow walk toward camera, smoke behind' }] };
const gt = { ...tot, mau: 'giai-thich' as const, dang_bai: 'giai-thich-giong', de: deGt };
assert.deepEqual(kiemDe(gt).filter((l) => /lời dẫn|móc trên video|dòng kết/.test(l)), [], 'đề lồng tiếng đúng luật thì qua');
assert.ok(kiemDe({ ...gt, de: { ...deGt, loi: deGt.loi.slice(0, 2) } }).some((l) => /4–7 câu/.test(l)), 'thiếu câu bị chặn');
assert.ok(kiemDe({ ...gt, de: { ...deGt, loi: ['Some people want a reading.', ...deGt.loi.slice(1)] } }).some((l) => /đúng là câu hook/.test(l)), 'câu đầu không phải hook bị chặn');
assert.ok(kiemDe({ ...gt, de: { ...deGt, loi: ['Tanker spill ahead. Your first call?', 'Short.', 'Too short.', 'Still short.'] } }).some((l) => /cần 150–480/.test(l)), 'lời dẫn quá ngắn bị chặn');
assert.ok(kiemDe({ ...gt, de: { ...deGt, loi: [...deGt.loi.slice(0, 2), 'See https://x.com now.', ...deGt.loi.slice(3)] } }).some((l) => /link/.test(l)), 'link trong lời đọc bị chặn');
// máy thị trường VN (Giỗ Chạp, 31/10/2026): chữ tiếng Việt là đúng, không chặn; prompt dặn viết tiếng Việt; không bảo "dịch sang tiếng Anh"
const viet = { ...tot, title: 'Rằm tháng 10 cúng gì? 3 điều nhà nào cũng hay quên', description: 'Mâm cúng rằm tháng 10 không cần cầu kỳ, nhưng nên có hương, hoa, nước sạch và bài khấn đúng ngày. Xem bài khấn đầy đủ tại trang.' };
assert.ok(!kiemDe({ ...viet, ngon_ngu: 'vi' }).some((l) => /tiếng Việt/.test(l)), 'máy VN: chữ tiếng Việt không bị chặn');
assert.ok(kiemDe(viet).some((l) => /tiếng Việt/.test(l)), 'máy US: chữ tiếng Việt vẫn bị chặn');
assert.ok(vanHeThong({ ...sp, ngon_ngu: 'vi' }, 'top-n').includes('Vietnamese') && !vanHeThong(sp, 'top-n').includes('Vietnamese'), 'prompt theo thị trường');
assert.ok(!vanNguoiDung({ ...goc, ten: 'Chuẩn bị lễ giỗ tại nhà' }, 'top-n', [], 'vi').includes('write EVERYTHING in English'), 'máy VN: không bảo dịch sang tiếng Anh');
assert.ok(kiemDe({ ...gt, de: { ...deGt, canh: deGt.canh.slice(0, 3) } }).some((l) => /một cảnh cho mỗi câu/.test(l)), 'thiếu cảnh bị chặn');
assert.ok(kiemDe({ ...gt, de: { ...deGt, canh: [{ ...deGt.canh[0]!, truy: 'searching old records' }, ...deGt.canh.slice(1)] } }).some((l) => /đa nghĩa/.test(l)), 'từ khoá cảnh đa nghĩa bị chặn (bài #4321 ra kệ đĩa nhạc)');
// HOOK GỐC TỪ QC SPY (31/10/2026, rule quan trọng): chọn một QC, sửa nhẹ (giữ ≥ 35% chữ), không mang tên Page gốc; prompt có danh sách hook
const hk = [{ id: '3496181930676276', chu: 'Did you know that the moment you were born is the most important moment of your life?', ngay: 734, page: 'Your Astrology Reading' }];
const dungHook = { ...tot, title: 'Did you know the moment you were born is the most important moment of your life?' };
assert.ok(giuHook(dungHook.title, hk[0]!.chu) >= GIU_HOOK_TOI_THIEU, 'sửa nhẹ: giữ đủ chữ gốc');
assert.ok(giuHook('Free birth chart tools for curious people', hk[0]!.chu) < GIU_HOOK_TOI_THIEU, 'viết lại mới: không đủ chữ gốc');
assert.ok(!kiemDe({ ...dungHook, hooks: hk, hook_qc: hk[0]!.id }).some((l) => /hook QC|tên nhà quảng cáo/.test(l)), 'hook sửa nhẹ + có chữ "your" vẫn qua');
assert.ok(kiemDe({ ...dungHook, hooks: hk, hook_qc: '' }).some((l) => /chưa chọn hook QC/.test(l)), 'không chọn QC gốc bị chặn');
assert.ok(kiemDe({ ...tot, hooks: hk, hook_qc: hk[0]!.id }).some((l) => /sửa quá xa/.test(l)), 'hook viết lại quá xa bị chặn');
assert.ok(kiemDe({ ...dungHook, title: dungHook.title + ' Your Astrology Reading knows.', hooks: hk, hook_qc: hk[0]!.id }).some((l) => /tên nhà quảng cáo/.test(l)), 'mang tên Page gốc bị chặn');
assert.ok(vanNguoiDung(goc, 'top-n', [], 'en', hk).includes('3496181930676276') && vanNguoiDung(goc, 'top-n', [], 'en', hk).includes('WORD FOR WORD'), 'prompt có hook gốc + dặn giữ nguyên văn');
{ const ds = [{ id: 'kenh:931', chu: 'a', ngay: 1, page: '' }, { id: '1998170110766377', chu: 'b', ngay: 1, page: '' }];
  assert.equal(timHook(ds, '931')?.id, 'kenh:931', 'mô hình bỏ tiền tố kenh: vẫn khớp'); assert.equal(timHook(ds, '[1998170110766377]')?.id, '1998170110766377', 'có ngoặc vẫn khớp'); assert.equal(timHook(ds, 'x'), null, 'không có số thì không khớp bừa'); }
{ const ds = [{ id: 'it', chu: 'Landing in Italy? Do this before your plane touches down', ngay: 1, page: '' }, { id: 'otp', chu: 'Stay ready for every OTP when you travel abroad', ngay: 1, page: '' }];
  assert.equal(maHookKhop(ds, 'it', 'Stay ready for every OTP when you fly abroad'), 'otp', 'khai nhầm mã hook: lấy hook tiêu đề thật bám (esimfares 10/11)');
  assert.equal(maHookKhop(ds, 'it', 'Landing in Japan? Do this before your plane touches down'), 'it', 'khai đúng thì giữ');
  { const hk = 'Landing in Thailand? Do this before your plane touches down', g = ghepHook('Landing abroad? Check passport rules before checkout', hk);
    assert.equal(g[0], 'Landing in Thailand? Check passport rules before checkout', 'ghép: vế đầu hook + vế sau mô hình (esimfares 19/11)');
    assert.ok(giuHook(g[0]!, hk) >= GIU_HOOK_TOI_THIEU, 'bản ghép đạt luật giữ chữ');
    assert.deepEqual(ghepHook('No split here', hk), [], 'không tách được = không ghép'); }
  assert.equal(maHookKhop(ds, 'it', 'Totally new words here'), 'it', 'không hook nào khớp thì giữ mã cũ (kiemDe vẫn chặn)'); }
// ráp đề tự bỏ con số không có trong hook QC khỏi tiêu đề đăng, để lỗi "thêm con số" không lặp lại sau khi sinh.
{ const hk = { id: 'rates:1', chu: 'Scam or real? This hotel app says "Your reservation will be cancelled"', ngay: 10, page: 'Hotel Alerts' };
  const r = rapDe({ sp, goc, dang_bai: 'dung-sai', mau: 'lat-dap-an', de: { tieu_de: '3 scam checks', cau: [{ khang_dinh: 'A hotel app can cancel your reservation', dung: false, ly_do: 'Fake apps use urgency', truy: 'hotel phone message' }, { khang_dinh: 'Check the sender first', dung: true, ly_do: 'The sender can be spoofed', truy: 'phone sender screen' }, { khang_dinh: 'Call the hotel directly', dung: true, ly_do: 'Use a trusted number', truy: 'hotel phone call' }], ket: [], am: 'im' }, chu: { title: 'Scam or real? This hotel app says 3 reservations will be cancelled', description: 'Urgent hotel messages can be fake. Check the sender and contact the hotel through a number you find yourself.' }, hook: hk });
  assert.equal(r.dang.title, hk.chu, 'không giữ con số không có trong hook QC'); }
// BÀI LINK (18/11/2026): dòng nạp không mẫu dựng (napVideo chặn mẫu lạ), de.loai 'bai-link' + ảnh theo truy, dang.loai 'link', link ở cuối chữ, giữ hook QC
{ const hk = { id: '77', chu: 'Got this text from your hotel?', ngay: 120, page: 'X' };
  const l = rapDe({ sp, goc, dang_bai: 'bai-link', mau: 'bai-link' as never, de: { truy: 'phone message hotel' } as never, chu: { title: 'Got this text from your hotel?', description: 'Open the app you booked with first. If the stay shows confirmed, the message is fake.' }, hook: hk });
  assert.equal((l as { mau?: string }).mau, undefined, 'bài link không mang mẫu');
  assert.equal((l.de as { loai?: string }).loai, 'bai-link'); assert.equal((l.de as { truy?: string }).truy, 'phone message hotel');
  assert.equal(l.dang.loai, 'link'); assert.ok(l.dang.description?.trim().endsWith(sp.link), 'link ở cuối chữ'); assert.ok(l.slug.startsWith('link-'));
  assert.equal((l.dang as { hook?: { qc?: string } }).hook?.qc, '77'); }
// HOOK MỘT CÂU đã là tiêu đề bài cũ: ghepHook trả [] nên phải có đường ghép khác (astrolas 27/11/2026, hook "This powerful blueprint…" là tiêu đề bài 967)
{ const hook = 'This powerful blueprint holds the hidden secrets to your Divine Destiny.', cu = [hook];
  const g = ghepTieuDe(hook, ['This quiet blueprint holds the reading astrologers actually miss', 'The same chart, read with the time you were born.'], cu);
  assert.ok(g, 'hook một câu + mô hình viết lệch quá xa: vẫn ghép ra tiêu đề mới');
  assert.ok(giuHook(g!, hook) >= GIU_HOOK_TOI_THIEU, 'bản ghép giữ đủ chữ hook (≥35%)');
  assert.ok(g!.length >= 25 && g!.length <= 110 && !cu.includes(g!), 'đúng trần ký tự, không trùng tiêu đề cũ');
  assert.equal(ghepTieuDe(hook, [], cu), null, 'không có chữ mô hình thì không bịa tiêu đề');
  assert.equal(ghepTieuDe(hook, [hook], cu), null, 'chỉ có nguyên câu cũ thì không trả lại chính nó'); }
// Tiêu đề game mới phải chịu chặn cùng khung, không quay về khung cũ khi hết tổ hợp hợp lệ.
{ const khung = 'Only ONE says BIRDSONG. Can you spot it in 7 seconds? #shorts';
  const cu: string[] = [];
  let t: string | null = null;
  for (let i = 0; i < 200; i++) { t = tieuDeGame('WARBLER', khung, cu); if (t) cu.unshift(t); else break; }
  assert.ok(t === null || khuonTrung(t, cu) === null, 'không tạo thêm tiêu đề trùng khi mọi phương án bão hoà');
  const baiCu = ['Only ONE says BIRDSONG. Can you spot it in 7 seconds? #shorts', 'Only ONE says WARBLER. Can you spot it in 7 seconds? #shorts'];
  const moi = tieuDeGame('WARBLER', khung, baiCu);
  assert.ok(moi && !khuonTrung(moi, baiCu) && !loiHook([moi], khung).length, 'vẫn sinh tiêu đề đạt khi bài đã quá 3 lượt và kho mẫu cũ trùng'); }
{ const khung = 'Only ONE says THUNDER. Can you spot it in 7 seconds? #shorts';
  const daDung = ['Only ONE says BIRDSONG. Can you spot it in 7 seconds? #shorts', 'Only ONE says WARBLER. Can you spot it in 7 seconds? #shorts', 'Just one of these says WARBLER. How fast can you find it? #shorts'];
  const moi = tieuDeGame('TROWEL', khung, daDung);
  assert.ok(moi && !khuonTrung(moi, daDung) && !loiHook([moi], khung).length, 'khi câu mở và đuôi đã dùng, phải chọn phương án hoàn toàn khác khung'); }
{ const khung = 'Only ONE says THUNDER. Can you spot it in 7 seconds? #shorts';
  const daDung = ['Just one of these says TAMALES. How fast can you find it? #shorts'];
  const moi = tieuDeGame('WARBLER', khung, daDung);
  assert.ok(moi && !khuonTrung(moi, daDung) && !loiHook([moi], khung).length, 'không được giữ chung khung mở và đuôi đã bị chặn bởi bài chỉ đổi vài chữ'); }
// TIÊU ĐỀ KHÁC KHUÔN bằng mã (front-porch 28/11/2026: 38 tiêu đề "Only ONE says ___" cùng khuôn, mô hình rẻ 4 lượt vẫn đổi vài chữ)
{ const cu = Array.from({ length: 38 }, (_, i) => `Only ONE says ${'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[i % 26]!.repeat(2)}. Can you spot it in 7 seconds?`),
    hook = 'Only ONE says OVERLOOK. Can you spot it in 7 seconds?';
  assert.ok(khuonTrung('Only ONE says LARGE PRINT. Can you spot it in 7 seconds?', cu), 'đổi từ trên khuôn = cùng khung (ca gốc)');
  const t = tachTieuDe(hook, cu);
  assert.ok(t, 'khuôn bão hoà: vẫn ra được tiêu đề khác khuôn bằng mã');
  assert.strictEqual(khuonTrung(t!, cu), null, 'bản mã không còn cùng khung với 80 tên trước');
  assert.ok(giuHook(t!, hook) >= GIU_HOOK_TOI_THIEU, 'giữ đủ ≥35% chữ hook (Phòng Nội dung)');
  assert.ok(t!.length >= 25 && t!.length <= 110 && !/[—–]/.test(t!), 'đúng trần ký tự, không gạch dài');
  assert.ok(tachTieuDe(hook, []), 'kênh sạch cũng dùng được (hook lạ, chưa có tiêu đề cũ)');
  assert.ok(/^(Which one|Can you tell|How fast|Most people|One of these|Only 1 in 10|Look closely|Think you)/.test(t!), 'phải đổi CÂU MỞ, không được chỉ đổi từ trên khuôn');
  assert.ok(t!.endsWith(hook) || t!.endsWith(hook.split(/(?<=[.?!…])\s+/u).slice(1).join(' ')), 'câu mở mới chỉ được ghép THÊM phía trước, hook gốc phải còn nguyên'); }
// Lọc khuôn theo toàn bộ lịch sử tiêu đề, không chỉ 80 tiêu đề gần nhất: các bài cũ vẫn có thể làm khung bị cấm tái sinh.
{ const hook = 'Your phone setup before landing can save time on arrival.', oldFrame = 'Landing in Italy? Do this before your plane touches down';
  const cu = [...Array.from({ length: 80 }, (_, i) => `Unrelated earlier title number ${i} about travel tips`), oldFrame];
  const t = tachTieuDe(hook, cu);
  assert.ok(t, 'còn phương án khác khi gặp khung cũ ngoài 80 tiêu đề gần nhất');
  assert.strictEqual(khuonTrung(t!, cu), null, 'không tái dùng khung nằm ngoài 80 tiêu đề gần nhất'); }
// CÂU MỞ trung tính cho nội dung KHÔNG phải đố (militarycalc so-sanh-43006, 28/11/2026: ghép "Which one did you get right?" vào bài quyền lợi → "hook nhạt, rời rạc")
{ const hook = 'How Should You Factor In a Pension Into Your Net Worth Statement?',
    cu = Array.from({ length: 30 }, (_, i) => `How Should You Factor In a ${'ABCDEFGHIJ'[i % 10]} Into Your Net Worth Statement?`);
  const t = tachTieuDe(hook, cu);
  assert.ok(t, 'bài tài chính cùng khuôn: vẫn ra tiêu đề khác khuôn bằng mã');
  assert.ok(!/Which one|spot it|guess wrong|1 in 10/.test(t!), 'không ghép câu đố vui vào bài không phải đố');
  assert.ok(/^(Most people get this wrong|Here is the part most people miss|Nobody explains this part|The part nobody mentions|Here is what nobody tells you|This is the part that catches people out)/.test(t!), 'câu mở trung tính đọc được với mọi ngách');
  assert.ok(giuHook(t!, hook) >= GIU_HOOK_TOI_THIEU, 'vẫn giữ đủ ≥35% chữ hook'); }
// HOOK CỘT CHỮ: bản dựng bằng mã phải trả null khi phần CỘT (câu hỏi sau câu mở) cắt giữa từ ("How Should You Factor a Pension Into Your" — thêm câu mở "Most people
// get this wrong: How Should You Factor a Pension Into…"), mô hình cắt đuôi khi gặp chữ dính liền (militarycalc so-sanh-43006, 28/11/2026). Null thì vòng gọi
// giữ nguyên tiêu đề đã khoá (ép chép nguyên hook, mua đúng chữ) thay vì bỏ hết lượt.
{ const dong = 'More is more. 💰 Every month a claim goes unfiled, that money stays with the government — and that claim can still be filed later.';
  const t = tachTieuDe(dong, []);
  assert.ok(t === null || /[a-z]$/i.test(t), `không ra tiêu đề cắt giữa cột chữ: ${t}`); }
assert.ok(loiTruyHinh({ trai: { truy: 'service member phone app' } }).some((l) => /màn hình/.test(l)), 'từ khoá ảnh xin màn hình bị chặn (logo bên thứ ba)');
assert.deepStrictEqual(loiTruyHinh({ trai: { truy: 'military family paperwork' }, phai: { truy: 'veteran at desk' } }), [], 'tả cảnh thật qua');
{ const t = tachTieuDe('MOST MILITARY SPOUSES DON\'T REALIZE THIS', []);
  assert.ok(t, 'hook không ? / số vẫn ra tiêu đề');
  assert.ok(/[?!]|\d/.test(t!), `tiêu đề phải có câu hỏi / con số (Phòng Nội dung): ${t}`); }
// TIÊU ĐỀ GAME mang TỪ CỦA ĐỀ, không mang từ của khung video thắng (front-porch #2087 05/12/2026: đề DASHBOARD, tiêu đề "Only ONE says CARDBOARD")
{ const cu = Array.from({ length: 38 }, (_, i) => `Only ONE says ${'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[i % 26]!.repeat(2)}. Can you spot it in 7 seconds?`),
    khung = 'Only ONE says CARDBOARD. Can you spot it in 7 seconds? #shorts';
  for (const ten of [cu, []]) { const t = tieuDeGame('DASHBOARD', khung, ten);
    assert.ok(!/CARDBOARD/i.test(t), `tiêu đề không còn từ của khung cũ: ${t}`);
    assert.ok(/DASHBOARD/.test(t) || !/Only ONE says/.test(t), `có "Only ONE says" thì phải là từ của đề: ${t}`); }
  assert.strictEqual(tieuDeGame('DASHBOARD', khung, []), 'Only ONE says DASHBOARD. Can you spot it in 7 seconds? #shorts', 'khung chưa bão hoà: chỉ đổi từ'); }
{ const khung = 'Only ONE says BIRDSONG. Can you spot it in 7 seconds? #shorts';
  const t = tieuDeGame('WARBLER', khung, [khung]);
  assert.ok(t && !khuonTrung(t, [khung]), `khung cùng dạng đã có thì phải đổi cả cấu trúc: ${t}`);
  assert.ok(/WARBLER/.test(t), `tiêu đề mới vẫn nêu đúng từ đích: ${t}`); }
// KHUNG BÃO HOÀ cả câu mở lẫn đuôi (front-porch #2087–2091 05/12/2026: tên cũ có "Most people guess wrong on this one. Can you spot it in 7 seconds?"
// → tachTieuDe trả null, 5 bài về khung cũ, Phòng Nội dung chặn). Chạy 40 bài liền, mỗi tên vào tenCu ngay: tên nào cũng không trùng khung 80 tên trước,
// vẫn đủ chữ hook, không thêm số, có từ của đề.
{ const khung = 'Only ONE says CARDBOARD. Can you spot it in 7 seconds? #shorts';
  const ten = ['Most people guess wrong on this one. Can you spot it in 7 seconds?', 'Only ONE says BIRDSONG. Can you spot it in 7 seconds? #shorts'];
  const tu = 'DASHBOARD PISTON SEDAN TAILFIN GEARSHIFT HUBCAP BUMPER MUFFLER CHROME FENDER RADIATOR SPARKPLUG CLUTCH TIRES WIPER HEADLAMP TRUNK HOOD GRILLE AXLE'.split(' ');
  for (let i = 0; i < 40; i++) { const d = tu[i % tu.length]!, t = tieuDeGame(d, khung, ten);
    assert.ok(!khuonTrung(t, ten.slice(0, 80)), `bài ${i} (${d}) trùng khung: ${t} ~ ${khuonTrung(t, ten.slice(0, 80))}`);
    // thước của Phòng Nội dung: hook GỐC nguyên chữ (CARDBOARD giữ nguyên), không phải khung đã thay từ (front-porch #2304 CUPCAKES 25% < 35%)
    assert.deepStrictEqual(loiHook([t], khung), [], `bài ${i} lệch hook: ${t}`);
    assert.ok(t.includes(d) && t.length <= 100, `bài ${i} thiếu từ / quá dài: ${t}`); ten.unshift(t); } }
// GỐC esimfares-before-you-land 08/12/2026 (lam-tuong-19254): tachTieuDe cắt "down" khỏi "touches down" — catLung phải chặn cụt lửng
{ const hk = 'Landing in Italy? Do this before your plane touches down';
  assert.strictEqual(catLung('The part nobody mentions: Do this before your plane touches', hk), true, 'tiêu đề cụt giữa cụm của hook phải bị chặn');
  assert.strictEqual(catLung('The part nobody mentions: Do this before your plane touches down', hk), false, 'đủ đuôi hook thì qua'); }
assert.deepEqual(xepItTruoc(['lam-tuong', 'dung-sai', 'top-n', 'canh-dong'], new Map([['lam-tuong', 130], ['dung-sai', 52], ['top-n', 3]])), ['canh-dong', 'top-n', 'dung-sai', 'lam-tuong'], 'dạng ít bài lên trước, dạng nhiều xuống cuối');
assert.deepEqual(xepItTruoc(['a', 'b', 'c'], new Map()), ['a', 'b', 'c'], 'chưa có bài nào: giữ thứ tự gốc');
{ const k = (c: string) => ({ chu: c });
  assert.deepEqual(giuMotMoiKhung([k('Landing in Egypt? Do this before your plane touches down'), k('Landing in Thailand? Do this before your plane touches down'), k('Flying to Dubai on points? Don\'t let the layover cost you in roaming'), k('Landing in Italy? Do this before your plane touches down'), k('Flying to Dubai on points? Don\'t let the layover cost you in roaming')]).map((x) => x.chu),
    ['Landing in Egypt? Do this before your plane touches down', 'Flying to Dubai on points? Don\'t let the layover cost you in roaming'], 'mỗi khung câu chỉ giữ hook đứng trước, câu trùng nguyên văn cũng bỏ'); }
console.log('may-de: phần thuần đạt');
