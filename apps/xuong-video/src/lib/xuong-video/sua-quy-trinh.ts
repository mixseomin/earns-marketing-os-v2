// tra-repo-ok: mã dán keo nội bộ — nối các hàm sửa đã có (hau-ky, kiem-nguoi-xem, claude) vào nút "Máy sửa" của từng mục Quy trình.
// 🛠 MÁY SỬA một mục Quy trình chưa đạt (studio2 › Quy trình, anh 30/11/2026: "mọi cảnh báo đều phải có giải pháp = AI đi kèm").
// MỘT chỗ chọn cách sửa theo khoá mục (quy-trinh.ts › quyTrinh): bước 0đ của máy trước (khớp giọng, đa dạng máy, nhịp hành động),
// còn lại một lượt AI rẻ — chọn kỹ thuật thiếu (cỡ cảnh / chuyển cảnh / tiếng) hoặc viết lại đúng các shot máy chấm báo lỗi.
// Mọi thứ ghi đều chụp trước (↶ Hoàn tác).
import 'server-only';
import { sql } from 'drizzle-orm';
import { z } from 'zod/v4';
import type { MucQt } from './quy-trinh';
import { boiCanhTap, mapCanh, ghiTienChu, type Db, type Row } from './doc-db';
import { locNhanh, docKinhThanh, giayPhat, type PhanCanh } from './kieu';
import { nhipCua, type NhipKb } from './cham-kich-ban';
import type { Beat } from './dien-anh';
import { chupTruoc } from './hoan-tac';
import { sinhJson } from './claude';
import { dsTheoNhom, kyThuat, type NhomKyThuat, type TheLoai } from './dien-anh';
import { khopGiongTap, nhipHanhDongTap, daDangMayTapDb } from './hau-ky';
import { suaTapTheoLoi } from './kiem-nguoi-xem';
import { nhayHinh, TIEN_TO_VAI_KE } from './nhip-hinh';
import { chuThe } from './bo-set-3d';
import type { KyThuatShot } from './dien-anh';

export type KqSuaQt = { ok: true; bao: string } | { ok: false; loi: string };

/** Mục mà nút riêng của nó đã là cách sửa bằng máy (sinh keyframe / giọng / ảnh mẫu, ✍ sửa theo người xem) — "Máy sửa" không lặp lại. */
export const QT_CO_NUT_RIENG = new Set(['keyframe', 'giong', 'mau_doi_tuong', 'mau_boi_canh', 'nguoi_xem']);

type NhomChon = Extract<NhomKyThuat, 'co_canh' | 'chuyen_canh' | 'am_thanh'>;
const TEN_NHOM: Record<NhomChon, string> = { co_canh: 'cỡ cảnh', chuyen_canh: 'chuyển cảnh sang shot sau', am_thanh: 'tiếng hiệu ứng ở điểm cắt vào shot' };

/** AI chọn kỹ thuật còn TRỐNG cho từng shot, chỉ từ thư viện (key lạ bị bỏ); shot đã có giữ nguyên. Trả số shot đã ghi. */
async function chonKyThuatThieu(db: Db, tapId: number, nguoi: string, nhom: NhomChon[]): Promise<{ ok: true; n: number } | { ok: false; loi: string }> {
  const bc = await boiCanhTap(db, tapId);
  if (!bc) return { ok: false, loi: 'không thấy tập' };
  const canh = locNhanh(((await db.execute(sql`SELECT * FROM xv_canh WHERE tap_id = ${tapId} ORDER BY thu_tu, id`)) as unknown as Row[]).map(mapCanh), 'A');
  if (!canh.length) return { ok: false, loi: 'tập chưa tách cảnh' };
  const tl = (docKinhThanh(bc.kt).the_loai || undefined) as TheLoai | undefined;
  const can = (c: (typeof canh)[number], i: number, n: NhomChon) => (n === 'co_canh' ? !c.ky_thuat?.co_canh : n === 'chuyen_canh' ? i < canh.length - 1 && !c.ky_thuat?.chuyen_canh : i > 0 && !(c.ky_thuat?.am_thanh ?? []).length);
  const thu = nhom.filter((n) => canh.some((c, i) => can(c, i, n)));
  if (!thu.length) return { ok: true, n: 0 };
  const thuVien = thu.map((n) => `${TEN_NHOM[n]} (${n}): ${dsTheoNhom(n, tl).slice(0, 40).map((x) => `${x.key} = ${x.ten}`).join('; ')}`).join('\n');
  const bang = canh.map((c, i) => `#${c.thu_tu} [${c.phan_doan || '—'}] ${c.hanh_dong_vi || c.hanh_dong}${c.ky_thuat?.co_canh ? ` · cỡ ${c.ky_thuat.co_canh}` : ''}${c.ky_thuat?.chuyen_canh ? ` · chuyển ${c.ky_thuat.chuyen_canh}` : ''} · cần: ${thu.filter((n) => can(c, i, n)).join(', ') || '—'}`).join('\n');
  const KHUON = z.object({ shot: z.array(z.object({ so: z.number(), co_canh: z.string(), chuyen_canh: z.string(), am_thanh: z.array(z.string()) })) });
  const r = await sinhJson({ schema: KHUON, ten: 'sua-qt-ky-thuat', max_tokens: 3000,
    system: `Bạn là đạo diễn dựng phim ngắn. Điền ĐÚNG các ô "cần" của từng shot bằng key trong thư viện (không bịa key). Ô không cần thì để rỗng.
- co_canh: cỡ cảnh hợp hành động, shot liền nhau không cùng cỡ.
- chuyen_canh: kiểu nối từ shot này sang shot sau; đổi phân cảnh / thời gian / nơi chốn thì dùng chuyển cảnh có nghĩa, cùng mạch thì cắt thẳng; ít nhất một phần ba điểm cắt phải có chuyển cảnh không phải cắt thẳng.
- am_thanh: 1 tiếng hiệu ứng ngay lúc vào shot (đập, vút, dâng…) khớp hành động; điểm cắt nào cũng nên có.
THƯ VIỆN:\n${thuVien}`,
    user: `CÁC SHOT:\n${bang}` });
  if (!r.ok) return { ok: false, loi: `máy AI chưa trả lời được: ${r.loi}` };
  await ghiTienChu(db, bc.tap.phim_id, `Máy sửa quy trình (kỹ thuật) · tập ${bc.tap.so}`, r.model, r.tokens);
  let n = 0;
  let nhomChup: string | undefined;
  for (const [i, c] of canh.entries()) {
    const d = r.data.shot.find((x) => Math.round(x.so) === Math.round(c.thu_tu));
    if (!d) continue;
    const kt = { ...(c.ky_thuat ?? {}) };
    let doi = false;
    if (thu.includes('co_canh') && can(c, i, 'co_canh') && kyThuat(d.co_canh, 'co_canh')) { kt.co_canh = d.co_canh; doi = true; }
    if (thu.includes('chuyen_canh') && can(c, i, 'chuyen_canh') && kyThuat(d.chuyen_canh, 'chuyen_canh')) { kt.chuyen_canh = d.chuyen_canh; doi = true; }
    const am = d.am_thanh.filter((x) => kyThuat(x, 'am_thanh')).slice(0, 2);
    if (thu.includes('am_thanh') && can(c, i, 'am_thanh') && am.length) { kt.am_thanh = am; doi = true; }
    if (!doi) continue;
    nhomChup = await chupTruoc(db, { bang: 'xv_canh', id: c.id, cot: ['ky_thuat'], moTa: 'máy sửa quy trình — kỹ thuật', nguoi, nhom: nhomChup });
    await db.execute(sql`UPDATE xv_canh SET ky_thuat = ${JSON.stringify(kt)}::jsonb, updated_at = now() WHERE id = ${c.id}`);
    n++;
  }
  return { ok: true, n };
}

/** Viết lại đúng các shot máy chấm báo (kịch bản, phân cảnh, tham khảo, CTA…) — lõi chung với ✍ sửa theo người xem. */
async function vietLaiTheoMuc(db: Db, tapId: number, nguoi: string, m: MucQt): Promise<KqSuaQt> {
  const vap = [...m.thieu.map((x) => `- ${x}`), `CÁCH ĐẠT: ${m.lam}`].join('\n');
  const kq = await suaTapTheoLoi(db, tapId, nguoi, { vap, moTa: `Máy sửa: ${m.ten}`,
    khung: { vai: `theo báo cáo của máy chấm quy trình sản xuất: mục "${m.ten}" chưa đạt ở các điểm được liệt kê`, nhan: 'MÁY CHẤM BÁO CHƯA ĐẠT' } });
  if (!kq.ok) return kq;
  const d = kq.data;
  return { ok: true, bao: `Sửa ${d.sua} shot${d.them ? `, thêm ${d.them} shot` : ''}${d.canHinh.length ? ` · ${d.canHinh.length} shot cần sinh lại hình` : ''}${d.canGiong ? ` · ${d.canGiong} dòng cần sinh lại giọng` : ''}${d.ghi_chu ? ` — ${d.ghi_chu}` : ''}` };
}

/** Brief trống → AI viết brief từ tóm tắt + kịch bản đang có của tập (không bịa ngoài). */
async function vietBrief(db: Db, tapId: number, nguoi: string): Promise<KqSuaQt> {
  const bc = await boiCanhTap(db, tapId);
  if (!bc) return { ok: false, loi: 'không thấy tập' };
  const canh = locNhanh(((await db.execute(sql`SELECT * FROM xv_canh WHERE tap_id = ${tapId} ORDER BY thu_tu, id`)) as unknown as Row[]).map(mapCanh), 'A');
  const nguon = [bc.tap.tom_tat && `Tóm tắt: ${bc.tap.tom_tat}`, bc.tap.kich_ban && `Kịch bản: ${bc.tap.kich_ban.slice(0, 4000)}`, canh.length && `Shot: ${canh.map((c) => c.hanh_dong_vi || c.hanh_dong).join(' | ').slice(0, 3000)}`].filter(Boolean).join('\n');
  if (!nguon) return { ok: false, loi: 'tập chưa có tóm tắt / kịch bản / shot nào để viết brief — viết kịch bản trước' };
  const r = await sinhJson({ schema: z.object({ brief: z.string() }), ten: 'sua-qt-brief', max_tokens: 800,
    system: 'Viết BRIEF tiếng Việt cho tập phim ngắn, 3 dòng: "Mục tiêu: …", "Người xem: …", "Thông điệp chính: …". Chỉ suy từ nội dung đã cho, không bịa chi tiết mới.', user: nguon });
  if (!r.ok) return { ok: false, loi: `máy AI chưa trả lời được: ${r.loi}` };
  await ghiTienChu(db, bc.tap.phim_id, `Máy sửa quy trình (brief) · tập ${bc.tap.so}`, r.model, r.tokens);
  await chupTruoc(db, { bang: 'xv_tap', id: tapId, cot: ['brief'], moTa: 'máy sửa quy trình — viết brief', nguoi });
  await db.execute(sql`UPDATE xv_tap SET brief = ${r.data.brief.trim()}, updated_at = now() WHERE id = ${tapId}`);
  return { ok: true, bao: 'Đã viết brief từ tóm tắt + kịch bản của tập' };
}

/** CẤU TRÚC 5 NHỊP (mục Kịch bản: "thiếu nhịp …" / "lật ngược bắt đầu ở X% — quá sớm/muộn", "giải pháp … quá muộn"): máy chấm đọc nhịp từ beat của
 *  phân cảnh + thời điểm shot đầu của phân cảnh lật ngược, nên viết lại câu chữ shot không bao giờ sửa được. Bước này:
 *  1. AI đọc nội dung từng shot, CHIA LẠI tập thành 5 đoạn liền nhau đúng nhịp (hook → vấn đề → leo thang → lật ngược → kết) — nhãn theo nội dung thật, không dời cú lật cho đẹp số;
 *  2. đo lại vị trí cú lật; phim truyện mà còn sớm (< 55%) thì chèn shot LEO THANG ngay trước cú lật (lõi suaTapTheoLoi), phim QC mà giải pháp muộn (> 50%) thì gọn đoạn trước.
 *  Phân cảnh cũ bị tách thì đoạn sau chép khung (nơi, lúc, ánh sáng…) của đoạn gốc, bỏ kịch bản/gag để khỏi lặp. Chụp trước xv_tap + phan_doan từng shot. */
const NHAN_NHIP: Record<NhipKb, { truyen: string; qc: string }> = { hook: { truyen: 'Hook', qc: 'Hook' }, van_de: { truyen: 'Vấn đề', qc: 'Nỗi đau' }, leo_thang: { truyen: 'Leo thang', qc: 'Khuấy' }, lat_nguoc: { truyen: 'Lật ngược', qc: 'Giải pháp' }, ket: { truyen: 'Kết / móc', qc: 'Ưu đãi + CTA' } };
const THU_NHIP: NhipKb[] = ['hook', 'van_de', 'leo_thang', 'lat_nguoc', 'ket'];
async function docCanhA(db: Db, tapId: number) {
  return locNhanh(((await db.execute(sql`SELECT * FROM xv_canh WHERE tap_id = ${tapId} ORDER BY thu_tu, id`)) as unknown as Row[]).map(mapCanh), 'A');
}
/** Tỉ lệ thời điểm shot đầu của phân cảnh lật ngược trên cả tập (null = chưa có phân cảnh lật ngược). */
const viTriLat = <C extends { thu_tu: number; phan_doan: string; phat_s: number | null; thoi_luong_s: number }>(pc: Pick<PhanCanh, "ten" | "beat">[], canh: C[]) => {
  const lat = new Set(pc.filter((p) => nhipCua(p.beat) === 'lat_nguoc').map((p) => p.ten));
  const tong = canh.reduce((a, c) => a + giayPhat(c), 0); let t = 0;
  for (const c of canh) { if (lat.has(c.phan_doan)) return { r: tong ? t / tong : 0, t, tong, so: c }; t += giayPhat(c); }
  return null;
};
async function chiaNhip(db: Db, tapId: number, nguoi: string): Promise<KqSuaQt> {
  const bc = await boiCanhTap(db, tapId);
  if (!bc) return { ok: false, loi: 'không thấy tập' };
  const laQc = bc.loai === 'quang_cao';
  const canh = await docCanhA(db, tapId);
  if (canh.length < 5) return { ok: false, loi: 'tập dưới 5 shot — chưa đủ để chia 5 nhịp, viết thêm kịch bản trước' };
  const nhan = (k: NhipKb) => NHAN_NHIP[k][laQc ? 'qc' : 'truyen'];
  let t = 0;
  const bang = canh.map((c) => { const s = `#${c.thu_tu} [${c.phan_doan || '—'} · giây ${Math.round(t)}–${Math.round((t += giayPhat(c)))}] ${c.hanh_dong_vi || c.hanh_dong}${c.thoai.length ? ` · LỜI: ${c.thoai.map((d) => d.loi).join(' | ')}` : ''}`; return s; }).join('\n');
  const KHUON = z.object({ doan: z.array(z.object({ nhip: z.enum(THU_NHIP), ten: z.string(), tu_so: z.number(), mo_ta: z.string(), cam_xuc: z.number() })), ghi_chu: z.string() });
  const r = await sinhJson({ schema: KHUON, ten: 'sua-qt-nhip', max_tokens: 1500,
    system: `Bạn là biên kịch phim ngắn. Chia tập thành ĐÚNG 5 đoạn liền nhau theo thứ tự: ${THU_NHIP.map((k) => `${k} (${nhan(k)})`).join(' → ')}.
- Mỗi đoạn bắt đầu ở shot "tu_so"; đoạn hook bắt đầu ở shot đầu; tu_so tăng dần, mỗi đoạn ít nhất 1 shot.
- Đặt ranh giới THEO NỘI DUNG THẬT của shot: ${laQc ? 'giải pháp = shot sản phẩm/cách giải xuất hiện lần đầu' : 'lật ngược = shot kỳ vọng bị lật lần đầu (sự thật lộ ra / bước ngoặt)'}; leo thang = các shot dồn ép trước đó; kết = phần đọng lại / móc.
- Nếu nội dung không có đoạn leo thang riêng, vẫn tách các shot dồn nén sát trước cú lật thành đoạn leo thang (ít nhất 1 shot).
- ten: tên phân cảnh ngắn tiếng Việt (2–4 chữ) theo nội dung đoạn; mo_ta: một câu tóm đoạn; cam_xuc: −5…5.
- ghi_chu: một câu tiếng Việt nói đã chia thế nào.`,
    user: `CÁC SHOT (phân cảnh hiện tại trong ngoặc):\n${bang}` });
  if (!r.ok) return { ok: false, loi: `máy AI chưa trả lời được: ${r.loi}` };
  await ghiTienChu(db, bc.tap.phim_id, `Máy sửa quy trình (chia 5 nhịp) · tập ${bc.tap.so}`, r.model, r.tokens);
  // Chuẩn hoá: đúng thứ tự 5 nhịp, tu_so là số shot có thật, tăng dần, đoạn đầu ở shot đầu.
  const soShot = canh.map((c) => Math.round(c.thu_tu));
  const doan = THU_NHIP.map((k) => r.data.doan.find((d) => d.nhip === k)).filter((d): d is NonNullable<typeof d> => !!d);
  if (doan.length !== 5) return { ok: false, loi: 'AI chia thiếu nhịp — bấm lại' };
  const viTri = doan.map((d, i) => (i === 0 ? 0 : soShot.findIndex((s) => s >= Math.round(d.tu_so))));
  if (viTri.some((v, i) => v < 0 || (i > 0 && v <= viTri[i - 1]!))) return { ok: false, loi: `AI chia ranh giới không hợp lệ (${doan.map((d) => `#${d.tu_so}`).join(' → ')}) — bấm lại` };
  // Phân cảnh mới: chép khung của phân cảnh cũ chứa shot đầu đoạn; phân cảnh cũ đã dùng thì bỏ kịch bản / gag / intro.
  const cu = new Map(bc.tap.phan_canh.map((p) => [p.ten, p]));
  const daDung = new Set<string>();
  const tenDung = new Set<string>();
  const pcMoi: PhanCanh[] = doan.map((d, i) => {
    const goc = cu.get(canh[viTri[i]!]!.phan_doan);
    let ten = d.ten.trim() || nhan(d.nhip); while (tenDung.has(ten)) ten += ' ·'; tenDung.add(ten);
    const lan2 = !!goc && daDung.has(goc.ten); if (goc) daDung.add(goc.ten);
    const khung: PhanCanh = goc ? { ...goc } : { ten, beat: '', muc_tieu: '', xung_dot: '', an_y: '', nhip: '', cam_xuc_dau: 0, cam_xuc_cuoi: 0 };
    if (lan2) { khung.kich_ban = []; delete khung.gag; delete khung.intro; khung.lien_truoc = true; }
    return { ...khung, ten, beat: nhan(d.nhip), muc_tieu: lan2 || !khung.muc_tieu ? d.mo_ta : khung.muc_tieu };
  });
  const beats: Beat[] = doan.map((d) => ({ ten: nhan(d.nhip), mo_ta: d.mo_ta.trim(), cam_xuc: Math.max(-5, Math.min(5, Math.round(d.cam_xuc))) }));
  const nhom = await chupTruoc(db, { bang: 'xv_tap', id: tapId, cot: ['phan_canh', 'beats'], moTa: 'máy sửa quy trình — chia 5 nhịp', nguoi });
  await db.execute(sql`UPDATE xv_tap SET phan_canh = ${JSON.stringify(pcMoi)}::jsonb, beats = ${JSON.stringify(beats)}::jsonb, updated_at = now() WHERE id = ${tapId}`);
  let doi = 0;
  for (const [j, c] of canh.entries()) {
    const i = viTri.reduce((a, v, k) => (j >= v ? k : a), 0);
    const ten = pcMoi[i]!.ten; if (c.phan_doan === ten) continue;
    await chupTruoc(db, { bang: 'xv_canh', id: c.id, cot: ['phan_doan'], moTa: 'chia 5 nhịp', nguoi: '', nhom });
    await db.execute(sql`UPDATE xv_canh SET phan_doan = ${ten}, updated_at = now() WHERE id = ${c.id}`);
    doi++;
  }
  const bao = [`AI chia lại 5 nhịp (${doan.map((d) => `${nhan(d.nhip)} #${d.tu_so}`).join(' → ')}), ${doi} shot đổi phân cảnh`];
  // Đo lại cú lật; lệch khung thì sửa bằng nội dung (chèn leo thang / gọn đoạn trước giải pháp) — không dời nhãn cho đẹp số.
  const lat = viTriLat(pcMoi, await docCanhA(db, tapId));
  if (lat && (laQc ? lat.r > 0.5 : lat.r < 0.55)) {
    const can = laQc ? Math.ceil(lat.t - 0.45 * lat.tong) : Math.ceil((0.6 * lat.tong - lat.t) / 0.4);
    const vap = laQc
      ? `- Giải pháp (sản phẩm) bắt đầu ở shot #${lat.so.thu_tu}, giây ${Math.round(lat.t)}/${Math.round(lat.tong)} (${Math.round(lat.r * 100)}%) — quá muộn.\nCÁCH ĐẠT: rút gọn các shot TRƯỚC #${lat.so.thu_tu} (bớt khoảng ${can}s: câu ngắn lại, gộp ý lặp) để giải pháp tới trước nửa phim. Không đổi shot giải pháp trở đi.`
      : `- Cú lật ngược bắt đầu ở shot #${lat.so.thu_tu}, giây ${Math.round(lat.t)}/${Math.round(lat.tong)} (${Math.round(lat.r * 100)}%) — quá sớm, chưa đủ leo thang.\nCÁCH ĐẠT: CHÈN thêm khoảng ${can}s shot LEO THANG (2–4 shot: mỗi lần thử tệ hơn, áp lực dồn lên, đồng hồ đếm ngược) ngay TRƯỚC shot #${lat.so.thu_tu}, nối mạch với shot đứng trước. Không đổi nội dung cú lật và các shot sau nó.`;
    const kq = await suaTapTheoLoi(db, tapId, nguoi, { vap, moTa: laQc ? 'Máy sửa: giải pháp tới sớm' : 'Máy sửa: thêm leo thang trước cú lật',
      khung: { vai: 'theo báo cáo của máy chấm quy trình: vị trí cú lật trong tập lệch khung chuẩn', nhan: 'MÁY CHẤM BÁO CHƯA ĐẠT' } });
    if (!kq.ok) return { ok: false, loi: `${bao[0]} · nhưng chưa ${laQc ? 'gọn được đoạn trước giải pháp' : 'chèn được leo thang'}: ${kq.loi}` };
    const sau = viTriLat(pcMoi, await docCanhA(db, tapId));
    bao.push(`${laQc ? 'gọn' : 'chèn'} ${kq.data.them ? `${kq.data.them} shot leo thang` : `${kq.data.sua} shot`} → cú lật ở ${sau ? Math.round(sau.r * 100) : '?'}%${kq.data.canHinh.length ? ` · ${kq.data.canHinh.length} shot cần sinh hình` : ''}${kq.data.canGiong ? ` · ${kq.data.canGiong} dòng cần sinh giọng` : ''}`);
  }
  return { ok: true, bao: bao.join(' · ') };
}


/** SỬA 0đ THẺ SHOT (vai kể + luật 30°) — đổi ĐÚNG ô thẻ của shot phạm luật, không viết lại chữ shot (viết lại là AI, đắt, và đổi cả câu chuyện):
 *  - phân cảnh ≥ 3 shot chưa có tổng thể / thiết lập → shot rộng nhất (ưu tiên shot mà chữ đã nói "toàn cảnh / reveal / master") nhận vai tổng thể, cỡ gần thì đưa về ws;
 *  - 3 shot đầu chưa có thiết lập / dấu thời gian → shot đầu nhận vai thiết lập;
 *  - cả tập thiếu phản ứng / tâm trạng → một shot hành động có vai trùng nhận vai đó;
 *  - hai shot liền cùng người · cùng cỡ · cùng góc (nhayHinh — cùng điều kiện với cổng) → shot sau đổi cỡ 2 bậc (người) hoặc đổi góc máy (đồ vật / cỡ đặc biệt).
 *  Shot giữ vai mà cả tập chỉ có một lần thì không bị lấy. Trả số shot đã đổi. */
const THANG_CO = ['ews', 'ws', 'ms', 'mcu', 'cu', 'ecu'];
const RONG_THU = ['ews', 'ws', 'two', 'ms', 'ots', 'mcu', 'pov', 'cu', 'insert', 'ecu'];
const CHU_TONG_THE = /toàn cảnh|tổng thể|cả căn|cả khu|wide|establish|reveal|spatial|master/i;
export async function suaTheShot(db: Db, tapId: number, nguoi: string): Promise<{ ok: true; n: number; bao: string[] } | { ok: false; loi: string }> {
  const canh = locNhanh(((await db.execute(sql`SELECT * FROM xv_canh WHERE tap_id = ${tapId} ORDER BY thu_tu, id`)) as unknown as Row[]).map(mapCanh), 'A');
  if (!canh.length) return { ok: false, loi: 'tập chưa tách cảnh' };
  const kt: KyThuatShot[] = canh.map((c) => ({ ...(c.ky_thuat ?? {}) }));
  const doi = new Set<number>(); const bao: string[] = [];
  const dem = (v: string) => kt.filter((k) => k.vai === v).length;
  const layDuoc = (i: number) => !kt[i]!.vai || dem(kt[i]!.vai!) > 1 || !['phan_ung', 'tam_trang', 'nguoi_thu_ba', 'chu_quan', 'thiet_lap', 'thoi_gian', 'tong_the'].includes(kt[i]!.vai!);
  const chu = (i: number) => `${canh[i]!.canh ?? ''} ${canh[i]!.hanh_dong ?? ''}`;
  if (canh.length >= 6) {
    if (![0, 1, 2].some((i) => ['thiet_lap', 'thoi_gian'].includes(kt[i]?.vai ?? ''))) { kt[0]!.vai = 'thiet_lap'; doi.add(0); bao.push(`#${canh[0]!.thu_tu} → vai thiết lập`); }
    const pc = new Map<string, number[]>(); canh.forEach((c, i) => { if (c.phan_doan) pc.set(c.phan_doan, [...(pc.get(c.phan_doan) ?? []), i]); });
    for (const [ten, is] of pc) {
      if (is.length < 3 || is.some((i) => ['tong_the', 'thiet_lap'].includes(kt[i]!.vai ?? ''))) continue;
      const ung = is.filter(layDuoc); if (!ung.length) continue;
      const diem = (i: number) => (CHU_TONG_THE.test(chu(i)) ? -100 : 0) + Math.max(0, RONG_THU.indexOf(kt[i]!.co_canh ?? 'ms'));
      const i = [...ung].sort((a, b) => diem(a) - diem(b) || a - b)[0]!;
      kt[i]!.vai = 'tong_the'; if (!['ews', 'ws', 'two'].includes(kt[i]!.co_canh ?? '')) kt[i]!.co_canh = 'ws';
      doi.add(i); bao.push(`#${canh[i]!.thu_tu} → tổng thể của "${ten}"`);
    }
    for (const v of ['phan_ung', 'tam_trang'] as const) {
      if (dem(v) || !kt.some((k) => k.vai === 'hanh_dong')) continue;
      const i = kt.findIndex((k, j) => k.vai === 'hanh_dong' && dem('hanh_dong') > 1 && (v === 'phan_ung' ? ['cu', 'mcu', 'ecu'] : ['ws', 'ews', 'ms']).includes(k.co_canh ?? '') && !doi.has(j));
      if (i < 0) continue; kt[i]!.vai = v; doi.add(i); bao.push(`#${canh[i]!.thu_tu} → vai ${v === 'phan_ung' ? 'phản ứng' : 'tâm trạng'}`);
    }
  }
  const cu = (i: number) => (canh[i]!.may_3d ? chuThe(canh[i]!.may_3d!) : null);
  const cungNguoi = (a: number, b: number) => { const x = cu(a), y = cu(b); return !x?.length || !y?.length || x.some((z) => y.includes(z)); };
  for (let i = 1; i < canh.length; i++) {
    if (!nhayHinh(kt[i - 1]!, kt[i]!, cungNguoi(i - 1, i))) continue;
    const b = kt[i]!; const sau = kt[i + 1]; const vt = THANG_CO.indexOf(b.co_canh ?? '');
    const coMoi = vt >= 0 ? [vt - 2, vt + 2].map((j) => THANG_CO[j]).filter((x): x is string => !!x && x !== sau?.co_canh && !(x === 'ews' && b.vai !== 'thiet_lap'))[0] : undefined;
    if (coMoi && !['ecu'].includes(b.co_canh ?? '')) { bao.push(`#${canh[i]!.thu_tu} cỡ ${b.co_canh} → ${coMoi} (luật 30°)`); b.co_canh = coMoi; }
    else { const g = ['ngang', 'cao', 'thap', 'tren_xuong'].find((x) => x !== (b.goc ?? 'ngang') && x !== (sau?.goc ?? '')) ?? 'cao'; bao.push(`#${canh[i]!.thu_tu} góc ${b.goc ?? 'ngang'} → ${g} (luật 30°)`); b.goc = g; }
    doi.add(i);
  }
  let nhom: string | undefined;
  for (const i of doi) {
    nhom = await chupTruoc(db, { bang: 'xv_canh', id: canh[i]!.id, cot: ['ky_thuat'], moTa: 'máy sửa quy trình — thẻ shot (vai kể · luật 30°)', nguoi, nhom });
    await db.execute(sql`UPDATE xv_canh SET ky_thuat = ${JSON.stringify(kt[i])}::jsonb, updated_at = now() WHERE id = ${canh[i]!.id}`);
  }
  return { ok: true, n: doi.size, bao };
}

/** Sửa một mục theo khoá. `goiNhac` / `goiPhongCach` do server action truyền vào (đi qua đường có sẵn, tính tiền đúng chỗ). */
export async function suaMucQt(db: Db, tapId: number, nguoi: string, m: MucQt, o: { goiNhac: () => Promise<KqSuaQt>; goiPhongCach: () => Promise<KqSuaQt>; goiLogline: () => Promise<KqSuaQt> }): Promise<KqSuaQt> {
  if (m.ok) return { ok: true, bao: 'Mục này đã đạt' };
  if (QT_CO_NUT_RIENG.has(m.key)) return { ok: false, loi: 'mục này sửa bằng nút sinh riêng của nó (cạnh mục)' };
  switch (m.key) {
    case 'brief': return vietBrief(db, tapId, nguoi);
    case 'phong_cach': return o.goiPhongCach();
    case 'nhac': return o.goiNhac();
    case 'tieng': {
      const r = await khopGiongTap(db, tapId, nguoi);
      return r.ok ? { ok: true, bao: `Khớp giây theo giọng: đổi ${r.data.doi} shot${r.data.thieu ? ` · còn ${r.data.thieu} dòng chưa có giọng (sinh giọng trước)` : ''}` } : r;
    }
    case 'sfx': case 'chuyen_canh': {
      const r = await chonKyThuatThieu(db, tapId, nguoi, [m.key === 'sfx' ? 'am_thanh' : 'chuyen_canh']);
      if (!r.ok) return r;
      const nh = await nhipHanhDongTap(db, tapId, nguoi);
      return { ok: true, bao: `AI chọn ${m.key === 'sfx' ? 'tiếng hiệu ứng' : 'chuyển cảnh'} cho ${r.n} shot${nh.ok && nh.data.impact ? ` · ⚡ thêm ${nh.data.impact} nhịp hành động` : ''}` };
    }
    case 'shot_list': {
      const r = await chonKyThuatThieu(db, tapId, nguoi, ['co_canh']);
      if (!r.ok) return r;
      const the = await suaTheShot(db, tapId, nguoi);
      const may = await daDangMayTapDb(db, tapId, nguoi);
      const n = r.n + (the.ok ? the.n : 0) + may;
      if (!n) return { ok: false, loi: 'máy chưa có cách 0đ cho lỗi này (không đổi được shot nào)' };
      return { ok: true, bao: [r.n && `AI chọn cỡ cảnh ${r.n} shot`, the.ok && the.n && the.bao.join(' · '), may && `đổi chuyển động máy ${may} shot`].filter(Boolean).join(' · ') };
    }
    case 'phan_canh': {
      // lỗi vai kể là lỗi THẺ shot → đổi thẻ 0đ trước; chỉ phần còn lại (không phải vai kể) mới viết lại shot
      const the = await suaTheShot(db, tapId, nguoi);
      const con = m.thieu.filter((x) => !x.startsWith(TIEN_TO_VAI_KE));
      if (!con.length) return the.ok && the.n ? { ok: true, bao: the.bao.join(' · ') } : { ok: false, loi: the.ok ? 'máy chưa có cách 0đ cho lỗi vai kể này' : the.loi };
      const k = await vietLaiTheoMuc(db, tapId, nguoi, { ...m, thieu: con });
      return the.ok && the.n ? (k.ok ? { ok: true, bao: `${the.bao.join(' · ')} · ${k.bao}` } : k) : k;
    }
    case 'logo': {
      const cta = m.thieu.filter((x) => x.includes('CTA'));
      if (!cta.length) return { ok: false, loi: 'logo phải là ảnh PNG nền trong của nhãn hàng — tải lên ở mục 0 Kinh thánh (máy không tự vẽ logo của nhãn thật)' };
      const kq = await vietLaiTheoMuc(db, tapId, nguoi, { ...m, thieu: cta });
      return kq.ok && m.thieu.length > cta.length ? { ok: true, bao: `${kq.bao} · logo vẫn cần tải lên ở mục 0 Kinh thánh` } : kq;
    }
    case 'kich_ban': {
      // logline nằm ở Kinh thánh, không ở shot → viết logline trước (viết lại shot không bao giờ làm mục này đạt);
      // cấu trúc (nhịp + vị trí cú lật) sửa bằng chia nhịp; phần còn lại (hook, móc…) mới viết lại shot
      const laLogline = (x: string) => /^logline\b/i.test(x.trim());
      const ll = m.thieu.filter(laLogline);
      let baoLl = '';
      if (ll.length) {
        const r = await o.goiLogline();
        if (!r.ok) return r;
        baoLl = r.bao;
        m = { ...m, thieu: m.thieu.filter((x) => !laLogline(x)) };
        if (!m.thieu.length) return r;
      }
      const ghep = (k: KqSuaQt): KqSuaQt => (baoLl ? (k.ok ? { ok: true, bao: `${baoLl} · ${k.bao}` } : { ok: false, loi: `${baoLl} · ${k.loi}` }) : k);
      const cauTruc = (x: string) => /thiếu nhịp|lật ngược bắt đầu|giải pháp \(sản phẩm\) bắt đầu/i.test(x);
      const ct = m.thieu.filter(cauTruc), con = m.thieu.filter((x) => !cauTruc(x));
      if (!ct.length) return ghep(await vietLaiTheoMuc(db, tapId, nguoi, m));
      const a = await chiaNhip(db, tapId, nguoi);
      if (!a.ok || !con.length) return ghep(a);
      const b = await vietLaiTheoMuc(db, tapId, nguoi, { ...m, thieu: con });
      return ghep(b.ok ? { ok: true, bao: `${a.bao} · ${b.bao}` } : { ok: false, loi: `${a.bao} · phần còn lại chưa sửa được: ${b.loi}` });
    }
    default: return vietLaiTheoMuc(db, tapId, nguoi, m);
  }
}
