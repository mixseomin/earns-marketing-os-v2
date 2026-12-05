// MẪU KÊNH MỚI (anh 04–05/12/2026: "dùng tất cả luân phiên… cho hết vào Mẫu của Kênh Nội Dung", "bỏ cách làm video cũ"): ba mẫu máy dựng của
// ratesbyroom (scam-or-real), esimfares (before-you-land), front-porch (do-chu-mot-dung) quay lớp hình bằng trang scripts/shot-code/mau-kenh.html.
// THUẦN: đề → window.CAU của trang + tiếng ffmpeg + mốc ảnh tĩnh. Không AI, 0đ.
// ĐA DẠNG BẮT BUỘC (anh 05/12/2026, 6 video front-porch cùng một bố cục lưới): mỗi mẫu dùng được NHIỀU cảnh của cả bộ (không khoá cảnh theo kênh),
// cảnh của từng video do xoayMau chọn lúc xuất (ít dùng nhất trong máy) rồi ghi vào de.canh_kenh — may.ts xuatVideo. Đề chưa gắn cảnh thì rơi về băm đề.
//   node_modules/.bin/tsx apps/xuong-video/src/lib/xuong-video/may-dung-kenh.test.mts
import type { DeScam } from './may-dung-scam';
import type { DeLand } from './may-dung-land';
import type { DeMotDung } from './may-dung-do-chu';
import type { DeLat } from './may-dung-lat';

/** Đổi chuỗi này = mọi video ba mẫu được worker iMac dựng lại. */
export const PHIEN_CODE_KENH = 'kenh2';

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

export type MauKenh = 'scam-or-real' | 'before-you-land' | 'do-chu-mot-dung' | 'lat-dap-an';
/** Sổ cảnh mỗi mẫu dùng được. Cảnh mới thêm vào trang → thêm vào đây + một nhánh dựng chữ bên dưới; xoayMau tự rải tới nó. */
export const CANH: Record<MauKenh, readonly CanhKenh[]> = {
  'scam-or-real': ['rbrA', 'rbrB', 'rbrC', 'esfA', 'esfB'],
  'before-you-land': ['esfA', 'esfB', 'rbrA', 'rbrB', 'rbrC'],
  'do-chu-mot-dung': ['fpA', 'fpB', 'rbrA', 'rbrB', 'rbrC', 'esfA', 'esfB'],
  // lat-dap-an (05/12/2026, anh: "page vẫn đăng kiểu video cũ"): bỏ esfA — bảng lật 3 dòng × 14 ô cắt mất chữ câu khẳng định dài
  'lat-dap-an': ['rbrA', 'rbrB', 'rbrC', 'esfB'],
};

const bam = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
/** Cảnh của một video: de.canh_kenh (xoayMau gắn lúc xuất) nếu còn trong sổ, không thì băm đề (bỏ canh_kenh khi băm). */
export const chonCanh = (mau: MauKenh, de: unknown): CanhKenh => {
  const ds = CANH[mau], gan = (de as { canh_kenh?: string } | null)?.canh_kenh;
  if (gan && (ds as readonly string[]).includes(gan)) return gan as CanhKenh;
  const { canh_kenh: _, ...goc } = (de ?? {}) as Record<string, unknown>;
  return ds[bam(JSON.stringify(goc)) % ds.length]!;
};
export const daiKenh = (mau: MauKenh, de: unknown) => DUR[chonCanh(mau, de)] + 0.5;
/** Mốc shot của mẫu kênh co theo độ dài CẢNH thật (05/12/2026): kịch bản ASS cũ dài cố định 11,5s, cảnh 9,5s chỉ ra 10s → khung shot cuối cắt quá đuôi video, ffmpeg không ghi ảnh (#2086/2088/2090/2116/2217 hỏng). */
export const shotsKenh = <T extends { tu: number; den: number }>(mau: MauKenh, de: unknown, ds: T[]): T[] => {
  const het = Math.max(0, ...ds.map((x) => x.den)), dai = daiKenh(mau, de); if (!het) return ds;
  const k = dai / het, r = (x: number) => Number((x * k).toFixed(2));
  return ds.map((x) => ({ ...x, tu: r(x.tu), den: r(x.den) }));
};

/** Cắt câu ở ranh giới từ, thêm "…" khi dài hơn n ký tự. */
export const cat = (s: string, n: number) => { const t = s.replace(/\s+/g, ' ').trim(); if (t.length <= n) return t; const c = t.slice(0, n - 1); return `${c.slice(0, Math.max(c.lastIndexOf(' '), n * 0.6)).trim()}…`; };
/** Gói chữ thành tối đa `so` dòng ≤ n ký tự (bảng lật esfA): từ dài hơn n bị cắt. */
export const goiDong = (s: string, n: number, so: number) => {
  const ra: string[] = [];
  for (const w of s.toUpperCase().replace(/[^A-Z0-9$%&'!?.,: -]/g, '').split(/\s+/).filter(Boolean).map((x) => x.slice(0, n))) {
    const cuoi = ra[ra.length - 1];
    if (cuoi != null && cuoi.length + 1 + w.length <= n) ra[ra.length - 1] = `${cuoi} ${w}`; else if (ra.length < so) ra.push(w); else break;
  }
  return ra;
};

const SITE_RBR = 'ratesbyroom.com', CTA_RBR = 'Check any hotel deal free';
function cauScam(de: DeScam, canh: CanhKenh) {
  const scam = de.ket === 'scam', ly = de.ly_do.slice(0, 3), dap = scam ? 'SCAM' : 'REAL', dapTu = scam ? 'Scam' : 'Real';
  const chung = { canh, site: SITE_RBR, cta: CTA_RBR, dung: !scam, dap, dap_tu: dapTu };
  const toanTin = de.dong.map((d) => d.t).join(' '), coDo = de.dong.filter((d) => d.co).map((d) => d.t).join(' ') || toanTin;
  if (canh === 'rbrB') return { ...chung, nhan: 'SCAM OR REAL?', gui: de.gui, dong: de.dong.map((d) => (d.co ? { t: d.t, co: 1 } : { t: d.t })), co_ly: ly, ket: 'Never pay through a link in a message.' };
  if (canh === 'esfA') return { ...chung, nhan: 'SCAM CHECK', dau: cat(`${de.kenh} · ${de.gui}`.toUpperCase(), 30), hang: goiDong(coDo, 14, 3), nhan_tt: 'VERDICT', ly_do: cat(ly.join('. '), 120) };
  if (canh === 'esfB') return { ...chung, nhan: 'SCAM OR REAL?', hoi: 'Real?', sig: ['LTE', 'LTE'], cau: cat(coDo, 80), ly_do: cat(ly.join('. '), 120),
    tb: [[cat(de.gui, 28), cat(de.dong[0]?.t ?? toanTin, 60)], [de.kenh, cat(de.dong[1]?.t ?? 'Tap the link to confirm.', 60)]] };
  return { ...chung, nhan: canh === 'rbrA' ? cat(`${de.kenh.toUpperCase()} · ${de.gui}`, 34) : 'Scam or real?', cau: `“${cat(toanTin, 90)}”`, ly_do: cat(ly.join('. '), 120) };
}

const SITE_ESF = (iso: string) => `esimfares.com/${iso.toLowerCase()}`, CTA_ESF = 'Compare eSIMs before you fly';
const LY_ESF = 'Many home plans charge roaming or need an add-on abroad. Compare eSIM data before you land.';
function cauLand(de: DeLand, canh: CanhKenh) {
  const chung = { canh, site: SITE_ESF(de.iso), cta: CTA_ESF, dung: false, dap: 'MYTH', dap_tu: 'Myth', ly_do: LY_ESF };
  const sb = de.san_bay[0], cau = cat(de.moc?.trim() || `Your home plan works in ${de.nuoc} automatically.`, 88);
  if (canh === 'esfA') {
    const nuoc = de.nuoc.toUpperCase();
    return { ...chung, nhan: 'TRAVEL MYTH', hang: ['YOUR HOME PLAN', 'WORKS IN', nuoc.length <= 14 ? nuoc : 'ANY COUNTRY'] };
  }
  if (canh === 'rbrB') return { ...chung, nhan: 'BEFORE YOU LAND', gui: 'Carrier', hoi_chat: 'Free to use here?', nut: ['Yes', 'No'], chon: 1,
    dong: [{ t: `Welcome to ${de.nuoc}!` }, { t: 'Roaming charges may apply.', co: 1 }, { t: 'Data abroad is billed outside your home plan.', co: 1 }],
    co_ly: ['Many home plans charge roaming abroad', 'Roaming add-ons are often pricey per GB', 'Compare eSIM data before you land'], ket: 'Check before you fly.' };
  if (canh === 'rbrA' || canh === 'rbrC') return { ...chung, nhan: canh === 'rbrA' ? cat(`BEFORE YOU LAND · ${sb?.iata ?? de.iso.toUpperCase()}`, 34) : 'Travel myth?', cau: `“${cau}”` };
  return { ...chung, nhan: 'BEFORE YOU LAND', hoi: 'True?', cau,
    tb: [[sb ? `${sb.iata} · ${sb.tp}` : de.nuoc, `Welcome to ${de.nuoc}. Roaming charges may apply.`], ['Carrier', 'Data abroad is billed outside your home plan.']] };
}

/** LẬT ĐÁP ÁN một câu (lam-tuong / cau-do) lên cảnh kênh: câu khẳng định → lộ MYTH / FACT (câu đố: ANSWER) + lý do. dung-sai (3 câu) chưa có cảnh → giữ đường ASS (laKenhLat). */
export const laKenhLat = (de: unknown) => { const d = de as DeLat & { kieu: string }; return d?.kieu !== 'dung-sai' && Array.isArray(d?.cau) && d.cau.length > 0; };
function cauLat(de: DeLat & { kieu: string }, canh: CanhKenh) {
  const c = de.cau[0]!, doMeo = de.kieu === 'cau-do' || de.kieu === 'cau-do-meo', dung = doMeo ? true : c.dung;
  const dap = doMeo ? 'ANSWER' : dung ? 'FACT' : 'MYTH', dapTu = doMeo ? 'Answer' : dung ? 'Fact' : 'Myth', hoi = doMeo ? 'Riddle' : 'Myth or fact?';
  const site = (de.nhan ?? '').trim() || 'quick facts', cta = doMeo ? 'More riddles every week' : 'More quick facts every week', ly = cat(c.ly_do, 120), cau = cat(c.khang_dinh, 88);
  const chung = { canh, site, cta, dung, dap, dap_tu: dapTu, ly_do: ly };
  if (canh === 'rbrB') return { ...chung, nhan: hoi.toUpperCase(), gui: doMeo ? 'Riddle time' : 'Fact check', hoi_chat: doMeo ? 'Got it?' : 'Myth or fact?', nut: doMeo ? ['Tell me', 'Got it'] : ['Myth', 'Fact'], chon: dung ? 1 : 0,
    dong: [{ t: cau, co: 1 }], co_ly: [cat(c.ly_do, 80)], ket: `${cta} at ${site}` };
  if (canh === 'esfB') return { ...chung, nhan: hoi.toUpperCase(), hoi: doMeo ? 'Answer?' : 'Fact?', sig: ['LTE', 'LTE'], cau, tb: [[site, cat(c.khang_dinh, 60)], [doMeo ? 'Riddle' : 'Fact check', 'Flip to see the answer.']] };
  return { ...chung, nhan: canh === 'rbrA' ? hoi.toUpperCase() : hoi, cau: `“${cau}”` };
}

/** Bảng ô trên trang vừa nhất 12 ô (3×4): đề thật có 29–36 ô → giữ ô đúng + 11 ô sai, xáo cố định theo đề. */
export const SO_O = 12;
export function rutO(de: DeMotDung): { o: string[]; cho: number } {
  const sai = de.o.filter((_, i) => i !== de.cho), h = bam(de.dich);
  const chon = sai.map((w, i) => ({ w, k: bam(`${w}|${h}|${i}`) })).sort((a, b) => a.k - b.k).slice(0, SO_O - 1).map((x) => x.w);
  const cho = h % (chon.length + 1); chon.splice(cho, 0, de.o[de.cho]!);
  return { o: chon, cho };
}
/** Ba cách viết cho cảnh câu hỏi (không phải lưới): đáp án + 2 ô sai khác nhau, vị trí đáp án theo băm. */
export function baCach(de: DeMotDung): { ds: string[]; dung: number } {
  const dap = de.o[de.cho]!, sai = [...new Set(rutO(de).o.filter((w) => w !== dap))].slice(0, 2), h = bam(`${de.dich}|3`), dung = h % (sai.length + 1);
  const ds = [...sai]; ds.splice(dung, 0, dap);
  return { ds, dung };
}
function cauDoChu(de: DeMotDung, canh: CanhKenh) {
  if (canh === 'fpA' || canh === 'fpB') return { canh, site: 'pickjot.com/printables', cta: 'More free puzzles at', dich: de.dich, ...rutO(de) };
  const dap = de.o[de.cho]!, { ds } = baCach(de), hoi = `Which is spelled right: ${ds.slice(0, -1).join(', ')} or ${ds[ds.length - 1]}?`;
  const ly = cat(de.moc?.trim() || `Only 1 of ${de.o.length} tiles spells ${de.dich} right. Most people pick a swapped one.`, 120);
  const chung = { canh, site: 'pickjot.com/printables', cta: 'Free printable puzzles', dung: true, dap, dap_tu: dap, ly_do: ly };
  if (canh === 'rbrB') {
    const sai = ds.find((w) => w !== dap)!, chon = bam(de.dich) % 2, nut = chon ? [sai, dap] : [dap, sai];
    return { ...chung, nhan: 'SPELLING TEST', gui: 'Puzzle Club', hoi_chat: 'Spelled right?', nut, chon,
      dong: [{ t: `Quick one, no peeking: which is ${de.goi.toLowerCase()} spelled right?` }, { t: ds.join(' · '), co: 1 }],
      co_ly: ['Swapped letters hide in plain sight', 'Read it letter by letter', 'Only one spelling is right'], ket: 'Free printable word puzzles every week.' };
  }
  if (canh === 'esfA') return { ...chung, nhan: 'SPELLING TEST', dau: cat(`WHICH ONE IS ${de.dich}?`, 30), hang: ds, nhan_tt: 'ANSWER' };
  if (canh === 'esfB') {
    const sai = ds.find((w) => w !== dap)!;
    return { ...chung, nhan: 'SPELLING TEST', hoi: 'Spelled right?', dung: false, dap_tu: 'No', sig: ['Puzzle time', '7s left'], cau: `Is “${sai}” how you spell ${de.goi.toLowerCase()}?`,
      ly_do: cat(`The right spelling is ${dap}. ${de.moc?.trim() || 'Swapped letters fool most people.'}`, 120),
      tb: [['Puzzle Club', `New puzzle: find ${dap} in 7 seconds`], ['Hint', 'Only one tile is spelled right.']] };
  }
  return { ...chung, nhan: canh === 'rbrA' ? 'FIND IT IN 7 SECONDS' : 'Spelling test', cau: hoi };
}

/** window.CAU của mau-kenh.html (thiếu `nen` — worker iMac gắn tệp ảnh nền). */
export function cauKenh(mau: MauKenh, de: unknown): Record<string, unknown> {
  const canh = chonCanh(mau, de);
  const c = mau === 'scam-or-real' ? cauScam(de as DeScam, canh) : mau === 'before-you-land' ? cauLand(de as DeLand, canh) : mau === 'lat-dap-an' ? cauLat(de as DeLat & { kieu: string }, canh) : cauDoChu(de as DeMotDung, canh);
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
