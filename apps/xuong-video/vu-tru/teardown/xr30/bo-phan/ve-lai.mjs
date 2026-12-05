// XR-30 · tách bộ phận từ ảnh mẫu → VẼ LẠI từng bộ phận đứng riêng (bù phần bị che) → BẢN 2D (chiếu thẳng).
// Đi qua CỔNG AI CHUNG (spy /api/ai, loai 'anh') — không giữ khoá nhà cung cấp ở đây.
//   node ve-lai.mjs <buoc: 2|tp|vt|3|noi> <ma-bo-phan> [<ma>…]
//   node ve-lai.mjs ct <ma-chi-tiet> […]     (vd lop.2 — chi tiết con trong chi-tiet.json: vẽ RIÊNG, có đường kích thước ghi đúng số đo mm của sổ → 5-chi-tiet-ve/<ma>.png)     (ma = tên trong BO_PHAN, ảnh cắt ở 1-tach/)
// Ra: 2-ve-lai/<ma>.png (bước 2) · 2b-thanh-phan/<ma>.png (bước tp: tách tiếp các chi tiết con) · 2c-vi-tri/<ma>.png (bước vt: hình cắt, chi tiết con nằm đâu) · 3-ban-2d/<ma>.png (bước 3) · 4-diem-noi/<ma>.png (bước noi: gắn vào xe ở đâu); in giá thật mỗi ảnh.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { congKhoa, congUrl } from '../../../../../../packages/cong-ai/index.mjs';

const DIR = dirname(fileURLToPath(import.meta.url));
const GOC = join(DIR, '../goc/xr30-goc.jpeg');
const dataUrl = (p) => `data:${p.endsWith('.png') ? 'image/png' : 'image/jpeg'};base64,${readFileSync(p).toString('base64')}`;

// mã → { ten (tiếng Anh cho mô hình), cat (ảnh cắt bước 1), ghi (điều cần giữ / bù) }
export const BO_PHAN = {
  lop: { noi: 'bead seats clamp onto the wheel hub disc rim with a bead-lock ring and a circle of bolts; the hub disc then bolts to the in-wheel motor flange on the suspension upright', ten: 'off-road tire (tyre only, no rim)', cat: ['01-lop', '02-mam'], ghi: 'huge balloon tire with chunky hexagonal / boulder-like tread blocks wrapping over the shoulder; show it empty in the middle where the rim mounts (bead seat visible)' },
  mam: { noi: 'center bore slides onto the in-wheel motor spindle, ring of lug bolts into the motor flange, outer rim holds the tire bead-lock ring, wiring harness plugs into the motor connector', ten: 'wheel hub disc (rim cover only, no tire)', cat: ['02-mam'], ghi: 'large white convex armored disc with segmented outer ring, small bolts and vents around the ring, red "XR-30" text and red glyph decals, dark central circle with a red diamond-petal emblem; complete the hidden lower/right part symmetric' },
  'giam-xoc': { ten: 'coil-over shock absorber', cat: ['03-giam-xoc', '03b-giam-xoc-sau'], ghi: 'dark steel damper body with chrome shaft, thick red coil spring, top and bottom eyelet mounts, piggyback reservoir' },
  'dau-xe': { ten: 'front nose / grille module', cat: ['04-dau-xe'], ghi: 'octagonal armored front fascia, black mesh grille, "SCORPION" plate on top, 2x2 warm amber lamps each side, tow hooks, red "2-3" marking' },
  'ca-bin': { ten: 'cabin shell with window frames', cat: ['05-ca-bin', '09-than-ben'], ghi: 'long low faceted cabin, angular dark tinted windows with thick frames, panel lines and rivets' },
  'gian-den': { ten: 'roof light bar rack', cat: ['06-gian-den'], ghi: 'stepped rows of square warm amber lamps on a dark rack with red base, two whip antennas' },
  'ong-phong': { ten: 'missile barrage pod (12-tube rotary launcher)', cat: ['07-ong-phong'], ghi: 'octagonal red front face with tubes, white ribbed cylindrical drum body, rear cap, mounting yoke underneath' },
  'duoi-xe': { ten: 'rear end module', cat: ['08-duoi-xe', '13-sau-toan'], ghi: 'rear face with red tail lights at shoulder height, dark central bay, "XR-30" plate, rear bumper and tow hook' },
  'gam-cang': { ten: 'suspension arms and axle (one corner)', cat: ['10-gam-cang', '10b-gam-sau'], ghi: 'upper and lower boxed control arms with holes, ball joints, and a flexible armoured motor-cable conduit with accordion boots (NOT a drive half-shaft: every wheel has its own in-wheel motor)' },
  // bộ phận BÊN TRONG / không có trên tờ mẫu (cat rỗng): THIẾT KẾ MỚI theo thông số tờ mẫu + sổ chi tiết (chi-tiet.json, toạ độ xe ở khoá _xe)
  'khung-xuong': { ten: 'chassis spaceframe (bare frame, no body panels)', cat: [], ghi: 'two long box-section main rails 7.6 m with five crossmembers, six tall suspension towers (three per side), twelve control-arm brackets, a tubular cabin roll cage at the front half, V-shaped belly armour plate underneath, bumper and tow mounts at both ends' },
  'khoang-lai': { ten: 'single-seat driver cockpit module (interior only)', cat: [], ghi: 'one suspended high-back bucket seat with a 5-point harness, twin-grip steer-by-wire yoke, two pedals, a curved dashboard with three screens, a neural-link headrest port, a life-support box with two hoses for the environmental suit, an overhead switch panel; crew of one' },
  'cua-nap': { ten: 'roof access hatch (the only crew door, on the cabin roof)', cat: [], ghi: 'thick faceted armoured hatch lid on two heavy hinges, raised rectangular coaming, two gas struts, rotary wheel lock handle, rubber seal, short interior step ladder, small periscope block at the front edge' },
  'dong-co': { ten: 'hybrid gas generator set (engine drives a generator only, no gearbox)', cat: [], ghi: 'compact turbocharged V-engine, large cylindrical generator bolted to its rear, two turbochargers, four rubber engine mounts, long exhaust pipe with muffler, cylindrical air filter, flat armoured fuel tank with pump' },
  pin: { ten: 'traction battery pack with power electronics', cat: [], ghi: 'long flat armoured battery tray with twelve modules in a 3 x 4 grid, liquid cold plate underneath, a lid, an orange-labelled HV junction box at the front, six finned inverters, thick orange HV cables' },
  'dong-co-banh': { ten: 'in-wheel motor corner unit with brake and upright', cat: [], ghi: 'short wide finned motor housing with rotor and splined output spindle, ventilated brake disc, red caliper, tall forged upright knuckle with ball-joint eyes and steering arm, round motor connector' },
  'lam-mat': { ten: 'cooling system', cat: [], ghi: 'radiator core behind the front grille, two shrouded electric fans, electric coolant pump, expansion tank, coolant hoses, compact battery chiller' },
  lai: { ten: 'steer-by-wire 4-wheel steering system (front and rear axles)', cat: [], ghi: 'two long electric steering rack actuators, four tie rods with ball-joint ends, accordion boots, steering angle sensors, a small steering control box; no steering column' },
  'de-vu-khi': { ten: 'roof weapon mount: turret ring, launcher yoke, coaxial railgun, EMP launchers', cat: ['07-ong-phong'], ghi: 'large flat turret ring bearing, U-shaped yoke holding the pod by two side trunnions, two geared drive motors, long twin-rail coaxial railgun beside the pod, capacitor bank box, six short angled EMP grenade tubes, boxy sight sensor head; show the yoke and ring clearly, the missile pod only as a light grey ghost outline' },
  'dien-tu': { ten: 'sensors and electronics set', cat: [], ghi: 'long main wiring harness trunk with branches, four cylindrical lidars, eight small camera pods, two flat radar panels, rugged mission computer, comms radio box' },
};

// sổ chi tiết con (chung với xuat-worlds.py): số đo mm là nguồn để dựng 3D khớp nhau — bản vẽ chỉ chép lại số này
const CHI_TIET = JSON.parse(readFileSync(join(DIR, 'chi-tiet.json'), 'utf8'));
const KHOA_EN = { 'đường kính ngoài': 'outer Ø', 'đường kính trong': 'inner Ø', 'đường kính': 'Ø', 'đường kính tanh': 'bead Ø', 'đường kính bích': 'flange Ø', 'đường kính vòng dây': 'loop Ø', 'lỗ tâm': 'center bore Ø', 'lỗ giữa': 'center opening Ø', 'dày': 'thickness', 'rộng': 'width', 'cao khối': 'block height', 'rộng qua cạnh lục giác': 'hex across flats', 'đáy cong theo bán kính': 'base curve R', 'tiết diện': 'section Ø', 'độ lồi': 'dome depth', 'dài': 'length', 'ren': 'thread', 'đầu lục giác': 'hex head', 'tiết diện bó': 'bundle Ø', 'lỗ bu-lông': 'bolt holes', 'bu-lông bích': 'flange bolts', 'lỗ bắt moay-ơ': 'hub bolt holes', 'số nan': 'number of spokes', 'số giắc': 'number of connectors', 'mỗi đoạn': 'each segment spans', 'dài × rộng × cao': 'L × W × H', 'cảm biến (dài × rộng × cao)': 'sensor L × W × H', 'decal': 'decal W × H', 'dài × rộng × dày': 'L × W × T', 'cao': 'height', 'sâu': 'depth', 'lỗ chốt': 'pin hole Ø', 'đường kính ống': 'tube Ø', 'rộng dây': 'strap width', 'đường kính chốt': 'pin Ø' };
const chiTiet = (id) => { const [bp, i] = id.split('.'); const c = CHI_TIET[bp]?.[Number(i) - 1]; if (!c) throw new Error(`không có chi tiết ${id}`); return { ...c, bp, id }; };
const soChu = (c) => { const x = Object.entries(c.kich_thuoc).filter(([k, v]) => (typeof v !== 'number' || k.startsWith('số')) && !/^\d+( × \d+)+$/.test(v) && k !== 'ren').map(([k, v]) => `${KHOA_EN[k] || k}: ${v}`); return x.length ? `Also note (do not write as dimension text unless it is a number below): ${x.join('; ')}. ` : ''; };
const soDoEn = (c) => Object.entries(c.kich_thuoc).filter(([k, v]) => (typeof v === 'number' && !k.startsWith('số')) || /^\d+( × \d+)+$/.test(v) || k === 'ren').map(([k, v]) => `${KHOA_EN[k] || k} = ${KHOA_EN[k]?.endsWith('Ø') ? 'Ø' : ''}${v}`).join('; ');

const BUOC = {
  // lớp CHI TIẾT RIÊNG: một chi tiết con vẽ đứng riêng + ghi số đo (mm) để dựng 3D lắp khớp
  ct: (c) => `${c.coCat ? `Image 1 is a rough crop of ONE sub-component ("${c.en}") from the exploded view of the ${BO_PHAN[c.bp].ten} of the "Scorpion XR-30" rover; image 2 is that full exploded view for context.` : `Image 1 is the exploded view of the ${BO_PHAN[c.bp].ten} of the "Scorpion XR-30" rover; find the sub-component labelled "${c.en}" in it.`} Redraw ONLY this single sub-component ("${c.en}"${c.so_luong > 1 ? `, draw ONE piece of the ${c.so_luong}` : ''}), cleanly isolated on pure white. ${c.coCat ? 'Image 1 also shows neighbouring parts - IGNORE them.' : 'IGNORE every other part.'} The piece is: ${c.hinh}. Its proportions MUST follow the dimensions (e.g. a large diameter with a small thickness is a thin flat part). ${soChu(c)}Draw it as a technical drawing sheet in the same black-ink / light grey / red style: left half a 3/4 perspective view of the whole piece; right half two flat orthographic views (FRONT and SIDE) on a common baseline. Add thin dimension lines with arrowheads on the orthographic views carrying EXACTLY these values in millimetres, written as plain numbers (no other numbers anywhere): ${soDoEn(c)}. Nothing else from the assembly, no title text, no circled numbers.`,
  // bộ phận THIẾT KẾ MỚI (bên trong xe, tờ mẫu không vẽ): ảnh tham chiếu = tờ mẫu + nhìn trên + nhìn sau, chỉ để khớp phong cách và cỡ
  thietKe: (b) => `The images are the concept sheet and top / rear views of the "Scorpion XR-30" 6x6 armoured rover (8.2 m long, 3.6 m wide, 3.2 m high, 18.7 t, crew of one in an environmental suit with neural link, hybrid gas-electric with one motor in each wheel, 1,280 kW). The sheet only shows the outside. DESIGN the ${b.ten} that sits INSIDE / UNDER this vehicle and draw it as a single isolated component floating on a pure white background, in the exact same style as the sheet: clean black ink linework, light grey shading, white or dark grey metal, red accents. It contains: ${b.ghi}. Proportions must fit the vehicle size above. 3/4 perspective view, the whole thing fully in frame, nothing else: no vehicle body, no ground, no shadow, no labels, no text.`,
  2: (b) => `Image 1${b.cat.length > 1 ? ' and 2' : ''} are crops of one component from the vehicle concept sheet (last image = the full sheet for context). Redraw ONLY the ${b.ten} of the "Scorpion XR-30" rover as a single isolated component floating on a pure white background, in the exact same style: clean black ink linework, light grey shading, white armor panels, red accents. Keep every visible detail (${b.ghi}). Where the part is hidden or cut off by other parts, invent the missing portion plausibly and consistently. 3/4 perspective view, the whole part fully in frame, nothing else: no vehicle body, no ground, no shadow, no labels, no text other than markings on the part.`,
  // lớp THÀNH PHẦN: bộ phận to tách tiếp ra các chi tiết con tạo thành nó (bản nổ rời)
  tp: (b) => `The first image is an isolated drawing of the ${b.ten} of the "Scorpion XR-30" rover. Draw an EXPLODED ASSEMBLY VIEW of this same part: pull it apart into every sub-component it is built from (shells, rings, plates, bolts and fasteners, bearings, seals, inner structure, decals panels, wiring, mounts - whatever this part plausibly contains), each piece separated along the assembly axis with thin dashed alignment lines, in the same black-ink / light grey / red style on pure white. Invent the inner pieces that are not visible, consistent with the outside. Every sub-component gets a short English name label with a thin leader line, plain text, no numbers in circles. ${b.ds ? `Draw EXACTLY these sub-components, one piece each (a part used many times is drawn once), labelled with EXACTLY these names and nothing else: ${b.ds}. ` : ''}Keep the outside details: ${b.ghi}.`,
  // lớp VỊ TRÍ: hình cắt (cutaway) bộ phận đã lắp — mỗi chi tiết con nằm ở đâu bên trong
  vt: (b) => `Image 1 is the assembled ${b.ten} of the "Scorpion XR-30" rover, image 2 is its exploded view with every sub-component named. Draw a CUTAWAY / SECTION VIEW of the ASSEMBLED part: a quarter cut away (hatched cut faces) so every sub-component from image 2 is visible IN ITS INSTALLED POSITION inside the part, each with the same short English name label and a thin leader line pointing to where it sits. Same black-ink / light grey / red style on pure white, no circled numbers.`,
  // lớp ĐIỂM NỐI: bộ phận gắn vào xe chung ở đâu, bằng gì
  noi: (b) => `Image 1 is the ${b.ten} of the "Scorpion XR-30" rover, the last image is the full vehicle concept sheet. Draw an INTERFACE / MOUNTING DIAGRAM: left, a small outline of the whole vehicle (side view) with this part highlighted in red at its true location; right, a large view of the part next to the vehicle structure it mounts to, separated slightly, with every connection point marked by red markers and thin lines to the matching point on the vehicle side: ${b.noi || 'bolts, brackets, hinges, connectors as plausible'}. Short English labels naming each joint type (bolt pattern, spindle, pin, connector...). Same black-ink / grey / red style on white, no circled numbers.`,
  3: (b) => `The first image is an isolated drawing of the ${b.ten} of the "Scorpion XR-30" rover. Produce a 2D technical blueprint sheet of THIS part only, same black-ink / grey / red style on white: three orthographic views laid out in a row - FRONT view, SIDE view, TOP view - each perfectly flat (no perspective), aligned on a common baseline, same scale, with thin dimension lines (no numbers) and small center marks. Keep all details: ${b.ghi}. No other parts, no title block text.`,
};

async function sinh(buoc, ma) {
  const b = buoc === 'ct' ? chiTiet(ma) : BO_PHAN[ma] && { ...BO_PHAN[ma], ds: (CHI_TIET[ma] || []).map((c) => `"${c.en}"`).join(', ') }; if (!b) throw new Error(`không có bộ phận ${ma}`);
  if (buoc === 'ct') b.coCat = existsSync(join(DIR, '5-chi-tiet-cat', `${ma}.png`));
  const thietKe = buoc === 2 && !b.cat.length;
  const anh = (t) => join(DIR, t, `${ma}.png`);
  const ref = buoc === 'ct' ? [...(b.coCat ? [join(DIR, '5-chi-tiet-cat', `${ma}.png`)] : []), join(DIR, '2b-thanh-phan', `${b.bp}.png`)] : thietKe ? [GOC, join(DIR, '1-tach', '12-top.png'), join(DIR, '1-tach', '13-sau-toan.png')] : buoc === 2 ? [...b.cat.map((c) => join(DIR, '1-tach', `${c}.png`)), GOC] : buoc === 'vt' ? [anh('2-ve-lai'), anh('2b-thanh-phan')] : buoc === 'noi' ? [anh('2-ve-lai'), GOC] : [anh('2-ve-lai')];
  for (const r of ref) if (!existsSync(r)) throw new Error(`thiếu ${r}`);
  const r = await fetch(congUrl(), {
    method: 'POST', headers: { authorization: `Bearer ${congKhoa()}`, 'content-type': 'application/json' },
    body: JSON.stringify({ viec: 'teardown-bo-phan', loai: 'anh', ...(process.env.TUYEN_ANH ? { cong: process.env.TUYEN_ANH.split(':')[0], model: process.env.TUYEN_ANH } : {}), prompt: thietKe ? BUOC.thietKe(b) : BUOC[buoc](b), ti_le: buoc === 2 ? '1:1' : buoc === 3 || buoc === 'noi' || buoc === 'ct' ? '16:9' : '4:3', tham_chieu: ref.map(dataUrl) }),
    signal: AbortSignal.timeout(10 * 60e3),
  });
  const t = await r.text(); let j; try { j = JSON.parse(t); } catch { throw new Error(`cổng AI trả HTTP ${r.status} không phải JSON: ${t.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 200)}`); }
  if (!j.anh_b64) throw new Error(`${ma}: ${j.loi || JSON.stringify(j).slice(0, 300)}`);
  const ra = join(DIR, { 2: '2-ve-lai', tp: '2b-thanh-phan', vt: '2c-vi-tri', 3: '3-ban-2d', noi: '4-diem-noi', ct: '5-chi-tiet-ve' }[buoc], `${ma}.png`);
  mkdirSync(dirname(ra), { recursive: true });
  writeFileSync(ra, Buffer.from(j.anh_b64, 'base64'));
  const vnd = Math.round((j.chi_usd || 0) * 26000);
  console.log(`${ra} · ${j.model} · ~${vnd}₫`);
  return vnd;
}

const [buoc, ...ma] = process.argv.slice(2);
if (!BUOC[buoc] || !ma.length) { console.error('dùng: node ve-lai.mjs <2|tp|vt|3|noi|ct> <ma>… · mã:', Object.keys(BO_PHAN).join(' ')); process.exit(1); }
// TUYEN_ANH=ckey:wowztools/Nano-Banana-2 ghim một tuyến (không lùi sang tuyến đắt) · THU_LAI=0: 524 = cổng vẫn sinh xong và tính tiền, thử lại là trả hai lần
// cổng AI nằm sau Cloudflare (cắt 524 sau 100 s): bắn hết một lúc thì hàng chờ phía cổng làm phần lớn lượt quá 100 s → giới hạn số lượt song song, hỏng 524 thì thử lại tối đa 2 lần
const SONG_SONG = Number(process.env.SONG_SONG || 4);
const kq = new Array(ma.length); let ke = 0;
await Promise.all(Array.from({ length: Math.min(SONG_SONG, ma.length) }, async () => {
  while (ke < ma.length) { const i = ke++; for (let lan = 0; ; lan++) { try { kq[i] = { status: 'fulfilled', value: await sinh(/^\d$/.test(buoc) ? Number(buoc) : buoc, ma[i]) }; break; } catch (e) { if (lan < Number(process.env.THU_LAI ?? 2) && /HTTP 52\d/.test(e.message)) { console.error(`thử lại ${ma[i]} (${e.message.slice(0, 40)})`); continue; } kq[i] = { status: 'rejected', reason: e }; break; } } }
}));
let tong = 0; for (const [i, k] of kq.entries()) k.status === 'fulfilled' ? (tong += k.value) : console.error('HỎNG', ma[i], k.reason.message);
console.log(`tổng ~${tong}₫`);
