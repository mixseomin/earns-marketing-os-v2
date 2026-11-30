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
import { locNhanh, docKinhThanh } from './kieu';
import { chupTruoc } from './hoan-tac';
import { sinhJson } from './claude';
import { dsTheoNhom, kyThuat, type NhomKyThuat, type TheLoai } from './dien-anh';
import { khopGiongTap, nhipHanhDongTap, daDangMayTapDb } from './hau-ky';
import { suaTapTheoLoi } from './kiem-nguoi-xem';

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

/** Sửa một mục theo khoá. `goiNhac` / `goiPhongCach` do server action truyền vào (đi qua đường có sẵn, tính tiền đúng chỗ). */
export async function suaMucQt(db: Db, tapId: number, nguoi: string, m: MucQt, o: { goiNhac: () => Promise<KqSuaQt>; goiPhongCach: () => Promise<KqSuaQt> }): Promise<KqSuaQt> {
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
      const may = await daDangMayTapDb(db, tapId, nguoi);
      return { ok: true, bao: `AI chọn cỡ cảnh cho ${r.n} shot · đổi chuyển động máy ${may} shot cho khỏi trùng nhịp` };
    }
    case 'logo': {
      const cta = m.thieu.filter((x) => x.includes('CTA'));
      if (!cta.length) return { ok: false, loi: 'logo phải là ảnh PNG nền trong của nhãn hàng — tải lên ở mục 0 Kinh thánh (máy không tự vẽ logo của nhãn thật)' };
      const kq = await vietLaiTheoMuc(db, tapId, nguoi, { ...m, thieu: cta });
      return kq.ok && m.thieu.length > cta.length ? { ok: true, bao: `${kq.bao} · logo vẫn cần tải lên ở mục 0 Kinh thánh` } : kq;
    }
    default: return vietLaiTheoMuc(db, tapId, nguoi, m);
  }
}
