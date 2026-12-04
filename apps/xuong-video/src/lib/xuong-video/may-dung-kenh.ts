// MẪU KÊNH MỚI (anh 04–05/12/2026: "dùng tất cả luân phiên… cho hết vào Mẫu của Kênh Nội Dung", "bỏ cách làm video cũ"): ba mẫu máy dựng của
// ratesbyroom (scam-or-real), esimfares (before-you-land), front-porch (do-chu-mot-dung) quay lớp hình bằng trang scripts/shot-code/mau-kenh.html
// (9 cảnh lấy khung từ template Opus trong studio). THUẦN: đề cũ → window.CAU của trang + tiếng ffmpeg + mốc ảnh tĩnh. Không AI, 0đ.
// Chọn cảnh theo mã băm của đề → mỗi video một cảnh cố định, cả kênh luân phiên đều các cảnh của mẫu đó.
//   node_modules/.bin/tsx apps/xuong-video/src/lib/xuong-video/may-dung-kenh.test.mts
import type { DeScam } from './may-dung-scam';
import type { DeLand } from './may-dung-land';
import type { DeMotDung } from './may-dung-do-chu';

/** Đổi chuỗi này = mọi video ba mẫu được worker iMac dựng lại. */
export const PHIEN_CODE_KENH = 'kenh1';

export type CanhKenh = 'rbrA' | 'rbrB' | 'rbrC' | 'esfA' | 'esfB' | 'fpA' | 'fpB';
/** Độ dài cảnh trên trang (SC.<canh>.dur) — giữ khớp mau-kenh.html; video dài thêm 0,5s đứng màn cuối (C.DAI = dur + .5). */
export const DUR: Record<CanhKenh, number> = { rbrA: 9.5, rbrB: 11, rbrC: 9.5, esfA: 10, esfB: 9.5, fpA: 11, fpB: 11 };
/** Mốc nhịp hiệu ứng (FXH trên trang) — tiếng tích đặt đúng các mốc này; mốc cuối là lúc lộ đáp án / thương hiệu. */
export const FXH: Record<CanhKenh, number[]> = {
  rbrA: [0.7, 1.2, 1.7, 2.2, 3, 3.5, 4, 4.55, 5.2, 7.1],
  rbrB: [1.35, 2.3, 4.25, 5.3, 6, 6.7, 7.85, 8.8],
  rbrC: [0.45, 1, 4.35, 5.05, 5.6, 7],
  esfA: [0.5, 1.05, 1.6, 4.3, 4.95, 5.6, 7.4],
  esfB: [0.75, 1.85, 3.15, 5.3, 5.8, 7.2],
  fpA: [0.8, 2.2, 3.2, 4.2, 5.2, 6.2, 7.4, 8.15, 8.8],
  fpB: [0.35, 2, 3, 4, 5, 6, 7.6, 8.7],
};
/** Lúc đáp án hiện trên trang (để tiếng "ting" và ảnh đáp án rơi đúng chỗ). */
export const T_LO: Record<CanhKenh, number> = { rbrA: 4.75, rbrB: 8.6, rbrC: 5.7, esfA: 5.3, esfB: 5.6, fpA: 8.5, fpB: 8.5 };

export type MauKenh = 'scam-or-real' | 'before-you-land' | 'do-chu-mot-dung';
const CANH: Record<MauKenh, CanhKenh[]> = { 'scam-or-real': ['rbrA', 'rbrB', 'rbrC'], 'before-you-land': ['esfA', 'esfB'], 'do-chu-mot-dung': ['fpA', 'fpB'] };

const bam = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
export const chonCanh = (mau: MauKenh, de: unknown): CanhKenh => { const ds = CANH[mau]; return ds[bam(JSON.stringify(de)) % ds.length]!; };
export const daiKenh = (mau: MauKenh, de: unknown) => DUR[chonCanh(mau, de)] + 0.5;

/** Cắt câu ở ranh giới từ, thêm "…" khi dài hơn n ký tự. */
export const cat = (s: string, n: number) => { const t = s.replace(/\s+/g, ' ').trim(); if (t.length <= n) return t; const c = t.slice(0, n - 1); return `${c.slice(0, Math.max(c.lastIndexOf(' '), n * 0.6)).trim()}…`; };

const SITE_RBR = 'ratesbyroom.com', CTA_RBR = 'Check any hotel deal free';
function cauScam(de: DeScam, canh: CanhKenh) {
  const scam = de.ket === 'scam', ly = de.ly_do.slice(0, 3);
  const chung = { canh, site: SITE_RBR, cta: CTA_RBR, dung: !scam, dap: scam ? 'SCAM' : 'REAL', dap_tu: scam ? 'Scam' : 'Real' };
  if (canh === 'rbrB') return { ...chung, nhan: 'SCAM OR REAL?', gui: de.gui, dong: de.dong.map((d) => (d.co ? { t: d.t, co: 1 } : { t: d.t })), co_ly: ly, ket: 'Never pay through a link in a message.' };
  const tin = `“${cat(de.dong.map((d) => d.t).join(' '), 90)}”`;
  return { ...chung, nhan: canh === 'rbrA' ? cat(`${de.kenh.toUpperCase()} · ${de.gui}`, 34) : 'Scam or real?', cau: tin, ly_do: cat(ly.join('. '), 120) };
}

const SITE_ESF = (iso: string) => `esimfares.com/${iso.toLowerCase()}`, CTA_ESF = 'Compare eSIMs before you fly';
const LY_ESF = 'Many home plans charge roaming or need an add-on abroad. Compare eSIM data before you land.';
function cauLand(de: DeLand, canh: CanhKenh) {
  const chung = { canh, site: SITE_ESF(de.iso), cta: CTA_ESF, dung: false, dap: 'MYTH', dap_tu: 'Myth', ly_do: LY_ESF };
  if (canh === 'esfA') {
    const nuoc = de.nuoc.toUpperCase();
    return { ...chung, nhan: 'TRAVEL MYTH', hang: ['YOUR HOME PLAN', 'WORKS IN', nuoc.length <= 14 ? nuoc : 'ANY COUNTRY'] };
  }
  const sb = de.san_bay[0];
  return { ...chung, nhan: 'BEFORE YOU LAND', hoi: 'True?', cau: de.moc?.trim() || `Your home plan works in ${de.nuoc} automatically.`,
    tb: [[sb ? `${sb.iata} · ${sb.tp}` : de.nuoc, `Welcome to ${de.nuoc}. Roaming charges may apply.`], ['Carrier', 'Data abroad is billed outside your home plan.']] };
}

/** Bảng ô trên trang vừa nhất 12 ô (3×4): đề thật có 29–36 ô → giữ ô đúng + 11 ô sai, xáo cố định theo đề. */
export const SO_O = 12;
export function rutO(de: DeMotDung): { o: string[]; cho: number } {
  const sai = de.o.filter((_, i) => i !== de.cho), h = bam(de.dich);
  const chon = sai.map((w, i) => ({ w, k: bam(`${w}|${h}|${i}`) })).sort((a, b) => a.k - b.k).slice(0, SO_O - 1).map((x) => x.w);
  const cho = h % (chon.length + 1); chon.splice(cho, 0, de.o[de.cho]!);
  return { o: chon, cho };
}
function cauDoChu(de: DeMotDung, canh: CanhKenh) {
  return { canh, site: 'pickjot.com/printables', cta: 'More free puzzles at', dich: de.dich, ...rutO(de) };
}

/** window.CAU của mau-kenh.html (thiếu `nen` — worker iMac gắn tệp ảnh nền). */
export function cauKenh(mau: MauKenh, de: unknown): Record<string, unknown> {
  const canh = chonCanh(mau, de);
  const c = mau === 'scam-or-real' ? cauScam(de as DeScam, canh) : mau === 'before-you-land' ? cauLand(de as DeLand, canh) : cauDoChu(de as DeMotDung, canh);
  return { ...c, DAI: DUR[canh] + 0.5 };
}

/** Tiếng: tích ngắn đúng các mốc hiệu ứng + "ting" dài lúc lộ đáp án. */
export function amKenh(mau: MauKenh, de: unknown): string[] {
  const canh = chonCanh(mau, de), lo = T_LO[canh];
  const tich = FXH[canh].map((h, i) => `0.2*sin(2*PI*${i % 2 ? 1320 : 880}*t)*exp(-32*(t-${h}))*gte(t,${h})`);
  const ting = `0.3*sin(2*PI*1760*t)*exp(-4*(t-${lo}))*gte(t,${lo})+0.18*sin(2*PI*2640*t)*exp(-6*(t-${lo}))*gte(t,${lo})`;
  return ['-f', 'lavfi', '-i', `aevalsrc='${[...tich, ting].join('+')}':s=44100:d=${DUR[canh] + 0.5}`];
}

/** Ảnh tĩnh cho bài ảnh: khung câu đố (trước lúc lộ) + khung đáp án (sau lúc lộ, lý do đã hiện). Cả khung 9:16 — bố cục mỗi cảnh khác nhau, cắt là mất chữ. */
export function anhKenh(mau: MauKenh, de: unknown): { t: number; cat: [number, number, number, number] }[] {
  const canh = chonCanh(mau, de), lo = T_LO[canh], dai = DUR[canh];
  return [{ t: Math.max(2.5, lo - 1.2), cat: [0, 0, 1080, 1920] }, { t: Math.min(dai, Math.max(lo + 2.5, dai - 0.3)), cat: [0, 0, 1080, 1920] }];
}
