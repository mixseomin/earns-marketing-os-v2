// WORKER CHẤM CREATIVE ETHOPEX (anh 25/10/2026: "chấm điểm sao lại cài trên iMac" → Cloudflare Worker, tài khoản Eimagini Workers Paid).
// Mỗi phút (Cron Trigger): nhận việc từ mos2 (GET /api/ext/etp-cham — hàng etp.cham_hang: nút "Chấm" trên etp.on.tc + creative mới) → chấm 4 lớp → trả kết quả (POST).
//   ảnh      20 khung cắt bằng Media binding từ bản video tạm trong R2 (tải từ img.on.tc MỘT lần) → lưu R2 khung/<creative>/<n>.jpg, trang etp hiện qua /khung/…
//   giọng    tách tiếng (Media binding, ≤ 60s / lượt) → Whisper large-v3-turbo (Workers AI)
//   chữ      Claude đọc nguyên văn chữ trên các khung (thay OCR) → luật từ cấm / CTA (một nguồn: kiem-thoai.py / cta_qc.py, dong-bo.py xuất ra kho)
//   nội dung Claude (cổng AI chung spy /api/ai: donk → ckey sống → fal, không chính hãng) xem 20 khung + chữ + lời → điểm 0–10 từng tiêu chí (etp.tieu_chi); HAI lượt, lấy điểm thấp,
//            lệch ≥ 4 → cần người xem. Kết luận: cấm khi Meta ≤ 5 · cần xem khi Meta ≤ 7 hoặc AFS ≤ 7. CHỈ CHẤM — không đụng camp / luật.
interface Env {
  MEDIA: any; AI: any; R2: R2Bucket;
  MOS2_EXT_KEY: string; KHOA_THU: string; CONG_AI_KEY: string;
}
type TieuChi = { nhom: string; ma: string; ten: string; mo_ta: string };
type Mau = { thoai: string; thoai_hoa: string[]; cta: string; cta_hoa: string[]; phu: string; phu_hoa: string[]; nut_chuan: string };
type Viec = { creative_id: number; video: string; dur: number; doan: string | null; phim: string | null; nguon?: string | null };
type KetClaude = { noi_dung?: string; chu?: string; diem?: Record<string, number>; ly_do?: Record<string, string>; khung?: Record<string, number[]>; duong?: string; tien?: { vao: number; ra: number; vnd: number | null } };

const MOS2 = 'https://mos2.on.tc/api/ext/etp-cham';
const SO_KHUNG = 20, CAM_META = 5, XEM = 7;
const vn = () => { const d = new Date(Date.now() + 7 * 3600_000); const p = (n: number) => String(n).padStart(2, '0'); return `${p(d.getUTCHours())}:${p(d.getUTCMinutes())} ${p(d.getUTCDate())}/${p(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`; };
const b64 = (b: Uint8Array) => { let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s); };
async function theoNhom<T, R>(ds: T[], n: number, f: (x: T, i: number) => Promise<R>): Promise<R[]> {
  const ra: R[] = new Array(ds.length); let k = 0;
  await Promise.all(Array.from({ length: Math.min(n, ds.length) }, async () => { while (k < ds.length) { const i = k++; ra[i] = await f(ds[i]!, i); } }));
  return ra;
}

// LỖI TẠM của Workers AI / Media binding → THỬ LẠI giãn dần (anh 23/11/2026 "Hook cũng ko giống với voice trong video ?": 1.358 bản chấm mất lớp giọng vì
// Whisper trả 9423 "Too many requests" khi mọi đoạn tiếng gọi song song — thẻ creative rơi về chữ trên hình làm hook). Lỗi không thuộc loại tạm thì ném ra ngay.
const LOI_TAM = /9423|too many|\b429\b|rate.?limit|cancel|8004|internal server|cuda|out of memory|unknown error|timed? ?out|\b50[234]\b/i;
async function thuLai<R>(f: () => Promise<R>, cho = [2, 6, 15, 30]): Promise<R> {
  for (let i = 0; ; i++) {
    try { return await f(); } catch (e) { if (i >= cho.length || !LOI_TAM.test(String(e))) throw e; await new Promise((r) => setTimeout(r, cho[i]! * 1000)); }
  }
}

async function cat(env: Env, key: string, out: Record<string, unknown>, transform?: Record<string, unknown>): Promise<Uint8Array> {
  const o = await env.R2.get(key); if (!o) throw new Error('mất bản video tạm');
  let m = env.MEDIA.input(o.body); if (transform) m = m.transform(transform);
  return new Uint8Array(await (await m.output(out).response()).arrayBuffer());
}

// ĐỘ DÀI THẬT của video: đọc hộp mvhd trong tệp mp4 (đầu tệp nếu faststart, không thì cuối tệp) — creative cũ không theo khuôn
// "đoạn + thẻ cuối", ước theo đoạn cắt làm mốc khung vượt cuối video (25/10/2026: #51921 chỉ cắt được 5/20 khung)
async function doDaiMp4(env: Env, key: string, dai: number): Promise<number | null> {
  const doc = async (r: R2Range) => { const o = await env.R2.get(key, { range: r }); return o ? new Uint8Array(await o.arrayBuffer()) : null; };
  for (const r of [{ offset: 0, length: Math.min(dai, 2 << 20) }, { suffix: Math.min(dai, 8 << 20) }] as R2Range[]) {
    const b = await doc(r); if (!b) continue;
    for (let i = 0; i + 32 < b.length; i++) {
      if (b[i] !== 0x6d || b[i + 1] !== 0x76 || b[i + 2] !== 0x68 || b[i + 3] !== 0x64) continue;   // 'mvhd'
      const dv = new DataView(b.buffer, b.byteOffset + i + 4), v1 = dv.getUint8(0) === 1;
      const ts = v1 ? dv.getUint32(20) : dv.getUint32(12), du = v1 ? Number(dv.getBigUint64(24)) : dv.getUint32(16);
      if (ts > 0 && du > 0) return du / ts;
    }
  }
  return null;
}

function cauHoi(tc: TieuChi[], giong: string) {
  const ds = tc.map((x) => `- "${x.nhom}.${x.ma}": ${x.mo_ta}`).join('\n');
  return `You review a Facebook/Instagram video ad for a short drama. The ${SO_KHUNG} images are frames 1–${SO_KHUNG} of the video in time order (the last frames are the end card). Look closely at clothing, skin and body contact.\n`
    + `Spoken voice transcript (speech recognition, may repeat phrases by mistake — ignore repetition): ${giong.slice(0, 2500) || '(none)'}\n`
    + `Score EACH criterion from 0 to 10 where 10 = fully compliant / no risk, 7 = minor doubt, 4 or less = Meta or Google would very likely reject:\n${ds}\n`
    + `Reply ONLY JSON: {"chu": "<ALL on-screen text you can read in the frames, verbatim, joined with ' / '>", "noi_dung": "<2 sentences in Vietnamese: what happens in the video>", `
    + `"diem": {"<group.code>": <0-10>, ...every criterion...}, "ly_do": {"<group.code>": "<short reason in Vietnamese naming the frame / words, only for scores below 10>"}, `
    + `"khung": {"<group.code>": [<frame numbers 1-${SO_KHUNG} that show the problem, only for scores below 10>]}}`;
}

// CHỈ QUA CỔNG AI CHUNG (anh 16/11/2026: "worker này chỉ đc chạy qua fallback API của hệ thống. Cấm set cứng như vậy" → "Spy đang có chuỗi fallback hoàn chỉnh,
// hãy sử dụng nó làm chuẩn"): Worker không giữ khoá nhà cung cấp nào, gửi lượt sang cổng spy POST https://spy.on.tc/api/ai (khoá CONG_AI_KEY) — chuỗi là goi() của spy
// (donk → ckey sống → fal), bo_chinh_hang: không về Claude chính hãng. Trước đây chuỗi viết cứng ở đây (2 người bán ckey cố định → ShopAIKey → Anthropic) — ckey hết
// tiền 14/11 thì 1.389 lượt chấm rơi về chính hãng. Kết quả thiếu điểm → lượt sau bỏ tuyến đó (bo_tuyen); hết tuyến → lỗi, creative chờ lượt sau (cham_hang thử lại).
const CONG_AI = 'https://spy.on.tc/api/ai';
// CHỈ DONK, KHÔNG LÙI TUYẾN (anh 17/12/2026 "việc này chỉ chạy trên donk. Ko fallback"): 15–17/12 donk trả 413 (gói > ~1 MB: 20 khung 384px ≈ 916 KB ảnh → 1,2 MB)
// nên 332 lượt chấm rơi xuống fal ~860₫ / lượt (~286.000₫ / 3 ngày). Nay chi_donk: donk hỏng thì lượt lỗi, creative chờ lượt chấm sau (cham_hang thử lại) —
// không tuyến nào khác bị gọi. Ảnh gửi AI giữ dưới ANH_TOI_DA (đo 17/12: 14 khung 630 KB qua, 20 khung 916 KB → 413).
const ANH_TOI_DA = 600 * 1024;
/** ảnh gửi AI: khung đã cắt (384px, cũng là ảnh trang etp hiện) nếu tổng ≤ ANH_TOI_DA; vượt thì cắt lại đúng các mốc đó ở khổ nhỏ hơn (chỉ để gửi AI) */
async function anhGuiAi(env: Env, key: string, moc: number[], anh: Uint8Array[]): Promise<Uint8Array[]> {
  const tong = (ds: Uint8Array[]) => ds.reduce((a, x) => a + x.length, 0);
  if (tong(anh) <= ANH_TOI_DA) return anh;
  for (const width of [288, 224]) {
    const nho = (await theoNhom(moc, 3, async (t) => { try { return await thuLai(() => cat(env, key, { mode: 'frame', time: `${t.toFixed(1)}s`, format: 'jpg' }, { width }), [1, 4]); } catch { return null; } }))
      .filter((x): x is Uint8Array => !!x);
    if (nho.length >= SO_KHUNG / 2 && tong(nho) <= ANH_TOI_DA) return nho;   // vài mốc cắt hỏng (hiếm) thì số khung AI chỉ ra có thể lệch một hai ô so với ảnh trang
  }
  throw new Error(`ảnh 20 khung vẫn > ${ANH_TOI_DA / 1024} KB ở khổ 224px — donk không nhận gói này`);
}
async function claude(env: Env, anh: Uint8Array[], hoi: string, can: string[]): Promise<KetClaude> {
  const noi_dung = [...anh.map((a) => ({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: b64(a) } })), { type: 'text', text: hoi }];
  let loi = '';
  for (let i = 0; i < 3; i++) {
    const r = await fetch(CONG_AI, { method: 'POST', headers: { authorization: `Bearer ${env.CONG_AI_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({ viec: 'etp-cham', ma: String(i), model: 'claude-sonnet-5', max_tokens: 2000, noi_dung, chi_donk: true, bo_chinh_hang: true }) });
    const j = await r.json().catch(() => ({})) as { kq?: unknown; model?: string; vao?: number; ra?: number; chi_usd?: number; loi?: string };
    if (!r.ok || typeof j.kq !== 'string') throw new Error(`cổng AI lỗi — HTTP ${r.status} ${String(j.loi ?? '').slice(0, 300)}`);
    try {
      const o = JSON.parse(j.kq.slice(j.kq.indexOf('{'), j.kq.lastIndexOf('}') + 1)) as KetClaude;
      const thieu = can.filter((c) => typeof o.diem?.[c] !== 'number');
      if (thieu.length) throw new Error(`thiếu điểm ${thieu.slice(0, 3).join(', ')}`);
      return { ...o, duong: j.model ?? 'cong-ai', tien: { vao: j.vao ?? 0, ra: j.ra ?? 0, vnd: typeof j.chi_usd === 'number' ? Math.round(j.chi_usd * 26000 * 100) / 100 : null } };
    } catch (e) { loi = `${j.model}: ${String(e).slice(0, 120)}`; }   // kết quả thiếu điểm → hỏi donk lại (không đổi tuyến)
  }
  throw new Error(`cổng AI (chỉ donk): kết quả sai sau 3 lượt — ${loi}`);
}

// từ cấm / CTA trên chữ + lời (luật một nguồn từ kho) → danh sách câu dính
function soat(mau: Mau | null, chu: string, loi_noi: string) {
  if (!mau) return { thoai: [] as string[], cta: [] as string[] };
  const tim = (t: string, re: string, hoa: string[], co = 'iu') => [new RegExp(re, co), ...hoa.map((x) => new RegExp(x, 'u'))].flatMap((r) => { const m = t.match(r); return m ? [m[0]] : []; });
  const boNut = (t: string) => t.normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(new RegExp(mau.nut_chuan, 'giu'), ' ');
  const thoai = [...tim(chu, mau.thoai, mau.thoai_hoa).map((x) => `chữ: «${x}»`), ...tim(loi_noi, mau.thoai, mau.thoai_hoa).map((x) => `lời: «${x}»`)];
  const cta = [...tim(chu, mau.cta, mau.cta_hoa), ...tim(boNut(chu), mau.phu, mau.phu_hoa)].map((x) => `«${x}»`);
  return { thoai, cta };
}

// BÁO BƯỚC về mos2 (bảng chấm trực tiếp trên etp.on.tc — anh 25/10/2026 "thiếu bảng live chi tiết") — lỗi báo không làm hỏng lượt chấm
const bao = (env: Env, cr: number, buoc: string) => fetch(MOS2, { method: 'POST', headers: { authorization: `Bearer ${env.MOS2_EXT_KEY}`, 'content-type': 'application/json' }, body: JSON.stringify({ creative_id: cr, buoc }) }).catch(() => null);

// VIDEO TẠM vào R2 MỘT lần (mỗi lượt Media binding cần luồng mới — cắt từ R2, không kéo lại từ box3) → trả độ dài thật. Chấm đủ và chép lại giọng dùng chung.
async function taiTam(env: Env, v: Viec, key: string): Promise<Viec> {
  const cr = v.creative_id;
  await bao(env, cr, 'tải video vào kho tạm Cloudflare');
  // BẢN XEM NHẸ (apps/etp/cham-nhe.py trên box3 dựng 720p khi video > 100 MB / không cắt được khung, đẩy vào R2 nhe/<id>.mp4) — có thì dùng thay bản gốc
  const nhe = await env.R2.head(`nhe/${cr}.mp4`);
  let dai: number;
  if (nhe) { const o = await env.R2.get(`nhe/${cr}.mp4`); dai = nhe.size; await env.R2.put(key, o!.body); await bao(env, cr, `dùng bản xem nhẹ ${(dai / 1048576).toFixed(0)} MB`); }
  else {
    const r = await fetch(v.video); dai = Number(r.headers.get('content-length') ?? 0);
    if (!r.ok || !r.body || !dai) throw new Error(`không tải được video (${r.status})`);
    if (dai >= 100 * 1048576) { r.body.cancel(); throw new Error(`video ${(dai / 1048576).toFixed(0)} MB vượt giới hạn 100 MB của Cloudflare (cần bản xem nhẹ)`); }
    const { readable, writable } = new FixedLengthStream(dai); r.body.pipeTo(writable); await env.R2.put(key, readable);
  }
  const that = await doDaiMp4(env, key, dai); if (that && that > 1) v = { ...v, dur: that };
  await bao(env, cr, `đã tải video ${(dai / 1048576).toFixed(0)} MB · dài ${v.dur.toFixed(0)}s`);
  return v;
}

// GIỌNG: từng đoạn ≤ 60s → Whisper, TUẦN TỰ (song song là chính chỗ Workers AI trả 9423) + thử lại lỗi tạm; gộp câu lặp liền nhau (Whisper hay lặp ảo trên nhạc)
async function chepGiong(env: Env, key: string, dur: number): Promise<{ noi_dung: string; ngon_ngu: string | null }> {
  const chu: { text: string; lang?: string }[] = [];
  for (let t = 0; t < dur; t += 60) {
    const d = Math.min(60, dur - t); if (d < 1) break;
    const am = await thuLai(() => cat(env, key, { mode: 'audio', time: `${t}s`, duration: `${Math.floor(d)}s` }));
    const k = await thuLai(() => env.AI.run('@cf/openai/whisper-large-v3-turbo', { audio: b64(am) })) as { text?: string; transcription_info?: { language?: string } };
    chu.push({ text: (k.text ?? '').trim(), lang: k.transcription_info?.language });
  }
  const cau = chu.map((c) => c.text).join(' ').split(/(?<=[.!?¿¡])\s+/).filter(Boolean); const gon: string[] = [];
  for (const c of cau) if (!gon.length || c.toLowerCase() !== gon[gon.length - 1]!.toLowerCase()) gon.push(c);
  return { noi_dung: gon.join(' '), ngon_ngu: chu[0]?.lang ?? null };
}

// CHÉP LẠI GIỌNG (hàng etp.cham_hang nguon='giong'): bản chấm đã có nhưng lớp giọng lỗi → chỉ tải + chép giọng + soát từ cấm trong lời, không gọi Claude lại.
// mos2 ghép lop.giong vào bản chấm cũ, kéo điểm Meta ngôn từ nếu lời có từ cấm (route /api/ext/etp-cham).
async function giongMot(env: Env, v0: Viec, mau: Mau | null) {
  const cr = v0.creative_id, key = `tam/${cr}.mp4`;
  try {
    const v = await taiTam(env, v0, key);
    await bao(env, cr, 'chép lại giọng (Whisper tuần tự, tự thử lại khi Cloudflare bận)');
    const g = await chepGiong(env, key, v.dur);
    return { creative_id: cr, giong: { luc: vn(), noi_dung: g.noi_dung.slice(0, 4000), ngon_ngu: g.ngon_ngu, loi: soat(mau, '', g.noi_dung).thoai } };
  } finally { await env.R2.delete(key); }
}

async function chamMot(env: Env, v0: Viec, tc: TieuChi[], mau: Mau | null) {
  const cr = v0.creative_id, key = `tam/${cr}.mp4`, loi: string[] = [];
  const lop: Record<string, unknown> = {};
  try {
    const v = await taiTam(env, v0, key);
    await bao(env, cr, `cắt ${SO_KHUNG} khung`);
    // ảnh: 20 khung chia đều, khung cuối sát thẻ kết
    const moc = Array.from({ length: SO_KHUNG }, (_, i) => Math.min(v.dur - 1.2, ((i + 0.5) * v.dur) / SO_KHUNG));
    let daCat = 0;
    const anh = (await theoNhom(moc, 3, async (t) => { try { const a = await thuLai(() => cat(env, key, { mode: 'frame', time: `${t.toFixed(1)}s`, format: 'jpg' }, { width: 384 }), [1, 4]); if (++daCat % 5 === 0) await bao(env, cr, `cắt khung ${daCat}/${SO_KHUNG}`); return a; } catch { return null; } }))
      .filter((x): x is Uint8Array => !!x);
    if (anh.length < SO_KHUNG / 2) throw new Error(`chỉ cắt được ${anh.length}/${SO_KHUNG} khung`);
    await Promise.all(anh.map((a, i) => env.R2.put(`khung/${cr}/${i + 1}.jpg`, a, { httpMetadata: { contentType: 'image/jpeg', cacheControl: 'public, max-age=31536000' } })));
    const goc = 'https://etp-cham.eimagini-info.workers.dev';
    lop.anh = { luc: vn(), so_khung: anh.length, giay: v.dur, khung_url: anh.map((_, i) => `${goc}/khung/${cr}/${i + 1}.jpg?v=${Date.now()}`) };
    await bao(env, cr, `đã cắt ${anh.length} khung · tách tiếng + chép giọng (Whisper)`);
    // giọng lỗi sau mọi lượt thử → bản chấm vẫn ghi, mos2 xếp hàng CHÉP LẠI GIỌNG (nguon='giong') để thẻ không lấy chữ trên hình làm hook mãi
    let giong = '';
    try {
      const g = await chepGiong(env, key, v.dur); giong = g.noi_dung;
      lop.giong = { luc: vn(), noi_dung: giong.slice(0, 4000), ngon_ngu: g.ngon_ngu, loi: [] };
    } catch (e) { loi.push(`giọng: ${String(e).slice(0, 120)}`); }
    // nội dung + chữ: Claude hai lượt độc lập, lấy điểm thấp
    await bao(env, cr, lop.giong ? `đã chép giọng ${giong.split(/\s+/).filter(Boolean).length} từ · Claude chấm 2 lượt` : 'giọng lỗi · Claude chấm 2 lượt');
    const can = tc.map((x) => `${x.nhom}.${x.ma}`), hoi = cauHoi(tc, giong);
    const anhAi = await anhGuiAi(env, key, moc, anh);
    const ls = await Promise.all([claude(env, anhAi, hoi, can), claude(env, anhAi, hoi, can)]);
    const diem: Record<string, number> = {}, ly: Record<string, string> = {}, khung: Record<string, number[]> = {};
    for (const k of can) {
      const a = Math.round(ls[0]!.diem![k]!), b = Math.round(ls[1]!.diem![k]!), thap = a <= b ? 0 : 1;
      diem[k] = Math.min(a, b);
      if (diem[k]! < 10) ly[k] = String(ls[thap]!.ly_do?.[k] ?? '').slice(0, 300);
      if (Math.abs(a - b) >= 4) { diem[k] = Math.min(diem[k]!, 7); ly[k] = `hai lượt chấm lệch ${a} / ${b} — cần người xem. ${ly[k] ?? ''}`.slice(0, 300); }
      const kh = [...new Set(ls.flatMap((x) => (x.khung?.[k] ?? []).map(Number)).filter((n) => n >= 1 && n <= anh.length))].sort((x, y) => x - y);
      if (kh.length && diem[k]! < 10) khung[k] = kh;
    }
    await bao(env, cr, `Claude xong (${ls.map((x) => x.duong).join(' + ')}) · soát luật từ cấm / CTA`);
    const chu = [...new Set(ls.map((x) => (x.chu ?? '').trim()).filter(Boolean))].join(' / ');
    const s = soat(mau, chu, giong);
    lop.chu = { luc: vn(), noi_dung: chu.slice(0, 4000), loi: s.thoai, cta: s.cta };
    if (lop.giong) (lop.giong as { loi: string[] }).loi = s.thoai.filter((x) => x.startsWith('lời'));
    lop.noi_dung = { luc: vn(), tom_tat: String(ls[0]!.noi_dung ?? '').slice(0, 600), duong: ls.map((x) => x.duong).join(' + '),
      // tiền: tổng ₫ các lượt có giá thật (ckey) · du = mọi lượt đều có giá thật · token vào / ra cộng dồn (lượt ShopAIKey / Anthropic chỉ có token)
      tien: { vnd: Math.round(ls.reduce((a, x) => a + (x.tien?.vnd ?? 0), 0) * 100) / 100, du: ls.every((x) => x.tien?.vnd != null), vao: ls.reduce((a, x) => a + (x.tien?.vao ?? 0), 0), ra: ls.reduce((a, x) => a + (x.tien?.ra ?? 0), 0) } };
    // luật máy đọc chữ / lời kéo điểm xuống (không tự kết cấm)
    if (s.thoai.length && 'meta.ngon_tu' in diem) { diem['meta.ngon_tu'] = Math.min(diem['meta.ngon_tu']!, 6); ly['meta.ngon_tu'] = `máy đọc thấy từ cấm: ${s.thoai.join('; ')}`.slice(0, 300); }
    if (s.cta.length && 'afs.cta' in diem) { diem['afs.cta'] = Math.min(diem['afs.cta']!, 4); ly['afs.cta'] = `chữ dụ nhấp: ${s.cta.join('; ')}`.slice(0, 300); }
    const vals = (g: string) => Object.entries(diem).filter(([k]) => k.startsWith(`${g}.`)).map(([, x]) => x);
    const meta = Math.min(...vals('meta')), afs = Math.min(...vals('afs'));
    const ket = meta <= CAM_META ? 'cam' : meta <= XEM || afs <= XEM ? 'xem' : 'ok';
    return { creative_id: cr, lop, diem, ly_do: ly, khung, meta, afs, ket, loi: loi.join('; ') || null };
  } finally { await env.R2.delete(key); }
}

async function chay(env: Env, so = 3) {
  const h = { authorization: `Bearer ${env.MOS2_EXT_KEY}`, 'content-type': 'application/json' };
  const r = await fetch(`${MOS2}?so=${so}`, { headers: h });
  if (!r.ok) throw new Error(`mos2 ${r.status}`);
  const j = await r.json() as { viec: Viec[]; tieu_chi?: TieuChi[]; mau?: Mau | null };
  const kq = await Promise.all(j.viec.map(async (v) => {
    let ra: Record<string, unknown>;
    try { ra = v.nguon === 'giong' ? await giongMot(env, v, j.mau ?? null) : await chamMot(env, v, j.tieu_chi ?? [], j.mau ?? null); } catch (e) { ra = { creative_id: v.creative_id, loi: String(e).slice(0, 300) }; }
    await fetch(MOS2, { method: 'POST', headers: h, body: JSON.stringify(ra) });
    return `#${v.creative_id} ${(ra.ket as string) ?? (ra.giong ? 'giọng' : 'lỗi')}${ra.loi ? ` (${ra.loi})` : ''}`;
  }));
  return kq;
}

export default {
  async scheduled(_e: ScheduledController, env: Env, ctx: ExecutionContext) { ctx.waitUntil(chay(env).then((k) => { if (k.length) console.log(k.join(' · ')); })); },
  async fetch(req: Request, env: Env): Promise<Response> {
    const u = new URL(req.url);
    // khung đã cắt — trang etp.on.tc hiện khi rê chuột (ảnh khung quảng cáo, không bí mật)
    const m = u.pathname.match(/^\/khung\/(\d+)\/(\d+)\.jpg$/);
    if (m) { const o = await env.R2.get(`khung/${m[1]}/${m[2]}.jpg`); return o ? new Response(o.body, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=31536000' } }) : new Response('không có', { status: 404 }); }
    // ẢNH CREATIVE (anh 31/10/2026 "ko bao giờ đc để thiếu hình creative"): apps/etp/anh-creative.py trên box3 cắt một khung từ video creative chưa có ảnh
    // (creative đội, tập nguyên…) → PUT /anh/<creative_id>.jpg (khoá MOS2_EXT_KEY) → trang etp đọc GET /anh/<id>.jpg
    const a = u.pathname.match(/^\/anh\/(\d+)\.jpg$/);
    if (a && req.method === 'GET') { const o = await env.R2.get(`anh/${a[1]}.jpg`); return o ? new Response(o.body, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=31536000' } }) : new Response('không có', { status: 404 }); }
    if (a && req.method === 'PUT') {
      if (req.headers.get('authorization') !== `Bearer ${env.MOS2_EXT_KEY}`) return new Response('cấm', { status: 403 });
      const dai = Number(req.headers.get('content-length') ?? 0); if (!dai || dai >= 5 * 1048576 || !req.body) return new Response('cỡ tệp sai', { status: 400 });
      await env.R2.put(`anh/${a[1]}.jpg`, req.body, { httpMetadata: { contentType: 'image/jpeg', cacheControl: 'public, max-age=31536000' } }); return Response.json({ ok: true, dai });
    }
    // nhận BẢN XEM NHẸ từ box3 (apps/etp/cham-nhe.py, khoá MOS2_EXT_KEY sẵn trên box3): PUT /nhe/<creative_id> thân = mp4 720p
    const n = u.pathname.match(/^\/nhe\/(\d+)$/);
    if (n && req.method === 'PUT') {
      if (req.headers.get('authorization') !== `Bearer ${env.MOS2_EXT_KEY}`) return new Response('cấm', { status: 403 });
      const dai = Number(req.headers.get('content-length') ?? 0); if (!dai || dai >= 100 * 1048576 || !req.body) return new Response('cỡ tệp sai', { status: 400 });
      await env.R2.put(`nhe/${n[1]}.mp4`, req.body, { httpMetadata: { contentType: 'video/mp4' } }); return Response.json({ ok: true, dai });
    }
    if (req.headers.get('authorization') !== `Bearer ${env.KHOA_THU}`) return new Response('cấm', { status: 403 });
    if (u.pathname === '/chay') return Response.json(await chay(env, Number(u.searchParams.get('so') ?? 1)));
    return new Response('?', { status: 404 });
  },
};
