// Studio 2 — studio2.on.tc. tra-repo-ok: chuyển nguyên mã trình dựng của bản bấm thử anh đã duyệt (artifact v10, 19/11/2026), không viết khối mới.
// Dữ liệu ba phim mẫu: du-lieu.js (scripts/dl.py dựng từ scripts/du-lieu-goc/). Tài sản: public/v/.
const VID = (m) => `v/${m}.mp4`, ANH = (m) => `v/${m}.jpg`, NV = (m) => `v/nv/${m}--goc.jpg`;
const BUOC = ['Ý tưởng', 'Kiểu video', 'Nội dung', 'Vẻ ngoài', 'Xem lại'];

// ── Hệ template: mỗi KIỂU thuộc một NHÓM; nhóm giữ bộ câu hỏi + gợi ý. Thêm kiểu = thêm một dòng.
const NHOM = {
  nguoi: { hoi: 'Nói về ai?', chon: ['Steve Jobs', 'Beyoncé', 'Marilyn Monroe', 'Barack Obama', 'Elvis Presley', 'Angelina Jolie', 'Kim Kardashian', 'Meghan Markle'],
    mo: (x) => [`${x} didn't get lucky. The chart shows when everything turned.`, `Three years changed ${x}'s life. All three were written in the chart.`, `Everyone knows ${x}'s story. Almost no one has seen the chart.`,
      `What was the sky doing the year ${x} lost everything?`, `${x} was born under a sky that promised a hard start.`, `Before the fame, ${x}'s chart had one long quiet chapter.`],
    y: ['Tuổi thơ và điểm xuất phát', 'Năm bước ngoặt đầu tiên', 'Giai đoạn khó nhất', 'Đỉnh cao sự nghiệp', 'Chuyện tình cảm', 'Chặng đang tới'] },
  cap: { hoi: 'Cặp nào?', chon: ['Leo + Scorpio', 'Aries + Cancer', 'Gemini + Virgo', 'Taurus + Aquarius', 'Libra + Capricorn', 'Pisces + Sagittarius'],
    mo: (x) => [`${x}: great chemistry, terrible timing.`, `Everyone says ${x} can't work. Here is what the signs actually say.`, `${x} fight about one thing. It is always the same thing.`,
      `${x} look perfect from outside. Inside, it is a negotiation.`, `If you are in a ${x} relationship, watch this before your next argument.`, `${x}: who apologises first?`],
    y: ['Điểm hút nhau', 'Chỗ dễ cãi nhau', 'Cách nói chuyện', 'Tiền bạc và việc nhà', 'Lúc giận nhau', 'Lời khuyên để bền'] },
  than: { hoi: 'Nhân vật nào?', anh: true, chon: ['aphrodite', 'apollo', 'ares', 'artemis', 'athena', 'chiron', 'hades', 'eros'],
    mo: (x) => [`The story behind ${x} is darker than your horoscope admits.`, `${x} was placed among the stars. It was not a reward.`, `You know the sign. Nobody told you about ${x}.`,
      `${x} made one mistake. The sky still remembers it.`, `Before it was a zodiac sign, it was ${x}'s worst day.`, `Why did the Greeks put ${x} in the sky?`],
    y: ['Nhân vật là ai', 'Chuyện gì đã xảy ra', 'Vì sao được đưa lên trời', 'Liên hệ với tính cách của cung', 'Chi tiết ít người biết', 'Bài học của câu chuyện'] },
  laso: { hoi: 'Phần nào của lá số?', chon: ['Saturn return', 'Rising sign', 'Moon sign', 'Venus', 'Mars', 'Midheaven'],
    mo: (x) => [`Your ${x} is not what the apps told you.`, `Find your ${x} in ten seconds. Here is what it means.`, `Most people read their ${x} wrong.`,
      `Nobody warns you about your ${x}.`, `Your ${x} explains the thing you keep repeating.`, `Stop skipping your ${x}. It runs more of your life than your Sun sign.`],
    y: ['Nó là gì', 'Tìm nó ở đâu trong lá số', 'Ý nghĩa theo từng cung', 'Hiểu lầm hay gặp', 'Ví dụ từ người nổi tiếng', 'Nên làm gì với nó'] },
  troi: { hoi: 'Sự kiện nào?', chon: ['Full Moon in Taurus', 'Mercury retrograde', 'Leonids meteor shower', 'Saturn direct', 'New Moon in Sagittarius', 'Venus enters Capricorn'],
    mo: (x) => [`${x} is this week. Here is what to watch.`, `Look up this week: ${x}.`, `${x} lands differently on every sign. Find yours.`,
      `Feeling off? ${x} started three days ago.`, `${x}: what to start, what to leave alone.`, `The sky changes this week. ${x} is the reason.`],
    y: ['Chuyện gì đang xảy ra', 'Khi nào nhìn thấy', 'Cung nào chịu ảnh hưởng nhiều', 'Nên làm gì', 'Nên tránh gì', 'Lần kế tiếp là khi nào'] },
};
const KET = ['Mời người xem mở lá số của chính họ trên Astrolas', 'Hỏi một câu để người xem trả lời ở bình luận', 'Hẹn video sau cùng chủ đề'];
const KIEU = [
  { ma: 'chart-chapters', nhom: 'nguoi', ten: 'Kể đời một người theo từng chặng', thu: () => `Steve Jobs: a life in chapters`, tu: ['đời', 'người', 'life', 'jobs', 'beyonc', 'nổi tiếng', 'celebrity', 'chặng'] },
  { ma: 'ask-the-chart', nhom: 'nguoi', ten: 'Một năm bước ngoặt của một người', thu: (y) => `The year everything changed`, tu: ['một năm', 'year', 'bước ngoặt', 'năm 19', 'năm 20'] },
  { ma: 'read-your-chart', nhom: 'laso', ten: 'Giải thích một phần lá số', thu: () => `What your Saturn return really means`, tu: ['saturn', 'rising', 'moon', 'venus', 'mars', 'lá số', 'chart', 'return', 'giải thích', 'nghĩa'] },
  { ma: 'sign-x-sign', nhom: 'cap', ten: 'Hai cung hợp nhau không', thu: (y) => `Can these two signs last?`, tu: ['hợp', 'cặp', 'yêu', 'love', 'compat', '+', ' và ', 'couple'] },
  { ma: 'chart-vs-chart', nhom: 'cap', ten: 'So lá số hai người', thu: (y) => `Two charts, side by side`, tu: ['so ', 'versus', ' vs', 'hai người'] },
  { ma: 'zodiac-myths', nhom: 'than', ten: 'Chuyện thần thoại của một cung', thu: (y) => `The myth your sign comes from`, tu: ['thần thoại', 'myth', 'hy lạp', 'greek', 'leo', 'scorpio', 'cung'] },
  { ma: 'myth-behind', nhom: 'than', ten: 'Nhân vật đứng sau một chòm sao', thu: (y) => `Who is behind this constellation?`, tu: ['chòm sao', 'constellation', 'thần', 'god', 'nhân vật'] },
  { ma: 'sky-calendar', nhom: 'troi', ten: 'Chuyện trên trời tuần này', thu: (y) => `This week in the sky`, tu: ['tuần', 'week', 'trăng', 'moon', 'retrograde', 'nghịch hành', 'mưa sao', 'meteor', 'hôm nay'] },
];
const Y_MAU = ['Saturn return ở tuổi 29', 'Cuộc đời Steve Jobs qua lá số', 'Leo và Scorpio có hợp nhau không', 'Trăng tròn tuần này', 'Thần thoại sau cung Bọ Cạp'];
const HINH = [['Tranh khắc cổ', 'zodiac-myths'], ['Bản đồ sao', 'chart-chapters'], ['Tối giản', 'read-your-chart']];
/** ảnh ô thứ i của dải xem lại: kiểu hình có bộ khung riêng thì lấy khung thứ i, không thì ảnh mẫu lệch vị trí */
const KHUNG = { 'zodiac-myths': (i) => `v/leo-k${i * 2 + 1}.jpg`, 'read-your-chart': (i) => `v/ryc-k${i + 1}.jpg` };
const GIONG = ['Ấm, chậm rãi', 'Trẻ, nhanh', 'Kể chuyện đêm khuya'], NHAC = ['Trầm, huyền bí', 'Sáng, nhẹ', 'Không nhạc'];

const S = { b: 1, y: '', thamKhao: '', kieu: null, ai: null, luot: 0, mo: null, moTu: '', ych: [], ket: null, cau: 0, hinh: null, giong: null, nhac: null, xong: false, dang: false, chuaUng: false, max: 1, loi: {}, tg: {}, cs: [0,1,2,3,4], ve2lai: {}, nvMo: {}, thay: {} };
const $ = (s) => document.querySelector(s), esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const K = () => KIEU.find((k) => k.ma === S.kieu), N = () => NHOM[K().nhom];
const tenAi = (a) => (a ? a[0].toUpperCase() + a.slice(1) : '');
const dsMo = () => { const m = N().mo(tenAi(S.ai)); return m.slice((S.luot % 2) * 3, (S.luot % 2) * 3 + 3); };

/** xếp kiểu theo độ khớp với ý vừa gõ: đếm từ khoá trúng; hoà thì giữ thứ tự gốc */
function xepKieu() {
  const y = ` ${S.y.toLowerCase()} `;
  return KIEU.map((k, i) => ({ k, d: k.tu.filter((t) => y.includes(t)).length, i })).sort((a, b) => b.d - a.d || a.i - b.i).map((x) => x.k);
}
/** đoán sẵn "nói về ai" từ ý: tên trong danh sách gợi ý xuất hiện trong câu gõ */
function doanAi() { const y = S.y.toLowerCase(); return N().chon.find((c) => c.toLowerCase().split(/ \+ | /).every((w) => y.includes(w))) ?? null; }

function di(b) { S.b = b; S.max = Math.max(S.max, b); ve(); window.scrollTo({ top: 0 }); }
function ve() {
  $('#buoc').innerHTML = BUOC.map((t, i) => `<li><button type="button" data-b="${i + 1}" class="${S.b === i + 1 ? 'day' : i + 1 <= S.max ? 'qua' : ''}" ${i + 1 <= S.max && !S.xong && !S.dang ? '' : 'tabindex="-1"'}><i>${i + 1 < S.b ? '✓' : i + 1}</i>${t}</button></li>`).join('');
  $('#trai').innerHTML = S.xong ? veXong() : S.dang ? veDang() : [ve1, ve2, ve3, ve4, ve5][S.b - 1]();
  $('#phai').innerHTML = vePhai();
}
const chan = (truoc, tiep, khoa, giup) => `<div class="chan"><span>${truoc ? '<button type="button" class="nut phu2" data-v="lui">← Quay lại</button>' : ''}</span>
  <span style="display:flex;gap:10px;flex-wrap:wrap">${giup ? '<button type="button" class="nut chu" data-v="giup">Chọn giúp tôi</button>' : ''}<button type="button" class="nut" data-v="tiep" ${khoa ? 'disabled' : ''}>${tiep}</button></span></div>`;

function ve1() {
  return `<h2>Bạn muốn làm video về điều gì?</h2><p class="phu">Viết một câu là đủ. Các bước sau đều có gợi ý sẵn để bấm.</p>
  <textarea id="oY" rows="3" placeholder="Ví dụ: Saturn return ở tuổi 29">${esc(S.y)}</textarea>
  <div><div class="nhom">Chưa rõ? Thử một ý</div><div class="day-chip">${Y_MAU.map((y) => `<button type="button" class="chip" data-y="${esc(y)}">${esc(y)}</button>`).join('')}</div></div>
  <details ${S.thamKhao ? 'open' : ''}><summary>Có video hoặc hình muốn làm giống (không bắt buộc)</summary>
    <div style="display:grid;gap:8px;margin-top:10px"><input type="text" id="oTk" placeholder="Dán link YouTube, TikTok hoặc Reels" value="${esc(S.thamKhao)}">
    <span class="nho">Ở bản thật: dán link là hiện ngay thẻ video, kéo thả được hình vào đây.</span><div id="thayTk">${veThay()}</div></div></details>
  ${chan(false, 'Tiếp →', !S.y.trim())}`;
}
function ve2() {
  const ds = xepKieu(), dau = ds.slice(0, 3), sau = ds.slice(3);
  const the = (k) => `<button type="button" class="the" data-kieu="${k.ma}" aria-pressed="${S.kieu === k.ma}"><div class="hinh"><video muted loop playsinline preload="none" poster="${ANH(k.ma)}" src="${VID(k.ma)}"></video></div>
    <div class="ten"><b>${k.ten}</b><span>Ví dụ: “${esc(k.thu())}”</span></div></button>`;
  return `<h2>Video của bạn nên theo kiểu nào?</h2><p class="phu">Rê chuột (hoặc chạm) vào một thẻ để xem video mẫu của kiểu đó.</p>
  <div><div class="nhan-hop" style="margin-bottom:8px">Hợp nhất với “${esc(S.y.trim())}”</div><div class="kieu">${dau.map(the).join('')}</div></div>
  <details ${sau.some((k) => k.ma === S.kieu) ? 'open' : ''}><summary>Xem thêm kiểu khác</summary><div class="kieu" style="margin-top:12px">${sau.map(the).join('')}</div></details>
  ${chan(true, 'Tiếp →', !S.kieu, true)}`;
}
function ve3() {
  const n = N(), c = S.cau;
  const dau = `<div class="nhan-hop">Câu ${c + 1} / 4 · ${K().ten}</div>`;
  let than = '', khoa = false;
  if (c === 0) { khoa = !S.ai;
    than = `<h2>${n.hoi}</h2>` + (n.anh
      ? `<div class="luoi-anh">${n.chon.map((x) => `<button type="button" class="the" data-ai="${x}" aria-pressed="${S.ai === x}"><div class="hinh"><img src="${NV(x)}" alt=""></div><div class="ten"><b>${tenAi(x)}</b></div></button>`).join('')}</div>`
      : `<div class="day-chip">${n.chon.map((x) => `<button type="button" class="chip" data-ai="${esc(x)}" aria-pressed="${S.ai === x}">${esc(x)}</button>`).join('')}</div>`)
      + `<input type="text" id="oAi" placeholder="Hoặc gõ tên khác" value="${n.chon.includes(S.ai) || !S.ai ? '' : esc(S.ai)}">`;
  } else if (c === 1) { khoa = !S.mo;
    than = `<h2>Mở đầu thế nào?</h2><p class="phu">Câu đầu tiên quyết định người ta có xem tiếp không. Chọn câu bạn thấy muốn nghe tiếp nhất.</p>
      <div class="lua">${dsMo().map((m) => `<button type="button" data-mo="${esc(m)}" aria-pressed="${S.mo === m}"><span>${esc(m)}</span></button>`).join('')}</div>
      <input type="text" id="oMo" placeholder="Hoặc tự viết câu mở đầu" value="${esc(S.moTu)}">
      <div><button type="button" class="nut chu" data-v="khac">↻ Gợi ý khác</button></div>`;
  } else if (c === 2) { khoa = S.ych.length !== 3;
    than = `<h2>Nhấn vào 3 ý nào?</h2><p class="phu">Chọn đúng 3 ý. Đã chọn ${S.ych.length} / 3.</p>
      <div class="lua vuong">${n.y.map((y) => `<button type="button" data-ych="${esc(y)}" aria-pressed="${S.ych.includes(y)}"><span>${esc(y)}</span></button>`).join('')}</div>`;
  } else { khoa = !S.ket;
    than = `<h2>Kết video bằng gì?</h2><div class="lua">${KET.map((k) => `<button type="button" data-ket="${esc(k)}" aria-pressed="${S.ket === k}"><span>${esc(k)}</span></button>`).join('')}</div>`;
  }
  return dau + than + chan(true, c < 3 ? 'Câu tiếp →' : 'Tiếp →', khoa, true);
}
function ve4() {
  const nhom = (ten, ds, khoa) => `<div><h3>${ten}</h3><div class="lua">${ds.map((x) => `<button type="button" data-${khoa}="${esc(x)}" aria-pressed="${S[khoa] === x}"><span>${esc(x)}</span></button>`).join('')}</div></div>`;
  return `<h2>Video trông và nghe thế nào?</h2>
  <div><h3 class="nhom">Hình</h3><div class="ve-hinh">${HINH.map(([t, m]) => `<button type="button" class="the" data-hinh="${t}" aria-pressed="${S.hinh === t}"><div class="hinh"><img src="${ANH(m)}" alt=""></div><div class="ten"><b>${t}</b></div></button>`).join('')}</div></div>
  <div class="ba">${nhom('Giọng đọc', GIONG, 'giong')}${nhom('Nhạc nền', NHAC, 'nhac')}</div>
  <span class="nho">Ở bản thật: mỗi giọng và mỗi bản nhạc có nút nghe thử.</span>
  ${chan(true, 'Tiếp →', !(S.hinh && S.giong && S.nhac), true)}`;
}
const cacO = () => [['Mở đầu', S.mo, 3, 1], ...S.ych.map((y, i) => [`Ý ${i + 1}`, y, 3, 2]), ['Kết', S.ket, 3, 3]];
function ve5() {
  const m = HINH.find((h) => h[0] === S.hinh)[1];
  return `<h2>Video của bạn sẽ như thế này</h2><p class="phu">Bấm vào một ô để đổi riêng phần đó. Ưng rồi thì bấm Làm video, hoặc mở trong trình dựng để chỉnh từng cảnh trên timeline.</p>
  <div class="dai">${cacO().map(([t, x, b, c], i) => `<button type="button" class="o" data-ve="${b}" data-cau="${c}"><div class="hinh"><img src="${anhO(i)}" alt="" style="object-position:${i * 25}% ${i * 22}%"></div><div class="tx"><b>${t}</b><span>${esc(x)}</span></div></button>`).join('')}</div>
  <div class="hop"><div><span class="nho">Kiểu video</span><br><b>${K().ten}</b> · ${esc(tenAi(S.ai))}</div><div><span class="nho">Vẻ ngoài</span><br>${S.hinh} · giọng ${S.giong.toLowerCase()} · nhạc ${S.nhac.toLowerCase()}</div></div>
  <div class="chan"><span><button type="button" class="nut phu2" data-v="lui">← Quay lại</button></span><span style="display:flex;gap:10px;flex-wrap:wrap"><button type="button" class="nut phu2" data-d="moDung">Mở trong trình dựng</button><button type="button" class="nut" data-v="lam">Làm video</button></span></div>`;
}

const THAY = [['Độ dài', 'Khoảng 45 giây, 6 cảnh', 'Ngắn hơn|Dài hơn'], ['Nhịp', 'Nhanh, đổi cảnh mỗi 7 giây', 'Chậm lại|Nhanh hơn'],
  ['Hình', 'Tranh vẽ tay màu ấm, có viền giấy cũ', 'Tranh khắc cổ|Bản đồ sao|Tối giản'], ['Nhân vật', '3 nhân vật, một người dẫn chuyện', '1|2|4+'],
  ['Giọng', 'Một giọng nữ kể, có lời thoại ngắn', 'Giọng nam|Không thoại'], ['Mở đầu', 'Câu hỏi bất ngờ trong 2 giây đầu', 'Kể thẳng vào chuyện']];
function veThay() {
  if (!S.thamKhao.trim()) return '';
  return `<div class="hop" style="margin-top:10px"><b>Chúng tôi thấy gì ở video của bạn</b><span class="nho">Bấm vào chỗ chưa đúng để sửa. Video mới sẽ làm theo những điểm này, nội dung vẫn là ý của bạn.</span>
  <div class="thay">${THAY.map(([t, v, k], i) => `<span class="nho">${t}</span><b>${esc(S.thay[i] || v)}</b><span class="day-chip">${k.split('|').map((x) => `<button type="button" class="chip" data-thay="${i}" data-g="${esc(x)}" aria-pressed="${S.thay[i] === x}">${esc(x)}</button>`).join('')}</span>`).join('')}</div>
  <span class="nho">Kiểu này chưa có mẫu sẵn: máy lưu thành một kiểu mới để lần sau chọn lại được.</span></div>`;
}
const anhO = (i) => { const m = HINH.find((h) => h[0] === S.hinh)[1]; return KHUNG[m] ? KHUNG[m](i) : ANH(m); };
function veDang() { return `<h2>Đang làm video của bạn</h2><p class="phu" id="dangChu">Đang viết lời…</p><div class="thanh"><i id="thanh"></i></div><span class="nho">Bản thật mất khoảng một giờ; xong sẽ có tin báo kèm link.</span>`; }
function veXong() {
  const phan = ['Mở đầu', 'Ý 1', 'Ý 2', 'Ý 3', 'Kết', 'Hình', 'Giọng', 'Cả video'];
  return `<h2>Video của bạn đã xong</h2><p class="phu">Xem ở khung bên phải. Đây là video mẫu của kiểu bạn chọn; bản thật sẽ mang đúng nội dung bạn vừa chọn.</p>
  <div class="chan"><span style="display:flex;gap:10px;flex-wrap:wrap"><button type="button" class="nut" data-v="tai">⬇ Tải video</button><button type="button" class="nut phu2" data-v="chua">Chưa ưng</button><button type="button" class="nut phu2" data-d="moDung">Sửa trong trình dựng</button></span>
    <button type="button" class="nut chu" data-v="moi">＋ Làm video khác</button></div>
  <div id="baoTai"></div>
  ${S.chuaUng ? `<div class="hop"><b>Chưa ưng phần nào?</b><span class="nho">Bấm một phần, máy đưa bạn về đúng chỗ đó với gợi ý mới.</span><div class="day-chip">${phan.map((p) => `<button type="button" class="chip" data-sua="${p}">${p}</button>`).join('')}</div></div>` : ''}`;
}
function vePhai() {
  if (S.xong) return `<div class="dt"><video src="${VID(S.kieu)}" poster="${ANH(S.kieu)}" controls playsinline preload="metadata"></video></div><span class="nho">Video mẫu của kiểu đã chọn</span>`;
  if (!S.kieu) return `<div class="dt"><div class="trong">${S.y.trim() ? `“${esc(S.y.trim())}”` : 'Video của bạn sẽ hiện ở đây'}</div></div><span class="nho">Xem trước</span>`;
  if (S.b === 2) return `<div class="dt"><video src="${VID(S.kieu)}" poster="${ANH(S.kieu)}" muted loop autoplay playsinline></video></div><span class="nho">Mẫu: ${K().ten}</span>`;
  const m = S.hinh ? HINH.find((h) => h[0] === S.hinh)[1] : S.kieu;
  return `<div class="dt"><img src="${ANH(m)}" alt=""><div class="mo"></div><div class="chu"><b>${esc(S.mo || (S.ai ? tenAi(S.ai) : S.y.trim()))}</b>
    <span>${[S.ai && tenAi(S.ai), ...S.ych].filter(Boolean).map(esc).join(' · ')}</span></div></div><span class="nho">Xem trước · đổi theo lựa chọn của bạn</span>`;
}

function tiep() {
  if (S.b === 2 && !S.ai) S.ai = doanAi();
  if (S.b === 3 && S.cau < 3) { S.cau++; return ve(); }
  di(S.b + 1);
}
function lui() { if (S.b === 3 && S.cau > 0) { S.cau--; return ve(); } di(S.b - 1); }
function giup() {
  if (S.b === 2) S.kieu = xepKieu()[0].ma, S.ai = doanAi();
  else if (S.b === 3) { const n = N();
    if (S.cau === 0) S.ai = S.ai || doanAi() || n.chon[0]; else if (S.cau === 1) S.mo = dsMo()[0], S.moTu = ''; else if (S.cau === 2) S.ych = n.y.slice(0, 3); else S.ket = KET[0]; }
  else if (S.b === 4) S.hinh = S.hinh || HINH[0][0], S.giong = S.giong || GIONG[0], S.nhac = S.nhac || NHAC[0];
  ve();
}
function lam() {
  S.dang = true; ve(); const chu = ['Đang viết lời…', 'Đang dựng hình…', 'Đang đọc lời và ghép nhạc…', 'Đang kiểm lại lần cuối…'];
  let i = 0; const t = setInterval(() => { i++; const th = $('#thanh'); if (th) th.style.width = `${i * 25}%`; const c = $('#dangChu'); if (c && chu[i]) c.textContent = chu[i];
    if (i >= 4) { clearInterval(t); S.dang = false; S.xong = true; ve(); } }, 700);
  requestAnimationFrame(() => { const th = $('#thanh'); if (th) th.style.width = '8%'; });
}
function sua(p) {
  S.xong = false; S.chuaUng = false; S.luot++;
  if (p === 'Mở đầu') { S.mo = null; S.cau = 1; return di(3); }
  if (/^Ý/.test(p)) { S.cau = 2; return di(3); }
  if (p === 'Kết') { S.cau = 3; return di(3); }
  if (p === 'Hình' || p === 'Giọng') return di(4);
  S.kieu = null; S.ai = null; S.mo = null; S.ych = []; S.ket = null; S.cau = 0; di(2);
}

document.addEventListener('click', (e) => {
  if (E.menu && !e.target.closest('#dMenu, [data-d=menu]')) { E.menu = null; veTren(); veMenu(); }
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (E.menu?.loai === 'tong' && b.closest('#dMenu') && !['menu', 'wg'].includes(d.d)) { E.menu = null; veTren(); veMenu(); }
  if (d.d) return lamD(d.d, d, b);
  if (d.b && +d.b <= S.max && !S.xong && !S.dang) return di(+d.b);
  if (d.y) { S.y = d.y; return ve(); }
  if (d.kieu) { if (S.kieu !== d.kieu) { S.kieu = d.kieu; S.ai = null; S.mo = null; S.moTu = ''; S.ych = []; S.cau = 0; S.luot = 0; } return ve(); }
  if (d.ai) { if (S.ai !== d.ai) { S.ai = d.ai; S.mo = null; } return ve(); }
  if (d.mo) { S.mo = d.mo; S.moTu = ''; return ve(); }
  if (d.ych) { const i = S.ych.indexOf(d.ych); if (i >= 0) S.ych.splice(i, 1); else if (S.ych.length < 3) S.ych.push(d.ych); return ve(); }
  if (d.ket) { S.ket = d.ket; return ve(); }
  if (d.hinh) { S.hinh = d.hinh; return ve(); } if (d.giong) { S.giong = d.giong; return ve(); } if (d.nhac) { S.nhac = d.nhac; return ve(); }
  if (d.ve) { S.cau = +d.cau; return di(+d.ve); }
  if (d.thay) { S.thay[d.thay] = S.thay[d.thay] === d.g ? undefined : d.g; $('#thayTk').innerHTML = veThay(); return; }
  if (d.sua) return sua(d.sua);
  if (d.v === 'tiep') return tiep(); if (d.v === 'lui') return lui(); if (d.v === 'giup') return giup(); if (d.v === 'lam') return lam();
  if (d.v === 'khac') { S.luot++; S.mo = null; return ve(); }
  if (d.v === 'chua') { S.chuaUng = !S.chuaUng; return ve(); }
  if (d.v === 'tai') { $('#baoTai').innerHTML = '<div class="bao">Bản bấm thử không tải được tệp. Ở bản thật, nút này tải video, ảnh bìa và lời giới thiệu.</div>'; return; }
  if (d.v === 'moi') { Object.assign(S, { b: 1, y: '', thamKhao: '', kieu: null, ai: null, luot: 0, mo: null, moTu: '', ych: [], ket: null, cau: 0, hinh: null, giong: null, nhac: null, xong: false, chuaUng: false, max: 1, loi: {}, tg: {}, cs: [0,1,2,3,4], ve2lai: {}, nvMo: {}, thay: {} }); return ve(); }
});
document.addEventListener('input', (e) => {
  const t = e.target, nut = $('[data-v=tiep]');
  if (t.dataset.f) return goD(t);
  if (t.id === 'tlZoom') { E.pxs = +t.value; luuSau(); return veTlClip(); }
  if (t.id === 'qtBrief') { E.kb.brief = t.value; return; }
  if (t.id === 'qtSoTap') { E.kb.soTap = Math.max(1, Math.min(20, +t.value || 1)); return; }
  if (t.id === 'csCauHoi') { E.cs.cauHoi = t.value; return; }
  if (t.dataset.cs) { E.cs.nguoi[+t.dataset.i][t.dataset.cs] = t.value; return; }
  if (t.id === 'taoTen') { E.tao.ten = t.value; return; }
  if (t.id === 'taoTimGoi') { E.tao.timGoi = t.value; $('#taoGoi').innerHTML = veGoiTao(); return; }
  if (t.id === 'tplTen') { E.tao.tpl.tenPhim = t.value; return; }
  if (t.dataset.tplO) { E.tao.tpl.gt[t.dataset.tplO] = t.value; return; }
  if (t.id === 'taoY') { E.tao.y = t.value; return; }
  if (t.id === 'mnTim') { E.tim = t.value; clearTimeout(hTim); hTim = setTimeout(timPhim, 300); return; }
  if (t.id === 'oY') { S.y = t.value; if (nut) nut.disabled = !S.y.trim(); $('#phai').innerHTML = vePhai(); }
  if (t.id === 'oTk') { S.thamKhao = t.value; $('#thayTk').innerHTML = veThay(); }
  if (t.id === 'oAi') { S.ai = t.value.trim() || null; S.mo = null; if (nut) nut.disabled = !S.ai; $('#phai').innerHTML = vePhai(); }
  if (t.id === 'oMo') { S.moTu = t.value; S.mo = t.value.trim() || null; if (nut) nut.disabled = !S.mo; $('#phai').innerHTML = vePhai(); document.querySelectorAll('[data-mo]').forEach((x) => x.setAttribute('aria-pressed', 'false')); }
});
// thẻ kiểu: rê chuột / chạm = phát video mẫu
const phat = (e, chay) => { const v = e.target.closest?.('.the[data-kieu]')?.querySelector('video'); if (!v) return; if (chay) v.play().catch(() => {}); else { v.pause(); v.currentTime = 0; } };
document.addEventListener('pointerenter', (e) => phat(e, true), true);
document.addEventListener('pointerleave', (e) => phat(e, false), true);

// ───────── TRÌNH DỰNG. Hai bản trên cùng một dự án: GỌN (4 hàng, 3 bảng cố định) và PRO (widget xếp theo loại hình video).
const CD = ['Phóng gần', 'Lùi xa', 'Lia ngang', 'Đứng yên'], CHUYEN = ['Cắt thẳng', 'Mờ dần'], VITRI = ['Trên', 'Giữa', 'Dưới'], KCHU = ['Đậm', 'Viền vàng', 'Hộp nền', 'Tắt chữ'];
const CO = ['Toàn', 'Trung', 'Trung cận', 'Cận', 'Đặc tả'], GM = ['Ngang', 'Thấp', 'Cao'], ONG = ['Rộng', 'Chuẩn', 'Chân dung', 'Macro'], MM_ONG = { 'Rộng': 24, 'Chuẩn': 35, 'Chân dung': 85, 'Macro': 60 };
/** may_3d thô của studio → mặt bằng studio2 (cm; z thiếu thì máy + điểm ngắm cao 150, người đứng sàn) */
function m3Tu(m) { const so = (x) => Math.round(+x || 0), z = (p, d) => (p && p[2] != null ? so(p[2]) : d), p3 = (p, d) => (Array.isArray(p) && p.length >= 2 ? [so(p[0]), so(p[1]), z(p, d)] : null);
  return { dat: [so(m.dat?.[0]), so(m.dat?.[1]), z(m.dat, 150)], nhin: [so(m.nhin?.[0]), so(m.nhin?.[1]), z(m.nhin, 150)], mm: +m.ong_kinh || 35,
    // lúc KẾT shot (máy di chuyển), kiểu chuyển động máy, máy nhắm theo ai, nét vẽ tự do
    datDen: p3(m.dat_den, z(m.dat, 150)), nhinDen: p3(m.nhin_den, z(m.nhin, 150)), cm: m.chuyen_may || '', nham: m.nham || '', nhamTu: +m.nham_tu || 0, ve: Array.isArray(m.ve) ? m.ve.filter((n) => Array.isArray(n?.d) && n.d.length > 1) : [],
    kh: (Array.isArray(m.khoa) ? m.khoa : []).filter((k) => k?.u > 0 && k.u < 1 && Array.isArray(k.dat)).sort((a, b) => a.u - b.u).map((k) => ({ u: +k.u, dat: p3(k.dat, z(m.dat, 150)), ...(Array.isArray(k.nhin) ? { nhin: p3(k.nhin, z(m.nhin, 150)) } : {}), ...(k.noi ? { noi: k.noi } : {}) })), noi: m.noi || '',
    vt: (Array.isArray(m.vi_tri) ? m.vi_tri : []).filter((v) => Array.isArray(v.tam)).map((v) => ({ ten: v.ten, x: so(v.tam[0]), y: so(v.tam[1]), z: so(v.tam[2]), h: +v.huong || 0,
      den: Array.isArray(v.den) ? [so(v.den[0]), so(v.den[1]), ...(v.den[2] != null ? [so(v.den[2])] : [])] : null, bay: !!v.bay, htd: !!v.huong_tu_do, hd: v.huong_den != null ? +v.huong_den : null, na: v.nhin_ai || '', nad: v.nhin_ai_den || '', cam: v.cam || '', dn: Array.isArray(v.doan) ? v.doan : [],
      nhip: (Array.isArray(v.nhip) ? v.nhip : []).filter((q) => Array.isArray(q?.p)).sort((a, b) => a.u - b.u).map((q) => [so(q.p[0]), so(q.p[1]), ...(q.p[2] != null ? [so(q.p[2])] : [])]),
      nhipU: (Array.isArray(v.nhip) ? v.nhip : []).filter((q) => Array.isArray(q?.p)).map((q) => +q.u).sort((a, b) => a - b),
      nhipN: (Array.isArray(v.nhip) ? v.nhip : []).filter((q) => Array.isArray(q?.p)).sort((a, b) => a.u - b.u).map((q) => q.noi || ''),
      nhipH: (Array.isArray(v.nhip) ? v.nhip : []).filter((q) => Array.isArray(q?.p)).sort((a, b) => a.u - b.u).map((q) => (q.h != null ? +q.h : null)), noi: v.noi || '', dg: v.dang || '', dgd: v.dang_den || '', dgt: v.dang_tu ?? null, dgx: v.dang_xong ?? null })) }; }
/** m3 → may_3d thô (phim mẫu, không có bản máy chủ) */
const m3Raw = (m) => ({ dat: m.dat, nhin: m.nhin, ong_kinh: m.mm, ...(m.datDen ? { dat_den: m.datDen } : {}), ...(m.nhinDen ? { nhin_den: m.nhinDen } : {}), ...(m.cm ? { chuyen_may: m.cm } : {}), ...(m.nham ? { nham: m.nham } : {}), ...(m.nham && m.nhamTu ? { nham_tu: m.nhamTu } : {}), ...(m.ve?.length ? { ve: m.ve } : {}), ...(m.kh?.length ? { khoa: m.kh } : {}), ...(m.noi ? { noi: m.noi } : {}),
  vi_tri: m.vt.map((v) => ({ ten: v.ten, tam: [v.x, v.y, v.z || 0], huong: v.h, ...(v.den ? { den: [v.den[0], v.den[1], v.den[2] ?? (v.z || 0)] } : {}), ...(v.bay ? { bay: true } : {}), ...(v.htd ? { huong_tu_do: true } : {}), ...(v.hd != null ? { huong_den: v.hd } : {}), ...(v.na ? { nhin_ai: v.na } : {}), ...(v.nad ? { nhin_ai_den: v.nad } : {}), ...(v.cam ? { cam: v.cam } : {}), ...(v.dn?.length ? { doan: v.dn } : {}),
    ...(v.nhip?.length ? { nhip: nhipP(v).map((q) => ({ u: q.u, p: [q.p[0], q.p[1], q.p[2] ?? (v.z || 0)], ...(q.noi ? { noi: q.noi } : {}), ...(q.h != null ? { h: q.h } : {}) })) } : {}), ...(v.noi ? { noi: v.noi } : {}), ...(v.dg ? { dang: v.dg } : {}), ...(v.dgd ? { dang_den: v.dgd } : {}), ...(v.dgt != null ? { dang_tu: v.dgt } : {}), ...(v.dgx != null ? { dang_xong: v.dgx } : {}) })) });
/** áp patch lên may_3d thô (cùng luật apPatch máy chủ, dùng cho phim mẫu) */
function apRaw(r, p) { const m = JSON.parse(JSON.stringify(r)), g = (x) => ((Math.round(+x) % 360) + 360) % 360;
  if (p.dat) m.dat = [p.dat[0], p.dat[1], p.dat[2] ?? m.dat[2]]; if (p.nhin) m.nhin = [p.nhin[0], p.nhin[1], p.nhin[2] ?? m.nhin[2]]; if (p.ong_kinh) m.ong_kinh = p.ong_kinh;
  for (const k of ['dat_den', 'nhin_den', 'chuyen_may', 'nham', 'nham_tu', 've', 'khoa', 'noi']) if (k in p) { if (p[k] == null || p[k] === '') delete m[k]; else m[k] = p[k]; }
  for (const q of p.vi_tri || []) { const v = m.vi_tri.find((x) => x.ten === q.ten); if (!v) continue; if (q.tam) v.tam = [q.tam[0], q.tam[1], q.tam[2] ?? v.tam[2] ?? 0]; if (q.huong != null) v.huong = g(q.huong);
    for (const k of ['den', 'huong_den', 'nhin_ai', 'nhin_ai_den', 'nhip', 'cam', 'doan', 'bay', 'huong_tu_do', 'noi', 'dang', 'dang_den', 'dang_tu', 'dang_xong']) if (k in q) { if (q[k] == null || q[k] === '') delete v[k]; else v[k] = k === 'huong_den' ? g(q[k]) : q[k]; } }
  return m; }
const TILE = { '9:16': 0.5625, '1:1': 1, '16:9': 1.7778 }, TOC = { 'Chậm': 0.88, 'Vừa': 1, 'Nhanh': 1.15 };
const KHO_HINH = [...Array(9)].map((_, i) => `v/leo-k${i + 1}.jpg`).concat([...Array(7)].map((_, i) => `v/ryc-k${i + 1}.jpg`), KIEU.map((k) => ANH(k.ma)));
const KHO_NV = [['heracles', 'Heracles'], ['su-tu-nemea', 'Sư tử Nemea'], ['hera', 'Hera'], ['zeus', 'Zeus'], ['athena', 'Athena'], ['apollo', 'Apollo'], ['artemis', 'Artemis'], ['hermes', 'Hermes']];
const IC = { 'Quy trình': '<path d="M2 4l1.200 1.200 2-2.300M2 8.200l1.200 1.200 2-2.300M2 12.400l1.200 1.200 2-2.300M8 4.200h6M8 8.400h6M8 12.600h6"/>', 'Cẩm nang': '<path d="M3 2.500h8.500a1.500 1.500 0 011.500 1.500v9.500H4.500A1.500 1.500 0 013 12zM3 12a1.500 1.500 0 011.500-1.500H13M5.500 5h5M5.500 7.500h3.500"/>', 'Hàng đợi': '<path d="M2 3.500h12M2 8h7.500M2 12.500h5M12.500 8.500v5M10 11h5"/>', 'Nhật ký': '<path d="M5.500 4h8M5.500 8h8M5.500 12h5"/><circle cx="2.600" cy="4" r=".7"/><circle cx="2.600" cy="8" r=".7"/><circle cx="2.600" cy="12" r=".7"/>', 'Mẫu': '<rect x="2" y="2" width="5" height="5" rx="1"/><rect x="9" y="2" width="5" height="5" rx="1"/><rect x="2" y="9" width="5" height="5" rx="1"/><rect x="9" y="9" width="5" height="5" rx="1"/>',
  'Hình': '<rect x="2" y="3" width="12" height="10" rx="1.5"/><path d="M2.5 11l3.5-3.5 2.5 2.5 2-2 3 3"/><circle cx="10.5" cy="6" r="1"/>', 'Nhân vật': '<circle cx="8" cy="5.5" r="2.6"/><path d="M2.8 14c.6-3 2.6-4.3 5.2-4.3s4.6 1.3 5.2 4.3"/>',
  'Chữ': '<path d="M3 4V3h10v1M8 3v10M6 13h4"/>', 'Giọng': '<rect x="6" y="2" width="4" height="7" rx="2"/><path d="M3.5 7.5a4.5 4.5 0 0 0 9 0M8 12v2"/>', 'Nhạc': '<path d="M6 12V3.5l7-1.5v8.5"/><circle cx="4.5" cy="12" r="1.6"/><circle cx="11.5" cy="10.5" r="1.6"/>',
  '3D': '<path d="M8 1.8l5.4 3v6.4L8 14.2l-5.4-3V4.8zM2.6 4.8L8 7.8l5.4-3M8 7.8v6.4"/>', 'Đoạn': '<path d="M3 2v12M3 3h8l-1.5 2.5L11 8H3"/>', 'Tiếng động': '<path d="M2 8h1.5M5 5v6M7.5 3v10M10 6v4M12.5 7v2"/>',
  'Cảm xúc': '<path d="M1.5 9h3l1.5-4 2.5 7 1.5-3h4.5"/>', 'Máy': '<rect x="1.5" y="4.5" width="9" height="7" rx="1.5"/><path d="M10.5 7l4-2v6l-4-2"/>', 'Diễn': '<circle cx="9" cy="3" r="1.5"/><path d="M4 7l3-1.5 2.5 1 1.5 2.5M8.5 6.5L7 10l2 1.5V14M7 10l-3 3"/>',
  'Thoại': '<path d="M2.5 3.5h11v7h-6l-3 2.5v-2.5h-2z"/>', 'Soát': '<circle cx="8" cy="8" r="6"/><path d="M5.2 8.2l2 2 3.6-4"/>', 'Mặt bằng': '<path d="M2 3.5l4-1.5 4 1.5 4-1.5v10.5l-4 1.5-4-1.5-4 1.5zM6 2v10.5M10 3.5V14"/>',
  'Phân cảnh': '<rect x="1.5" y="3" width="5.5" height="4" rx=".8"/><rect x="9" y="3" width="5.5" height="4" rx=".8"/><rect x="1.5" y="9" width="5.5" height="4" rx=".8"/><rect x="9" y="9" width="5.5" height="4" rx=".8"/>',
  'Kịch bản': '<path d="M3 3.5h10M3 6.5h10M3 9.5h7M3 12.5h5"/>', 'Thuộc tính': '<path d="M2 4.5h7M12 4.5h2M2 11.5h2M7 11.5h7"/><circle cx="10.5" cy="4.5" r="1.5"/><circle cx="5.5" cy="11.5" r="1.5"/>',
  'Thư viện': '<path d="M1.8 4.2h4.2l1.5 1.6h6.700v7H1.8z"/>', 'Khung xem': '<rect x="1.5" y="3" width="13" height="10" rx="1.5"/><path d="M6.8 6l3 2-3 2z"/>', 'Bố cục': '<rect x="1.8" y="2.5" width="12.4" height="11" rx="1.5"/><path d="M6 2.5v11M6 8h8.2"/>',
  'Tách': '<path d="M8 1.5v13M5 5L2.5 8 5 11M11 5l2.5 3L11 11"/>', 'Nhân đôi': '<rect x="2" y="2" width="8.5" height="8.5" rx="1.5"/><path d="M13.8 6v6.3a1.5 1.5 0 0 1-1.5 1.5H6"/>', 'Xoá': '<path d="M2.5 4.5h11M6 4.5V2.8h4v1.700M4 4.5l.7 9h6.600l.7-9"/>',
  'Hoàn tác': '<path d="M5.5 3L2.5 6l3 3M2.5 6h6.5a4 4 0 0 1 0 8H6"/>', 'Làm lại': '<path d="M10.5 3l3 3-3 3M13.5 6H7a4 4 0 0 0 0 8h3"/>', 'Thêm': '<path d="M8 2.5v11M2.5 8h11"/>', 'Tiếng': '<path d="M2.5 6v4h2.5l3.5 3V3L5 6zM11 5.5a3.5 3.5 0 0 1 0 5"/>',
  'Tắt tiếng': '<path d="M2.5 6v4h2.5l3.5 3V3L5 6zM11 6l3.5 4M14.5 6L11 10"/>', 'Khung': '<path d="M2 5V2.5h2.5M11.5 2.5H14V5M14 11v2.5h-2.5M4.5 13.5H2V11"/><rect x="5.5" y="5" width="5" height="6"/>', 'Trái': '<path d="M9.5 3.5L5 8l4.5 4.5"/>', 'Phải': '<path d="M6.5 3.5L11 8l-4.5 4.5"/>', 'Đóng': '<path d="M4 4l8 8M12 4l-8 8"/>' };
IC['Lời đọc'] = IC['Giọng'];
IC['Nhân vật, bối cảnh'] = '<circle cx="6" cy="5" r="2.5"/><path d="M1.5 14c0-3 2-4.5 4.5-4.5S10.5 11 10.5 14M10 3h4.5v5H10"/>'; IC['Lớp'] = '<path d="M8 2l6 3-6 3-6-3zM2 8l6 3 6-3M2 11l6 3 6-3"/>'; IC['Mắt'] = '<path d="M1.5 8s2.5-4.5 6.5-4.5S14.5 8 14.5 8s-2.5 4.5-6.5 4.5S1.5 8 1.5 8z"/><circle cx="8" cy="8" r="2"/>'; IC['Mắt tắt'] = IC['Mắt'] + '<path d="M3 13L13 3"/>';
const ic = (t) => `<svg class="ic" viewBox="0 0 16 16" aria-hidden="true">${IC[t]}</svg>`;
let soId = 0; const idMoi = () => `c${++soId}`;
const canhMoi = (o) => ({ id: idMoi(), nhan: 'Cảnh', loi: '', chu: '', mota: '', anh: KHO_HINH[0], tg: 6, cd: CD[0], chuyen: CHUYEN[0], viTri: 'Dưới', nv: [], ve: false, co: '', gm: '', ong: '', thoai: [], td: '', cx: 0, pd: '', ...o });

function duAnMau() {
  return { ten: 'Leo: the lion no blade could cut', loai: 'hinh', tile: '9:16', kieu: 'zodiac-myths', giong: GIONG[2], toc: 'Vừa', nhac: NHAC[0], am: 55, nhoLai: true, kieuChu: KCHU[0],
    nvs: [{ id: 'heracles', ten: 'Heracles', vai: 'Nhân vật', mo: 'Trẻ, vai rộng, khoác da sư tử' }, { id: 'su-tu-nemea', ten: 'Sư tử Nemea', vai: 'Nhân vật', mo: 'Bộ lông vàng, không vũ khí nào xuyên qua' }, { id: 'hera', ten: 'Hera', vai: 'Nhân vật', mo: 'Đội vương miện, áo choàng tím' }],
    canh: [
      canhMoi({ nhan: 'Mở đầu', chu: 'The lion no blade could cut', loi: 'Every Leo carries a lion that no weapon could kill.', anh: 'v/leo-k1.jpg', tg: 5, nv: ['su-tu-nemea'], pd: 'Mở', cx: 1 }),
      canhMoi({ nhan: 'Ý 1', chu: 'Hera sends a monster', loi: 'Hera raised the Nemean lion to break the one hero she hated most.', anh: 'v/leo-k3.jpg', tg: 7, cd: 'Lia ngang', nv: ['hera', 'su-tu-nemea'], pd: 'Thân', cx: 1 }),
      canhMoi({ nhan: 'Ý 2', chu: 'Arrows bounce off', loi: 'Heracles shot first. The arrows bounced off its golden hide like rain.', anh: 'v/leo-k5.jpg', tg: 4, nv: ['heracles', 'su-tu-nemea'], pd: 'Thân', cx: 2 }),
      canhMoi({ nhan: 'Ý 3', chu: 'Bare hands', loi: 'So he dropped the bow, cornered it in a cave, and fought with bare hands.', anh: 'v/leo-k7.jpg', tg: 7, cd: 'Lùi xa', chuyen: 'Mờ dần', nv: ['heracles', 'su-tu-nemea'], pd: 'Thân', cx: 3 }),
      canhMoi({ nhan: 'Kết', chu: 'Open your own chart', loi: 'Zeus set the lion among the stars. See where Leo sits in your own chart on Astrolas.', anh: 'v/leo-k9.jpg', tg: 8, chuyen: 'Mờ dần', pd: 'Kết', cx: 1 }),
    ] };
}
/** dựng dự án từ một MẪU (kiểu video) + những gì đã chọn ở lối tạo nhanh; ý chưa có lời thì để chỗ cho máy viết */
function duAnTu(ma, o = {}) {
  const k = KIEU.find((x) => x.ma === ma), n = NHOM[k.nhom], ai = o.ai || n.chon[0], hm = o.hinhMa || ma, f = (i) => (KHUNG[hm] ? KHUNG[hm](i) : ANH(hm));
  const mo = o.mo || n.mo(tenAi(ai))[0], y = o.ych?.length ? o.ych : n.y.slice(0, 3), ket = o.ket || KET[0];
  return { ten: o.ten || k.thu(), loai: 'hinh', tile: '9:16', kieu: ma, giong: o.giong || GIONG[0], toc: 'Vừa', nhac: o.nhac || NHAC[0], am: 55, nhoLai: true, kieuChu: KCHU[0],
    nvs: n.anh ? [{ id: ai, ten: tenAi(ai), vai: 'Nhân vật', mo: '' }] : [],
    canh: [canhMoi({ nhan: 'Mở đầu', chu: mo.split(/[.?!:]/)[0], loi: mo, anh: f(0), tg: 5, nv: n.anh ? [ai] : [], pd: 'Mở' }),
      ...y.map((t, i) => canhMoi({ nhan: `Ý ${i + 1}`, chu: t, loi: `[Máy viết lời cho ý: ${t}]`, anh: f(i + 1), tg: 7, cd: CD[(i + 1) % 3], pd: 'Thân' })),
      canhMoi({ nhan: 'Kết', chu: '', loi: `[Máy viết lời kết: ${ket}]`, anh: f(4), tg: 6, chuyen: 'Mờ dần', pd: 'Kết' })] };
}
/** dự án lấy từ phim thật của studio (DL): mỗi cảnh nhớ `tu` = giây bắt đầu trong video gốc, `khop` = độ dài đã khớp tiếng */
function tuDL(k) { const p = JSON.parse(JSON.stringify(DL[k])); return { giong: GIONG[0], toc: 'Vừa', nhac: k === 'cn' ? NHAC[2] : NHAC[1], am: 55, nhoLai: true, kieuChu: KCHU[0], ...p, canh: p.canh.map((c) => canhMoi({ ...c, khop: c.tg, m3: m3Mau(c.m3) })) }; }
// m3 của phim mẫu đóng sẵn chỉ có x,y: bù cao máy / điểm ngắm 150 cm + ống 35 mm như m3Tu, không thì chân mặt bằng ra "undefined mm" và ô số trống (góp ý #1995)
function m3Mau(m) { if (!m || !Array.isArray(m.dat) || !Array.isArray(m.nhin)) return m || null; const z = (p) => [+p[0] || 0, +p[1] || 0, p[2] != null ? +p[2] : 150];
  return { ...m, dat: z(m.dat), nhin: z(m.nhin), mm: +m.mm || 35, vt: (m.vt || []).map((v) => ({ ...v, z: +v.z || 0, h: +v.h || 0 })) }; }
// ── phim THẬT của studio.on.tc: đọc qua đường đọc song song của studio (POST /api/xv/doc — vhost studio2 chuyển /api/xv/ sang cổng studio, cùng phiên SSO mos2)
//    rồi ghép về mô hình dự án ở đây. Bản gốc từng cảnh giữ ở GOC (theo id cảnh) cho việc soi bước / nhật ký — không nằm trong D vì sổ hoàn tác chép cả D.
const TRONG = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 16"><rect width="9" height="16" fill="#2a2d3a"/></svg>');
// máy chủ đang khởi động lại (deploy studio hay mos2 — mọi lệnh qua cổng kiểm đăng nhập của mos2): nginx trả 500/502/503 hoặc mất kết nối vài chục giây.
// Đường ĐỌC thử lại tự động (đọc lại không hại gì); đường GHI không thử lại để khỏi chạy một bước hai lần.
const CHO_THU_LAI = [2000, 5000, 10000, 15000];
async function goiDuong(duong, ham, args) {
  const thuLai = duong === 'doc';
  let r;
  for (let lan = 0; ; lan++) {
    let hong = false;
    try { r = await fetch(`/api/xv/${duong}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ham, args }) }); hong = [500, 502, 503].includes(r.status) && !(r.headers.get('content-type') || '').includes('json'); }
    catch { hong = true; r = null; }
    if (!hong) break;
    if (!thuLai || lan >= CHO_THU_LAI.length) {
      if (!r) throw new Error('không gọi được máy chủ studio (có thể phiên đăng nhập đã hết, hãy tải lại trang)');
      throw new Error(`máy chủ studio đang khởi động lại (lỗi ${r.status}); chờ một phút rồi tải lại trang`);
    }
    await new Promise((x) => setTimeout(x, CHO_THU_LAI[lan]));
  }
  const j = await r.json().catch(() => null);
  if (r.status === 524 || r.status === 504) throw Object.assign(new Error('studio chưa trả lời kịp; việc có thể vẫn đang chạy bên đó, chờ một phút rồi bấm ↻ đọc lại'), { chuaKip: true });
  if (!r.ok || !j || j.loi) throw new Error(j?.loi || `máy chủ studio trả lỗi ${r.status}`);
  const kq = j.kq; // hàm trả { ok, data } hay { ok: false, loi } → bóc một lần ở đây cho cả đường đọc lẫn ghi
  if (kq && typeof kq === 'object' && kq.ok === false) throw new Error(kq.loi || 'studio từ chối bước này');
  return kq && typeof kq === 'object' && 'data' in kq && (kq.ok === true || duong === 'ghi') ? kq.data : kq;
}
const goi = (ham, ...args) => goiDuong('doc', ham, args);
/** chạy một bước LÀM PHIM trên studio (sổ hàm ghi của studio: lib/ghi-ham.ts); studio từ chối (cổng quy trình, cổng tiền, thiếu quyền) → ném đúng câu studio nói */
/** phim đang mở được người khác chia sẻ để XEM (toiS2().chi_xem — anh 24/11/2026): không sửa được, chỉ "Nhân bản để sửa" thành phim của mình */
const chiXem = () => !!D.that && (E.nguoi?.chi_xem || []).includes(+D.that.phim);
const CAU_CHI_XEM = 'Video này được chia sẻ để xem, không sửa được. Bấm "Nhân bản để sửa" trên thanh trên để có bản của bạn rồi sửa thoải mái.';
async function ghiSv(ham, ...args) { if (chiXem() && ham !== 'nhanBanPhimS2') throw new Error(CAU_CHI_XEM); return goiDuong('ghi', ham, args); }
/** ảnh trong kho studio → bản thu nhỏ (studio tự thu + nhớ); thứ khác giữ nguyên; không có ảnh → ô xám */
const nho = (u, w = 640) => (!u ? TRONG : /^https:\/\/img\.on\.tc\/xuong-video\/(?!nho\/).+\.(jpe?g|png|webp)$/i.test(u) ? `/api/xv/nho?u=${encodeURIComponent(u)}&w=${w}` : u);
const S_CO = { ws: 'Toàn', els: 'Toàn', ls: 'Toàn', ms: 'Trung', two: 'Trung', ots: 'Trung', pov: 'Trung', mcu: 'Trung cận', cu: 'Cận', ecu: 'Đặc tả', insert: 'Đặc tả' }, S_GOC = { ngang: 'Ngang', thap: 'Thấp', sat_dat: 'Thấp', cao: 'Cao' }, S_ONG = { rong: 'Rộng', chuan: 'Chuẩn', chan_dung: 'Chân dung', macro: 'Macro' };
const S_CD = { tinh: 'Đứng yên', cam_tay: 'Đứng yên', day: 'Phóng gần', day_vao: 'Phóng gần', lui: 'Lùi xa', lia: 'Lia ngang', truot: 'Lia ngang', theo: 'Lia ngang' }, S_VAI = { nhan_vat: 'Nhân vật', dao_cu: 'Đồ vật', boi_canh: 'Bối cảnh', cau_kien: 'Cấu kiện', phong_cach: 'Phong cách', san_pham: 'Sản phẩm' };
const MAU_NV = ['#c8553d', '#3d7ec8', '#5aa469', '#b08a2e', '#8a5ac8', '#c85a9a'];
let GOC = {};
function tuStudio(pd, tap, ds) {
  const p = pd.phim, tile = TILE[p.kinh_thanh?.ti_le] ? p.kinh_thanh.ti_le : '9:16', so = (x) => Math.round(+x || 0), hoa = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  // phim nhiều tập có cả trăm anchor: chỉ lấy thứ tập này dùng
  const dung = new Set(ds.flatMap((c) => c.nhan_vat || []).filter((x) => x != null)), nvs = pd.nhanVat.filter((n) => (dung.size ? dung.has(n.id) || dung.has(n.ten) : pd.nhanVat.length <= 12)).slice(0, 40).map((n) => ({ id: `n${n.id}`, ten: n.ten, vai: S_VAI[n.loai] || 'Nhân vật', anh: nho(n.anh_ref?.[0], 320), mo: (n.mo_ta || '').slice(0, 140) }));
  // shot ghi anchor bằng số (phim thường) hoặc bằng tên (video máy dựng)
  const idNv = new Map(pd.nhanVat.flatMap((n) => [[n.id, `n${n.id}`], [n.ten, `n${n.id}`]]).filter(([, v]) => nvs.some((x) => x.id === v))), laNguoi = new Set(pd.nhanVat.filter((n) => n.loai === 'nhan_vat').map((n) => n.ten));
  // studio ghi giây theo hai cách: phim có clip từng shot → phat_s là SỐ GIÂY PHÁT của shot; video máy dựng (không có clip từng shot) → phat_s là MỐC BẮT ĐẦU trong video cả tập
  const ps = ds.map((c) => c.phat_s), laMoc = !ds.some((c) => c.video_cuoi_url || c.video_url) && ds.length > 1 && ps[0] === 0 && ps.every((x, i) => x != null && (!i || x > ps[i - 1]));
  GOC = {}; const khoi = {}; let tu = 0;
  const canh = !ds.length ? [canhMoi({ nhan: 'Chưa có cảnh', anh: TRONG, tg: 4 })] : ds.map((c, i) => {
    const kt = c.ky_thuat || {}, kx = c.khung_xam || null, m = c.may_3d || null, id = `s${c.id}`; GOC[id] = c;
    const tg = lam2(Math.max(0.5, laMoc ? (i < ds.length - 1 ? ps[i + 1] - ps[i] : Math.max(1, (+tap.thoi_luong_s || ps[i] + (+c.thoi_luong_s || 4)) - ps[i])) : +(c.phat_s ?? c.thoi_luong_s ?? 4) || 4));
    const thoai = (Array.isArray(c.thoai) ? c.thoai : []).filter((t) => t.loi).map((t) => ({ ai: t.nhan_vat || 'Lời dẫn', cau: t.loi }));
    const vt = m3Tu(m || {}).vt;
    for (const v of vt) khoi[v.ten] ??= { w: 45, h: 45, nguoi: laNguoi.has(v.ten), mau: MAU_NV[Object.keys(khoi).length % MAU_NV.length] };
    const canKiem = new Set((Array.isArray(kx?.kiem) ? kx.kiem : []).map((k) => k.nhan_vat));   // khung trên hình 3D: chỉ người + thứ cổng khung đang soát, không vẽ khung cho đồ nền
    const hop = Object.fromEntries(Object.entries(kx?.hop || {}).filter(([k, b]) => Array.isArray(b) && b.length === 4 && (laNguoi.has(k) || canKiem.has(k))).map(([k, b]) => [k, b.map((x) => Math.round(x * 1000) / 1000)]));
    const o = canhMoi({ id, nhan: (c.canh || '').replace(/^\[[^\]]*\]\s*/, '').replace(/\s*\(.*\)$/, '') || `Cảnh ${i + 1}`, loi: thoai.length ? thoai.map((t) => t.cau).join(' ') : c.loi_thoai || '',
      chu: (c.chu_man || '').split('\n').map((x) => x.replace(/^@[\d.]+\s*/, '').trim()).filter(Boolean).join(' · '), anh: nho(c.keyframe_url), k3: typeof kx?.mau === 'string' && kx.mau ? nho(kx.mau) : undefined,
      tg, khop: tg, tu: laMoc ? ps[i] : lam2(tu), vid: c.video_cuoi_url || c.video_url || undefined, tuV: +kt.vao_s || 0, vid3: kx?.clip?.url || undefined, tu3: +kx?.clip?.vao || 0,
      goc: c.goc_may || '', co: S_CO[kt.co_canh] || '', gm: S_GOC[kt.goc] || '', ong: S_ONG[kt.ong_kinh] || '', cd: S_CD[kt.chuyen_dong] || 'Đứng yên', chuyen: /mo|fade|dissolve/i.test(kt.chuyen_canh || '') ? 'Mờ dần' : 'Cắt thẳng',
      mota: c.hanh_dong_vi || c.hanh_dong || '', thoai, td: c.am_thanh || '', cx: +c.cam_xuc || 0, pd: c.phan_doan || '', hop: Object.keys(hop).length ? hop : undefined,
      m3: m && Array.isArray(m.dat) && Array.isArray(m.nhin) ? m3Tu(m) : null, pb: c.video_phien_ban?.length || 0,
      soi: c.soi_clip && !c.soi_clip.bo_qua ? (c.soi_clip.loi || []).map((s) => hoa(String(s).replace(/:[\s\S]*$/, '').trim())) : [],
      kiem: (Array.isArray(kx?.kiem) ? kx.kiem : []).filter((k) => k.bat_buoc).map((k) => ({ n: k.nhan_vat, ok: !!k.trong_khung })), nv: (c.nhan_vat || []).map((n) => idNv.get(n)).filter(Boolean) });
    tu += tg; return o;
  });
  NEN = {}; THU_TU0 = ds.map((c) => `s${c.id}`); for (const o of canh) if (GOC[o.id]) NEN[o.id] = nenCanh(o);
  const co3d = canh.some((c) => c.m3), tl = p.kinh_thanh?.the_loai || '';
  // loại hình (chọn bố cục): có 3D → phim nhân vật 3D · quảng cáo · máy dựng · tài liệu / video cả tập lời dẫn → tài liệu · còn lại là phim ngắn / series
  const loai = co3d ? 'phim' : p.loai === 'quang_cao' || /^qc_/.test(tl) ? 'qc' : p.loai === 'may_dung' ? 'may' : tl === 'tai_lieu' || laMoc ? 'tailieu' : 'doc';
  if (ds.length) for (const c of ds) if (!GOC[`s${c.id}`]) GOC[`s${c.id}`] = c;
  return { ten: p.ten + (pd.tap.length > 1 ? ` · tập ${tap.so}` : ''), loai, tile, kieu: 'chart-chapters', vid: tap.video_url || tap.xuat?.[tap.xuat.length - 1]?.url || undefined,
    giong: GIONG[0], toc: 'Vừa', nhac: tap.nhac_url ? NHAC[1] : NHAC[2], am: 55, nhoLai: true, kieuChu: KCHU[0], nvs, set: { vat: [], khoi }, canh, that: { phim: p.id, tap: tap.id, nhacUrl: tap.nhac_url || '', soTap: pd.tap.length, trong: !ds.length, kt: p.kinh_thanh || {}, moTa: p.mo_ta || '', loaiPhim: p.loai, brief: String(tap.brief || '').split('\n\n=== CÁCH KỂ (Studio 2 tự ghép')[0], kichBan: tap.kich_ban || '', tuyen: tap.cham_kich_ban?.tuyen || null, xuatUrl: tap.video_url || '', laMoc, nx: tap.thu_nguoi_xem || null, mau: pd.nhanVat.map((x) => ({ id: x.id, ten: x.ten, loai: x.loai, anh: x.anh_ref?.[0] || '', moTa: x.mo_ta || '', giong: x.giong_id || '', giongMau: x.giong_mau_url || '' })), coCachKe: String(tap.brief || '').includes('=== CÁCH KỂ (Studio 2 tự ghép'), mauNguoi: pd.nhanVat.filter((x) => x.loai === 'nhan_vat').map((x) => x.id) } };
}
/** dự án chờ: khung trống hiện trong lúc đọc phim thật */
const duAnCho = () => ({ ten: 'Đang mở phim…', loai: 'hinh', tile: '9:16', kieu: 'chart-chapters', giong: GIONG[0], toc: 'Vừa', nhac: NHAC[2], am: 55, nhoLai: true, kieuChu: KCHU[0], nvs: [], canh: [canhMoi({ nhan: 'Đang mở', anh: TRONG, tg: 4 })], cho: true });
const LOAI = { hinh: 'Kể chuyện bằng hình', tailieu: 'Tài liệu lời dẫn', phim: 'Phim nhân vật 3D', doc: 'Phim ngắn · series', qc: 'Quảng cáo', may: 'Video máy dựng' };
const DU_AN = { cn: { bia: 'v/cn/k14.jpg', tao: () => tuDL('cn') }, ynt: { bia: 'v/ynt/k3.jpg', tao: () => tuDL('ynt') }, leo: { bia: 'v/leo-k1.jpg', tao: duAnMau } };
// ── widget: mỗi bảng là một widget; mỗi LOẠI HÌNH video có một bố cục (danh sách widget theo thứ tự trái sang phải), đổi được và nhớ lại
const WG = { tv: ['Thư viện', '252px'], kb: ['Kịch bản', '300px'], pc: ['Phân cảnh', 'minmax(220px, .8fr)'], xem: ['Khung xem', 'minmax(0, 1.3fr)'], mb: ['Mặt bằng', 'minmax(190px, .75fr)'], lp: ['Lớp', '250px'], nk: ['Nhật ký', '300px'], hd: ['Hàng đợi', '320px'], cn: ['Cẩm nang', '340px'], qt: ['Quy trình', '320px'], tt: ['Thuộc tính', '300px'], mu: ['Nhân vật, bối cảnh', '280px'], tl: ['Timeline', 'minmax(0, 1fr)'] };
// BỐ CỤC ĐẶT SẴN theo loại video — mỗi bố cục là các widget đã đặt chỗ trên lưới 24 × 16 ([x, y, rộng, cao]); `cho` = các thể loại của studio.on.tc dùng bố cục này
// (gói thể loại: apps/xuong-video/src/lib/xuong-video/goi-the-loai.ts · template QC: apps/xuong-video/mau/templates.json · video máy dựng: may-dung-*.ts).
// Sáu bố cục đầu là mặc định của sáu loại hình (LOAI); 'soi' là bố cục làm việc dùng cho mọi loại. Thêm loại video mới = thêm một mục ở đây + tên ở LOAI.
const BO_CUC = {
  phim: { ten: 'Phim nhân vật 3D', cho: 'Series hoạt hình, phim ngắn dựng 3D: phân cảnh, mặt bằng, máy quay', o: { pc: [0, 0, 5, 16], xem: [5, 0, 8, 16], mb: [13, 0, 11, 10], tt: [13, 10, 11, 6] }, tab: { pc: ["kb", "tv"], mb: ["lp"], tt: ["mu", "nk", "hd", "qt", "cn"] } },
  doc: { ten: 'Phim ngắn · series', cho: 'Phim ngắn dọc, kinh dị, hài, tình cảm, anime, MV, trailer', o: { pc: [0, 0, 6, 16], xem: [6, 0, 8, 16], kb: [14, 0, 4, 16], tt: [18, 0, 6, 9], mu: [18, 9, 6, 7] }, tab: { pc: ["tv"], kb: ["mb", "lp"], tt: ["nk", "hd", "qt", "cn"] } },
  qc: { ten: 'Quảng cáo', cho: 'UGC, khuyến mãi, demo sản phẩm, thử đồ, các template quảng cáo', o: { kb: [0, 0, 6, 16], xem: [6, 0, 8, 16], tt: [14, 0, 10, 8], nk: [14, 8, 10, 8] }, tab: { kb: ["tv", "pc", "mu"], tt: ["lp", "mb"], nk: ["hd", "qt", "cn"] } },
  tailieu: { ten: 'Tài liệu lời dẫn', cho: 'Tài liệu ngắn, giải thích, tin tức, video bản đồ: lời dẫn và lớp hình', o: { kb: [0, 0, 6, 16], xem: [6, 0, 10, 16], lp: [16, 0, 8, 8], tt: [16, 8, 8, 8] }, tab: { kb: ["pc", "tv"], lp: ["mb", "mu"], tt: ["nk", "hd", "qt", "cn"] } },
  hinh: { ten: 'Kể chuyện bằng hình', cho: 'Kể chuyện có người dẫn, thiếu nhi, slideshow ảnh: chọn hình và lời', o: { tv: [0, 0, 6, 16], xem: [6, 0, 12, 16], tt: [18, 0, 6, 16] }, tab: { tv: ["pc", "kb", "mu"], tt: ["lp", "mb", "nk", "hd", "qt", "cn"] } },
  may: { ten: 'Video máy dựng', cho: 'Top, so sánh, câu đố, lật thẻ, carousel: máy dựng cả tập từ dữ liệu', o: { kb: [0, 0, 6, 16], xem: [6, 0, 12, 16], tt: [18, 0, 6, 16] }, tab: { kb: ["pc", "tv"], tt: ["mu", "lp", "mb", "nk", "hd", "qt", "cn"] } },
  lam: { ten: 'Làm video mới', cho: 'Đi từng bước của quy trình studio: ý tưởng, kịch bản, cảnh, ảnh, giọng, clip, xuất (phim của studio)', o: { qt: [0, 0, 8, 16], xem: [8, 0, 8, 16], kb: [16, 0, 8, 8], tt: [16, 8, 8, 8] }, tab: { qt: ["pc", "tv"], kb: ["mu", "lp", "mb"], tt: ["nk", "hd", "cn"] } },
  previs: { ten: 'Previs 3 khung', cho: 'Dựng cảnh 3D như phim thật: mặt bằng 3D, khung máy (Pass hoặc Ảnh), phân cảnh — xong xuất pass cho model video', o: { mb: [0, 0, 12, 16], xem: [12, 0, 6, 16], pc: [18, 0, 6, 9], tt: [18, 9, 6, 7] }, tab: { mb: ["lp"], pc: ["kb", "tv"], tt: ["mu", "nk", "hd", "qt", "cn"] } },
  soi: { ten: 'Soi từng bước sinh', cho: 'Gỡ lỗi mọi loại video: phân cảnh và nhật ký lượt sinh (phim của studio)', o: { pc: [0, 0, 6, 16], xem: [6, 0, 8, 16], nk: [14, 0, 10, 8], tt: [14, 8, 10, 8] }, tab: { pc: ["kb", "tv"], nk: ["hd", "qt", "cn"], tt: ["mu", "lp", "mb"] } },
};
// Timeline là một widget như mọi widget khác (góp ý #1752): bố cục đặt sẵn / bố cục cũ chưa có nó → dồn các ô lên 11 hàng trên, Timeline nằm dải 5 hàng dưới cùng, kéo đi đâu cũng được
function tlDuoi(vi) { if (vi.tl) return vi; for (const v of Object.values(vi)) { const y1 = Math.round(v.y * 11 / 16), y2 = Math.round((v.y + v.h) * 11 / 16); v.y = y1; v.h = Math.max(1, y2 - y1); } vi.tl = { x: 0, y: 11, w: 24, h: 5 }; return vi; }
const viMau = (k) => tlDuoi(Object.fromEntries(Object.entries(BO_CUC[k].o).map(([w, [x, y, rong, cao]]) => [w, { x, y, w: rong, h: cao }])));
// tab: widget xếp chồng thành tab trong ô của widget chủ (góp ý #1747) — mỗi bố cục bày đủ mọi widget, cái chính hiện ô riêng, cái phụ nằm tab cạnh ô hợp việc
const BC_MAU = Object.fromEntries(Object.entries(BO_CUC).map(([k, b]) => [k, Object.keys(b.o).sort((a, c) => b.o[a][0] - b.o[c][0] || b.o[a][1] - b.o[c][1]).flatMap((w) => [w, ...(b.tab?.[w] || [])]).concat('tl')]));
const nhomMau = (k) => Object.entries(BO_CUC[k].tab || {}).map(([c, x]) => ({ ds: [c, ...x], mo: c }));
function apBoCuc(k, L) { E.bc[L] = [...BC_MAU[k]]; (E.luoi.nhom ||= {})[L] = nhomMau(k); if (k === L) { delete E.luoi.vi[L]; delete E.luoi.ten[L]; } else { E.luoi.vi[L] = viMau(k); E.luoi.ten[L] = k; } }

let D = duAnMau();
// SO: sổ điểm mọi shot của tập (soShotS2). var (không let): Phân cảnh đọc nó ngay lúc khởi động, trước dòng khai báo — let ở đó làm cả trang dừng (TDZ), không mở được phim thật
var SO = null;
const E = { anKhung: ['mo'], mb3: true, man: 'dung', ban: 'pro', da: 'cn', nguon: 'anh', hop: true, tat: false, ttTab: 'may', bc: JSON.parse(JSON.stringify(BC_MAU)), menu: null,
  t: 0, chon: null, pxs: 22, tab: 'Mẫu', chay: false, lui: [], toi: [], xuat: null, moDoi: false, moNv: false, moThem: false, dangGo: false, o: 'tv', vua: false, canhDang: null, solo: null, tap: null, tim: '', kq: undefined, kqLoi: '', nkBuoc: 'anh', nk: null, nkMo: null, nkCt: {}, qt: null, qtMo: '', gia: null, cho: '', dangBuoc: {}, loiBuoc: null, kb: { brief: '', giay: 45 }, goiY: null, viecNx: 0, viecTs: 0, tuSua: null, xuatThat: null, tao: null, bcUrl: '', chuKy: '', nguoi: null, nhuMoi: false, doi: null, coSo: undefined, cs: { cauHoi: '', nguoi: [{}] }, dangLuu: false, luoi: { pb: 2, n: 48, day: 1, hien: false, vi: {}, ten: {} }, tlCao: 0 };
try { const l = JSON.parse(localStorage.getItem('studio2') || 'null'); if (l) { if (Array.isArray(l.anHang)) E.anHang = l.anHang.map(String); if (Array.isArray(l.anKhung)) E.anKhung = l.anKhung.map(String); if (!l.moTat) E.anKhung = [...new Set([...(E.anKhung || []), 'mo'])]; if (typeof l.mbBen2 === 'boolean') E.mbBen = l.mbBen2; if (typeof l.mb3 === 'boolean') E.mb3 = l.mb3; if (l.ban === 'gon' || l.ban === 'pro') E.ban = l.ban; E.banChon = !!l.banChon; if (DU_AN[l.da] || /^\d+$/.test(l.da || '')) { E.da = l.da; E.tap = +l.tap || null; } for (const k in BC_MAU) if (Array.isArray(l.bc?.[k]) && l.bc[k].includes('xem') && l.bc[k].every((w) => WG[w])) E.bc[k] = l.bc[k]; if (!l.muDa) for (const k in E.bc) if (!E.bc[k].includes('mu')) E.bc[k].push('mu'); if ([6, 12, 24, 48].includes(l.luoi?.n) && l.luoi.day) E.luoi.n = l.luoi.n; E.luoi.hien = !!l.luoi?.hien; if (l.luoi?.pb === 2 && l.luoi.vi && typeof l.luoi.vi === 'object') for (const k in BC_MAU) { if (BO_CUC[l.luoi.ten?.[k]]) E.luoi.ten[k] = l.luoi.ten[k];   // pb: bản 1 tự ghi bố cục một hàng vào sổ, che mất bố cục đặt sẵn → bỏ
     if (l.luoi.vi[k]) E.luoi.vi[k] = l.luoi.vi[k];
     const nh = (Array.isArray(l.luoi.nhom?.[k]) ? l.luoi.nhom[k] : []).filter((x) => Array.isArray(x?.ds) && x.ds.length > 1 && x.ds.every((w) => WG[w])); if (nh.length) (E.luoi.nhom ||= {})[k] = nh.map((x) => ({ ds: [...new Set(x.ds)], mo: x.mo })); }   // nhóm tab trong ô
   if (!l.tlWg) for (const k in E.bc) if (!E.bc[k].includes('tl')) { E.bc[k].push('tl'); if (E.luoi.vi[k]) tlDuoi(E.luoi.vi[k]); }   // sổ cũ: Timeline vào lưới ở dải dưới (#1752)
   if (l.tlCao >= 110) E.tlCao = +l.tlCao; E.nhuMoi = !!l.nhuMoi; E.qtXem = !!l.qtXem; } } catch {}
for (const k in BC_MAU) if (!E.luoi.nhom?.[k] && BC_MAU[k].length === E.bc[k].length && BC_MAU[k].every((w) => E.bc[k].includes(w))) (E.luoi.nhom ||= {})[k] = nhomMau(k);   // bố cục mặc định chưa tự xếp: bày sẵn các tab (#1747)
try { const q = new URLSearchParams(location.search); if (q.get('ban') === 'gon' || q.get('ban') === 'pro') E.ban = q.get('ban'); if (DU_AN[q.get('phim')] || /^\d+$/.test(q.get('phim') || '')) { E.da = q.get('phim'); E.tap = +q.get('tap') || null; } } catch {}
const VT_K = () => (E.da && E.tap ? `s2-vt-${E.da}-${E.tap}` : '');   // vị trí đang đứng theo từng phim + tập: cảnh chọn, tab, khung, kim — F5 về đúng chỗ (#1743)
function apVt() { const k = VT_K(); if (!k) return; let v = null; try { v = JSON.parse(localStorage.getItem(k) || 'null'); } catch {} const q = +new URLSearchParams(location.search).get('canh'); const cq = q > 0 && D.canh[q - 1] ? { id: D.canh[q - 1].id, loai: 'canh' } : null; const c = cq || (v?.c && (v.c.id === 'nhac' || canh(v.c.id)) ? v.c : null); if (v) { if (typeof v.tab === 'string') E.tab = v.tab; if (typeof v.tt === 'string') E.ttTab = v.tt; if (typeof v.o === 'string') E.o = v.o; if (v.ng && nguonCo().includes(v.ng)) E.nguon = v.ng; if (v.t >= 0) E.t = Math.min(v.t, Math.max(0, tong() - 0.01)); if (v.luc === 'dau' || v.luc === 'ket') E.mbLuc = v.luc; if (v.pxs >= 6 && v.pxs <= 70) E.pxs = v.pxs; if (v.cuon > 0) setTimeout(() => { const cu = document.getElementById('tlCuon'); if (cu) cu.scrollLeft = v.cuon; }, 60); } if (c) { E.chon = c; if (c.id !== 'nhac') { const i = vt(c.id), s = batDau(i); if (E.t < s || E.t >= s + D.canh[i].tg) E.t = s + 0.001; } } }
const luu = () => { try { localStorage.setItem('studio2', JSON.stringify({ ban: E.ban, banChon: E.banChon, da: E.da, tap: E.tap, bc: E.bc, luoi: E.luoi, tlCao: E.tlCao, nhuMoi: E.nhuMoi, qtXem: E.qtXem, anHang: E.anHang || [], anKhung: E.anKhung || [], moTat: 1, mb3: E.mb3, ...(typeof E.mbBen === 'boolean' ? { mbBen2: E.mbBen } : {}), muDa: 1, tlWg: 1 })); } catch {} try { const k = VT_K(); if (k && !E.dangMo && !D.cho) localStorage.setItem(k, JSON.stringify({ c: E.chon, tab: E.tab, tt: E.ttTab, o: E.o, ng: E.nguon, t: E.t, luc: E.mbLuc || 'dau', pxs: E.pxs, cuon: document.getElementById('tlCuon')?.scrollLeft || 0 })); } catch {} const iC = E.chon && E.chon.id !== 'nhac' && !E.dangMo ? vt(E.chon.id) : -1; try { history.replaceState(null, '', `?${E.da ? `phim=${E.da}` : 'trang=moi'}${E.tap ? `&tap=${E.tap}` : ''}${iC >= 0 ? `&canh=${iC + 1}` : ''}&ban=${E.ban}${pro() && D.that && co('nk') ? `&nk=${E.nkBuoc}` : ''}${E.luoi.ten[D.loai] && E.luoi.vi[D.loai] ? `&bc=${E.luoi.ten[D.loai]}` : ''}`); } catch {} };
const pro = () => E.ban === 'pro', boCuc = () => (D.trongTrang ? ['qt', 'xem'] : pro() ? E.bc[D.loai].filter((w) => ((w !== 'nk' && w !== 'qt' && w !== 'hd') || !!D.that) && (!D.that || ((w !== 'lp' || coLop()) && (w !== 'mb' || !!D.set)))) : D.that ? ['qt', 'xem', 'tt'] : BC_MAU.hinh), co = (w) => boCuc().includes(w),
  // widget boCuc() giấu vì phim này không có dữ liệu cho nó → lý do để menu Bố cục nói ra thay vì bấm không có gì xảy ra (góp ý #1996)
  wgKhongCo = (w) => (!pro() || !D.that || D.trongTrang ? '' : w === 'mb' && !D.set ? 'video này không dựng cảnh 3D nên chưa có mặt bằng. Mặt bằng chỉ có với phim dựng nhân vật đi lại trong bối cảnh 3D.' : w === 'lp' && !coLop() ? 'video này dựng từ ảnh và clip nên không tách lớp.' : '');
const tong = () => D.canh.reduce((a, c) => a + c.tg, 0), canh = (id) => D.canh.find((c) => c.id === id), vt = (id) => D.canh.findIndex((c) => c.id === id);
const batDau = (i) => D.canh.slice(0, i).reduce((a, c) => a + c.tg, 0), lam2 = (x) => Math.round(x * 100) / 100;
const gio = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const docS = (c) => c.loi.trim().split(/\s+/).filter(Boolean).length / (2.6 * TOC[D.toc]);
/** lời dài hơn cảnh: cảnh từ phim thật so với độ dài đã khớp tiếng, cảnh tự viết thì ước theo số từ */
const dai = (c) => (c.khop != null ? c.tg < c.khop - 0.05 : docS(c) > c.tg + 0.3), canDai = (c) => (c.khop != null ? c.khop : Math.ceil(docS(c) * 2) / 2);
/** LIỀN MẠCH cả tập của một shot (studio machTapS2 = loiMachTap đỏ + canhBaoMachTap vàng, cùng luật Lưới studio): bỏ câu đã có ở loi3 (mặt bằng) */
/** SOÁT KHUNG HÌNH của shot (mb-chung.js › soatKhung: người chính trong khung, không ai sát ống kính, không bị bộ set che) — nhớ theo bản mặt bằng */
const KHUNG_NHO = new Map();
function khungOpt(c) { const k = D.b3?.khoi || {}; return { doc: D.tile === '9:16', cao: Object.fromEntries(Object.entries(k).map(([t, x]) => [t, +x?.co?.[2] || 160])), laNguoi: (t) => { const x = k[t]; return !x || x.hinh === 'nguoi'; } }; }
function khungLoi(c) { const raw = rawCua(c); if (!MBC?.soatKhung || !raw?.dat || !D.that) return []; const set = setCua(c), key = `${JSON.stringify(raw)}|${set?.id}|${D.tile}`, cu = KHUNG_NHO.get(c.id);
  if (cu?.key === key) return cu.ds; let ds = []; try { ds = MBC.soatKhung(raw, MBC.vatHien(set?.du_lieu?.vat || [], raw.them), khungOpt(c)); } catch (e) { console.error('[soát khung]', e); } KHUNG_NHO.set(c.id, { key, ds }); ghiSoatKhung(c, ds); return ds; }
/** sổ chấm của shot (xv_canh.soat.khung, cùng chỗ studio.on lưu): kết quả soát khung đổi thì ghi lại */
function ghiSoatKhung(c, ds, sua) { const g = GOC[c.id]; if (!g?.id || chiXem()) return; const loi = ds.map((x) => x.ghi), cu = g.soat?.khung;
  if (!sua?.length && cu && cu.dat === !loi.length && JSON.stringify(cu.loi || []) === JSON.stringify(loi)) return;
  const v = { dat: !loi.length, loi, ...(sua?.length ? { sua } : {}) }; g.soat = { ...(g.soat || {}), khung: { ...v, luc: new Date().toISOString() } }; ghiSv('luuSoatS2', g.id, 'khung', v).catch(() => {}); }
/** SỬA MÁY THEO CHUẨN cho một hay nhiều shot (0₫, không AI): lùi / xoay máy quanh điểm ngắm tới khi hết lỗi khung; lưu như sửa tay (↶ hoàn tác được) */
async function suaMayChuan(ds) { let n = 0; const con = [];
  for (const c of ds) { const raw = rawCua(c); if (!raw?.dat || !khungLoi(c).length) continue; const set = setCua(c), kq = MBC.suaKhung(raw, MBC.vatHien(set?.du_lieu?.vat || [], raw.them), khungOpt(c));
    if (kq.sua.length) { ghiSoatKhung(c, kq.con, kq.sua); await luu3(c, { dat: kq.may.dat, ...(raw.dat_den ? { dat_den: kq.may.dat_den } : {}), ...(kq.may.khoa?.length ? { khoa: kq.may.khoa } : {}) }); n++; }
    if (kq.con.length) con.push(`shot ${D.canh.indexOf(c) + 1}: ${kq.con.map((x) => x.ghi).join(', ')}`); }
  KHUNG_NHO.clear(); anim3d(); veD();
  bao(`${n ? `Đã sửa máy ${n} shot theo chuẩn khung hình (↶ hoàn tác được).` : 'Không shot nào sửa được bằng lùi / xoay máy.'}${con.length ? ` Còn lệch, cần đổi chỗ người hoặc bộ set: ${con.join(' · ')}` : ''}`, !!con.length, 14000); }
const machCua = (c) => { const id = GOC[c.id]?.id, l3 = new Set(c.loi3 || []); return { do: ((id && D.mach?.loi?.[id]) || []).filter((s) => !l3.has(s)), vang: ((id && D.mach?.canhBao?.[id]) || []).filter((s) => !l3.has(s)) }; };
/** cảnh liền trước có mặt bằng (bóng mờ + "Giữ chỗ như shot trước") */
/** TRẠNG THÁI CUỐI SHOT của một người / đồ (chỗ + hướng lúc u = 1) — nối shot sau phải bắt đầu ĐÚNG ở đây (ngành: match on action / continuity), không phải chỗ đầu shot trước */
const cuoiNv = (w) => { if (!MBC?.choTai) return { x: w.den?.[0] ?? w.x, y: w.den?.[1] ?? w.y, z: w.z, h: w.hd ?? w.h }; const t = nvTho(w), p = MBC.choTai(t, 1);
  return { x: Math.round(p[0]), y: Math.round(p[1]), z: w.z, h: Math.round(((MBC.huongTai(t, 1) % 360) + 360) % 360) }; };
const truocMb = (c) => { const k = D.canh.indexOf(c); for (let j = k - 1; j >= 0; j--) if (D.canh[j].m3) return D.canh[j]; return null; };
/** ĐỒ Ở TAY AI (docs/blocking-3d.md: "Động tác quan trọng (trao đồ) phải có cận tay nối hành động"): đồ vật của shot → người cầm (may_3d.vi_tri[].cam);
 *  đồ đổi từ tay người này sang tay người kia so với shot gần nhất trước có đồ đó mà cả hai shot không phải cỡ cận (cu/ecu/insert/mcu) → báo */
const CO_CAN = new Set(['cu', 'ecu', 'insert', 'mcu']);
const doCua = (c) => (GOC[c.id]?.may_3d?.vi_tri || []).filter((v) => v.cam || mauTen(v.ten)?.loai === 'dao_cu').map((v) => ({ ten: v.ten, ai: v.cam || '' }));
function tayCua(c) { const k = D.canh.indexOf(c), ds = doCua(c), loi = [];
  for (const d of ds) { if (!d.ai) continue; let tr = null, trc = null; for (let j = k - 1; j >= 0 && !tr; j--) { const x = doCua(D.canh[j]).find((y) => y.ten === d.ten); if (x) { tr = x; trc = D.canh[j]; } }
    if (!tr?.ai || tr.ai === d.ai) continue; const can = (x) => CO_CAN.has(D.mach?.co?.[GOC[x.id]?.id] || '');
    if (!can(c) && !can(trc)) loi.push(`${d.ten} đổi tay ${tr.ai} → ${d.ai} so với cảnh ${D.canh.indexOf(trc) + 1} mà không có shot cận tay nối động tác trao`); }
  return { ds, loi }; }
const soLoi = (c) => { const mc = machCua(c); return (dai(c) ? 1 : 0) + (c.loi3?.length || 0) + (c.soi?.length || 0) + (c.kiem?.filter((k) => !k.ok).length || 0) + mc.do.length + mc.vang.length + (D.that ? tayCua(c).loi.length : 0); };
/** nạp kiểm liền mạch cả tập từ studio (0đ); lỗi thì báo to, giữ trang chạy */
async function napMach() { const t = D.that; if (!t?.tap) return;
  const b2 = nap2d(t.tap);
  try { const kq = await goi('machTapS2', t.tap); if (D.that?.tap === t.tap) D.mach = kq; }
  catch (e) { if (D.that?.tap === t.tap) { D.mach = null; bao(`Không đọc được kiểm liền mạch của tập: ${e.message}`, false, 9000); } }
  await b2; }
/** BẢN 2D + ANIMATIC 0đ (anh 30/11/2026): shot chưa có keyframe vẫn có hình — hai khung vẽ máy ĐẦU / CUỐI shot (người, tên, bối cảnh, hành động, lời)
 *  từ studio (bang2dTapS2, không gọi AI). Nằm NGOÀI D (sổ hoàn tác chép cả D). Lưới + trình phát dùng qua hinh(c, p): nửa đầu shot = khung đầu, nửa sau = khung cuối. */
let B2D = {}, B2D_TAP = null, B2P = {};   // SO: sổ điểm mọi shot của tập (soShotS2 — cùng thư viện chấm của studio.on)
function napSo(tap) { if (!tap) return; goi('soShotS2', tap).then((r) => { if (D.that?.tap !== tap) return; SO = { ...r, tapId: tap };   /* r.tap = điểm Murch trung bình cả tập — mã tập giữ ở tapId */ veD(); }).catch((e) => bao(`Không đọc được sổ điểm các shot: ${e.message}`, false, 9000)); }   // B2P: khung PASS điều khiển (độ sâu + màu nhân vật) — chỉ chụp khi đang xem nguồn Pass
/** SỬA SHOT BẰNG AI rồi CHẤM LẠI ĐỘC LẬP: (1) máy quay lệch khung → sửa theo chuẩn (0₫); (2) còn lỗi → Lệnh AI (lenhAiS2) sửa shot;
 *  (3) chấm lại bằng soShotS2 (thư viện chấm của studio.on) + soát khung — bên chấm không phải AI vừa sửa; lưu kết quả trước → sau lên thẻ Soát */
async function suaAiShot(c) { const tap = D.that?.tap, g = GOC[c.id]; if (!tap || !g?.id) return; const ds = E.soatLoi?.[c.id] || []; if (!ds.length) return;
  const truoc = SO?.tapId === tap ? SO.shot?.[g.id]?.murch?.tong ?? null : null, kq = ((E.soatAi ||= {})[c.id] = { dang: true, truoc, n0: ds.length });
  const ve = (b) => { kq.buoc = b; veD(); };
  try {
    if (khungLoi(c).length) { ve('sửa máy theo chuẩn khung hình'); await suaMayChuan([c]); }
    const con = ds.filter((x) => !/^Khung hình/.test(x));
    if (con.length) { ve('Lệnh AI sửa shot'); if (!AI.mo) document.getElementById('aiMoNut')?.click();
      const n0 = aiLs().length; await aiGui(`Sửa shot ${D.canh.indexOf(c) + 1} (${c.nhan}) cho hết các lỗi soát sau: ${con.join('; ')}. Chỉ sửa đúng chỗ gây lỗi, giữ ý cảnh và lời thoại.`);
      // Lệnh AI tự nuốt lỗi vào khung chat: lỗi thì dừng và báo to ở thẻ Soát, không ghi như một lần sửa xong
      const moi = aiLs().slice(n0), hong = moi.find((m) => m.loi); if (hong) throw new Error(hong.chu);
      if (!moi.some((m) => m.ai === 'may')) throw new Error('Lệnh AI không nhận câu lệnh (đang bận một lệnh khác?)'); }
    ve('chấm lại độc lập'); KHUNG_NHO.clear();
    const r = await goi('soShotS2', tap); if (D.that?.tap === tap) SO = { ...r, tapId: tap };
    kq.sau = r.shot?.[g.id]?.murch?.tong ?? null; if (E.chon) E.ttTab = 'soat'; veD();
    const c2 = D.canh.find((x) => GOC[x.id]?.id === g.id); kq.n1 = c2 ? (E.soatLoi?.[c2.id] || []).length : null;
    kq.ghi = kq.n1 ? `còn: ${(E.soatLoi[c2.id] || []).slice(0, 3).join('; ')}` : 'hết lỗi';
  } catch (e) { kq.ghi = `hỏng, chưa sửa được: ${e.message}`; kq.sau = null; kq.n1 = null; bao(`Sửa bằng AI không xong: ${e.message}`, true, 15000); }
  kq.dang = false; delete kq.buoc; kq.luc = new Date().toLocaleTimeString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit' });
  if (E.chon) E.ttTab = 'soat'; veD();
  bao(`Shot ${D.canh.indexOf(c) + 1}: ${kq.truoc != null && kq.sau != null ? `Murch ${kq.truoc} → ${kq.sau}, ` : ''}lỗi ${kq.n0} → ${kq.n1 ?? '?'} (chấm lại độc lập).`, !!kq.n1, 12000); }
async function nap2d(tap) { if (D.that?.tap !== tap) return; napSo(tap); if (B2D_TAP !== tap) { B2D = {}; B2P = {}; } B2D_TAP = tap; taiB3(); anim3d(); tuTaoMb(tap); }
/** CHUẨN HOÁ (anh 01/12/2026 "2 dạng này đang lẫn lộn"): mọi khung nháp đều chụp từ mặt bằng 3D — shot nào chưa có mặt bằng thì máy tự đặt khi mở tập (0₫), rồi dựng các bối cảnh còn trống */
const daTuTao = new Set();
function tuTaoMb(tap) { if (daTuTao.has(tap) || chiXem() || !D.canh.some((c) => !c.m3 && GOC[c.id])) return; daTuTao.add(tap);
  ghiSv('taoMbS2', tap, null).then(async (r) => { if (D.that?.tap !== tap || !+r?.so) return; bao(`Máy đã đặt mặt bằng cho ${+r.so} cảnh chưa có — khung nháp của mọi cảnh giờ chụp từ cùng một cảnh 3D.`, false, 6000);
    await taiLai(true); let n = 0; const cho = () => (D.b3 ? dungBcTrong() : ++n < 40 && setTimeout(cho, 400)); cho(); }, (e) => bao(`Máy không đặt được mặt bằng: ${e.message}`, false, 9000)); }
const la2dTap = () => !!D.that && B2D_TAP === D.that.tap;
const la2d = (c) => (!c.anh || c.anh === TRONG) && B2D_TAP === D.that?.tap && !!B2D[c.id]?.dau;
/** khung nháp tại mốc p của shot: shot có chuyển động có nhiều khung (người đi, máy chạy) — trình phát chạy qua từng khung */
const khungTai = (b, p) => (b.khung?.length > 1 ? b.khung[Math.min(b.khung.length - 1, Math.floor(p * b.khung.length))] : p > 0.5 ? b.ket : b.dau);
const hinh = (c, p = 0) => (la2d(c) ? khungTai(B2D[c.id], p) : c.anh);
function canhTai(t) { let s = 0; for (let i = 0; i < D.canh.length; i++) { const c = D.canh[i]; if (t < s + c.tg || i === D.canh.length - 1) return { c, i, s }; s += c.tg; } }
const canhChon = () => (E.chon && E.chon.id !== 'nhac' ? canh(E.chon.id) : null);
const anhNv = (n) => n.anh || NV(n.id), nguoiNoi = () => [...new Set(D.canh.flatMap((c) => c.thoai.map((t) => t.ai)))];
const coLop = () => D.canh.some((c) => c.lop), coClip = () => !!D.vid || D.canh.some((c) => c.vid), nguonCo = () => [coLop() ? 'lop' : null, D.vid3 || D.canh.some((c) => c.k3 || c.vid3) ? '3d' : null, 'anh', coClip() ? 'clip' : null, la2dTap() && D.canh.some((c) => c.m3) ? 'pass' : null].filter(Boolean);
/** khung PASS của shot ở tỉ lệ p (0..1); chưa chụp thì ảnh thường */
const passTai = (c, p) => (B2P[c.id] ? khungTai(B2P[c.id], p) : hinh(c, p));
const TEN_NG = { lop: 'Lớp', '3d': '3D', anh: 'Ảnh', clip: 'Clip', pass: 'Pass' }, nguonDau = () => (!pro() ? 'anh' : coLop() ? 'lop' : coClip() ? 'clip' : 'anh');
const khoHinh = () => [...new Set([...D.canh.map((c) => c.anh), ...KHO_HINH])].slice(0, 30);

const ghi = () => { E.lui.push(JSON.stringify(D)); if (E.lui.length > 80) E.lui.shift(); E.toi = []; };
function hoan(tu, sang) { if (!tu.length) return; sang.push(JSON.stringify(D)); D = JSON.parse(tu.pop()); if (E.chon && E.chon.id !== 'nhac' && !canh(E.chon.id)) E.chon = null; E.t = Math.min(E.t, tong()); veD(); }
let hBao = 0;
/** hộp xác nhận của studio (thay confirm() mặc định của trình duyệt): trả Promise true khi bấm nút đồng ý; Esc / bấm nền / Huỷ = false */
function hoiXn(chu, dong = "Bỏ khỏi cảnh") { return new Promise((xong) => { const d = document.createElement("dialog"); d.className = "d-xn"; d.innerHTML = `<p>${esc(chu)}</p><div><button type="button" class="bt" data-xn="0">Huỷ</button><button type="button" class="bt xn-ok" data-xn="1">${esc(dong)}</button></div>`;
  const tat = (v) => { d.close(); d.remove(); xong(v); }; d.addEventListener("click", (e) => { e.stopPropagation(); const b = e.target.closest("[data-xn]"); if (b) tat(b.dataset.xn === "1"); else if (e.target === d) tat(false); }); d.addEventListener("cancel", (e) => { e.preventDefault(); tat(false); }); document.body.append(d); d.showModal(); d.querySelector(".xn-ok").focus(); }); }
/** bỏ người / đồ khỏi cảnh: hỏi trước (góp ý #2034) */
async function boNv(c, g, ten) { if (!c) return; ten ||= mauNv(g)?.ten || D.nvs.find((n) => n.id === g)?.ten || "mục này"; if (await hoiXn(`Bỏ ${ten} khỏi cảnh ${D.canh.indexOf(c) + 1}? Bấm Hoàn tác (↶) nếu đổi ý.`)) return nvShot(c, g, false); }
function bao(chu, hoanTac, lau) { const b = $('#dBao'); b.innerHTML = `<span>${esc(chu)}</span>${hoanTac ? '<button type="button" data-d="lui">Hoàn tác</button>' : ''}`; b.hidden = false; clearTimeout(hBao); hBao = setTimeout(() => { b.hidden = true; }, lau || 4500); }
function moDuAn(k) { D = DU_AN[k].tao(); GOC = {}; E.nk = null; E.nkCt = {}; E.qt = null; E.gia = null; E.cho = ''; E.dangBuoc = {}; E.loiBuoc = null; E.xuatThat = null; dungTheo(); E.da = k; E.tap = null; E.lui = []; E.toi = []; E.chon = null; E.t = 0; E.canhDang = null; E.nguon = nguonDau(); E.solo = null; E.tab = 'Mẫu'; luu(); }

/** "Nhân bản để sửa" trên phim được chia sẻ chỉ xem: studio chép nguyên phim thành phim của người bấm (0 credit), rồi mở bản đó để sửa. */
async function nhanBanThat(nut) {
  if (!D.that) return; if (nut) { nut.disabled = true; nut.textContent = 'Đang nhân bản…'; }
  try { const r = await ghiSv('nhanBanPhimS2', +D.that.phim, +D.that.tap); E.kq = undefined;
    bao(`Đã nhân bản thành video #${r.phim} của bạn — sửa thoải mái, video gốc không đổi.`); await moPhimThat(r.phim, r.tap); }
  catch (e) { if (nut) { nut.disabled = false; nut.textContent = 'Nhân bản để sửa'; } bao(`Nhân bản không được: ${e.message || e}`); }
}

/** mở một phim THẬT của studio: đọc phim + cảnh của tập, ghép về dự án. Lỗi thì báo ngay trên thanh báo và giữ phim đang mở (lúc khởi động: về phim mẫu). */
let soMo = 0;
async function moPhimThat(pid, tid, khoiDong) {
  const so = ++soMo; E.dangMo = true; if (khoiDong) D = duAnCho(); else { dungChay(); E.menu = null; veD(); }   // lúc khởi động: man('dung') ở cuối tệp vẽ khung chờ
  try {
    const [pd, ds0] = await Promise.all([goi('docPhim', +pid), tid ? goi('dsCanhS2', +tid) : null]); if (so !== soMo) return;
    if (!pd) throw new Error('studio không trả phim này (phim không còn, hoặc tài khoản chưa có quyền quản trị studio)');
    const tap = pd.tap.find((t) => t.id === +tid) || pd.tap.find((t) => t.so_canh > 0) || pd.tap[0]; if (!tap) throw new Error('phim này chưa có tập nào (mở trong studio để thêm tập)');
    const ds = ds0 && tap.id === +tid ? ds0 : await goi('dsCanhS2', tap.id); if (so !== soMo) return;
    D = tuStudio(pd, tap, ds); E.nk = null; E.nkCt = {}; E.nkMo = null; datPhimThat(ds, tap); if (D.that.trong && !BO_CUC[E.bcUrl] && !E.bc[D.loai].includes('qt')) E.bcUrl = 'lam';   // phim chưa có cảnh: luôn mở bố cục Làm video mới (có widget Quy trình)
    if (BO_CUC[E.bcUrl]) apBoCuc(E.bcUrl, D.loai); E.bcUrl = ''; E.da = String(pd.phim.id); E.tap = tap.id; E.lui = []; E.toi = []; E.chon = null; E.t = 0; E.canhDang = null; E.nguon = nguonDau(); E.solo = null; E.tab = 'Mẫu'; E.vua = false; E.dangMo = false; apVt(); luu(); man('dung'); napMach().then(() => { veD(); noiTuSua(); });
  } catch (e) { if (so !== soMo) return; E.dangMo = false; if (khoiDong || D.cho) { if (nguoiMoi()) { D = duAnTrong(); E.da = null; E.tap = null; } else moDuAn('cn'); } veD(); bao(`Không mở được phim #${pid}: ${e.message}`, false, 15000); }
}
/** danh sách phim của studio trong menu chọn phim: gõ là tìm (studio lọc theo tên), chưa gõ = phim sửa gần đây */
let hTim = 0, soTim = 0;
async function timPhim() {
  const so = ++soTim; E.kq = null; E.kqLoi = ''; veKq();
  // studio lọc theo quyền: quản trị thấy phim của studio (chưa gõ: bỏ creative quảng cáo hàng loạt), người trong đội chỉ thấy phim của mình
  try { const r = await goi('dsPhimS2', E.tim.trim(), nguoiMoi()); if (so !== soTim) return; E.kq = r.ds; E.kqTong = r.tong; }
  catch (e) { if (so !== soTim) return; E.kq = []; E.kqLoi = e.message; }
  veKq();
}
function veKqTim() {
  if (E.kqLoi) return `<div class="bao">Không đọc được danh sách phim: ${esc(E.kqLoi)}</div>`;
  if (!E.kq) return '<span class="nho">Đang tìm…</span>';
  if (!E.kq.length) return `<span class="nho">${E.tim.trim() ? 'Không có phim nào khớp tên này.' : !nguoiMoi() ? 'Studio chưa có phim nào.' : 'Bạn chưa có video nào. Bấm ＋ trên thanh trên để tạo video đầu tiên.'}</span>`;
  return E.kq.map((p) => { const tap = (p.tap_tom || []).filter((t) => t.so_canh > 0), dang = E.da === String(p.id);
    return `<button type="button" class="mn-da" data-d="phimThat" data-g="${p.id}" aria-pressed="${dang}" ${(p.tap_tom || []).length ? '' : 'disabled'}><img src="${nho(p.anh, 160)}" alt="" loading="lazy"><span><b>${esc(p.ten)}</b><small>#${p.id}${p.chu && !p.cua_toi ? ` · của ${esc(p.chu)}` : ''}${p.chi_xem ? ' · chia sẻ để xem' : ''} · ${tap.length ? `${tap.length > 1 ? `${tap.length} tập · ` : ''}${tap.reduce((x, t) => x + t.so_canh, 0)} cảnh` : (p.tap_tom || []).length ? 'chưa có cảnh · mở để làm tiếp' : 'chưa có tập'}</small></span></button>`
      + (tap.length > 1 ? `<div class="day-bt mn-tap">${tap.slice(0, 60).map((t) => `<button type="button" class="bt" data-d="phimThat" data-g="${p.id}" data-k="${t.id}" aria-pressed="${dang && E.tap === t.id}" title="${esc(t.ten || '')} · ${t.so_canh} cảnh">Tập ${t.so}</button>`).join('')}</div>` : ''); }).join('')
    + (E.kqTong > E.kq.length ? `<span class="nho">Còn ${E.kqTong - E.kq.length} phim nữa, gõ tên để lọc.</span>` : '');
}
function datMenu() { const m = $('#dMenu'); if (!E.menu || m.hidden) return; const r = E.menu.r, w = m.offsetWidth, cao = m.offsetHeight;
  m.style.left = `${Math.max(8, Math.min(r.left, window.innerWidth - w - 8))}px`; m.style.top = `${r.bottom + 6 + cao > window.innerHeight && r.top - cao - 6 > 0 ? r.top - cao - 6 : r.bottom + 6}px`; }
const veKq = () => { const el = $('#mnKq'); if (el) { el.innerHTML = veKqTim(); datMenu(); } };

// ── widget trên LƯỚI 2 CHIỀU (bản Pro, màn ngang) — thư viện gridstack 14.1.0 (MIT, lib/gridstack-14.1.0): nắm ĐẦU widget kéo tới ô bất kỳ,
//    kéo MÉP / GÓC để co giãn ngang + dọc, widget khác tự nhường chỗ; lưới vừa đúng một màn (không cuộn). Độ mịn lưới chọn ở menu Bố cục (6 × 4 · 12 × 8 · 24 × 16).
//    Vị trí nhớ theo từng loại hình ở E.luoi.vi[loại][widget] = { x, y, w, h } tính theo lưới MỊN NHẤT 24 × 16 (đổi độ mịn không mất bố cục).
//    Bản Gọn + màn hẹp không dùng lưới: lớp bọc .w-o thành display: contents, bố cục cũ chạy như trước. E.bc[loại] vẫn là danh sách widget đang bật.
const HANG = { 6: 4, 12: 8, 24: 16, 48: 32 }, NANG = { tv: 5, kb: 5, pc: 5, xem: 9, mb: 5, lp: 4, nk: 5, hd: 5, cn: 5, qt: 6, tt: 5, mu: 5, tl: 6 };
let GS = null, gsDang = false, gsDau = '';
for (const w in WG) { const s = $(`#w-${w}`), o = document.createElement('div'), c = document.createElement('div'); o.className = 'grid-stack-item w-o'; o.id = `o-${w}`; c.className = 'grid-stack-item-content'; s.before(o); c.append(s); o.append(c); }
// TAB TRONG Ô (anh 20/11/2026: "các widget cho phép xếp chồng lên nhau và trở thành tab giống mos2.on.tc/home") — học cách làm của trang chủ mos2 (apps/web/src/lib/home/luoi.ts: gop / boTab / moTab).
//   Sổ: E.luoi.nhom[loại] = [{ ds: [widget…], mo: tab đang mở }]. Trên lưới cả nhóm là MỘT ô đứng tên widget CHỦ (cái đầu trong nhóm còn bật; vị trí của ô ghi dưới tên nó);
//   khung các widget còn lại được chuyển vào ô của chủ, chỉ tab đang mở hiện ra. Gộp: nắm đầu một widget kéo đi → trên đầu mỗi widget khác hiện dải "Thả vào đây"
//   (đặt ở chỗ đầu widget đứng LÚC BẮT ĐẦU kéo, vì gridstack đẩy ô khác chạy khi kéo ngang qua) → thả trong dải là gộp. Tách: nút "Tách" trên đầu ô.
function nhomTab(ds) { const ra = {}; for (const g of E.luoi.nhom?.[D.loai] || []) { const con = g.ds.filter((w) => ds.includes(w)); if (con.length > 1) ra[con[0]] = { ds: con, mo: con.includes(g.mo) ? g.mo : con[0], goc: g.ds }; } return ra; }
let keoTab = null; const chuot = { x: 0, y: 0 }; document.addEventListener('mousemove', (e) => { chuot.x = e.clientX; chuot.y = e.clientY; if (keoTab) soiDichTab(e); }, true);   // gridstack chỉ báo 'drag' khi ô nhảy sang ô lưới khác, nên dải dưới con trỏ sáng theo chuột
const dichDuoi = (e) => { const p = typeof e?.clientX === 'number' && (e.clientX || e.clientY) ? { x: e.clientX, y: e.clientY } : chuot; return keoTab?.dich.find((o) => { const r = o.getBoundingClientRect(); return p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom; }); };
function ketKeoTab() { for (const o of keoTab?.dich || []) o.remove(); keoTab = null; }
function batDauKeoTab(el) { ketKeoTab(); const w = el?.gridstackNode?.id; if (!w || !GS) return; const kc = 24 / E.luoi.n, kr = 16 / HANG[E.luoi.n], truoc = {}, nh = nhomTab(boCuc()), dich = [];
  for (const nd of GS.engine.nodes) truoc[nd.id] = { x: nd.x * kc, y: nd.y * kr, w: nd.w * kc, h: nd.h * kr };
  for (const nd of GS.engine.nodes) { if (nd.id === w) continue; const r = $(`#o-${nd.id} .wg:not(.tab-an) > .w-dau`)?.getBoundingClientRect(); if (!r || !r.width) continue;
    const o = document.createElement('div'); o.className = 'tab-dich'; o.dataset.chu = nd.id; o.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
    o.textContent = `＋ Thả vào đây: thành tab cùng ${(nh[nd.id]?.ds || [nd.id]).map((m) => WG[m][0]).join(', ')}`; document.body.append(o); dich.push(o); }
  keoTab = { w, truoc, dich }; }
function soiDichTab(e) { if (!keoTab) return; const d = dichDuoi(e); for (const o of keoTab.dich) o.classList.toggle('trung', o === d); }
/** thả ô `tu` vào ô `vao` (tên widget chủ của hai ô): `tu` và các tab của nó thành tab trong ô `vao`, tab vừa thả là tab đang mở; chỗ cũ của `tu` nhường cho widget kề bên. `vi` = vị trí các ô trước khi kéo. */
function gopTab(tu, vao, vi) { const L = D.loai, nh = (E.luoi.nhom ||= {})[L] ||= [], cua = (w) => nh.find((g) => g.ds.includes(w)), a = cua(tu), b = cua(vao), them = a ? a.ds : [tu], mo = a ? a.mo : tu; if (tu === vao || (a && a === b)) return;
  if (a) nh.splice(nh.indexOf(a), 1); if (b) { b.ds.push(...them.filter((x) => !b.ds.includes(x))); b.mo = mo; } else nh.push({ ds: [vao, ...them], mo });
  if (vi[tu]) boO(vi, tu); E.luoi.vi[L] = vi; delete E.luoi.ten[L]; gsDau = ''; luu(); veD(); bao('Đã xếp thành tab trong một ô. Bấm tên tab để đổi, nút "Tách" để đưa tab đang mở ra ô riêng.'); }
/** đưa widget `w` ra khỏi ô nhiều tab: các tab còn lại giữ nguyên ô, `w` nhận một ô mới (cắt từ widget rộng nhất) */
function tachTab(w) { const L = D.loai, nh = E.luoi.nhom?.[L] || [], gr = nh.find((x) => x.ds.includes(w)); if (!gr) return; if (luoiBat() && GS) ghiLuoi();
  const ds = boCuc(), chuCu = gr.ds.find((x) => ds.includes(x)); gr.ds.splice(gr.ds.indexOf(w), 1); const chuMoi = gr.ds.find((x) => ds.includes(x)); if (gr.mo === w) gr.mo = chuMoi || gr.ds[0];
  const vi = E.luoi.vi[L]; if (vi && chuCu === w && chuMoi && vi[w]) { vi[chuMoi] = vi[w]; delete vi[w]; }
  if (gr.ds.length < 2) nh.splice(nh.indexOf(gr), 1); delete E.luoi.ten[L]; gsDau = ''; luu(); veD(); bao(`Đã tách ${WG[w][0]} ra ô riêng.`); }
/** bố cục đặt sẵn đang dùng (để tô đậm trong menu): chưa sắp tay = của loại hình; đã sắp = bố cục nào trùng khít thì là nó */
const dangBc = () => (E.luoi.vi[D.loai] ? E.luoi.ten[D.loai] || '' : D.loai);
const luoiBat = () => pro() && window.innerWidth > 900 && E.man === 'dung' && typeof GridStack !== 'undefined', caoO = () => Math.max(10, $('#dGiua').clientHeight / HANG[E.luoi.n]);
/** bố cục mặc định: một hàng cao hết khu, bề rộng chia theo NANG (Khung xem rộng nhất); nhiều widget hơn số cột thì xếp hai hàng */
function luoiMau(ds, n, r) {
  const hang = ds.length > n ? [ds.slice(0, Math.ceil(ds.length / 2)), ds.slice(Math.ceil(ds.length / 2))] : [ds], vi = {};
  hang.forEach((hg, k) => { const tong = hg.reduce((a, w) => a + NANG[w], 0), rong = hg.map((w) => Math.max(1, Math.floor(NANG[w] / tong * n))); let du = n - rong.reduce((a, x) => a + x, 0);
    for (const w of ['xem', ...hg]) { if (du <= 0) break; const i = hg.indexOf(w); if (i >= 0) { rong[i]++; du--; } }
    let x = 0; const h = Math.floor(r / hang.length), y = k * h; hg.forEach((w, i) => { vi[w] = { x, y, w: rong[i], h: k === hang.length - 1 ? r - y : h }; x += rong[i]; }); });
  return vi;
}
/** bật thêm một widget: lấy phần bên phải của widget đang rộng nhất (thường là Khung xem); không ai đủ rộng → để gridstack tự tìm chỗ */
function chenO(vi, n) { const ung = Object.entries(vi).filter(([, v]) => v.w >= 2).sort((a, b) => b[1].w * b[1].h - a[1].w * a[1].h || (b[0] === 'xem') - (a[0] === 'xem'))[0]; if (!ung) return null;
  const c = ung[1], nw = Math.max(1, Math.min(Math.round(n / 4), Math.floor(c.w / 2))); c.w -= nw; return { x: c.x + c.w, y: c.y, w: nw, h: c.h }; }
/** tắt một widget: chỗ trống nhường cho widget liền kề cùng hàng cùng chiều cao (ưu tiên Khung xem, rồi bên trái) */
function boO(vi, w) { const r = vi[w]; delete vi[w]; const ke = Object.entries(vi).filter(([, a]) => a.y === r.y && a.h === r.h && (a.x + a.w === r.x || a.x === r.x + r.w)).sort((a, b) => (b[0] === 'xem') - (a[0] === 'xem') || a[1].x - b[1].x)[0];
  if (ke) { if (ke[1].x > r.x) ke[1].x = r.x; ke[1].w += r.w; return; }
  const doc = Object.entries(vi).find(([, a]) => a.x === r.x && a.w === r.w && (a.y + a.h === r.y || a.y === r.y + r.h)); if (doc) { if (doc[1].y > r.y) doc[1].y = r.y; doc[1].h += r.h; } }
/** đọc vị trí thật trên lưới; `nho` = ghi vào sổ của loại hình (chỉ khi người dùng đã tự sắp — chưa sắp thì loại đó cứ theo bố cục đặt sẵn) */
function ghiLuoi(nho = true) { if (!GS) return; const kc = 24 / E.luoi.n, kr = 16 / HANG[E.luoi.n], vi = {}; for (const nd of GS.engine.nodes) vi[nd.id] = { x: nd.x * kc, y: nd.y * kr, w: nd.w * kc, h: nd.h * kr }; if (nho) E.luoi.vi[D.loai] = vi; gsDau = JSON.stringify([E.luoi.n, D.loai, vi]); }
function tatLuoi() { const g = $('#dGiua'); if (GS) { GS.destroy(false); GS = null; } gsDau = ''; g.classList.remove('luoi-bat', 'grid-stack', 'dang-keo', 'hien-luoi'); g.style.height = ''; g.style.minHeight = '';
  ketKeoTab(); for (const w in WG) { const o = $(`#o-${w}`), noi = o.firstElementChild, k = $(`#w-${w}`); if (k.parentElement !== noi) noi.append(k); k.classList.remove('tab-an'); o.hidden = false; o.removeAttribute('style'); for (const a of [...o.attributes]) if (a.name.startsWith('gs-')) o.removeAttribute(a.name); o.querySelectorAll(':scope > .ui-resizable-handle').forEach((x) => x.remove()); } }
// góp ý #1750: giữ Shift rồi kéo MÉP widget (mép phải / trái / dưới) = kéo MÉP CHUNG — widget sát bên co / giãn theo, cả hai chiều.
// Tự làm cú kéo (gridstack không cho ô giãn vào chỗ ô kề đang chiếm trên lưới đầy): ô phải co thì co trước, ô kia giãn sau, nên không ô nào bị đẩy.
let mepDang = false; document.addEventListener('mousedown', (e) => { if (mepDang) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);   // gridstack nghe mousedown trên mép: chặn để nó không co giãn chồng lên
document.addEventListener('pointerdown', (e) => { const h = e.button === 0 && e.shiftKey && GS && e.target.closest?.('#dGiua > .grid-stack-item > .ui-resizable-e, #dGiua > .grid-stack-item > .ui-resizable-w, #dGiua > .grid-stack-item > .ui-resizable-s'); if (!h) return;
  const a = h.parentElement.gridstackNode; if (!a) return; const huong = h.classList.contains('ui-resizable-e') ? 'e' : h.classList.contains('ui-resizable-w') ? 'w' : 's', doc = huong === 's';
  const chong = (p0, p1, q0, q1) => p0 < q1 && q0 < p1, ns = GS.engine.nodes.filter((n) => n !== a), mep = huong === 'e' ? a.x + a.w : huong === 'w' ? a.x : a.y + a.h;
  const ke = ns.filter((n) => huong === 'e' ? n.x === mep && chong(n.y, n.y + n.h, a.y, a.y + a.h) : huong === 'w' ? n.x + n.w === mep && chong(n.y, n.y + n.h, a.y, a.y + a.h) : n.y === mep && chong(n.x, n.x + n.w, a.x, a.x + a.w));
  if (!ke.length) return;   // không có ô sát mép: để gridstack co giãn như thường
  e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
  const g = $('#dGiua'), r = a.el.getBoundingClientRect(), o = doc ? r.height / a.h : r.width / a.w, goc = doc ? r.top - a.y * o : r.left - a.x * o;   // cỡ một ô lưới đo từ chính widget đang kéo
  const ma = huong === 'w' ? Math.max(...ke.map((n) => n.x + 1)) : huong === 'e' ? a.x + 1 : a.y + 1, mb = huong === 'w' ? a.x + a.w - 1 : huong === 'e' ? Math.min(...ke.map((n) => n.x + n.w - 1)) : Math.min(...ke.map((n) => n.y + n.h - 1));
  let hien = mep; g.classList.add('dang-keo'); mepDang = true;
  const dat = (m) => { m = Math.max(ma, Math.min(mb, m)); if (m === hien) return; const ve = [];
    // ô nhỏ lại đặt trước, ô to ra đặt sau
    const oA = huong === 'e' ? { x: a.x, w: m - a.x } : huong === 'w' ? { x: m, w: a.x + a.w - m } : { y: a.y, h: m - a.y }, aTo = huong === 'w' ? m < hien : m > hien;
    const oK = ke.map((n) => [n, huong === 'e' ? { x: m, w: n.x + n.w - m } : huong === 'w' ? { x: n.x, w: m - n.x } : { y: m, h: n.y + n.h - m }]);
    if (aTo) ve.push(...oK, [a, oA]); else ve.push([a, oA], ...oK);
    gsDang = true; for (const [n, v] of ve) GS.update(n.el, v); gsDang = false; hien = m; };
  const di = (ev) => dat(Math.round(((doc ? ev.clientY : ev.clientX) - goc) / o)), het = () => { document.removeEventListener('pointermove', di, true); document.removeEventListener('pointerup', het, true); document.removeEventListener('pointercancel', het, true);
    g.classList.remove('dang-keo'); mepDang = false; if (hien === mep) return; ghiLuoi(); delete E.luoi.ten[D.loai]; luu(); veD(); };
  document.addEventListener('pointermove', di, true); document.addEventListener('pointerup', het, true); document.addEventListener('pointercancel', het, true); }, true);
let nhayW = null;   // widget vừa phải xếp chồng vào ô khác vì hết chỗ: sáng lên vài giây cho người dùng thấy nó mở ở đâu
function dongBoLuoi(ds) {
  const ds0 = ds;
  if (!luoiBat() || !$('#dGiua').clientHeight) return tatLuoi();
  const g = $('#dGiua'), n = E.luoi.n, r = HANG[n], kc = 24 / n, kr = 16 / r;
  // nhóm tab: chỉ widget chủ là ô trên lưới; khung các widget cùng nhóm nằm trong ô của chủ, tab đang mở mới hiện
  const nh = nhomTab(ds), chuT = {}; for (const [c, x] of Object.entries(nh)) for (const m of x.ds) chuT[m] = c; ds = ds.filter((w) => !chuT[w] || chuT[w] === w);
  for (const w in WG) { const c = chuT[w], noi = $(`#o-${c || w}`).firstElementChild, k = $(`#w-${w}`); if (k.parentElement !== noi) noi.append(k); k.classList.toggle('tab-an', !!c && nh[c].mo !== w); }
  if (!GS) { g.classList.add('luoi-bat');
    GS = GridStack.init({ column: n, maxRow: r, cellHeight: caoO(), margin: 4, mode: 'float', animate: false, auto: false, handle: '.w-dau', draggable: { handle: '.w-dau', cancel: 'button, input, a, textarea, select' }, resizable: { handles: 'e, se, s, sw, w' }, alwaysShowResizeHandle: false }, g);
    GS.on('dragstart resizestart', (e, el) => { g.classList.add('dang-keo'); if (e?.type === 'dragstart') batDauKeoTab(el); });
    GS.on('dragstop resizestop', (e) => { g.classList.remove('dang-keo'); const k = keoTab, d = k && e?.type === 'dragstop' ? dichDuoi(e) : null, vao = d?.dataset.chu; ketKeoTab(); if (gsDang) return;
      if (vao) return void setTimeout(() => gopTab(k.w, vao, k.truoc), 0);   // thả trong dải "Thả vào đây": gộp thành tab (làm sau khi gridstack khép lượt kéo)
      ghiLuoi(); delete E.luoi.ten[D.loai]; luu(); veD(); }); }
  g.style.setProperty('--so-cot', n); g.style.setProperty('--so-hang', r); g.classList.toggle('hien-luoi', E.luoi.hien);
  const daSap = !!E.luoi.vi[D.loai], goc = E.luoi.vi[D.loai] || viMau(D.loai), mep = (a, b, k, toiDa) => { let m0 = Math.max(0, Math.min(toiDa - 1, Math.round(a / k))), m1 = Math.min(toiDa, Math.round((a + b) / k)); if (m1 <= m0) m1 = m0 + 1; return [m0, m1 - m0]; }, kep = (v) => { const [x, w] = mep(v.x, v.w, kc, n), [y, h] = mep(v.y, v.h, kr, r); return { x, y, w, h }; };
  let vi = goc ? Object.fromEntries(Object.entries(goc).filter(([w, v]) => WG[w] && v && v.w > 0 && v.h > 0).map(([w, v]) => [w, kep(v)])) : {};
  for (const [c, x] of Object.entries(nh)) { if (!vi[c]) { const m = x.goc.find((y) => vi[y]); if (m) vi[c] = vi[m]; } for (const y of x.goc) if (y !== c) delete vi[y]; }   // vị trí của ô đi theo widget chủ hiện tại
  if (!Object.keys(vi).length) vi = luoiMau(ds, n, r);
  else { for (const w of Object.keys(vi)) if (!ds.includes(w)) boO(vi, w); for (const w of ds) if (!vi[w]) { const o = chenO(vi, n); if (o) { vi[w] = o; continue; }
    // hết chỗ trên màn (góp ý #1742): không ép thêm ô (gridstack từ chối, khung không mở) mà xếp chồng thành tab vào ô liên quan đang hiện — ô kề nó trong danh sách, không có thì Khung xem
    const i = ds0.indexOf(w), ke = [ds0[i + 1], ds0[i - 1], 'xem'].map((x) => x && (vi[x] ? x : Object.keys(nh).find((c) => nh[c].ds.includes(x)))).find((x) => x && vi[x]) || Object.keys(vi)[0];
    if (!ke) continue; const ns = (E.luoi.nhom ||= {})[D.loai] ||= [], gr = ns.find((g) => g.ds.includes(ke));
    if (gr) { if (!gr.ds.includes(w)) gr.ds.push(w); gr.mo = w; } else ns.push({ ds: [ke, w], mo: w }); nhayW = w; gsDau = ''; luu(); return dongBoLuoi(ds0); } }
  const dau = JSON.stringify([n, D.loai, Object.fromEntries(Object.entries(vi).map(([w, v]) => [w, { x: v.x * kc, y: v.y * kr, w: v.w * kc, h: v.h * kr }]))]);
  if (dau === gsDau && ds.every((w) => $(`#o-${w}`).gridstackNode) && GS.engine.nodes.length === ds.length) return;   // lưới đang đúng như sổ: không đụng (veD gọi rất dày)
  gsDang = true; GS.batchUpdate(); GS.removeAll(false, false);
  for (const w in WG) $(`#o-${w}`).hidden = !ds.includes(w);
  for (const w of [...ds].sort((a, b) => (vi[a].y ?? 99) - (vi[b].y ?? 99) || (vi[a].x ?? 99) - (vi[b].x ?? 99))) GS.makeWidget($(`#o-${w}`), { id: w, ...vi[w], autoPosition: vi[w].x == null });
  GS.batchUpdate(false); gsDang = false; ghiLuoi(daSap);
  if (nhayW) { const w = nhayW, k = $(`#w-${w}`); nhayW = null; if (k) { k.classList.remove('vua-mo'); void k.offsetWidth; k.classList.add('vua-mo'); setTimeout(() => k.classList.remove('vua-mo'), 3200); bao(`Màn hết chỗ: đã mở ${WG[w][0]} thành tab trong ô bên cạnh. Bấm "Tách" để đưa ra ô riêng.`); } }
}
// chiều cao một ô = chiều cao khu widget / số hàng: khu này co giãn theo cửa sổ + timeline (timeline vẽ SAU bố cục) nên đo lại mỗi khi nó đổi cỡ
let caoCu = 0; new ResizeObserver(() => { if (!GS) return; const c = caoO(); if (Math.abs(c - caoCu) > 0.2) { caoCu = c; GS.cellHeight(c); } }).observe($('#dGiua'));
// kéo mép trên timeline để đổi chiều cao (bản Pro, màn ngang); bấm đúp = về chiều cao tự nhiên
const datTlCao = () => { $('#dung').style.setProperty('--tl-cao', E.tlCao ? `${E.tlCao}px` : 'auto'); $('#dung').classList.toggle('tl-tay', !!E.tlCao); };
let keoTl = null; datTlCao();
$('#tlKeo').addEventListener('pointerdown', (e) => { if (e.button || !luoiBat()) return; e.preventDefault(); keoTl = { y: e.clientY, h0: $('#dTl').getBoundingClientRect().height }; $('#tlKeo').setPointerCapture(e.pointerId); document.body.classList.add('keo-doc'); });
$('#tlKeo').addEventListener('pointermove', (e) => { if (!keoTl) return; E.tlCao = Math.round(Math.max(110, Math.min(window.innerHeight * 0.62, keoTl.h0 + keoTl.y - e.clientY))); datTlCao(); if (GS) GS.cellHeight(caoO()); });
const thaTl = () => { if (!keoTl) return; keoTl = null; document.body.classList.remove('keo-doc'); luu(); veD(); if (GS) GS.cellHeight(caoO()); };
$('#tlKeo').addEventListener('pointerup', thaTl); $('#tlKeo').addEventListener('pointercancel', thaTl);
$('#tlKeo').addEventListener('dblclick', () => { E.tlCao = 0; datTlCao(); luu(); veD(); if (GS) GS.cellHeight(caoO()); });

// ── LÀM VIDEO THẬT trên studio (chỉ phim của studio): hộp tạo video, widget QUY TRÌNH (16 mục studio tính: đạt / thiếu gì / gác cổng nào) và các NÚT BƯỚC.
//    Mỗi nút gọi đúng một bước của studio qua đường ghi; studio tự gác cổng quy trình + cổng tiền, từ chối thì câu của studio hiện ngay dưới nút.
//    Bước tốn tiền: bấm lần đầu hiện giá ước, bấm lần nữa mới chạy — mỗi lần bấm một bước, xem kết quả rồi mới bấm bước kế (không chạy chuỗi).
const GIA_CHU = { sua: 0.05, viet: 0.05, tach: 0.06, nx: 0.02, nxSua: 0.05, pc: 3.7, anchor: 0.1 };   // ¢ mỗi lượt máy viết, chỉ để báo trước; tiền thật xem ở Nhật ký. Viết kịch bản + tách cảnh: số thật của ba lượt 20/11/2026 trên đường chữ studio đang đi (donk:claude-opus-5-5: 0,05¢ · 0,05¢ · 0,06¢); con số cũ 7¢ / 43¢ là của đường Claude chính hãng, đường ấy giờ chỉ chạy khi các cổng rẻ đều hỏng
const TEN_BUOC = { vietY: 'Viết theo ý này', vietN: 'Máy viết nhiều tập liền', sua: 'Máy sửa mục này', astro: 'Hỏi Astrolas', brief: 'Lưu ý tưởng', viet: 'Máy viết kịch bản', tach: 'Máy tách thành cảnh', nx: 'Thử người xem', nxSua: 'Máy sửa theo góp ý người xem', vaiTt: 'Đặt shot tổng thể cho phân cảnh còn thiếu', ganNguoi: 'Gắn mẫu người vào các cảnh có người', boKhuon: 'Bỏ khuôn dựng phim truyện của tập này', kiemKhung: 'Máy kiểm khung các ảnh', soiBo: 'Nhận các clip máy soi báo lỗi', uvMoi: 'Dùng ảnh mới vẽ cho các cảnh', mauVe: 'Vẽ lại ảnh mẫu', kfMau: 'Vẽ lại các cảnh dùng mẫu này', giong1: 'Đọc lại lời cảnh này', td1: 'Sinh lại tiếng động cảnh này', nhac1: 'Sinh lại nhạc nền', traPhi: 'Cho phép video trả phí cho tập này', kfLech: 'Vẽ lại các ảnh máy báo lệch', khungNhan: 'Nhận các ảnh máy báo lệch', nxNhan: 'Tôi nhận kịch bản này', pc: 'Máy gợi ý phong cách', pcDung: 'Dùng gợi ý này', anchor: 'Máy đề xuất nhân vật, bối cảnh', anhMau: 'Vẽ ảnh mẫu còn thiếu',
  kf: 'Vẽ ảnh các cảnh chưa có', kf1: 'Vẽ lại ảnh cảnh này', duyet: 'Duyệt các ảnh đã có', duyet1: 'Duyệt ảnh cảnh này', giong: 'Đọc lời cả tập', animatic: 'Chốt nhịp trước khi dựng clip', clip: 'Dựng clip các cảnh đã duyệt', clip1: 'Dựng clip cảnh này', nhac: 'Sinh nhạc nền', xuat: 'Xuất video' };
/** mục có nút sinh riêng là cách sửa bằng máy của nó — không thêm "Máy sửa" (giữ khớp sua-quy-trinh.ts › QT_CO_NUT_RIENG) */
const QT_NUT_RIENG = new Set(['keyframe', 'giong', 'mau_doi_tuong', 'mau_boi_canh', 'nguoi_xem']);
// mục CHỮ máy tự làm + tự sửa (actions-studio2.ts › THU_TU_SUA, trừ logo cần ảnh thật): không hiện nút, không hiện hướng dẫn "bấm" — anh 30/11/2026 "sao phải bấm lắm thế"
const QT_MAY_TU = new Set(['brief', 'phong_cach', 'truyen', 'tham_khao', 'kich_ban', 'phan_canh', 'nguoi_xem', 'shot_list', 'sfx', 'chuyen_canh', 'tieng']);
const NUT_QT = { brief: ['brief'], truyen: ['tach'], kich_ban: ['viet', 'tach'], nguoi_xem: ['nx', 'nxSua', 'nxNhan'], phong_cach: ['pc'], phan_canh: ['vaiTt'], mau_doi_tuong: ['anchor', 'anhMau'], mau_boi_canh: ['ganNguoi', 'anchor', 'anhMau'], keyframe: ['kf', 'uvMoi', 'duyet'], giong: ['giong'], nhac: ['nhac'] };
const canhThat = () => D.canh.map((c) => GOC[c.id]).filter(Boolean);
const canhThieu = (b) => canhThat().filter((c) => (b === 'uv' ? !c.dang_sinh_anh && Array.isArray(c.keyframe_uv) && c.keyframe_uv.length > 1 && c.keyframe_uv.at(-1) !== c.keyframe_url : b === 'lech' ? !!c.keyframe_url && c.kiem_khung?.dat === false && !c.kiem_khung.duyet_tay && c.kiem_khung.url === c.keyframe_url : b === 'kf' ? !c.keyframe_url && !c.dang_sinh_anh : b === 'duyet' ? c.keyframe_url && (c.trang_thai === 'co_keyframe' || c.trang_thai === 'nhap') : c.trang_thai === 'duyet' && !c.video_url && !c.video_cuoi_url && !c.video_dang));
/** giá ước của một bước (¢): 0 = không tốn · null = có tốn nhưng chưa ước được */
/** bộ sinh video chính của phim (kinh_thanh.bo_sinh_video; studio mặc định 'h3'): 'h3' / 'seedance' = bấm dựng clip chỉ xếp hàng, lô chạy sau trên máy thuê / Kie */
const boSinh = () => D.that?.kt?.bo_sinh_video || 'h3', xepHang = () => boSinh() === 'h3' || boSinh() === 'seedance';
/** các cảnh đang gắn mẫu `id` */
const canhMau = (id) => canhThat().filter((c) => (Array.isArray(c.nhan_vat) ? c.nhan_vat : []).map(Number).includes(+id));
function giaBuoc(k) { const g = E.gia || {}, [b, sid] = k.split(':'), giay = (ds) => ds.reduce((a, c) => a + (+c.thoi_luong_s || 0), 0);
  switch (b) { case 'soiBo': case 'uvMoi': case 'traPhi': case 'khungNhan': case 'vaiTt': case 'ganNguoi': case 'boKhuon': case 'brief': case 'nxNhan': case 'pcDung': case 'duyet': case 'duyet1': case 'animatic': case 'xuat': return 0;
    case 'sua': return sid === 'tieng' ? 0 : GIA_CHU.sua;
    case 'vietY': return GIA_CHU.viet; case 'vietN': return GIA_CHU.viet * (E.kb.soTap || 3);
    case 'viet': case 'tach': case 'nx': case 'nxSua': case 'pc': case 'anchor': return GIA_CHU[b];
    case 'kf': return g.anh1 ? g.anh1 * canhThieu('kf').length : null; case 'kfLech': return g.anh1 ? g.anh1 * canhThieu('lech').length : null; case 'mauVe': return g.anh1 || null; case 'kfMau': return g.anh1 ? g.anh1 * canhMau(sid).length : null; case 'kf1': return g.anh1 || null;
    case 'clip': return xepHang() ? 0 : g.giay1 ? g.giay1 * giay(canhThieu('clip')) : null; case 'clip1': return xepHang() ? 0 : g.giay1 && GOC[sid] ? g.giay1 * (+GOC[sid].thoi_luong_s || 0) : null;
    case 'giong': return g.giong ?? null; case 'nhac': case 'nhac1': return g.nhac ?? null; default: return null; } }
/** chạy một việc lần lượt cho từng cảnh; cảnh nào studio từ chối thì ghi lại rồi ĐI TIẾP cảnh sau (trước đây dừng cả loạt ở cảnh đầu tiên bị từ chối), cuối cùng báo đủ từng cảnh */
async function lanLuot(ds, lam) { const loi = []; let ok = 0, khoaVx = 0; for (const c of ds) { try { await lam(c); ok++; } catch (e) { if (/chưa thử VideoExpress/.test(e.message)) khoaVx++; else loi.push(`cảnh ${Math.round(+c.thu_tu)}: ${String(e.message).replace(/^Shot #\d+ /, '')}`); } }
  if (khoaVx) loi.unshift(`${khoaVx} cảnh: studio đang khoá video trả phí. Luật của studio là thử dựng bằng VideoExpress (miễn phí) trước, hoặc quản trị bấm "Cho phép video trả phí cho tập này" ngay trong mục Dựng clip`);
  if (loi.length) throw new Error(`${ok}/${ds.length} cảnh chạy được, ${ds.length - ok} cảnh bị từ chối — ${loi.join(' ‖ ')}`); }
/** VẼ LẠI ảnh của cảnh đã có ảnh: studio chỉ thêm ỨNG VIÊN (keyframe_uv), ảnh đang dùng giữ nguyên. Người bấm "vẽ lại" là muốn ảnh mới → nhớ số ứng viên lúc bấm
 *  (E.thayUv), lần đọc lại nào thấy cảnh đó có thêm ứng viên thì chọn ứng viên mới nhất (chonKeyframe, 0đ). Trang đóng trước khi ảnh về thì còn nút "Dùng ảnh mới vẽ". */
const veLaiCanh = (c) => { (E.thayUv ||= {})[c.id] = Array.isArray(c.keyframe_uv) ? c.keyframe_uv.length : 0; return ghiSv('sinhKeyframe', c.id, 1); };
async function apUvMoi() { const cho = E.thayUv || {}; let doi = 0;
  for (const c of canhThat()) { const n0 = cho[c.id]; if (n0 == null || c.dang_sinh_anh) continue; const uv = Array.isArray(c.keyframe_uv) ? c.keyframe_uv : []; if (uv.length <= n0) continue;
    delete cho[c.id]; if (uv.at(-1) !== c.keyframe_url) { try { await ghiSv('chonKeyframe', c.id, uv.at(-1)); doi++; } catch {} } }
  return doi; }
const BUOC_SV = {
  brief: (t) => { if (t.coCachKe && E.coSo === undefined) throw new Error('đang đọc cơ sở Astrolas của video, bấm lại sau vài giây'); return ghiSv('suaTap', t.tap, { brief: t.coCachKe ? briefDayDu() : E.kb.brief.trim(), thoi_luong_s: E.kb.giay }); },   // độ dài lưu cùng ý tưởng vào tập: mở lại video không về 45s
  astro: async (t) => { const q = (E.cs.cauHoi || E.kb.brief).trim(); if (q.length < 8) throw new Error('gõ điều bạn muốn Astrolas phân tích'); E.coSo = await ghiSv('phanTichAstrolasS2', t.tap, { cauHoi: q, nguoi: E.cs.nguoi, ngonNgu: t.kt.ngon_ngu || 'vi' }); },
  viet: (t) => { if (!E.kb.brief.trim()) throw new Error('chưa có ý tưởng: gõ video nói về gì, cho ai xem'); return ghiSv('vietKichBanTap', t.tap, laChiemTinh(t) ? briefDayDu() : E.kb.brief.trim(), E.kb.giay, null, keChuyen(t) && E.kb.dau !== false, null, keChuyen(t)); },
  // THAO TÁC TAY (anh 03/12/2026 "mọi thứ ở s2 phải có cho người dùng thao tác thủ công"): chọn một ý khác trong bảng đấu rồi viết đúng ý đó · viết nhiều tập liền
  vietY: (t, i) => ghiSv('vietKichBanTap', t.tap, E.kb.brief.trim() || t.brief, E.kb.giay, null, false, +i, true),
  vietN: async (t) => { if (!E.kb.brief.trim()) throw new Error('gõ ý tưởng chung của bộ phim ở mục Ý tưởng trước'); const r = await ghiSv('vietNhieuTapS2', t.phim, E.kb.soTap || 3, E.kb.brief.trim(), E.kb.giay); E.viecVn = { id: +r?.viec || 0, bao: 'bắt đầu…' }; theoVn(); },   // phim kể chuyện: đấu ý tưởng trước khi viết (y-tuong-dau.ts, anh 03/12/2026)
  tach: (t) => ghiSv('tachCanhTap', t.tap, 0, E.kb.giay),
  nx: async (t) => { E.viecNx = await ghiSv('batDauNguoiXem', t.tap); },
  nxSua: async (t) => { E.nxSua = { tap: t.tap, ...(await ghiSv('suaTheoNguoiXem', t.tap)) }; },
  nxNhan: (t) => ghiSv('duyetNguoiXemTayAction', t.tap),
  sua: async (t, key) => { const r = await ghiSv('suaQtS2', t.phim, t.tap, key); E.daSua = { tap: t.tap, key, bao: r?.bao || 'Đã sửa' }; },
  pc: async (t) => { E.goiY = await ghiSv('goiYAIKinhThanh', t.phim); },
  pcDung: async (t) => { const g = E.goiY; if (!g) return; await ghiSv('suaPhim', t.phim, { mo_ta: g.mo_ta || t.moTa, kinh_thanh: { ...t.kt, phong_cach: g.phong_cach, ...(g.logline ? { logline: g.logline } : {}), ...(g.chu_de ? { chu_de: g.chu_de } : {}) } }); E.goiY = null; },
  anchor: (t) => ghiSv('goiYAIBoAnchor', t.phim),
  // studio chỉ vẽ ảnh cho mẫu mà cảnh đang dùng; trả 0 ảnh thì phải nói ra, không thì người làm tưởng nút chết
  anhMau: async (t) => { const r = await ghiSv('sinhAnhThieuAction', t.phim) || {}, so = (+r.goc || 0) + (+r.bienThe || 0), phu = [...(r.loi || []), ...(r.cho || []).map((x) => `${x}: chờ ảnh gốc`)];
    if (!so) throw new Error(phu.join(' · ') || 'studio không vẽ ảnh nào: mẫu còn thiếu ảnh chưa được gắn vào cảnh nào (studio chỉ vẽ mẫu mà cảnh đang dùng). Gắn mẫu vào cảnh, hoặc mở phim ở studio để bỏ mẫu thừa.');
    bao(`Studio đang vẽ ${so} ảnh mẫu, xong sẽ tự hiện.${phu.length ? ' Chưa vẽ được: ' + phu.join(' · ') : ''}`, false, 9000); },
  // phân cảnh từ 3 shot trở lên phải có một shot tổng thể (ai ở đâu): lấy shot rộng nhất của phân cảnh đó, tránh shot đang là vai duy nhất của cả tập (phản ứng / tâm trạng / chủ quan)
  vaiTt: async () => { const ds = canhThat(), v = (c) => c.ky_thuat?.vai || '', dem = (x) => ds.filter((c) => v(c) === x).length, RONG = ['ews', 'ws', 'trung_toan', 'two', 'ms'], pd = {}; let sua = 0;
    for (const c of ds) if (c.phan_doan) (pd[c.phan_doan] ||= []).push(c);
    for (const g of Object.values(pd)) { if (g.length < 3 || g.some((c) => ['tong_the', 'thiet_lap'].includes(v(c)))) continue;
      const ung = g.filter((c) => !(['phan_ung', 'tam_trang', 'chu_quan', 'nguoi_thu_ba'].includes(v(c)) && dem(v(c)) < 2)), hang = (c) => { const i = RONG.indexOf(c.ky_thuat?.co_canh); return i < 0 ? 9 : i; }, c = (ung.length ? ung : g).slice().sort((a, b) => hang(a) - hang(b))[0];
      await ghiSv('suaCanh', c.id, { ky_thuat: { ...(c.ky_thuat || {}), vai: 'tong_the' } }); sua++; }
    if (!sua) throw new Error('không thấy phân cảnh nào thiếu shot tổng thể; bấm ↻ đọc lại quy trình'); },
  // studio báo "shot có người mà chưa gắn mẫu người": phim có đúng MỘT mẫu người (người kể) thì gắn vào các cảnh đó
  ganNguoi: async (t) => { const m = t.mauNguoi || [], so = (E.qt?.ds?.find((x) => x.key === 'mau_boi_canh')?.thieu || []).map((x) => +(x.match(/^#(\d+)/) || [])[1]).filter(Boolean);
    if (!m.length) throw new Error('phim chưa có mẫu người nào. Bấm "Máy đề xuất nhân vật, bối cảnh" trước.'); if (m.length > 1) throw new Error('phim có nhiều mẫu người, máy không biết cảnh nào của ai. Gắn từng cảnh ở studio.');
    if (!so.length) throw new Error('quy trình không báo cảnh nào thiếu mẫu người; bấm ↻ đọc lại'); let gan = 0;
    for (const c of canhThat()) { const cu = Array.isArray(c.nhan_vat) ? c.nhan_vat : []; if (!so.includes(Math.round(+c.thu_tu)) || cu.includes(m[0])) continue; await ghiSv('suaCanh', c.id, { nhan_vat: [...cu, m[0]] }); gan++; }
    bao(`Đã gắn mẫu người vào ${gan} cảnh. Mẫu chưa có ảnh thì bấm "Vẽ ảnh mẫu còn thiếu".`, false, 8000); },
  // khuôn dựng (Phát hiện, Vả mặt, Kết treo…) là của phim truyện; video chia sẻ góc nhìn không theo khuôn đó thì gỡ, studio chụp bản trước để hoàn tác
  boKhuon: (t) => ghiSv('luuKhuonChuoi', t.tap, []),
  kf: () => lanLuot(canhThieu('kf'), (c) => ghiSv('sinhKeyframe', c.id, 1)),
  kf1: (t, sid) => { const c = GOC[sid]; (E.thayUv ||= {})[c.id] = Array.isArray(c.keyframe_uv) ? c.keyframe_uv.length : 0; return ghiSv('sinhLaiCanhS2', c.id, 'anh', layYc()); },
  uvMoi: () => lanLuot(canhThieu('uv'), (c) => ghiSv('chonKeyframe', c.id, c.keyframe_uv.at(-1))),
  duyet: () => lanLuot(canhThieu('duyet'), (c) => ghiSv('duyetCanh', c.id, true)),
  duyet1: (t, sid) => ghiSv('duyetCanh', GOC[sid].id, true),
  giong: (t) => ghiSv('sinhGiong', t.tap),
  animatic: (t) => ghiSv('duyetAnimatic', t.tap),
  // SINH THỦ CÔNG từng thứ: ảnh mẫu của một mẫu (ảnh cũ vào thùng rác studio, vẽ mới từ mô tả), ảnh các cảnh dùng mẫu đó, lời đọc của một cảnh
  mauVe: async (t, id) => { await ghiSv('veLaiAnhMauS2', t.phim, +id, layYc()); bao('Studio đang vẽ ảnh mẫu mới, xong sẽ tự hiện. Các cảnh dùng mẫu này vẫn giữ ảnh cũ tới khi bấm vẽ lại.', false, 9000); },
  kfMau: (t, id) => lanLuot(canhMau(id), veLaiCanh),
  giong1: (t, sid) => ghiSv('sinhLaiCanhS2', GOC[sid].id, 'giong', layYc()),
  traPhi: async (t) => { const so = await ghiSv('moTraPhiS2', t.tap, true); bao(`Đã mở video trả phí cho ${+so || 0} cảnh. Mở khoá không tốn tiền; tiền chỉ phát sinh khi lô dựng chạy.`, false, 9000); },
  // studio không cho xuất khi máy soi báo clip có lỗi (chữ lạ, vật thể lạ…): người làm xem clip thấy máy báo quá tay thì nhận clip đó (boQuaSoiClipAction, 0đ)
  soiBo: () => { const so = [...String(E.loiXuat || '').matchAll(/#(\d+):/g)].map((m) => +m[1]); return lanLuot(canhThat().filter((c) => so.includes(Math.round(+c.thu_tu))), (c) => ghiSv('boQuaSoiClipAction', c.id)).then(() => { E.loiXuat = ''; }); },
  kfLech: () => lanLuot(canhThieu('lech'), veLaiCanh),
  khungNhan: () => lanLuot(canhThieu('lech'), (c) => ghiSv('duyetKhungTayAction', c.id)),
  kiemKhung: async (t) => { const r = await ghiSv('kiemKhungTapAction', t.tap) || {}; bao(`Máy đã kiểm ${+r.shot || 0} ảnh trong ${+r.khoi || 0} khối cảnh: ${+r.lech ? `${+r.lech} ảnh lệch, xem ở mục Storyboard rồi vẽ lại ảnh đó` : 'không ảnh nào lệch'}.`, false, 9000); },
  clip: async () => { const ds = canhThieu('clip'); await lanLuot(ds, (c) => ghiSv('sinhVideoCanh', c.id)); if (xepHang()) bao(`Đã xếp hàng ${ds.length} cảnh cho bộ ${boSinh() === 'h3' ? 'H3 (máy thuê)' : 'Seedance'}. Hàng chạy theo lô do quản trị khởi động; clip xong sẽ tự hiện ở đây.`, false, 12000); },
  clip1: (t, sid) => ghiSv('sinhLaiCanhS2', GOC[sid].id, 'clip', layYc()),
  nhac: (t) => ghiSv('sinhNhac', t.tap),
  nhac1: (t) => ghiSv('sinhAmS2', t.tap, 'nhac', null, layYc()),
  td1: (t, sid) => ghiSv('sinhAmS2', t.tap, 'td', GOC[sid].id, layYc()),
  xuat: async (t) => { E.xuatThat = { job: await ghiSv('xuatTap', t.tap), tt: 'chay', url: null, loi: '' }; },
};
const veBuoc = () => { if (!E.sl && document.activeElement?.id === 'slYc') document.activeElement.blur();   // hộp giá vừa đóng (Thôi / Sinh lại) mà con trỏ còn kẹt trong ô yêu cầu thì các khung chặn vẽ-lại-khi-đang-gõ sẽ giữ hộp cũ
  veAm(); if (co('qt')) veQt(); if (co('tt')) veTt(); if (co('mu')) veMu(); if (E.muMo != null) veNgan(); if (E.xuat === 'that') vePhu(); };   // nút trả tiền trong khung mẫu + ngăn chi tiết cũng đổi trạng thái (hộp giá, "bấm lần nữa")
/** nội dung máy vừa sinh (kịch bản, cảnh, sửa theo người xem) còn lỗi thì MÁY TỰ SỬA, không bắt người dùng bấm từng mục (anh 30/11/2026):
 *  studio chạy vòng sửa ở việc nền (tuSuaTapS2), ở đây chỉ theo dõi rồi hiện MỘT dòng kết quả */
const TU_SUA_SAU = new Set(['viet', 'tach', 'nxSua']);
/** mở tập (kể cả tải lại trang, máy khác): lượt tự sửa chữ đang chạy → theo dõi tiếp; lượt bị ngắt vì studio khởi động lại → máy tự chạy lại,
 *  không đợi người dùng bấm (anh 30/11/2026: "làm xong phải tự chạy") — trước đây chỉ trang nào bấm tạo mới biết mà chạy lại */
async function noiTuSua() { const t = D.that; if (!t?.tap || chiXem() || E.viecTs) return;
  try { const v = await goi('docViecNen', { tapId: t.tap, viec: 'tu_sua_qt' }); if (!v || D.that?.tap !== t.tap || E.viecTs) return;
    if (v.trang_thai === 'chay') { E.viecTs = v.id; E.tuSua = { tap: t.tap, bao: v.buoc }; theoDoi(); veBuoc(); }
    else if (v.bi_ngat) { await tuSuaNoiDung(t); if (E.tuSua) E.tuSua.bao = 'Studio vừa cập nhật bản mới giữa chừng, máy tự chạy tiếp…'; } } catch {} }
async function tuSuaNoiDung(t) { if (!t?.phim || !t?.tap || chiXem()) return; try { const r = await ghiSv('tuSuaTapS2', t.phim, t.tap); E.viecTs = +r?.viec || 0; E.tuSua = { tap: t.tap, bao: '' }; theoDoi(); veBuoc(); } catch (e) { E.loiBuoc = { k: 'tuSua', loi: e.message }; } }
async function chayBuoc(k) {
  const t = D.that, b = k.split(':')[0]; if (!t || E.dangBuoc[k] || !BUOC_SV[b]) return; const gia = giaBuoc(k);
  if (coSua()) return bao('Có chỗ sửa chưa lưu. Bấm “Lưu về studio” trên thanh trên trước, rồi chạy bước này (chạy bước sẽ đọc lại phim từ studio).', false, 9000);
  if (gia !== 0 && E.cho !== k) { E.cho = k; E.loiBuoc = null; veBuoc(); setTimeout(() => { if (E.cho === k) { E.cho = ''; veBuoc(); } }, 8000); return bao(`${TEN_BUOC[b]}: ${gia == null ? (xemQt() ? 'bước này có tốn tiền' : 'bước này có tốn credits') : `khoảng ${tienDo(gia)}`}. Bấm lần nữa để chạy.`); }
  E.cho = ''; E.dangBuoc[k] = true; E.loiBuoc = null; veBuoc();
  const truoc = E.chuKy;
  try { await BUOC_SV[b](t, k.split(':')[1]); delete E.dangBuoc[k]; await taiLai(true); napHd(true); theoDoi(); if (TU_SUA_SAU.has(b)) await tuSuaNoiDung(t); }
  catch (e) { if (b === 'xuat' && /lỗi soi/.test(e.message)) E.loiXuat = e.message;
    if (e.chuaKip) { E.dangBuoc[k] = 'lau'; veBuoc(); return choBuoc(k, truoc, t.tap); } delete E.dangBuoc[k]; E.loiBuoc = { k, loi: e.message }; await taiLai(true).catch(() => {}); }
  veBuoc();
}
/** cổng mạng cắt câu trả lời ở 100 giây mà bước vẫn chạy bên studio (tách cảnh thật 20/11/2026: 298 giây): giữ nút ở "vẫn đang chạy", 10 giây đọc lại phim một lần, dữ liệu đổi thì hiện kết quả; quá 12 phút mới báo */
function choBuoc(k, truoc, tap, lan = 0) { setTimeout(async () => { if (D.that?.tap !== tap || E.dangBuoc[k] !== 'lau') return;
  try { await taiLai(false); } catch {}
  if (D.that?.tap !== tap) return;
  if (E.chuKy !== truoc) { delete E.dangBuoc[k]; await taiLai(true).catch(() => {}); theoDoi(); if (TU_SUA_SAU.has(k.split(':')[0])) await tuSuaNoiDung(D.that); return veBuoc(); }
  if (lan >= 72) { delete E.dangBuoc[k]; E.loiBuoc = { k, loi: 'đã chờ 12 phút mà phim chưa có gì mới. Bấm ↻ đọc lại; vẫn chưa có thì chạy lại bước này.' }; return veBuoc(); }
  choBuoc(k, truoc, tap, lan + 1); }, 10000); }
/** SINH LẠI có ô yêu cầu riêng (anh 20/11/2026: "ảnh, clip, voice luôn có kèm 1 nút để sinh lại; bấm vào thì hiện 1 input để thêm yêu cầu riêng (optional)…
 *  có cảnh báo về chi phí trước khi bấm submit"). Bấm nút → hộp: ô yêu cầu (bỏ trống = sinh lại theo cấu trúc chung) + dòng chi phí + nút Sinh lại. */
const SINH_LAI = { kf1: 'anh', clip1: 'clip', giong1: 'giong', td1: 'td', nhac1: 'nhac', mauVe: 'mau' };
const giaSl = (k) => { const b = k.split(':')[0], g = giaBuoc(k); if (b === 'clip1' && xepHang()) return `Xếp hàng không tốn ${xemQt() ? 'tiền' : 'credits'}. Khi lô H3 chạy trên máy thuê: khoảng ${tienVnd(2550)} cho cảnh này (3 bản, máy tự chọn bản tốt nhất).`;
  const q = xemQt(); return `${g ? `Chi phí khoảng ${tienDo(g)}${q ? ' theo giá studio báo' : ''}` : `Bước này có tốn ${q ? 'tiền (studio chưa báo được giá)' : 'credits (chưa ước được số)'}`}${b === 'giong1' ? '' : '; có yêu cầu riêng thì thêm một lượt dịch nhỏ'}. ${q ? 'Tiền thật' : 'Credits đã dùng'} xem ở Hàng đợi.${q ? '' : ' Hiện tài khoản không giới hạn credits.'}`; };
const hopSl = (k) => (E.sl?.k === k ? `<div class="sl-hop"><textarea id="slYc" rows="2" maxlength="600" placeholder="Yêu cầu riêng cho lần sinh này (không bắt buộc). Bỏ trống = sinh theo cấu trúc chung" aria-label="Yêu cầu riêng">${esc(E.sl.yc)}</textarea>`
  + `<span class="nho sl-gia">${giaSl(k)}</span><div class="day-bt"><button type="button" class="bt chinh" data-d="slChay" data-g="${k}">${E.sl.moi ? 'Sinh' : 'Sinh lại'}</button><button type="button" class="bt" data-d="slThoi">Thôi</button></div></div>` : '');
const layYc = () => { const y = E.slYc || ''; E.slYc = ''; return y; };
function nutBuoc(k) { const b = k.split(':')[0], sid = k.split(':')[1], gia = giaBuoc(k), cho = E.cho === k, ban = E.dangBuoc[k], c = sid ? GOC[sid] : null;
  const n = b === 'kf' || b === 'duyet' || b === 'clip' ? canhThieu(b).length : b === 'kfLech' || b === 'khungNhan' ? canhThieu('lech').length : b === 'kfMau' ? canhMau(sid).length : b === 'uvMoi' ? canhThieu('uv').length : -1;
  const tat = ban || n === 0 || (b === 'duyet1' && !(c?.keyframe_url && (c.trang_thai === 'co_keyframe' || c.trang_thai === 'nhap'))) || (b === 'clip1' && !['duyet', 'xong'].includes(c?.trang_thai)) || (b === 'pcDung' && !E.goiY) || (b === 'nxSua' && !(D.that?.nx && !D.that.nx.dat));
  const ten = b === 'clip' && xepHang() ? `Xếp hàng dựng clip bằng ${boSinh() === 'h3' ? 'H3' : 'Seedance'}` : b === 'kf1' && c && !c.keyframe_url ? 'Vẽ ảnh cảnh này' : b === 'clip1' && c && (c.video_url || c.video_cuoi_url) ? 'Dựng lại clip cảnh này' : b === 'giong1' && c && !coGiong(c) ? 'Đọc lời cảnh này'
    : b === 'td1' && c && !c.am_thanh_url ? 'Sinh tiếng động cảnh này' : b === 'nhac1' && !D.that?.nhacUrl ? 'Sinh nhạc nền' : TEN_BUOC[b];
  const moi = (b === 'kf1' && c && !c.keyframe_url) || (b === 'giong1' && c && !coGiong(c)) || (b === 'td1' && c && !c.am_thanh_url) || (b === 'nhac1' && !D.that?.nhacUrl);
  if (SINH_LAI[b] && !ban) return `<button type="button" class="bt" data-d="slMo" data-g="${k}" data-moi="${moi ? 1 : ''}" aria-expanded="${E.sl?.k === k}" ${tat ? 'disabled' : ''}${tqAttr(ten, [SINH_LAI[b], sid])}>${moi ? '＋' : '↻'} ${ten}</button>${hopSl(k)}`
    + (E.loiBuoc?.k === k ? `<div class="bao">Studio không chạy bước này: ${esc(E.loiBuoc.loi)}</div>` : '');
  return `<button type="button" class="bt${cho ? ' chinh' : ''}" data-d="buoc" data-g="${k}" ${tat ? 'disabled' : ''}${b === 'clip1' && !['duyet', 'xong'].includes(c?.trang_thai) ? ' title="Duyệt ảnh của cảnh trước, studio mới cho dựng clip"' : ''}>${ban === 'lau' ? 'Vẫn đang chạy bên studio… xong sẽ tự hiện (có bước mất 5 phút)' : ban ? 'Đang chạy…' : cho ? `Bấm lần nữa để chạy${gia ? ` · khoảng ${tienDo(gia)}` : ''}` : `${ten}${n > 0 ? ` (${n})` : ''}${gia === 0 ? '' : gia == null ? ' · có tốn tiền' : ` · khoảng ${tienDo(gia)}`}`}</button>`
    + (E.loiBuoc?.k === k ? `<div class="bao">Studio không chạy bước này: ${esc(E.loiBuoc.loi)}</div>` : ''); }
/** thứ studio đang giữ về phim này sau mỗi lần đọc: ô ý tưởng, chữ ký dữ liệu (để vòng theo dõi biết có gì đổi) */
function datPhimThat(ds, tap) { SO = null; setTimeout(() => napSo(tap.id), 0); E.cho = ''; E.dangBuoc = {}; E.loiBuoc = null; E.goiY = null; E.nxSua = null; E.daSua = null; E.xuatThat = null; E.viecNx = 0; E.viecTs = 0; E.tuSua = null; E.qtMo = ''; dungTheo(); E.kb = { brief: tachBrief(tap.brief), giay: +tap.thoi_luong_s || 45 }; E.coSo = undefined; E.cs = { cauHoi: '', nguoi: [{}] }; E.chuKy = chuKy(ds, tap); E.qt = null; }
const chuKy = (ds, tap) => JSON.stringify([tap.kich_ban?.length, tap.video_url, tap.brief, tap.thu_nguoi_xem?.luc || tap.thu_nguoi_xem?.ma || '', ds.map((c) => [c.id, c.keyframe_url, c.video_url, c.video_cuoi_url, c.trang_thai, !!c.dang_sinh_anh, !!c.dang_sinh_giong, !!c.video_dang, c.thoai_url, (Array.isArray(c.thoai) ? c.thoai : []).map((x) => (x.url || '') + (x.loi || '').length).join(), c.phat_s, (c.hanh_dong || '').length, c.kiem_khung ? JSON.stringify(c.kiem_khung).length : 0, c.ky_thuat?.tra_phi ? 1 : 0, Array.isArray(c.keyframe_uv) ? c.keyframe_uv.length : 0])]);
/** đọc lại phim đang mở từ studio; `ep` = vẽ lại dù dữ liệu không đổi. Giữ kim, cảnh đang chọn, bố cục. */
async function taiLai(ep) { const t = D.that; if (!t) return;
  const [pd, ds] = await Promise.all([goi('docPhim', t.phim), goi('dsCanhS2', t.tap)]), tap = pd?.tap.find((x) => x.id === t.tap); if (!pd || !tap || D.that?.tap !== t.tap) return; napSo(t.tap);
  const moi = chuKy(ds, tap) + (pd.nhanVat || []).map((x) => x.anh_ref?.[0] || '').join(); if (!ep && moi === E.chuKy) return;
  const kim = E.t, chonCu = E.chon; D = tuStudio(pd, tap, ds); E.kb = { brief: E.kb.brief || tachBrief(tap.brief), giay: E.kb.giay }; E.chuKy = moi; E.qt = E.qt ? { ...E.qt, cu: true } : null; E.nk = null; E.nkCt = {}; E.lui = []; E.toi = [];
  E.t = Math.min(kim, Math.max(0, tong() - 0.01)); E.chon = chonCu && chonCu.id !== 'nhac' && canh(chonCu.id) ? chonCu : null; E.canhDang = null; if (!nguonCo().includes(E.nguon)) E.nguon = nguonDau();
  if (await apUvMoi()) return taiLai(true);
  if (xemQt()) napHd(true);
  await Promise.all([napQt(true), napMach()]); veD(); }
async function napQt(ep) { const t = D.that; if (!t) return; if (!ep && E.qt?.tap === t.tap && !E.qt.cu) return; const cu = E.qt?.tap === t.tap ? E.qt.ds : null; E.qt = { tap: t.tap, ds: cu, loi: '' };
  try { const [ds, g1, g2, cs] = await Promise.all([goi('quyTrinhTap', t.phim, t.tap), goi('uocTien', t.tap), goi('uocAm', t.tap), goi('docCoSoS2', t.tap).catch(() => null)]); if (D.that?.tap !== t.tap) return;
    E.coSo = cs || null; if (cs && !E.cs.cauHoi && !E.cs.nguoi.some((n) => n.ten || n.ngay)) E.cs = { cauHoi: cs.cau_hoi, nguoi: cs.nguoi.length ? cs.nguoi.map((n) => ({ ...n })) : [{}] };
    E.qt = { tap: t.tap, ds: ds || [], loi: ds ? '' : 'studio không tính được quy trình của tập này' }; E.gia = { anh1: g1?.anh1 || 0, giay1: g1?.giayDuyet ? g1.videoTong / g1.giayDuyet : 0, giong: g2?.giong ?? null, nhac: Object.values(g2?.nhac || {})[0] ?? null }; }
  catch (e) { E.qt = { tap: t.tap, ds: cu || [], loi: e.message }; }
  if (!ep && co('qt')) veQt(); }
/** vòng theo dõi việc đang chạy bên studio (vẽ ảnh, đọc lời, dựng clip, thử người xem, xuất): 7 giây đọc lại một lần, hết việc thì tự dừng */
let hTheo = 0, demTheo = 0;
const dungTheo = () => { clearInterval(hTheo); hTheo = 0; };
function theoDoi() { if (hTheo || !D.that) return; demTheo = 0; hTheo = setInterval(async () => {
  if (!D.that) return dungTheo(); const a = document.activeElement; if (E.chay || coSua() || (a && /TEXTAREA|INPUT/.test(a.tagName) && a.closest('#dung'))) return;   // đang phát / đang gõ: không vẽ lại dưới tay người dùng
  demTheo++;
  try { if (E.viecNx) { const v = await goi('docViecNen', { id: E.viecNx }); if (!v || v.trang_thai !== 'chay') { if (v?.trang_thai === 'loi') E.loiBuoc = { k: 'nx', loi: v.loi }; E.viecNx = 0; await taiLai(true); } }
    if (E.viecTs) { const v = await goi('docViecNen', { id: E.viecTs }); if (E.tuSua) E.tuSua.bao = v?.buoc || E.tuSua.bao;
      // studio khởi động lại giữa lượt (deploy) → máy tự chạy lại phần chữ (bỏ qua phần đã có), không bắt người dùng bấm; quá 3 lần mới báo lỗi
      if (v?.bi_ngat && E.tuSua && (E.tuSua.lanLai || 0) < 3) { const lan = (E.tuSua.lanLai || 0) + 1; E.viecTs = 0; await taiLai(true).catch(() => {}); await tuSuaNoiDung(D.that); if (E.tuSua) { E.tuSua.lanLai = lan; E.tuSua.bao = 'Studio vừa cập nhật bản mới giữa chừng, máy tự chạy tiếp…'; } }
      else if (!v || v.trang_thai !== 'chay') { if (v?.trang_thai === 'loi') E.loiBuoc = { k: 'tuSua', loi: v.loi }; E.viecTs = 0; await taiLai(true); } else veBuoc(); }
    if (E.xuatThat?.tt === 'chay') { const x = await goi('trangThaiXuat', E.xuatThat.job); E.xuatThat = { ...E.xuatThat, tt: x.trang_thai === 'xong' ? 'xong' : x.trang_thai === 'loi' ? 'loi' : 'chay', url: x.url, loi: x.loi }; if (E.xuatThat.tt !== 'chay') { await taiLai(true); if (E.xuat === 'that') vePhu(); } }
    await taiLai(false); } catch {}
  if (co('hd')) await napHd(true).catch(() => {});
  const con = (E.hd?.tong && (E.hd.tong.cho || E.hd.tong.chay)) || E.viecNx || E.viecTs || E.xuatThat?.tt === 'chay' || canhThat().some((c) => c.dang_sinh_anh || c.dang_sinh_giong || c.dang_sinh_sfx || c.video_dang);
  if ((!con && demTheo >= 3) || demTheo > 260) dungTheo(); window.aiChon?.(); }, 7000); }
const veMauTao = () => { const o = E.tao; if (!o) return ''; if (!o.mau) return '<span class="nho">Đang đọc danh sách mẫu…</span>'; if (!o.mau.length) return '<span class="nho">Studio không trả mẫu nào.</span>';
  return o.mau.map((m) => `<button type="button" class="bt${o.mauCho === m.key ? ' chinh' : ''}" data-d="taoMau" data-g="${esc(m.key)}" ${o.dang ? 'disabled' : ''} title="${esc(m.mo_ta)}">${o.mauCho === m.key ? `Bấm lần nữa để tạo · máy tách cảnh ngay, khoảng ${tienDo(GIA_CHU.tach * m.so_tap)}` : esc(m.nhan)}</button>`).join(''); };
const tenTuY = (y) => { const c = String(y || '').trim().split(/[\n.!?]/)[0].trim(); return c.length <= 60 ? c : `${c.slice(0, 60).replace(/\s+\S*$/, '')}…`; };   // người mới: tên video = câu đầu của ý tưởng
async function taoVideo(mau) { const o = E.tao; if (!o || o.dang) return; if (!mau && !o.ten.trim() && !(nguoiMoi() && o.y.trim())) { o.loi = nguoiMoi() ? 'gõ vài dòng: video nói về gì' : 'chưa đặt tên video'; return vePhu(); } o.dang = true; o.loi = ''; vePhu();
  try { let id, tap;
    if (mau) { id = await ghiSv('taoPhimMau', mau); tap = (await goi('docPhim', id))?.tap[0]?.id; }
    else { ({ phim: id, tap } = await ghiSv('taoPhimS2', { ten: o.ten.trim() || tenTuY(o.y), loai: o.loai, goi: o.goi, brief: o.y.trim(), giay: E.kb.giay })); if (o.y.trim()) E.kb = { brief: o.y.trim(), giay: E.kb.giay }; }
    if (!tap) throw new Error(`đã tạo phim #${id} nhưng chưa có tập; mở phim trong menu tên phim`);
    E.tao = null; E.bcUrl = 'lam'; E.kq = undefined; vePhu(); await moPhimThat(id, tap); if (mau || o.y.trim()) await tuSuaNoiDung(D.that); }   // có ý tưởng là máy tự làm liền phần chữ: kịch bản → cảnh → tự sửa (anh 30/11/2026)
  catch (e) { o.dang = false; o.loi = e.message; vePhu(); } }
async function taoTuTemplate() { const o = E.tao, t = o?.tpl; if (!t || !t.o || o.dang) return; if (!t.tenPhim.trim()) { o.loi = 'chưa đặt tên phim mới'; return vePhu(); } o.dang = true; o.loi = ''; vePhu();
  try { const r = await ghiSv('taoPhimTuTemplate', t.id, t.tenPhim.trim(), t.gt), tap = (await goi('docPhim', r.phimId))?.tap[0]?.id; if (!tap) throw new Error(`đã tạo phim #${r.phimId} nhưng chưa có tập`);
    E.tao = null; E.bcUrl = 'lam'; E.kq = undefined; vePhu(); await moPhimThat(r.phimId, tap); }
  catch (e) { o.dang = false; o.loi = e.message; vePhu(); } }
/** danh sách gói thể loại của studio trong hộp tạo: gõ là lọc (theo tên, nhóm, mô tả), xếp theo nhóm; bấm gói đang chọn lần nữa = bỏ chọn */
function veGoiTao() { const o = E.tao; if (!o) return ''; if (!o.goiDs) return '<span class="nho">Đang đọc thể loại…</span>'; const q = o.timGoi.trim().toLowerCase(), ds = o.goiDs.filter((g) => !q || `${g.ten} ${g.nhom} ${g.mo_ta}`.toLowerCase().includes(q));
  if (!ds.length) return '<span class="nho">Không có thể loại nào khớp.</span>';
  return [...new Set(ds.map((g) => g.nhom))].map((n) => `<span class="nho">${esc(n)}</span><div class="day-bt">${ds.filter((g) => g.nhom === n).map((g) => `<button type="button" class="bt" data-d="taoGoi" data-g="${esc(g.key)}" aria-pressed="${o.goi === g.key}" title="${esc(g.mo_ta)} · ${g.ti_le} · ${g.do_dai_s[0]}–${g.do_dai_s[1]} giây">${esc(g.ten)}</button>`).join('')}</div>`).join(''); }
async function napDoi() { if (!E.doi) return; try { const [ds, cr] = await Promise.all([goi('dsDoiS2'), goi('soCreditS2').catch(() => [])]); if (E.doi) { E.doi.ds = ds; E.doi.cr = cr || []; E.doi.loi = ''; } } catch (e) { if (E.doi) { E.doi.ds = E.doi.ds || []; E.doi.loi = e.message; } } vePhu(); }
// NGƯỜI MỚI = người trong đội (không phải quản trị), hoặc quản trị đang bật "Xem như người mới" để tự đi thử đúng lối của họ: danh sách chỉ có video
// chính mình tạo (không phim cũ của studio, không phim mẫu), không link sang studio, không mục Đội; vào là gặp video đang làm dở hoặc hộp tạo video.
// Quyền ở máy chủ không đổi theo nút này (quản trị vẫn là quản trị) — nút chỉ đổi thứ được BÀY ra, để thấy người mới kẹt ở đâu.
const laQtThat = () => !!E.nguoi && E.nguoi.role === 'admin', nguoiMoi = () => E.nhuMoi || (!!E.nguoi && E.nguoi.role !== 'admin');
const laQuanTri = () => !E.nhuMoi && (!E.nguoi || E.nguoi.role === 'admin');   // chưa biết là ai thì coi như quản trị (máy chủ vẫn tự chặn), biết rồi mới ẩn bớt
/** khung trống của người chưa có video nào (hoặc chưa mở video nào) */
const duAnTrong = () => ({ ...duAnCho(), ten: 'Chưa có video', cho: false, trongTrang: true });
/** màn bắt đầu của người mới: mở video mới sửa gần nhất của chính họ; chưa có cái nào thì mở hộp tạo video */
async function veNhaMoi() { const so = ++soMo; dungChay(); E.menu = null; E.dangMo = true; D = duAnTrong(); GOC = {}; NEN = {}; E.da = null; E.tap = null; E.qt = null; E.nk = null; E.lui = []; E.toi = []; E.chon = null; E.t = 0; E.canhDang = null; E.kq = undefined; if (E.man === 'dung') veD();
  try { const r = await goi('dsPhimS2', '', true); if (so !== soMo) return; E.dangMo = false; const p = r.ds.find((x) => x.tap_tom.length);
    if (p) return void moPhimThat(p.id, p.tap_tom[0].id); luu(); veD(); if (!E.tao) lamD('taoThat'); }
  catch (e) { if (so !== soMo) return; E.dangMo = false; luu(); veD(); bao(`Chưa mở được danh sách video của bạn: ${e.message}`, false, 15000); } }

// ── CƠ SỞ PHÂN TÍCH TỪ ASTROLAS (anh 20/11/2026): nhóm làm video chia sẻ chiêm tinh theo GÓC NHÌN CÁ NHÂN của từng người, lấy astrolas.com làm cơ sở
//    phân tích. Người làm video gõ câu muốn phân tích + (nếu có) ngày giờ nơi sinh của người / cặp họ nói tới → studio hỏi cầu nối của site
//    (phanTichAstrolasS2): site dựng lá số rồi trả bản phân tích có căn cứ, lưu theo tập. Lúc máy viết kịch bản, đề bài = ý tưởng của người làm video
//    + lời dặn "ngôi thứ nhất, giữ quan điểm của họ" + bản phân tích này (mọi vị trí sao phải lấy từ đây). Không hỏi thì kịch bản chỉ nói ở mức quan điểm.
const LOAI_MOI = [['short', 'Video ngắn', 'Dọc 9:16, dưới 2 phút, một ý rõ ràng cho TikTok, Reels, Shorts'], ['phim', 'Phim nhiều tập', 'Truyện có nhân vật, chia thành nhiều tập nối nhau'], ['quang_cao', 'Quảng cáo', 'Giới thiệu sản phẩm hay dịch vụ, kết bằng lời mời mua, đặt, ghé']];
const DAU_GHEP = '\n\n=== CÁCH KỂ (Studio 2 tự ghép, đừng sửa từ dòng này) ===\n';
const tachBrief = (s) => String(s || '').split(DAU_GHEP)[0];
// Team làm nhiều loại video (anh 23/11/2026): lời dặn "chia sẻ góc nhìn chiêm tinh" chỉ ghép vào đề bài khi video ĐÚNG là chiêm tinh —
// phim đã ghép cách kể từ trước, đã hỏi Astrolas, hoặc quản trị (luồng chiêm tinh cũ). Người mới làm video khác thì máy viết theo đúng ý tưởng của họ.
/** phim KỂ CHUYỆN (không ghép cách kể chiêm tinh, chưa có phân tích Astrolas): bước kịch bản có đấu ý + sổ sự thật — không phụ thuộc chế độ người mới / pro */
const keChuyen = (t) => !t?.coCachKe && !E.coSo?.phan_tich;
const laChiemTinh = (t) => !!t?.coCachKe || !!E.coSo?.phan_tich || !nguoiMoi();
function briefDayDu() { const c = E.coSo, ls = (c?.la_so || []).filter((x) => x.dung_duoc && (x.mat_troi || x.mat_trang));
  return E.kb.brief.trim() + DAU_GHEP + 'Đây là video CHIA SẺ GÓC NHÌN CÁ NHÂN về chiêm tinh: chính người làm video kể với người xem.\n'
    + '- Lời kể ngôi thứ nhất ("tôi") xuyên suốt, giọng trò chuyện, nói thẳng với người xem. KHÔNG dựng thành phim có nhân vật khác; KHÔNG bịa thêm người, tên riêng, đoạn hội thoại hay sự kiện đời tư nào mà người làm video không nêu ở trên.\n'
    + '- Mỗi cảnh là một ý họ chia sẻ, kèm hình minh hoạ được: người kể trong không gian đời thường của họ, màn hình lá số, hình tượng trưng cho vị trí sao đang nói tới.\n'
    + '- Các dữ kiện lá số lấy từ Astrolas (hành tinh, cung, nhà, góc chiếu, số độ) là căn cứ của video. Khi rút gọn, chia cảnh hay sửa lời vẫn phải GIỮ chúng trong lời kể: câu dài thì tách ra nhiều cảnh ngắn, không thay bằng câu chung chung.\n'
    + '- Lời là lời KỂ phủ lên hình minh hoạ, không phải thoại phim: không cần cận mặt người nói cho từng câu, không cần tình tiết hay cú lật.\n'
    + '- Giữ đúng quan điểm của họ; không nói thay "các nhà chiêm tinh", không hứa đoán tương lai.'
    + (c?.phan_tich ? `\n\nCƠ SỞ PHÂN TÍCH TỪ ASTROLAS (astrolas.com tính từ lá số thật). Mọi vị trí sao, cung, nhà, góc chiếu nhắc trong kịch bản PHẢI lấy từ phần này, không tự thêm, không đổi số:\n${ls.map((x) => `- ${x.ten || 'Lá số'}: Mặt Trời ${x.mat_troi}, Mặt Trăng ${x.mat_trang}${x.moc ? `, cung Mọc ${x.moc}` : ''}`).join('\n')}${ls.length ? '\n' : ''}${c.phan_tich}\n\nCâu kết: mời người xem tự xem lá số của họ trên astrolas.com.`
      : '\n\nChưa có bản phân tích Astrolas cho video này: không nêu vị trí sao cụ thể của ai, chỉ chia sẻ ở mức quan điểm cá nhân.'); }
function veCoSo() { const c = E.coSo, s = E.cs;
  return `<textarea id="csCauHoi" rows="2" placeholder="Bạn muốn Astrolas phân tích điều gì? Ví dụ: Sao Thổ ở nhà 7 nói gì về chuyện cưới muộn của người này">${esc(s.cauHoi)}</textarea>
    <span class="nho">Lá số của ai (bỏ trống nếu chỉ hỏi chung về một cung, một sao):</span>
    ${s.nguoi.map((n, i) => `<div class="cs-n"><input type="text" data-cs="ten" data-i="${i}" value="${esc(n.ten || '')}" placeholder="Tên" aria-label="Tên người ${i + 1}" autocomplete="off"><input type="date" data-cs="ngay" data-i="${i}" value="${esc(n.ngay || '')}" aria-label="Ngày sinh người ${i + 1}" title="Ngày sinh"><input type="time" data-cs="gio" data-i="${i}" value="${esc(n.gio || '')}" aria-label="Giờ sinh người ${i + 1}" title="Giờ sinh (không biết thì bỏ trống)"><input type="text" data-cs="noi" data-i="${i}" value="${esc(n.noi || '')}" placeholder="Nơi sinh: thành phố, nước" aria-label="Nơi sinh người ${i + 1}" autocomplete="off"></div>`).join('')}
    ${s.nguoi.length < 3 ? '<div><button type="button" class="bt" data-d="csThem">＋ Thêm một người (so hai lá số)</button></div>' : ''}
    <div class="qt-nut">${nutBuoc('astro')}</div>
    ${c ? `<div class="cs-kq">${c.la_so.filter((x) => x.dung_duoc && (x.mat_troi || x.mat_trang)).map((x) => `<span class="cs-ls" title="Lá số astrolas.com đã dựng cho người này">${esc(x.ten || 'Lá số')}: ☉ ${esc(x.mat_troi)} · ☽ ${esc(x.mat_trang)}${x.moc ? ` · Mọc ${esc(x.moc)}` : ''}</span>`).join('')}
      <details class="nk-ct" open><summary>Astrolas phân tích · ${gioVn(c.luc)}${c.usd ? ` · ${tienDo(c.usd * 100)}` : ''}</summary><pre>${esc(c.phan_tich)}</pre></details>
      ${c.nguon.length ? `<span class="nho">Nguồn: ${c.nguon.slice(0, 4).map((x) => `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.title)}</a>`).join(' · ')}</span>` : ''}</div>`
      : `<span class="nho">${c === undefined ? 'Đang đọc…' : 'Chưa hỏi Astrolas. Không hỏi thì kịch bản chỉ nói ở mức quan điểm, không nêu vị trí sao của ai.'}</span>`}`; }

// ── LƯU SỬA VỀ STUDIO (phim của studio): so từng cảnh với thứ studio đang giữ (NEN, đặt lúc đọc phim) → nút "Lưu về studio" trên thanh trên.
//    Lưu được: lời / thoại, chữ màn, giây phát, cỡ cảnh · góc · ống kính · chuyển động máy, thứ tự cảnh. Chưa lưu được từ đây (báo rõ khi lưu):
//    mô tả, tên cảnh, đoạn, tiếng động, cảm xúc, nhân vật có mặt, vào cảnh, thêm / xoá / tách cảnh — các thứ này studio giữ ở dạng khác (tiếng Anh, mã phân cảnh…).
let NEN = {}, THU_TU0 = [];
const nenCanh = (o) => ({ loi: o.loi, thoai: JSON.stringify(o.thoai), chu: o.chu, tg: o.tg, co: o.co, gm: o.gm, ong: o.ong, cd: o.cd, pd: o.pd || '', khac: JSON.stringify([o.mota, o.nhan, o.td, o.cx, o.viTri, o.nv, o.chuyen]) });
const N_CO = { 'Toàn': 'ws', 'Trung': 'ms', 'Trung cận': 'mcu', 'Cận': 'cu', 'Đặc tả': 'ecu' }, N_GOC = { 'Ngang': 'ngang', 'Thấp': 'thap', 'Cao': 'cao' }, N_ONG = { 'Rộng': 'rong', 'Chuẩn': 'chuan', 'Chân dung': 'chan_dung', 'Macro': 'macro' }, N_CD = { 'Đứng yên': 'tinh', 'Phóng gần': 'day', 'Lùi xa': 'lui', 'Lia ngang': 'lia' };
/** các cảnh có chỗ sửa lưu được: [{ id số của studio, d = đúng phần đổi gửi cho suaCanh }] */
function suaDs() { const ra = []; if (!D.that) return ra;
  for (const c of D.canh) { const g = GOC[c.id], n = NEN[c.id]; if (!g || !n) continue; const d = {};
    if (JSON.stringify(c.thoai) !== n.thoai) { const goc = Array.isArray(g.thoai) ? g.thoai : []; let i = 0; const moi = goc.map((x) => (x.loi ? (c.thoai[i] ? { ...x, loi: c.thoai[i++].cau } : (i++, null)) : x)).filter(Boolean);
      for (; i < c.thoai.length; i++) moi.push({ nhan_vat: c.thoai[i].ai === 'Lời dẫn' ? '' : c.thoai[i].ai, dien_xuat: '', loi: c.thoai[i].cau }); d.thoai = moi.map((x) => ({ nhan_vat: x.nhan_vat || '', dien_xuat: x.dien_xuat || '', loi: x.loi || '', ...(typeof x.tre === 'number' ? { tre: x.tre } : {}) })); }
    else if (!c.thoai.length && c.loi !== n.loi) d.loi_thoai = c.loi;
    if (c.chu !== n.chu) d.chu_man = c.chu;
    if ((c.pd || '') !== n.pd) d.phan_doan = c.pd || '';
    if (Math.abs(c.tg - n.tg) > 0.01 && !D.that.laMoc) d.phat_s = c.tg;
    const kt = {}; if (c.co !== n.co && N_CO[c.co]) kt.co_canh = N_CO[c.co]; if (c.gm !== n.gm && N_GOC[c.gm]) kt.goc = N_GOC[c.gm]; if (c.ong !== n.ong && N_ONG[c.ong]) kt.ong_kinh = N_ONG[c.ong]; if (c.cd !== n.cd && N_CD[c.cd]) kt.chuyen_dong = N_CD[c.cd];
    if (Object.keys(kt).length) d.ky_thuat = { ...(g.ky_thuat || {}), ...kt };
    if (Object.keys(d).length) ra.push({ id: g.id, d }); }
  return ra; }
/** thứ tự cảnh đổi (cùng tập cảnh như studio đang giữ) → danh sách id theo thứ tự mới; có thêm / mất cảnh thì không xếp */
function thuTuDoi() { const that = D.canh.filter((c) => GOC[c.id]).map((c) => c.id); if (that.length !== THU_TU0.length || that.length !== D.canh.length || that.every((id, i) => id === THU_TU0[i])) return null; return that.map((id) => GOC[id].id); }
function khongLuuDuoc() { const r = new Set(); if (!D.that) return ''; if (D.canh.some((c) => !GOC[c.id]) && !D.that.trong) r.add('cảnh mới thêm / tách'); if (THU_TU0.some((id) => !canh(id))) r.add('cảnh đã xoá');
  for (const c of D.canh) { const n = NEN[c.id]; if (n && JSON.stringify([c.mota, c.nhan, c.td, c.cx, c.viTri, c.nv, c.chuyen]) !== n.khac) r.add('mô tả, tên cảnh, tiếng động, cảm xúc, vào cảnh'); if (n && Math.abs(c.tg - n.tg) > 0.01 && D.that.laMoc) r.add('độ dài cảnh của video máy dựng'); }
  return [...r].join('; '); }
const coSua = () => !!D.that && !D.that.trong && (suaDs().length > 0 || !!thuTuDoi() || !!khongLuuDuoc());
function veLuuNut() { if (!D.that || D.that.trong) return ''; const n = suaDs().length + (thuTuDoi() ? 1 : 0), kl = khongLuuDuoc(); if (!n && !kl) return '';
  return `${n ? `<button type="button" class="bt chinh" data-d="luuVe" ${E.dangLuu ? 'disabled' : ''} title="Ghi lời, chữ màn, giây phát, máy quay, thứ tự cảnh về studio">${E.dangLuu ? 'Đang lưu…' : `Lưu ${n} chỗ sửa về studio`}</button>` : ''}${kl ? `<span class="thu canh" title="Chưa lưu được từ đây: ${esc(kl)}. Sửa các thứ này ở studio.">có chỗ sửa chưa lưu được</span>` : ''}<button type="button" class="bt" data-d="boSua" title="Bỏ mọi chỗ sửa chưa lưu, đọc lại phim từ studio">Bỏ sửa</button>`; }
const veLuu = () => { const el = $('#dLuu'); if (el) el.innerHTML = veLuuNut(); };
async function luuVeStudio() { const t = D.that; if (!t || E.dangLuu) return; const ds = suaDs(), tt = thuTuDoi(), kl = khongLuuDuoc(); if (!ds.length && !tt) return; E.dangLuu = true; veLuu(); let xong = 0;
  try { for (const x of ds) { await ghiSv('suaCanh', x.id, x.d); xong++; } if (tt) await ghiSv('xepCanh', t.tap, tt);
    E.dangLuu = false; await taiLai(true); bao(`Đã lưu về studio: ${ds.length} cảnh${tt ? ', thứ tự cảnh' : ''}.${kl ? ` Chưa lưu được từ đây: ${kl}.` : ''}`, false, kl ? 12000 : 5000); }
  catch (e) { E.dangLuu = false; veLuu(); bao(`Lưu dở dang (${xong}/${ds.length} cảnh đã ghi): ${e.message}`, false, 15000); } }
/** kết quả thử người xem của studio, đủ để người làm biết sửa gì: người xem kể lại, từng chỗ vấp kèm gợi ý sửa, cảnh rút ngắn được */
function veNx() { const x = D.that?.nx; if (!x) return ''; const dong = (c, s) => `<li><b>Cảnh ${+c.shot}</b> ${s}</li>`;
  return `<div class="qt-nx"><b>Người xem thử chấm ${+x.diem}/10${x.dat ? ' · đạt' : ' · cần từ 7'}${x.duyet_tay ? ' · bạn đã nhận kịch bản này' : ''}</b>`
    + (x.ke_lai ? `<p><i>Họ kể lại:</i> ${esc(x.ke_lai)}</p>` : '') + (x.khop === false && x.lech ? `<p><i>Lệch ý bạn:</i> ${esc(x.lech)}</p>` : '')
    + (x.cho_kho?.length ? `<details open><summary>${x.cho_kho.length} chỗ họ vấp, kèm gợi ý sửa</summary><ul>${x.cho_kho.map((c) => dong(c, `${esc(c.van_de)}<br><span class="nho">Gợi ý: ${esc(c.sua)}</span>`)).join('')}</ul></details>` : '')
    + (x.cat?.length ? `<details><summary>${x.cat.length} cảnh rút ngắn được</summary><ul>${x.cat.map((c) => dong(c, `bớt ${+c.bot_s} giây. ${esc(c.ly_do)}`)).join('')}</ul></details>` : '')
    + (E.nxSua?.tap === D.that.tap ? `<p class="qt-da-sua">Máy vừa sửa ${+E.nxSua.sua} cảnh, thêm ${+E.nxSua.them} cảnh${E.nxSua.ghi_chu ? `: ${esc(E.nxSua.ghi_chu)}` : ''}. Máy tự cho người xem chấm lại bản mới.</p>` : '') + '</div>'; }
/** từng mẫu của phim (người, bối cảnh, đồ vật): ảnh mẫu đang dùng + nút vẽ lại ảnh mẫu + nút vẽ lại các cảnh đang gắn mẫu đó */
// Widget Nhân vật, bối cảnh: mẫu của phim xếp theo loại, chỉ xem, không nút tốn tiền — ai cũng thấy, kể cả người mới (góp ý #giao-20261120T1813-chuyen-zm6w)
// Góp ý #1745: bấm một mẫu → mở chi tiết (ảnh lớn bấm để phóng to, mô tả sửa được, các cảnh dùng bấm để nhảy tới, nút vẽ lại ảnh mẫu); nút "＋ Thêm" tạo mẫu mới (0đ, ảnh vẽ sau bằng nút riêng)
const MU_LOAI = ['nhan_vat', 'boi_canh', 'dao_cu', 'san_pham'];
function veMuForm(x) { const moi = !x; return `<div class="mu-form" data-mu="${moi ? '' : x.id}">${moi ? `<label>Loại<select class="mu-loai">${MU_LOAI.map((k) => `<option value="${k}">${esc(S_VAI[k] || k)}</option>`).join('')}</select></label>` : ''}<label>Tên<input class="mu-ten" maxlength="60" value="${esc(x?.ten || '')}" placeholder="vd: Cô gái áo đỏ"></label><label>Mô tả <small>máy vẽ ảnh mẫu và mọi cảnh có mẫu này theo đúng mô tả</small><textarea class="mu-mt" rows="5" maxlength="1200" placeholder="Ngoại hình, tuổi, quần áo, chất liệu, ánh sáng…">${esc(x?.moTa || '')}</textarea></label><div class="qt-nut"><button type="button" class="bt chinh" data-d="muLuu">${moi ? 'Thêm mẫu' : 'Lưu mô tả'}</button><button type="button" class="bt" data-d="${moi ? 'muThem' : 'muSua'}" data-g="">Huỷ</button></div><p class="mu-loi" hidden></p></div>`; }
const muO = () => (co('mu') ? $('#dMu') : $('#dMuQt'));   // Pro: khung riêng; Gọn không có khung đó nên vẽ cùng nội dung vào mục Mẫu của Quy trình
const muDangGo = () => { const a = document.activeElement, o = muO(); return !!(a && o && o.contains(a) && /TEXTAREA|INPUT|SELECT/.test(a.tagName)); };   // chỉ tính ô đang gõ NẰM TRONG khung danh sách mẫu; gõ ở ngăn chi tiết bên phải (cũng .d-mu) không được chặn khung này vẽ lại
function veMu() { const o = muO(); if (!o) return; const ds = D.that?.mau || [];
  if (muDangGo()) return;   // đang gõ trong ô thêm / sửa mẫu: không vẽ lại dưới tay người dùng
  const dau = D.that ? `<div class="mu-dau"><button type="button" class="bt" data-d="muThem" data-g="${E.muThem ? '' : '1'}">${E.muThem ? 'Đóng' : '＋ Thêm nhân vật, bối cảnh, đồ vật'}</button></div>${E.muThem ? veMuForm(null) : ''}` : '';
  if (!ds.length) { E.muMo = null; veNgan(); o.innerHTML = dau + `<p class="mu-trong">${D.that ? 'Phim này chưa có nhân vật hay bối cảnh nào. Bấm Thêm ở trên, hoặc chờ máy tự tách khi kịch bản xong.' : 'Mở một phim của studio để xem nhân vật và bối cảnh của phim.'}</p>`; return; }
  const nhom = {}; for (const x of ds) (nhom[x.loai] ||= []).push(x);
  const thu = ['nhan_vat', 'boi_canh', 'dao_cu'], hang = (k) => (thu.indexOf(k) + 1) || 9;
  const ct = (x) => { const gs = new Set(canhMau(x.id)), cs = D.canh.filter((c) => gs.has(GOC[c.id]));   // canhMau trả bản ghi gốc (mã DB); nút cần cảnh trên màn để đánh số + nhảy tới
    return `<div class="mu-ct">${x.anh ? `<button type="button" class="mu-lon" data-d="muZoom" data-g="${x.id}" title="Bấm để phóng to"><img src="${esc(nho(x.anh, 640))}" alt="${esc(x.ten)}"></button>` : '<p class="mu-trong">Mẫu này chưa có ảnh. Bấm "Vẽ lại ảnh mẫu" để máy vẽ theo mô tả.</p>'}
    ${E.muSua === x.id ? veMuForm(x) : `<p class="mu-mota">${x.moTa ? esc(x.moTa) : '<i>chưa có mô tả</i>'}</p><div class="qt-nut"><button type="button" class="bt" data-d="muSua" data-g="${x.id}">Sửa tên, mô tả</button>${nutBuoc(`mauVe:${x.id}`)}${canhMau(x.id).length ? nutBuoc(`kfMau:${x.id}`) : ''}</div>`}
    ${x.loai === 'nhan_vat' ? veMuGiong(x) : ''}
    <h5>Cảnh dùng mẫu này</h5>${cs.length ? `<div class="mu-canh">${cs.map((c) => `<button type="button" class="bt" data-d="chonCanh" data-g="${c.id}">Cảnh ${vt(c.id) + 1}</button>`).join('')}</div>` : '<p class="mu-trong">Chưa cảnh nào dùng.</p>'}</div>`; };
  o.innerHTML = dau + Object.keys(nhom).sort((a, b) => hang(a) - hang(b)).map((k) => `<section class="mu-nhom"><h4>${esc(S_VAI[k] || k)} <small>${nhom[k].length}</small></h4>${nhom[k].map((x) => { const n = canhMau(x.id).length, mo = E.muMo === x.id; return `<button type="button" class="qt-mau-o mu-o${mo ? ' mo' : ''}" data-d="muMo" data-g="${x.id}" aria-expanded="${mo}">${x.anh ? `<img src="${esc(nho(x.anh, 320))}" alt="${esc(x.ten)}" loading="lazy">` : '<i>chưa có ảnh</i>'}<div><b>${esc(x.ten)}</b><small>${n ? `${n} cảnh dùng` : 'chưa cảnh nào dùng'} · ${mo ? 'thu gọn' : 'bấm xem chi tiết'}</small></div></button>`; }).join('')}</section>`).join(''); MU_CT = ct; veNgan(); }
/** GIỌNG của nhân vật trong khung chi tiết (góp ý #1782): giọng cố định đang gắn + nghe mẫu + ô chọn giọng (0đ). Danh sách giọng nạp lười một lần mỗi nhân vật. */
const GIONG_NV = {};
function veMuGiong(x) { const g = GIONG_NV[x.id];
  if (!g) { napGiongNv(x.id); return `<h5>Giọng</h5><p class="mu-trong">${x.giong ? `Giọng cố định: <b>${esc(x.giong)}</b>` : 'Đang đọc giọng…'}</p>`; }
  if (g.loi) return `<h5>Giọng</h5><div class="bao">Chưa đọc được giọng: ${esc(g.loi)}</div>`;
  const ten = (id) => g.ds.find((v) => v.id === id)?.ten || id;
  return `<h5>Giọng</h5><div class="mu-giong">${g.voice ? `<p>Giọng cố định cả phim: <b>${esc(ten(g.voice))}</b> <small>${esc(g.model)}</small></p>` : `<p class="mu-trong">Chưa gắn giọng. Lượt đọc lời đầu tiên máy tự chọn một giọng riêng (khác các nhân vật khác) rồi giữ cho cả phim. Muốn chắc thì chọn ở dưới.</p>`}
    ${g.mau ? `<audio controls preload="none" src="${esc(g.mau)}"></audio>` : g.voice ? '<p class="nho">Chưa có bản nghe mẫu cho giọng này.</p>' : ''}
    ${(() => { const da = loiDaThu(x.id); return da.length ? `<p class="nho">Lời đã thu${g.voice ? '' : ' (giọng máy đã dùng)'}:</p><div class="am-loi">${da.map((d) => `<div class="am-dong"><button type="button" class="am-nghe" data-d="amNghe" data-g="${esc(d.url)}" aria-pressed="${AM_NGHE.url === d.url && !AM_NGHE.a.paused}" title="Nghe dòng này">${AM_NGHE.url === d.url && !AM_NGHE.a.paused ? '■' : '▶'}</button><span>Cảnh ${esc(d.so)}: ${esc(d.cau)}</span></div>`).join('')}</div>` : ''; })()}
    ${g.ds.length ? `<label>Đổi giọng <small>0đ, áp cho các lượt đọc sau</small><select class="mu-giong-chon" data-nv="${x.id}"><option value="">Chọn giọng…</option>${g.ds.map((v) => `<option value="${esc(v.id)}"${v.id === g.voice ? ' selected' : ''}>${esc(v.ten)}</option>`).join('')}</select></label>` : '<p class="nho">Model giọng này không có danh sách giọng để chọn.</p>'}<p class="mu-loi" hidden></p></div>`; }
/** Những dòng nhân vật này đã thu tiếng (tối đa 3) — nghe được giọng máy đang dùng thật kể cả khi chưa gắn giọng cố định. */
function loiDaThu(id) { const ra = [];
  for (const c of D.canh) { const g = GOC[c.id]; if (!g) continue; for (const t of (Array.isArray(g.thoai) ? g.thoai : [])) { if (ra.length >= 3) return ra; if (t.url && t.loi && +nvTheoTen(t.nhan_vat || 'Lời dẫn', g)?.id === +id) ra.push({ url: t.url, cau: t.loi, so: vt(c.id) + 1 }); } }
  return ra; }
async function napGiongNv(id) { if (GIONG_NV[id] || napGiongNv.dang?.[id]) return; (napGiongNv.dang ||= {})[id] = 1;
  try { const g = await goi('giongNvS2', D.that.phim, id); GIONG_NV[id] = g || { loi: 'không thấy nhân vật trong phim này' }; } catch (e) { GIONG_NV[id] = { loi: e.message || 'lỗi mạng' }; }
  delete napGiongNv.dang[id]; veMu(); }
document.addEventListener('change', async (e) => { const s = e.target.closest?.('.mu-giong-chon'); if (!s || !s.value) return; const id = +s.dataset.nv, loi = s.closest('.mu-giong').querySelector('.mu-loi');
  s.disabled = true; loi.hidden = true;
  try { await ghiSv('chonGiongS2', D.that.phim, id, s.value); delete GIONG_NV[id]; bao('Đã gắn giọng cho nhân vật. Các lượt đọc lời sau dùng giọng này.', false, 6000); veMu(); }
  catch (er) { s.disabled = false; loi.textContent = 'Không lưu được giọng: ' + (er.message || er); loi.hidden = false; } });
function muZoom(x) { const z = document.createElement('div'); z.className = 'mu-zoom'; z.innerHTML = `<img src="${esc(x.anh)}" alt="${esc(x.ten)}"><p>${esc(x.ten)} · bấm ra ngoài hoặc Esc để đóng</p>`; const tat = () => { z.remove(); window.removeEventListener('keydown', esc1, true); }, esc1 = (e) => { if (e.key === 'Escape') { e.stopImmediatePropagation(); e.preventDefault(); tat(); } }; z.addEventListener('click', (e) => { e.stopPropagation(); tat(); }); window.addEventListener('keydown', esc1, true); document.body.append(z); }
async function muLuu(nut) { const f = nut.closest('.mu-form'), loi = f.querySelector('.mu-loi'), id = +f.dataset.mu || undefined;
  const d = { id, ten: f.querySelector('.mu-ten').value, mo_ta: f.querySelector('.mu-mt').value, loai: f.querySelector('.mu-loai')?.value };
  if (!d.mo_ta.trim()) { loi.textContent = 'Cần mô tả: máy vẽ ảnh mẫu và mọi cảnh có mẫu này theo mô tả.'; loi.hidden = false; return; }
  nut.disabled = true; loi.hidden = true;
  try { const moi = await ghiSv('luuMauS2', D.that.phim, d); E.muThem = false; E.muSua = null; E.muMo = id || moi; await taiLai(true); veMu(); bao(id ? 'Đã lưu mô tả. Bấm "Vẽ lại ảnh mẫu" nếu muốn ảnh theo mô tả mới.' : 'Đã thêm mẫu. Bấm "Vẽ lại ảnh mẫu" để máy vẽ ảnh cho mẫu này.', false, 8000); }
  catch (e) { loi.textContent = `Studio không lưu được: ${e.message}`; loi.hidden = false; nut.disabled = false; } }
function veMau() { if (!co('mu')) return '<div class="d-mu" id="dMuQt"></div>';   // Gọn: veQt vẽ xong thì veMu đổ khung chi tiết vào đây
  const ds = D.that?.mau || []; if (!ds.length) return '';
  return `<details class="nk-ct qt-mau" open><summary>${ds.length} mẫu của phim: vẽ lại từng mẫu</summary>${ds.map((x) => `<div class="qt-mau-o">${x.anh ? `<img src="${esc(nho(x.anh, 320))}" alt="" loading="lazy"${tqAttr(`Ảnh mẫu ${x.ten}`, ['mau', x.id])}>` : '<i>chưa có ảnh</i>'}<div><b>${esc(x.ten)}</b><small>${S_VAI[x.loai] || x.loai}${canhMau(x.id).length ? ` · ${canhMau(x.id).length} cảnh dùng` : ' · chưa cảnh nào dùng'}</small><div class="qt-nut">${nutBuoc(`mauVe:${x.id}`)}${canhMau(x.id).length ? nutBuoc(`kfMau:${x.id}`) : ''}</div></div></div>`).join('')}</details>`; }
// THANH 5 CHẶNG cho người mới (anh 23/11/2026): danh sách Quy trình có ~20 mục, người mới không biết mình đang ở đâu → gom thành 5 chặng
// theo đúng khoá quy trình studio trả về; chặng đạt khi mọi mục của nó đạt; bấm chặng = mở mục đầu tiên chưa đạt trong chặng đó.
const CHANG = [['Kịch bản', ['brief', 'truyen', 'kich_ban', 'nguoi_xem', 'phan_canh', 'shot_list']], ['Nhân vật & bối cảnh', ['phong_cach', 'mau_doi_tuong', 'mau_boi_canh']],
  ['Ảnh & clip', ['keyframe', 'clip']], ['Giọng & nhạc', ['giong', 'tieng', 'nhac', 'sfx']], ['Xuất', ['chuyen_canh', 'logo', 'xuat']]];
function veTienDo(t) { const ds = t.trong ? [] : E.qt?.ds; if (!t.trong && !ds) return '';
  const ok = Object.fromEntries((ds || []).map((m) => [m.key, m.ok])), nC = canhThat().length; if (!t.trong) { ok.clip = nC > 0 && canhThat().every((c) => c.video_url || c.video_cuoi_url); if (!('xuat' in ok)) ok.xuat = !!t.xuatUrl; }
  let dang = -1; const ch = CHANG.map(([ten, ks], i) => { const co = t.trong ? [] : ks.filter((k) => k in ok), xong = !t.trong && co.length > 0 && co.every((k) => ok[k]); if (!xong && dang < 0) dang = i; return { ten, xong, mo: co.find((k) => !ok[k]) || '' }; });
  return `<ol class="qt-tien" aria-label="Tiến độ video">${ch.map((c, i) => `<li class="${c.xong ? 'xong' : i === dang ? 'dang' : ''}">${c.mo && i <= dang + 1 ? `<button type="button" ${c.mo === 'xuat' ? 'data-d="xuat"' : `data-d="qtMo" data-g="${c.mo}"`}>` : '<span>'}<i>${c.xong ? '✓' : i + 1}</i>${c.ten}${c.mo && i <= dang + 1 ? '</button>' : '</span>'}</li>`).join('')}</ol>${dang >= 0 ? `<span class="nho">Đang ở chặng ${dang + 1}/5: ${CHANG[dang][0]}.</span>` : '<span class="nho">Đủ 5 chặng — video đã xuất.</span>'}`; }
/** BÁO GIÁ PHẦN HÌNH (anh 30/11/2026: "phần sinh ảnh khung và clip thì chờ báo giá credits rồi mới"): phần chữ máy tự làm xong, tập chưa có ảnh nào
 *  → hiện giá ảnh khung + clip cho cả tập; máy KHÔNG tự sinh, người dùng bấm nút (nút vẫn hỏi lại một lần như mọi bước tốn tiền). */
function veBaoGia() {
  const ds = canhThat(), kf = canhThieu('kf'); if (!ds.length || kf.length < ds.length) return '';
  const giay = ds.reduce((a, c) => a + (+c.thoi_luong_s || 0), 0), g = E.gia;
  const gKf = giaBuoc('kf'), tKf = !g ? 'đang tính…' : gKf ? `khoảng ${tienDo(gKf)}` : `chưa ước được ${xemQt() ? 'tiền' : 'credits'}`;
  const tClip = xepHang() ? `khoảng ${tienVnd(2550 * ds.length)} khi lô H3 chạy trên máy thuê (3 bản mỗi cảnh, máy chọn bản tốt nhất)` : !g ? 'đang tính…' : g.giay1 ? `khoảng ${tienDo(g.giay1 * giay)}` : `chưa ước được ${xemQt() ? 'tiền' : 'credits'}`;
  return `<div class="qt-buoc qt-gia"><h3>Báo giá phần hình</h3><span class="nho">Phần chữ máy đã tự làm. Ảnh và clip tốn ${xemQt() ? 'tiền' : 'credits'} nên máy chờ bạn xem giá rồi bấm.</span>
    <p><b>Ảnh khung</b> · ${kf.length} cảnh · ${tKf}</p><div class="qt-nut">${nutBuoc('kf')}</div>
    <p><b>Clip</b> · ${ds.length} cảnh, ${Math.round(giay)} giây · ${tClip}. Dựng sau khi ảnh đã duyệt.</p></div>`;
}
/** BẢNG ĐẤU Ý + SỔ SỰ THẬT + RÀ CẢ BỘ + VIẾT NHIỀU TẬP — mọi việc máy tự làm ở bước kịch bản đều có chỗ xem và bấm tay */
function veTuyen(t) { const ty = t.tuyen || {}, ds = Array.isArray(ty.y) ? ty.y : [], chon = ty.chon ?? (ds.length ? 0 : -1); let h = '';
  if (ds.length) h += `<details class="nk-ct"${t.kichBan ? '' : ' open'}><summary>Bảng đấu ý tưởng (${ds.length} ý)</summary>${ty.ly ? `<p class="nho">${esc(ty.ly)}</p>` : ''}${ds.map((y, i) => `<div class="qt-y"><b>${i + 1}. ${esc(y.ten)}</b> <span class="nho">Elo ${Math.round(+y.elo || 0)}${i === chon ? ' · đang dùng' : ''}</span><br>${esc(y.logline)}${y.nut ? `<br><span class="nho">Nút: ${esc(y.nut)}</span>` : ''}${i === chon ? '' : `<div class="qt-nut">${nutBuoc(`vietY:${i}`)}</div>`}</div>`).join('')}</details>`;
  const so = ty.so; if (so || t.kichBan) { const o = so || {}, o4 = [['su_that', 'Sự thật đã chốt sau tập này'], ['gai_mo', 'Chi tiết gài, chưa trả lời'], ['gai_tra', 'Chi tiết gài của tập trước, tập này đã trả'], ['mo_tip', 'Mô-típ tập này dùng (tập sau tránh lặp)']];
    h += `<details class="nk-ct"><summary>Sổ sự thật của tập (tập sau đọc sổ này)</summary>${o4.map(([k, n]) => `<label class="nho">${n} · mỗi dòng một ý</label><textarea id="so_${k}" rows="3">${esc((o[k] || []).join('\n'))}</textarea>`).join('')}<div class="qt-nut"><button type="button" class="bt" data-d="soLuu">Lưu sổ</button></div></details>`; }
  if (ty.ra_ca_bo) h += `<details class="nk-ct"><summary>Rà cả bộ (máy rà mỗi 10 tập)</summary><pre>${esc(Object.entries(ty.ra_ca_bo).map(([k, v]) => `${k}:\n${(Array.isArray(v) ? v : [v]).map((x) => `- ${typeof x === 'string' ? x : JSON.stringify(x)}`).join('\n')}`).join('\n\n'))}</pre></details>`;
  h += `<details class="nk-ct"><summary>Viết nhiều tập liền</summary><span class="nho">Máy tạo tập mới, đấu ý, viết, ghi sổ cho từng tập, lấy ý tưởng chung ở mục Ý tưởng.</span>${E.viecVn ? `<div class="qt-chay"><i></i>${esc(E.viecVn.bao)}</div>` : `<label class="nho">Số tập <input id="qtSoTap" type="number" min="1" max="20" value="${E.kb.soTap || 3}" style="width:4em"></label><div class="qt-nut">${nutBuoc('vietN')}</div>`}</details>`;
  return h; }
async function luuSoTay() { const t = D.that; if (!t?.tap) return; const doc = (k) => ($(`#so_${k}`)?.value || '').split('\n').map((x) => x.trim()).filter(Boolean);
  try { await ghiSv('suaSoTapS2', t.tap, { su_that: doc('su_that'), gai_mo: doc('gai_mo'), gai_tra: doc('gai_tra'), mo_tip: doc('mo_tip') }); bao('Đã lưu sổ sự thật của tập.'); await taiLai(true); } catch (e) { bao(`Không lưu được sổ: ${e.message}`, true, 9000); } }
let hVn = 0; function theoVn() { clearInterval(hVn); if (!E.viecVn?.id) return; hVn = setInterval(async () => { const v = await goi('docViecNen', { id: E.viecVn.id }).catch(() => null);
  if (v?.trang_thai === 'chay') { E.viecVn.bao = `Máy đang viết: ${v.buoc || '…'}`; return veQt(); }
  clearInterval(hVn); const loi = v?.trang_thai === 'loi' ? v.loi : ''; E.viecVn = null; bao(loi ? `Viết nhiều tập dừng: ${loi}` : 'Máy viết xong các tập mới. Mở tập ở danh sách tập.', !!loi, 12000); veQt(); }, 8000); }
function veQt() {
  if (!co('mu') && muDangGo()) return;   // Gọn: đang gõ ô thêm / sửa mẫu nằm trong Quy trình thì không vẽ lại cả khung dưới tay người dùng
  const el = $('#dQt'), t = D.that; if (!t) { el.innerHTML = D.trongTrang ? `<div class="qt-trong"><b>${E.dangMo ? 'Đang mở…' : 'Bắt đầu video đầu tiên'}</b><span class="nho">Chọn loại video, kể ý tưởng bằng lời thường. Máy viết kịch bản rồi chia thành cảnh; bạn duyệt từng bước: ảnh, giọng đọc, nhạc, rồi xuất video.</span><button type="button" class="bt chinh" data-d="taoThat">＋ Tạo video mới</button></div>` : '<div class="trong-w sang">Quy trình chỉ có ở phim của studio.<br>Bấm ＋ trên thanh trên để tạo video mới.</div>'; return; }
  if (E.qt?.tap !== t.tap || E.qt.cu) napQt();
  const lk = '', nut = (ds) => `<div class="qt-nut">${ds.map(nutBuoc).join('')}</div>`;
  const kb = t.kichBan ? `<details class="nk-ct"${t.trong ? ' open' : ''}><summary>Kịch bản đang có</summary><pre>${esc(t.kichBan)}</pre></details>` : '';
  const yTuong = `<textarea id="qtBrief" rows="4" placeholder="${laChiemTinh(t) ? 'Bạn muốn chia sẻ điều gì về chiêm tinh, bạn nghĩ gì về nó? Kể theo trải nghiệm và quan điểm của chính bạn' : 'Video nói về gì, cho ai xem, xem xong người ta nhớ điều gì. Viết bằng lời thường, vài dòng là đủ'}">${esc(E.kb.brief)}</textarea>${hg('Dài', `<div class="day-bt">${[30, 45, 60, 90, 120].map((s) => `<button type="button" class="bt" data-d="qtGiay" data-g="${s}" aria-pressed="${E.kb.giay === s}">${s}s</button>`).join('')}</div>`)}`;
  let h = `<div class="qt-dau"><b>${t.trong ? 'Bắt đầu video mới' : 'Quy trình của tập'}</b><span class="nho">${t.trong || !E.qt?.ds ? '' : `${E.qt.ds.filter((m) => m.ok).length}/${E.qt.ds.length} mục đạt`}</span><button type="button" class="bt hd-mo" data-d="cnBat" title="Mở widget Cẩm nang: quy trình sản xuất theo từng loại video, từng bước bấm ở đâu, tốn bao nhiêu">Cẩm nang</button>${t.trong ? '' : `<button type="button" class="bt hd-mo" data-d="hdBat" id="qtHd" title="Mở widget Hàng đợi: mọi việc sinh ảnh, clip, tiếng của phim, lỗi và tiền">${nhanHd()}</button>`}<button type="button" class="bt ic-bt" data-d="qtTai" title="Đọc lại từ studio" aria-label="Đọc lại từ studio">↻</button></div>`;
  if (E.viecNx) h += '<div class="qt-chay"><i></i>Máy đang thử làm người xem…</div>';
  if (E.tuSua?.tap === D.that?.tap) h += E.viecTs ? `<div class="qt-chay"><i></i>Máy đang tự sửa nội dung vừa sinh${E.tuSua.bao ? ` · ${esc(E.tuSua.bao)}` : '…'}</div>` : (E.tuSua.bao ? `<p class="qt-da-sua">${esc(E.tuSua.bao)}</p>` : '');
  if (!E.viecTs) h += veBaoGia();
  if (E.qt?.loi) h += `<div class="bao">Không đọc được quy trình: ${esc(E.qt.loi)}</div>`;
  const ct = laChiemTinh(t), astro = ct ? '' : `<details class="nk-ct"><summary>Video về chiêm tinh? Thêm căn cứ từ Astrolas (không bắt buộc)</summary>${veCoSo()}</details>`;
  if (nguoiMoi()) h += veTienDo(t);
  if (t.trong) h += ct ? `<div class="qt-buoc"><h3>1 · Góc nhìn của bạn</h3>${yTuong}${nut(['brief'])}</div>
    <div class="qt-buoc"><h3>2 · Cơ sở từ Astrolas</h3>${veCoSo()}</div>
    <div class="qt-buoc"><h3>3 · Kịch bản</h3>${kb || '<span class="nho">Chưa có kịch bản. Máy viết theo góc nhìn của bạn, lấy phần Astrolas phân tích làm căn cứ, rồi tự chấm.</span>'}${keChuyen(t) ? `<div class="day-bt"><span class="nho">Cách viết:</span><button type="button" class="bt" data-d="kbDau" data-g="1" aria-pressed="${E.kb.dau !== false}" title="Máy nghĩ 6 hướng, hội đồng 4 vai người đọc đấu loại, viết ý thắng">Máy đấu 6 ý</button><button type="button" class="bt" data-d="kbDau" data-g="0" aria-pressed="${E.kb.dau === false}" title="Viết đúng ý bạn gõ ở mục Ý tưởng, vẫn đọc và ghi sổ sự thật">Đúng ý tôi gõ</button></div>` : ''}${nut(['viet'])}${keChuyen(t) ? veTuyen(t) : ''}</div>
    <div class="qt-buoc"><h3>4 · Tách thành cảnh</h3>` : `<div class="qt-buoc"><h3>1 · Ý tưởng</h3>${yTuong}${nut(['brief'])}${astro}</div>
    <div class="qt-buoc"><h3>2 · Kịch bản</h3>${kb || '<span class="nho">Chưa có kịch bản. Máy viết theo ý tưởng và độ dài bạn chọn, rồi tự chấm.</span>'}
      ${keChuyen(t) ? `<div class="day-bt"><span class="nho">Cách viết:</span><button type="button" class="bt" data-d="kbDau" data-g="1" aria-pressed="${E.kb.dau !== false}" title="Máy nghĩ 6 hướng, hội đồng 4 vai người đọc đấu loại, viết ý thắng">Máy đấu 6 ý</button><button type="button" class="bt" data-d="kbDau" data-g="0" aria-pressed="${E.kb.dau === false}" title="Viết đúng ý bạn gõ ở mục Ý tưởng, vẫn đọc và ghi sổ sự thật">Đúng ý tôi gõ</button></div>` : ''}${nut(['viet'])}${keChuyen(t) ? veTuyen(t) : ''}</div>
    <div class="qt-buoc"><h3>3 · Tách thành cảnh</h3><span class="nho">Máy chia kịch bản thành từng cảnh có hình, lời, cỡ máy. Xong thì cảnh hiện lên timeline và các bước kế mở ra ở đây.</span>${t.kichBan ? nut(['tach']) : '<span class="nho">Cần có kịch bản trước.</span>'}</div>`;
  else if (!E.qt?.ds) h += '<span class="nho">Đang đọc quy trình từ studio…</span>';
  else { const ds = E.qt.ds, mo = E.qtMo || ds.find((m) => !m.ok)?.key || '', coClip = canhThat().filter((c) => c.video_url || c.video_cuoi_url).length, CONG = { keyframe: 'vẽ ảnh', video: 'dựng clip', xuat: 'xuất' };
    for (const nhom of ['Tiền kỳ', 'Sản xuất', 'Hậu kỳ']) { h += `<h3>${nhom}</h3>`;
      for (const m of ds.filter((x) => x.nhom === nhom)) { const dangMo = mo === m.key;
        h += `<div class="qt-m ${m.ok ? 'xong' : m.cong ? 'loi' : 'bao'}${dangMo ? ' mo' : ''}"><button type="button" data-d="qtMo" data-g="${m.key}" aria-expanded="${dangMo}"><i></i><b>${esc(m.ten)}${giaiQt(m.key)}</b>${m.ok ? '' : `<span class="so">${m.thieu.length}</span>`}${!m.ok && m.cong ? `<u title="Chưa đạt thì studio không cho ${CONG[m.cong]}">chặn ${CONG[m.cong]}</u>` : ''}</button>`
          + (dangMo ? `<div class="qt-mo">${m.thieu.length ? `<ul>${m.thieu.slice(0, 5).map((x) => `<li>${esc(x)}</li>`).join('')}${m.thieu.length > 5 ? `<li>và ${m.thieu.length - 5} chỗ nữa</li>` : ''}</ul>` : ''}<span class="nho">${QT_MAY_TU.has(m.key) ? (m.ok ? 'Máy đã làm xong mục này.' : 'Máy tự sửa mục này (chạy nền ngay sau khi tách cảnh) — không cần bấm gì.') : esc(m.lam)}</span>${m.key === 'brief' ? (ct ? `${yTuong}<h3>Cơ sở từ Astrolas</h3>${veCoSo()}` : yTuong + astro) : ''}${m.key === 'kich_ban' ? kb : ''}${m.key === 'nguoi_xem' ? veNx() : ''}${m.key === 'mau_doi_tuong' ? veMau() : ''}${(m.key === 'keyframe' || m.key === 'clip') && /khuôn "/.test(E.loiBuoc?.loi || '') ? `<span class="nho">Studio đang ép các cảnh theo khuôn dựng của phim truyện. Video chia sẻ góc nhìn không cần khuôn đó:</span>${nut(['boKhuon'])}` : ''}
            ${m.key === 'kich_ban' && keChuyen(t) ? `<div class="day-bt"><span class="nho">Cách viết:</span><button type="button" class="bt" data-d="kbDau" data-g="1" aria-pressed="${E.kb.dau !== false}" title="Máy nghĩ 6 hướng, hội đồng 4 vai người đọc đấu loại, viết ý thắng">Máy đấu 6 ý</button><button type="button" class="bt" data-d="kbDau" data-g="0" aria-pressed="${E.kb.dau === false}" title="Viết đúng ý bạn gõ ở mục Ý tưởng, vẫn đọc và ghi sổ sự thật">Đúng ý tôi gõ</button></div>${veTuyen(t)}` : ''}${m.key === 'phong_cach' && E.goiY ? `<div class="qt-goi-y"><b>Máy gợi ý</b><p>${esc(E.goiY.phong_cach)}</p>${nut(['pcDung'])}</div>` : ''}${E.daSua?.tap === t.tap && E.daSua.key === m.key ? `<p class="qt-da-sua">${esc(E.daSua.bao)}</p>` : ''}${m.ok || QT_NUT_RIENG.has(m.key) || QT_MAY_TU.has(m.key) ? '' : nut(['sua:' + m.key])}${NUT_QT[m.key] && !QT_MAY_TU.has(m.key) ? nut(NUT_QT[m.key]) : ''}${!NUT_QT[m.key] ? lk : ''}</div>` : '') + '</div>';
        if (m.key === 'giong') h += `<div class="qt-m ${coClip === canhThat().length ? 'xong' : 'thieu'}${mo === 'clip' ? ' mo' : ''}"><button type="button" data-d="qtMo" data-g="clip" aria-expanded="${mo === 'clip'}"><i></i><b>Dựng clip${giaiQt('clip')}</b><span class="so">${coClip}/${canhThat().length}</span></button>${mo === 'clip' ? `<div class="qt-mo"><span class="nho">Thứ tự: máy kiểm khung các ảnh → bấm Xuất video một lần (bản dựng từ ảnh, để nghe nhịp) → chốt nhịp → dựng clip cho cảnh đã duyệt ảnh. Bộ dựng lấy theo thiết lập của phim; clip đang chờ máy thì hiện "đang dựng" ở Nhật ký.</span>${canhThieu('lech').length ? `<details class="nk-ct"><summary>${canhThieu('lech').length} ảnh máy báo lệch so với kịch bản</summary><ul>${canhThieu('lech').map((c) => `<li><b>Cảnh ${Math.round(+c.thu_tu)}</b> ${esc((c.kiem_khung.loi || []).map((x) => x.mo_ta).join(' · ').slice(0, 420))}</li>`).join('')}</ul></details><span class="nho">Vẽ lại thì phải duyệt và kiểm lại ảnh mới; thấy máy báo quá tay thì nhận ảnh đang có.</span>` : ''}${nut(['kiemKhung', 'kfLech', 'khungNhan', 'animatic', ...(laQtThat() && canhThat().some((c) => !c.ky_thuat?.tra_phi && !c.ky_thuat?.vx?.uuid) ? ['traPhi'] : []), 'clip'])}${lk}</div>` : ''}</div>`; } }
    h += `<div class="qt-buoc"><h3>Xuất</h3>${E.xuatThat?.tt === 'chay' ? '<div class="qt-chay"><i></i>Studio đang ghép video…</div>' : ''}${E.xuatThat?.tt === 'loi' ? `<div class="bao">Xuất hỏng: ${esc(E.xuatThat.loi)}</div>` : ''}${nut(['xuat'])}${E.loiXuat ? `<span class="nho">Xem lại các clip studio nêu ở trên. Clip sai thật thì dựng lại cảnh đó; thấy máy soi báo quá tay thì:</span>${nut(['soiBo'])}` : ''}</div>`; }
  el.innerHTML = h; if (!co('mu')) veMu();
}

// Mỗi dòng Quy trình của tập có một dấu (i): rê chuột vào hiện một câu phần đó dùng để làm gì (card #1724 studio2)
const QT_GIAI = {
  brief: 'Bản giao việc của tập: muốn nói gì, cho ai xem, giọng phim thế nào. Mọi bước sau bám vào đây.',
  truyen: 'Các nhịp truyện chính (mở, dồn, lật, kết) để tập có xương sống trước khi viết lời.',
  kich_ban: 'Lời thoại và diễn biến từng đoạn, máy chấm điểm theo các tiêu chí của một kịch bản tốt.',
  nguoi_xem: 'Máy đóng vai người xem lần đầu, kiểm xem họ có hiểu và theo kịp câu chuyện không.',
  tham_khao: 'Câu chữ lấy từ quảng cáo mẫu đang chạy tốt, làm chỗ dựa cho lời của mình.',
  phan_canh: 'Chia kịch bản thành từng cảnh: ở đâu, ai, làm gì, nói gì.',
  phong_cach: 'Ánh sáng, bảng màu, chất hình chung của cả tập để mọi ảnh trông cùng một phim.',
  mau_doi_tuong: 'Ảnh mẫu của nhân vật / sản phẩm để máy vẽ giữ đúng mặt, đúng dáng ở mọi cảnh.',
  mau_boi_canh: 'Ảnh mẫu của từng bối cảnh để các cảnh cùng nơi trông giống nhau.',
  shot_list: 'Cỡ cảnh, góc máy, độ dài từng shot để hình có nhịp, không đều đều.',
  keyframe: 'Ảnh khung chính của từng shot; duyệt xong mới được dựng clip.',
  giong: 'Thu giọng đọc lời thoại trước, để clip dựng khớp đúng độ dài câu nói.',
  clip: 'Biến ảnh khung đã duyệt thành đoạn video chuyển động cho từng cảnh.',
  tieng: 'Máy nghe lại từng câu: không bị cắt, không chồng tiếng, đủ to để nghe rõ.',
  nhac: 'Nhạc nền của tập, đặt cả tập hoặc theo từng phân cảnh.',
  sfx: 'Tiếng động (bước chân, cửa, va chạm…) ở các điểm cắt để phim sống hơn.',
  chuyen_canh: 'Cách nối giữa hai shot (cắt thẳng, mờ dần…) ở các điểm cắt.',
  logo: 'Logo và lời kêu gọi hành động ở cuối video quảng cáo.',
};
const giaiQt = (k) => (QT_GIAI[k] ? ` <span class="qt-i" title="${esc(QT_GIAI[k])}" aria-label="${esc(QT_GIAI[k])}">i</span>` : '');

// ── NHẬT KÝ (chỉ phim thật): dải BƯỚC của cảnh đang ở kim — mỗi bước một đèn (xong / thiếu / hỏng / cần xem / đang chạy) — và các LƯỢT SINH của bước đó
//    đọc từ sổ lượt sinh của studio (nhatKyTap: bản gọn cả tập; nhatKyCanh: câu lệnh nguyên văn + tham số của một cảnh, chỉ tải khi mở một lượt).
const BUOC_NK = [['kb', 'Kịch bản', 'Kịch bản'], ['3d', '3D', '3D'], ['anh', 'Ảnh', 'Hình'], ['clip', 'Clip', 'Khung xem'], ['giong', 'Giọng', 'Giọng'], ['soat', 'Soát', 'Soát']];
const buocLuot = (j) => (j.loai === 'anh' ? 'anh' : j.loai === 'video' || j.loai === 'nang_cap' ? 'clip' : j.loai === 'am' ? 'giong' : 'soat');
const gioVn = (iso) => { const d = new Date(iso); if (Number.isNaN(+d)) return ''; const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', hour12: false }).formatToParts(d).map((x) => [x.type, x.value])); return `${p.hour}:${p.minute} ${p.day}/${p.month}`; };
/** đổi tỉ lệ khung của phim thật: ảnh khung chính và clip đã sinh theo tỉ lệ cũ → báo cảnh nào phải sinh lại + tiền ước, người bấm đồng ý mới vẽ lại (card #1735) */
const tiLeAnh = () => canhThat().filter((c) => c.keyframe_url), tiLeClip = () => canhThat().filter((c) => c.video_url || c.video_cuoi_url);
function veTiLe() { const g = E.tiLe; if (!g || !D.that) return '';
  const a = tiLeAnh(), v = tiLeClip(), so = (ds) => ds.map((c) => '#' + Math.round(+c.thu_tu)).join(', '), anh1 = E.gia?.anh1;
  const giaAnh = anh1 ? 'khoảng ' + tienDo(anh1 * a.length) : 'có tốn tiền, chưa ước được', giaClip = xepHang() ? `xếp hàng H3, khoảng ${tienVnd(2550 * v.length)} khi lô chạy` : E.gia?.giay1 ? 'khoảng ' + tienDo(E.gia.giay1 * v.reduce((t, c) => t + (+c.thoi_luong_s || 0), 0)) : 'có tốn tiền, chưa ước được';
  if (!a.length && !v.length) return `<div class="bao"><b>Đổi sang ${esc(g)}</b><span>Tập chưa có ảnh hay clip nào, đổi không tốn gì.</span><div class="day-bt"><button type="button" class="bt" data-d="tiLeDoi" data-g="0">Đổi tỉ lệ</button><button type="button" class="bt" data-d="tiLeHuy">Thôi</button></div></div>`;
  return `<div class="bao"><b>Đổi ${esc(D.tile)} → ${esc(g)}: phải sinh lại</b>${a.length ? `<span>${a.length} ảnh khung chính (cảnh ${so(a)}): vẽ lại ${giaAnh}</span>` : ''}${v.length ? `<span>${v.length} clip (cảnh ${so(v)}): dựng lại sau khi duyệt ảnh mới, ${giaClip}</span>` : ''}<span>Ảnh và clip cũ vẫn giữ trong lịch sử của cảnh.</span>
    <div class="day-bt">${a.length ? `<button type="button" class="bt" data-d="tiLeDoi" data-g="1">Đồng ý, đổi và vẽ lại ${a.length} ảnh</button>` : ''}<button type="button" class="bt" data-d="tiLeDoi" data-g="0">Chỉ đổi tỉ lệ, chưa sinh</button><button type="button" class="bt" data-d="tiLeHuy">Thôi</button></div></div>`; }
async function doiTiLe(veLai) { const t = D.that, g = E.tiLe; if (!t || !TILE[g]) return;
  if (coSua()) return bao('Có chỗ sửa chưa lưu. Bấm “Lưu về studio” trước rồi đổi tỉ lệ.', false, 9000);
  const ds = veLai ? tiLeAnh() : []; E.tiLe = '';
  try { await ghiSv('suaPhim', t.phim, { kinh_thanh: { ...t.kt, ti_le: g } }); D.tile = g; veD();
    if (ds.length) { bao(`Đã đổi sang ${g}. Đang gửi vẽ lại ${ds.length} ảnh…`, false, 9000); await lanLuot(ds, veLaiCanh); }
    await taiLai(true); bao(ds.length ? `Đã đổi sang ${g} và gửi vẽ lại ${ds.length} ảnh. Ảnh mới về sẽ tự thay; sau đó duyệt rồi dựng lại clip.` : `Đã đổi sang ${g}.`, false, 9000); }
  catch (e) { bao('Đổi tỉ lệ không được: ' + e.message, false, 12000); await taiLai(true).catch(() => {}); } veD(); }
/** TIỀN → CREDITS (anh 20/11/2026): người dùng (và quản trị khi tắt Chế độ quản trị) thấy credits, 1 credit = 0,1 cent; chế độ quản trị thấy tiền thật. */
const credit = (c) => (c > 0 ? `${Math.max(1, Math.ceil(c * 10)).toLocaleString('vi-VN')} credits` : '');
const tienDo = (c) => (!xemQt() ? credit(c) : c > 0 ? `$${(c / 100).toFixed(c < 1 ? 4 : c < 10 ? 3 : 2)}` : '');
const KHONG = () => (xemQt() ? '$0' : '0 credits');
const tienVnd = (d) => (xemQt() ? `${d.toLocaleString('vi-VN')}₫` : credit(d / 255));   // giá ghi bằng ₫ (máy thuê H3): 1 credit ≈ 25,5₫   // dưới 1¢ hiện bốn số lẻ, không thì bước rẻ thành "$0.000"
/** lượt còn "chờ / chạy" quá 20 phút coi là treo — không báo "đang chạy" khi máy không còn chạy thật */
const ttLuot = (j) => (j.trang_thai === 'xong' ? ['xong', 'xong'] : j.trang_thai === 'loi' ? ['loi', 'hỏng'] : Date.now() - Date.parse(j.luc) < 20 * 60e3 ? ['dang', 'đang chạy'] : ['thieu', 'không thấy kết quả']);
const luotCanh = (g) => (E.nk?.ds || []).filter((j) => j.canh_id === g.id);
function buocCanh(c) {
  const g = GOC[c.id]; if (!g) return null; const kx = g.khung_xam || null, js = luotCanh(g), cuoi = (b) => js.find((j) => buocLuot(j) === b), hong = (b) => cuoi(b)?.trang_thai === 'loi', chay = (b) => js.some((j) => buocLuot(j) === b && ttLuot(j)[0] === 'dang');
  const thieuKhung = (Array.isArray(kx?.kiem) ? kx.kiem : []).filter((k) => k.bat_buoc && !k.trong_khung).map((k) => k.nhan_vat);
  const cau = (Array.isArray(g.thoai) ? g.thoai : []).filter((t) => t.loi), coTieng = cau.filter((t) => t.url).length, coClip = !!(g.video_cuoi_url || g.video_url), soi = g.soi_clip && !g.soi_clip.bo_qua ? g.soi_clip.loi || [] : [];
  const tapMay = !D.canh.some((x) => x.vid) && !!D.vid;   // video máy dựng: cả tập là một video, không có clip / tiếng riêng từng cảnh
  return {
    kb: g.hanh_dong || g.loi_thoai || cau.length ? ['xong', 'Đã có hành động và lời của cảnh'] : ['thieu', 'Chưa viết hành động cho cảnh này'],
    '3d': !g.may_3d && !kx ? ['khong', 'Cảnh này không dựng 3D'] : thieuKhung.length ? ['loi', `Khung 3D thiếu: ${thieuKhung.join(', ')}`] : kx?.mau ? ['xong', 'Đã có khung 3D, đủ người cần thấy'] : ['thieu', 'Đã đặt máy nhưng chưa dựng khung 3D'],
    anh: chay('anh') || g.dang_sinh_anh ? ['dang', 'Đang vẽ ảnh'] : g.keyframe_url ? (hong('anh') ? ['bao', 'Đã có ảnh, nhưng lượt vẽ gần nhất bị hỏng'] : ['xong', 'Đã có ảnh']) : hong('anh') ? ['loi', 'Chưa có ảnh: lượt vẽ gần nhất bị hỏng'] : ['thieu', 'Chưa vẽ ảnh'],
    clip: chay('clip') || g.video_dang ? ['dang', `Đang dựng clip${g.video_dang?.ngan ? ` (${g.video_dang.ngan})` : ''}`] : coClip ? (hong('clip') ? ['bao', 'Đã có clip, nhưng lượt dựng gần nhất bị hỏng'] : ['xong', 'Đã có clip']) : hong('clip') ? ['loi', 'Chưa có clip: lượt dựng gần nhất bị hỏng'] : tapMay ? ['khong', 'Video này dựng cả tập một lần, không có clip riêng từng cảnh'] : ['thieu', 'Chưa dựng clip'],
    giong: !cau.length && !g.loi_thoai ? ['khong', 'Cảnh này không có lời'] : tapMay && !coTieng && !g.thoai_url ? ['khong', 'Video này đọc lời cả tập một lần, không có tiếng riêng từng cảnh'] : chay('giong') || g.dang_sinh_giong ? ['dang', 'Đang đọc lời'] : (cau.length ? coTieng === cau.length : !!g.thoai_url) ? ['xong', 'Đã có tiếng cho mọi câu'] : hong('giong') ? ['loi', 'Thiếu tiếng: lượt đọc gần nhất bị hỏng'] : ['thieu', cau.length ? `Mới có tiếng ${coTieng}/${cau.length} câu` : 'Chưa có tiếng'],
    soat: !coClip ? ['khong', 'Chưa có clip để soát'] : !g.soi_clip ? ['thieu', 'Clip chưa được máy soát'] : soi.length ? ['bao', `Máy soát thấy ${soi.length} điểm cần xem`] : ['xong', 'Máy soát không thấy lỗi'],
  };
}
let soNk = 0;
async function napNk() { if (!D.that || E.nk?.tap === D.that.tap) return; const so = ++soNk, tap = D.that.tap; E.nk = { tap, ds: null, loi: '' };
  try { const ds = await goi('nhatKyTap', tap); if (so !== soNk) return; E.nk = { tap, ds, loi: '' }; } catch (e) { if (so !== soNk) return; E.nk = { tap, ds: [], loi: e.message }; }
  if (D.that?.tap === tap && co('nk')) veNk(); }
async function napNkCanh() { const c = canhTai(Math.min(E.t, tong() - 0.001)).c, g = GOC[c.id]; if (!g || E.nkCt[g.id]) return; E.nkCt[g.id] = 'dang';
  try { const ds = await goi('nhatKyCanh', g.id); E.nkCt[g.id] = Object.fromEntries(ds.map((j) => [j.id, j])); } catch (e) { E.nkCt[g.id] = { loi: e.message }; }
  if (co('nk')) veNk(); }
// ── CẨM NANG (anh 20/11/2026: "cần 1 widget hay checklist về quy trình sx từng loại film, video như tài liệu tham khảo") ─────────────────────────────────────────
// Hai phần: (1) ĐỊNH DẠNG — đọc từ thư viện studio (camNangS2: gói thể loại, khung beat, cảm xúc người xem, luật dựng nhấn); (2) CÁC BƯỚC TRÊN STUDIO 2 — danh sách dưới
// đây, ghi theo lượt chạy thật phim #7999 (20/11/2026): nút nào, studio chặn gì, tiền và thời gian đã đo. `muc` = mục Quy trình của tập, để phim đang mở tự đánh dấu.
// `chi` = chỉ hiện cho nhóm đó ('goc' = chia sẻ góc nhìn có Astrolas · 'qc' = quảng cáo · 'phim' = phim truyện / mạng xã hội / kiến thức).
const CN_GOC = { key: 'goc_nhin', ten: 'Chia sẻ góc nhìn (có Astrolas)', ic: '🔭', nhom: 'Studio 2', mo_ta: 'Người làm video kể quan điểm của chính họ về chiêm tinh, lấy bản phân tích lá số của Astrolas làm căn cứ. Lời kể ngôi thứ nhất phủ lên hình minh hoạ, không dựng thành phim có nhân vật khác.', loai: 'short', ti_le: '9:16', do_dai_s: [30, 120], tham_chieu: 'Phim #7999 (20/11/2026) là bài làm thử đầu tiên của dạng này.', khung: null, khan_gia: [], luat: [] };
const CN_BUOC = [
  { ten: 'Ý tưởng', muc: ['brief'], lam: 'Gõ điều muốn nói và chọn độ dài. Đây là bản giao việc cho mọi bước sau.', o: 'Quy trình › Brief › "Lưu ý tưởng"', tien: 'không tốn tiền' },
  { ten: 'Cơ sở từ Astrolas', chi: 'goc', lam: 'Nêu câu hỏi, thêm ngày giờ nơi sinh nếu nói về một lá số cụ thể. Astrolas trả bản phân tích có vị trí sao thật; kịch bản chỉ được dùng dữ kiện từ đây.', o: 'Quy trình › Brief › "Hỏi Astrolas"', tien: 'khoảng $0.0003 một câu hỏi, gần 1 phút' },
  { ten: 'Kịch bản', muc: ['truyen', 'kich_ban'], lam: 'Máy viết kịch bản theo ý tưởng và khung truyện của định dạng. Studio tự chấm (logline, hook 3 giây đầu, đủ nhịp); điểm này để tham khảo, không chặn bước sau.', o: 'Quy trình › Kịch bản › "Máy viết kịch bản"', tien: 'thật 0,05¢, khoảng 2 phút' },
  { ten: 'Tách thành cảnh', muc: ['shot_list'], lam: 'Máy chia kịch bản thành từng cảnh: hình, lời, cỡ cảnh, máy quay, và tạo sẵn mẫu bối cảnh, đồ vật.', o: 'Quy trình › Kịch bản › "Máy tách thành cảnh"', tien: 'thật 0,06¢, khoảng 5 phút (nút giữ "vẫn đang chạy" rồi tự hiện kết quả)' },
  { ten: 'Người xem có hiểu không', muc: ['nguoi_xem'], lam: 'Máy đóng vai người xem, kể lại phim và chấm; cần từ 7/10. Chưa đạt thì cho máy sửa theo góp ý rồi thử lại, hoặc người làm nhận kịch bản khi thấy máy chấm sai.', o: 'Quy trình › Người xem hiểu phim', tien: 'thử 0,02¢ · sửa 0,03¢', chan: 'vẽ ảnh', luu: { goc: 'Máy chấm theo luật phim truyện (đòi cận mặt người nói, cú lật) nên dạng chia sẻ góc nhìn thường chỉ 5/10 dù người xem hiểu đúng ý. Máy sửa có thể làm rơi dữ kiện lá số: đọc lại lời sau khi sửa.' } },
  { ten: 'Phân cảnh', muc: ['phan_canh'], lam: 'Mỗi phân cảnh từ 3 cảnh trở lên cần một cảnh tổng thể cho biết ai ở đâu; cả tập cần có cảnh phản ứng và cảnh tâm trạng.', o: 'Quy trình › Phân cảnh › "Đặt shot tổng thể cho phân cảnh còn thiếu"', tien: 'không tốn tiền', chan: 'vẽ ảnh', luu: { qc: 'Quảng cáo không bị xét luật vai kể này.' } },
  { ten: 'Phong cách hình', muc: ['phong_cach'], lam: 'Chốt một phong cách cố định cho cả phim: chất liệu, màu, ánh sáng, ống kính.', o: 'Quy trình › Phong cách hình › "Máy gợi ý phong cách" rồi "Dùng gợi ý này"', tien: 'studio báo trước 3,7¢', chan: 'vẽ ảnh' },
  { ten: 'Mẫu nhân vật, sản phẩm, bối cảnh', muc: ['mau_doi_tuong', 'mau_boi_canh'], lam: 'Mỗi người, đồ vật, bối cảnh xuất hiện nhiều lần cần một ảnh mẫu để các cảnh vẽ giống nhau. Cảnh có người phải gắn mẫu người. Mô tả mẫu người nên ghi rõ người nước nào, tuổi, tóc, trang phục có màu.', o: 'Quy trình › Mẫu nhân vật › "Máy đề xuất nhân vật, bối cảnh" · "Gắn mẫu người vào các cảnh có người" · "Vẽ ảnh mẫu còn thiếu" · từng mẫu có "↻ Vẽ lại ảnh mẫu"', tien: 'đề xuất 0,1¢ · mỗi ảnh mẫu thật 0,77¢', chan: 'vẽ ảnh', luu: { qc: 'Quảng cáo: một sản phẩm, một người dùng, một bối cảnh; ảnh cảnh phải thấy đúng sản phẩm.', goc: 'Người kể nên là ảnh thật của chính người làm video; Studio 2 chưa có chỗ tải ảnh thật lên (studio thì có).' } },
  { ten: 'Ảnh từng cảnh', muc: ['keyframe'], lam: 'Vẽ ảnh cho mọi cảnh rồi duyệt. Studio có thể từ chối từng cảnh theo luật máy quay hoặc nhịp hình; lời từ chối ghi rõ cảnh nào, sửa gì. Vẽ lại một cảnh thì ảnh mới về tự được dùng, ảnh cũ vẫn nằm trong lưới để chọn lại.', o: 'Quy trình › Storyboard › "Vẽ ảnh các cảnh chưa có" · "Duyệt các ảnh đã có" · từng cảnh: Thuộc tính › tab Hình › "↻ Vẽ lại ảnh cảnh này"', tien: 'mỗi ảnh thật 0,77–1,5¢, 1–2 phút', chan: 'dựng clip', luu: { goc: 'Studio ép cảnh theo khuôn dựng phim truyện (Phát hiện, Vả mặt…): bấm "Bỏ khuôn dựng phim truyện của tập này".', phim: 'Khuôn dựng báo thiếu bước thì sửa vai kể của cảnh hoặc chèn cảnh ở studio.' } },
  { ten: 'Giọng đọc', muc: ['giong', 'tieng'], lam: 'Đọc mọi dòng lời. Studio tự chỉnh giây của cảnh theo độ dài câu đọc.', o: 'Quy trình › Giọng trước video › "Đọc lời cả tập" · từng cảnh: tab Hình › "↻ Đọc lại lời cảnh này"', tien: 'thật 5,3¢ cho 12 dòng', chan: 'dựng clip' },
  { ten: 'Nhạc nền', muc: ['nhac', 'sfx'], lam: 'Một bản nhạc nền cho cả tập.', o: 'Quy trình › Nhạc nền › "Sinh nhạc nền"', tien: 'thật 1,9¢', chan: 'xuất' },
  { ten: 'Kiểm khung và chốt nhịp', lam: 'Máy so từng ảnh với kịch bản và ảnh cảnh liền kề; ảnh lệch thì vẽ lại hoặc nhận. Sau đó xuất một bản dựng từ ảnh để nghe nhịp cả phim rồi chốt nhịp.', o: 'Quy trình › Dựng clip › "Máy kiểm khung các ảnh" · "Vẽ lại / Nhận các ảnh máy báo lệch" · "Xuất video" · "Chốt nhịp trước khi dựng clip"', tien: 'kiểm khung thật 0,06¢ cho 15 ảnh, khoảng 4 phút', chan: 'dựng clip' },
  { ten: 'Dựng clip', lam: 'Quản trị mở video trả phí cho tập, rồi xếp hàng các cảnh. Bộ H3 chạy trên máy thuê: tiến trình trên iMac tự thuê máy khi hàng lặng 4 phút, sinh 3 bản mỗi cảnh, studio soi và chọn bản tốt nhất.', o: 'Quy trình › Dựng clip › "Cho phép video trả phí cho tập này" · "Xếp hàng dựng clip bằng H3" · từng cảnh: tab Hình › "↻ Dựng clip cảnh này"', tien: 'xếp hàng không tốn tiền; lô H3 đo được khoảng 18 phút cho lượt đầu, giá máy 0,2–0,9$ một giờ', luu: { goc: 'Phim không dựng 3D: mỗi cảnh một clip câm dựng từ ảnh cảnh, lời kể ghép lúc xuất.' } },
  { ten: 'Xuất video', muc: ['chuyen_canh', 'logo'], lam: 'Studio ghép hình, giọng, nhạc. Cảnh chưa có clip thì dùng ảnh. Máy soi báo clip có lỗi thì dựng lại cảnh đó, hoặc nhận clip khi thấy máy báo quá tay.', o: 'Quy trình › Xuất › "Xuất video" · "Nhận các clip máy soi báo lỗi"', tien: 'không tốn tiền, khoảng 2 phút' },
  { ten: 'Theo dõi', lam: 'Mọi việc sinh ảnh, clip, tiếng đều vào Hàng đợi: đang chờ, đang chạy, lỗi nguyên văn, tiền thật từng việc và tổng tiền cả phim.', o: 'Quy trình › nút "Hàng đợi"', tien: '' },
];
const cnNhom = (g) => (g.key === 'goc_nhin' ? 'goc' : g.loai === 'quang_cao' ? 'qc' : 'phim');
async function napCn() { if (E.cn?.ds || E.cn?.dang) return; E.cn = { ...(E.cn || {}), dang: true };
  try { E.cn = { ...E.cn, ds: [CN_GOC, ...(await goi('camNangS2'))], dang: false, loi: '' }; } catch (e) { E.cn = { ...E.cn, ds: [CN_GOC], dang: false, loi: e.message }; }
  if (co('cn')) veCn(); }
function veCn() { const el = $('#dCn'); if (!E.cn?.ds) { el.innerHTML = '<span class="nho">Đang đọc cẩm nang từ thư viện của studio…</span>'; return void napCn(); }
  const ds = E.cn.ds, t = D.that, macDinh = t?.coCachKe ? 'goc_nhin' : ds.find((g) => g.key === t?.kt?.goi)?.key || (nguoiMoi() && ds.find((g) => cnNhom(g) === (t?.loaiPhim === 'quang_cao' ? 'qc' : 'phim'))?.key) || ds[0].key, g = ds.find((x) => x.key === (E.cn.goi || macDinh)) || ds[0], nh = cnNhom(g);
  const nhom = [...new Set(ds.map((x) => x.nhom))], qt = t && E.qt?.tap === t.tap && E.qt.ds ? Object.fromEntries(E.qt.ds.map((m) => [m.key, m.ok])) : null;
  const dau = (b) => { if (!qt || !b.muc) return ''; const ok = b.muc.every((k) => qt[k] !== false); return `<u class="${ok ? 'xong' : 'thieu'}">${ok ? 'phim này: đạt' : 'phim này: chưa đạt'}</u>`; };
  el.innerHTML = `<div class="qt-dau"><b>Cẩm nang sản xuất</b><span class="nho">chọn loại video</span></div>`
    + (E.cn.loi ? `<div class="bao">Không đọc được thư viện studio (${esc(E.cn.loi)}); chỉ còn dạng của Studio 2.</div>` : '')
    + nhom.map((n) => `<div class="cn-nhom"><small>${esc(n)}</small><div class="day-bt">${ds.filter((x) => x.nhom === n).map((x) => `<button type="button" class="bt" data-d="cnGoi" data-g="${x.key}" aria-pressed="${x.key === g.key}">${x.ic || ''} ${esc(x.ten)}</button>`).join('')}</div></div>`).join('')
    + `<div class="cn-the"><h3>${g.ic || ''} ${esc(g.ten)}</h3><p>${esc(g.mo_ta)}</p><span class="nho">Khung ${esc(g.ti_le)} · mỗi video ${g.do_dai_s[0]}–${g.do_dai_s[1]} giây${g.tham_chieu ? ` · Tham chiếu: ${esc(g.tham_chieu)}` : ''}</span>`
    + (g.khung ? `<details open><summary>Khung truyện: ${esc(g.khung.ten)} (${g.khung.beats.length} nhịp)</summary><ol>${g.khung.beats.map((b) => `<li><b>${esc(b.ten)}</b> ${esc(b.mo_ta)}</li>`).join('')}</ol></details>` : '')
    + (g.khan_gia.length ? `<details><summary>Cảm xúc người xem theo thời gian</summary><p>${g.khan_gia.map(esc).join(' → ')}</p></details>` : '')
    + (g.luat.length ? `<details><summary>${g.luat.length} luật dựng cần nhấn</summary><ul>${g.luat.map((l) => `<li><b>${esc(l.ten)}</b> ${esc(l.luat)}</li>`).join('')}</ul></details>` : '') + '</div>'
    + `<h3 class="cn-h">Các bước trên Studio 2</h3><ol class="cn-buoc">${CN_BUOC.filter((b) => !b.chi || b.chi === nh).map((b) => `<li><b>${esc(b.ten)}</b>${dau(b)}${b.chan ? `<i>chưa đạt thì studio chặn ${b.chan}</i>` : ''}<p>${esc(b.lam)}</p><span class="nho">Bấm ở: ${esc(b.o)}${b.tien ? ` · Tiền, thời gian: ${esc(b.tien)}` : ''}</span>${b.luu?.[nh] ? `<span class="cn-luu">${esc(b.luu[nh])}</span>` : ''}</li>`).join('')}</ol>`
    + '<span class="nho">Số tiền và thời gian là số đo thật ngày 20/11/2026 trên phim #7999; giá từng lượt xem ở Hàng đợi.</span>'; }
/** TIỀN THẬT KHI RÊ CHUỘT (chỉ quản trị thật): mọi thứ tốn tiền — ảnh cảnh, clip, lời đọc, nhạc, ảnh mẫu — có title ghi tổng tiền thật + từng lượt đã sinh ra nó
 *  (giờ, model, trạng thái, tiền, lỗi) đọc từ sổ việc của studio (E.hd, hangDoiS2). Sổ chưa đọc thì title nói đang đọc. Người dùng thường không thấy dòng này. */
const LOAI_TIP = { anh: ['anh'], clip: ['video'], giong: ['am'], td: ['am'], nhac: ['am'], mau: ['anh'] };
/** CHẾ ĐỘ QUẢN TRỊ (anh 20/11/2026: "thêm 1 option để chọn chế độ của admin riêng. Default vẫn như của mọi người"): mặc định TẮT — quản trị thấy giao diện như mọi người;
 *  bật công tắc trên thanh trên thì mới hiện tiền thật + các lượt sinh khi rê chuột. Người không phải quản trị không có công tắc. */
const xemQt = () => laQtThat() && !!E.qtXem;
/** các lượt sinh của một thứ (ảnh / clip / lời đọc của cảnh, nhạc, ảnh mẫu) trong sổ việc của phim; null = sổ chưa đọc xong */
function tipViec(kieu, id) { if (E.hd?.phim !== D.that?.phim) { if (!E.hdDang && D.that) { E.hdDang = 1; napHd(true).finally(() => { E.hdDang = 0; }); } return null; }   // một lượt đọc cho cả trang
  const cid = kieu === 'mau' ? null : GOC[id]?.id, la = LOAI_TIP[kieu] || [];
  return (E.hd.viec || []).filter((v) => la.includes(v.loai) && (kieu === 'mau' ? v.nhan_vat_id === +id : kieu === 'nhac' ? v.canh_id == null && v.nhan_vat_id == null && /nhạc|music/i.test(`${v.nhan} ${v.model}`) : v.canh_id === cid && (kieu === 'td' ? /^Âm thanh/.test(v.nhan) : kieu === 'giong' ? !/^Âm thanh/.test(v.nhan) : true))).sort((a, b) => a.id - b.id); }
const TIP_TEN = { anh: 'Ảnh', clip: 'Clip', giong: 'Lời đọc', td: 'Tiếng động', nhac: 'Nhạc nền', mau: 'Ảnh mẫu' };
/** ô thông tin quản trị: tiêu đề + mỗi phần một khối (tổng tiền, số lượt, bảng 8 lượt gần nhất: giờ · model · trạng thái · tiền, lỗi ở dòng riêng) */
function tipHtml(ten, phan) { const g = (x) => { const d = new Date(x); return Number.isNaN(d.getTime()) ? '' : d.toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' }); };
  return `<b class="tq-ten">${esc(ten)}</b>` + phan.map(([kieu, id]) => { const ds = tipViec(kieu, id);
    if (!ds) return `<div class="tq-p"><div class="tq-dau"><span>${TIP_TEN[kieu]}</span><i>đang đọc sổ việc…</i></div></div>`;
    const tong = ds.reduce((a, v) => a + v.cents, 0);
    return `<div class="tq-p"><div class="tq-dau"><span>${TIP_TEN[kieu]}</span><strong>${tienDo(tong) || KHONG()}</strong><i>${ds.length} lượt</i></div>`
      + (ds.length ? `<table>${ds.slice(-8).reverse().map((v) => `<tr class="${v.trang_thai}"><td>${g(v.luc)}</td><td>${esc((v.model || v.provider).replace(/^.*[:/]/, ''))}</td><td><u>${HD_TT[v.trang_thai] || esc(v.trang_thai)}</u></td><td>${v.cents ? tienDo(v.cents) : '—'}</td></tr>${v.loi ? `<tr class="tq-loi"><td colspan="4">${esc(v.loi.slice(0, 160))}</td></tr>` : ''}`).join('')}</table>${ds.length > 8 ? `<small>và ${ds.length - 8} lượt cũ hơn, xem ở Hàng đợi</small>` : ''}` : '<small>Chưa có lượt sinh nào trong 300 việc gần nhất của phim.</small>') + '</div>'; }).join(''); }
/** gắn vào phần tử: data-tq="tên|kiểu:id|kiểu:id" — chỉ khi bật chế độ quản trị */
const tqAttr = (ten, ...phan) => (xemQt() && D.that ? ` data-tq="${esc([ten, ...phan.map(([k, id]) => `${k}:${id ?? ''}`)].join('|'))}"` : '');
(() => { const o = document.createElement('div'); o.className = 'tq'; o.hidden = true; document.body.append(o); let dang = null;
  const dat = (e) => { const r = o.getBoundingClientRect(), x = Math.min(e.clientX + 14, innerWidth - r.width - 8), y = e.clientY + 16 + r.height > innerHeight ? e.clientY - r.height - 12 : e.clientY + 16; o.style.left = `${Math.max(8, x)}px`; o.style.top = `${Math.max(8, y)}px`; };
  const ve = (el) => { const [ten, ...ph] = el.dataset.tq.split('|'); o.innerHTML = tipHtml(ten, ph.map((x) => { const k = x.indexOf(':'); return [x.slice(0, k), x.slice(k + 1)]; })); };
  document.addEventListener('mouseover', (e) => { const el = e.target.closest?.('[data-tq]'); if (!el || !xemQt()) { if (dang && !el) { o.hidden = true; dang = null; } return; } if (el !== dang) { dang = el; ve(el); o.hidden = false; } dat(e); });
  document.addEventListener('mousemove', (e) => { if (dang) dat(e); });
  document.addEventListener('mousedown', () => { o.hidden = true; dang = null; });
  E.veTq = () => { if (dang && document.body.contains(dang)) ve(dang); else { o.hidden = true; dang = null; } }; })();
/** ÂM THANH NGAY TRÊN TIMELINE (anh 20/11/2026: "các phần âm thanh phải cho nút để sinh mới, sinh lại, modify với prompt thêm… ngay tại vị trí của chúng trên timeline"):
 *  bấm một clip lời đọc / tiếng động / thanh nhạc nền → hộp nổi sát clip đó: "＋ Sinh…" khi chưa có, "↻ Sinh lại…" khi đã có; bấm vào là ô yêu cầu thêm (không bắt buộc) + chi phí, rồi mới chạy.
 *  Hộp gắn vào body (timeline cuộn và cắt tràn), đặt lại vị trí khi cuộn timeline. */
const coGiong = (g) => !!(g && (g.thoai_url || (Array.isArray(g.thoai) ? g.thoai : []).some((x) => x.url)));
const amEl = () => (E.amL ? document.querySelector(E.amL === 'nhac' ? '#dTl .clip.nhac' : `#dTl .clip.${E.amL}[data-clip="${E.chon?.id}"]`) : null);
function veAm() { let o = document.getElementById('tlAm'); if (!o) { o = document.createElement('div'); o.id = 'tlAm'; o.className = 'tl-am'; o.hidden = true; document.body.append(o); }
  const l = E.amL, id = E.chon?.id, g = id && id !== 'nhac' ? GOC[id] : null, el = D.that && E.man === 'dung' ? amEl() : null;
  if (!el || (l !== 'nhac' && !g)) { o.hidden = true; o.innerHTML = ''; return; }
  const i = l === 'nhac' ? -1 : vt(id), c = i >= 0 ? D.canh[i] : null, k = l === 'nhac' ? 'nhac1' : `${l === 'td' ? 'td1' : 'giong1'}:${id}`;
  const dau = l === 'nhac' ? `Nhạc nền · ${D.that.nhacUrl ? 'đã có bản nhạc' : 'chưa có nhạc'}` : l === 'td' ? `Tiếng động cảnh ${i + 1} · ${g.am_thanh_url ? 'đã có' : 'chưa sinh'}` : `Lời đọc cảnh ${i + 1} · ${coGiong(g) ? 'đã có giọng' : 'chưa có giọng'}`;
  const ta = l === 'giong' && c ? veAmLoi(g, c) : `<span class="nho">${l === 'td' && c ? esc(c.td) : esc(D.nhac)}</span>`;
  o.innerHTML = `<div class="tl-am-dau"><b>${esc(dau)}</b><button type="button" class="bt ic-bt" data-d="amDong" title="Đóng" aria-label="Đóng">✕</button></div>${ta}`
    + `<div class="tl-am-nut">${nutBuoc(k)}${l === 'giong' ? '<button type="button" class="bt" data-d="lopLoi" data-g="mo" title="Thêm một người nói nữa ở cảnh này (lớp lời mới trên timeline)">＋ Lớp lời</button>' : ''}</div>`;
  o.hidden = false; datAm(); }
function datAm() { const o = document.getElementById('tlAm'); if (!o || o.hidden) return; const el = amEl(); if (!el) { o.hidden = true; return; }
  const r = el.getBoundingClientRect(), cu = $('#tlCuon').getBoundingClientRect(), w = o.offsetWidth, h = o.offsetHeight;
  o.style.left = `${Math.max(8, Math.min(Math.max(r.left, cu.left + 90), window.innerWidth - w - 8))}px`; o.style.top = `${r.top - h - 8 > 8 ? r.top - h - 8 : Math.min(r.bottom + 8, window.innerHeight - h - 8)}px`; }
/** Từng dòng lời trong hộp "Lời đọc cảnh N" (góp ý #1783): nút ▶ nghe tiếng đang dùng của dòng đó + ảnh nhân vật nói (nếu có trong mẫu của phim), bấm ảnh → mở ngăn chi tiết nhân vật.
 *  Lấy từ bản ghi studio (tiếng đã đọc thật), cảnh mới sửa chưa lưu thì lùi về câu trên màn. */
// người nói trùng tên mẫu nhân vật → mẫu đó; không trùng (vd ngôi thứ nhất "Tôi") mà cảnh chỉ gắn đúng MỘT nhân vật → nhân vật đó; Lời dẫn / không tên → không có ảnh
const nvTheoTen = (ten, g) => { const t = String(ten || '').trim().toLowerCase(); if (!t || t === 'lời dẫn') return null; const nv = (D.that?.mau || []).filter((m) => m.loai === 'nhan_vat'); const m = nv.find((x) => String(x.ten || '').trim().toLowerCase() === t); if (m) return m; const o = (Array.isArray(g?.nhan_vat) ? g.nhan_vat : []).map(Number), co = nv.filter((x) => o.includes(+x.id)); return co.length === 1 ? co[0] : null; };
function veAmLoi(g, c) {
  const gt = (Array.isArray(g.thoai) ? g.thoai : []).filter((t) => t.loi);
  const ds = gt.length ? gt.map((t) => ({ ai: t.nhan_vat || 'Lời dẫn', cau: t.loi, url: t.url })) : c.thoai.length ? c.thoai.map((t) => ({ ai: t.ai, cau: t.cau, url: '' })) : c.loi ? [{ ai: '', cau: c.loi, url: g.thoai_url }] : [];
  if (!ds.length) return '<span class="nho">Cảnh chưa có lời</span>';
  return `<div class="am-loi">${ds.map((d) => { const m = nvTheoTen(d.ai, g), dang = d.url && AM_NGHE.url === d.url && !AM_NGHE.a.paused;
    const nv = m ? `<button type="button" class="am-nv" data-d="amNv" data-g="${m.id}" title="Mở chi tiết nhân vật ${esc(m.ten)}" aria-label="Mở chi tiết nhân vật ${esc(m.ten)}">${m.anh ? `<img src="${esc(nho(m.anh, 160))}" alt="">` : `<i>${esc(m.ten.slice(0, 1).toUpperCase())}</i>`}</button>` : '<span class="am-nv trong" aria-hidden="true"></span>';
    const nghe = d.url ? `<button type="button" class="bt ic-bt am-nghe" data-d="amNghe" data-g="${esc(d.url)}" aria-pressed="${!!dang}" title="${dang ? 'Dừng' : 'Nghe giọng đang dùng của dòng này'}" aria-label="${dang ? 'Dừng' : 'Nghe giọng hiện tại'}">${dang ? '■' : '▶'}</button>` : '<button type="button" class="bt ic-bt am-nghe" disabled title="Dòng này chưa có tiếng">▶</button>';
    return `<div class="am-dong">${nghe}${nv}<span>${d.ai ? `<b>${esc(d.ai)}:</b> ` : ''}${esc(d.cau.slice(0, 90)) || '<i>chưa có câu</i>'}</span></div>`; }).join('')}</div>`; }
const AM_NGHE = { a: new Audio(), url: '' };
AM_NGHE.a.addEventListener('ended', () => { AM_NGHE.url = ''; veNghe(); });
AM_NGHE.a.addEventListener('error', () => { if (AM_NGHE.url) bao('Không phát được tiếng của dòng này.'); AM_NGHE.url = ''; veNghe(); });
function ngheAm(url) { const a = AM_NGHE.a;
  if (AM_NGHE.url === url && !a.paused) { a.pause(); AM_NGHE.url = ''; return veNghe(); }
  AM_NGHE.url = url; a.src = url; a.currentTime = 0; a.play().catch(() => {}).finally(veNghe); veNghe(); }
// hộp Lời đọc vẽ lại; nút nghe trong khung nhân vật (ô Giọng) chỉ đổi ▶/■ tại chỗ, không vẽ lại cả khung
function veNghe() { veAm(); document.querySelectorAll('.mu-giong .am-nghe').forEach((b) => { const on = b.dataset.g === AM_NGHE.url && !AM_NGHE.a.paused; b.textContent = on ? '■' : '▶'; b.setAttribute('aria-pressed', on); }); }
document.addEventListener('input', (e) => { if (e.target.id === 'slYc' && E.sl) E.sl.yc = e.target.value; });   // gõ dở yêu cầu không mất khi trang vẽ lại
/** "＋ Lớp lời" (anh 20/11/2026: "Giờ muốn thêm lớp voice thì làm thế nào ?"): thêm một người nói nữa vào cảnh — Lời dẫn, một nhân vật của phim, hoặc gõ tên mới.
 *  Câu mới là một dòng thoại trống của người đó; bản Pro hiện mỗi người nói thành một lớp riêng trên timeline. Gõ câu → Lưu về studio → bấm clip lời đó → Sinh. */
function veLopLoi(c) { const co = nguoiNoi(), ai = [...new Set(['Lời dẫn', ...co, ...D.nvs.filter((n) => n.vai === 'Nhân vật' && c.nv.includes(n.id)).map((n) => n.ten)])];   // chỉ nhân vật có mặt ở cảnh này: sổ studio hay xếp cả đồ vật vào "Nhân vật"
  return `<div class="lop-loi"><div class="day-bt">${co.length ? '<button type="button" class="bt" data-d="themThoai">＋ Câu thoại</button>' : ''}<button type="button" class="bt" data-d="lopLoi" aria-expanded="${!!E.themAi}">＋ Lớp lời</button></div>`
    + (E.themAi ? `<div class="lop-chon"><span class="nho">Ai nói câu mới ở cảnh này? Mỗi người nói là một lớp lời riêng trên timeline (bản Pro). Gõ câu, bấm "Lưu về studio", rồi bấm clip lời đó trên timeline để sinh giọng.</span><div class="day-bt">${ai.map((t) => `<button type="button" class="bt" data-d="themAi" data-g="${esc(t)}">${esc(t)}</button>`).join('')}</div><div class="chu-o"><input type="text" id="iAiMoi" maxlength="40" placeholder="Hoặc gõ tên người nói mới" aria-label="Tên người nói mới"><button type="button" class="bt" data-d="themAi">Thêm</button></div></div>` : '') + '</div>'; }
/** MENU TỔNG ☰ (anh 20/11/2026: "Cần 1 cái menu tổng cho cả hệ thống. Bấm vào mới hiện ra đầy đủ các chức năng khi cần"): mọi chức năng xếp theo nhóm; các nút cũ trên thanh trên vẫn giữ. */
function veMenuTong() { const p = pro(), qt = laQuanTri(), m = (d, t, them = '') => `<button type="button" class="mn-muc" data-d="${d}" ${them}>${t}</button>`, nhom = (t, h) => `<div class="mn-nhom"><h3>${t}</h3>${h}</div>`, dau = (x) => (x ? ' <i>✓</i>' : '');
  return '<div class="mn-tong">'
    + nhom('Video', m('menu', 'Mở / tìm video khác', 'data-g="da"') + m('taoThat', '＋ Tạo video mới') + (coSua() ? m('luuVe', 'Lưu chỗ sửa về studio') : '') + m('xuat', 'Xuất video'))
    + nhom('Chế độ', m('ban', `Bản Gọn${dau(E.ban === 'gon')}`, 'data-g="gon"') + m('ban', `Bản Pro${dau(E.ban === 'pro')}`, 'data-g="pro"') + (laQtThat() ? m('qtXem', `Chế độ quản trị${dau(E.qtXem)}`) : '') + (qt ? m('nhuMoi', 'Xem như người mới') + m('doiMo', 'Đội và quyền') : ''))
    + (p ? nhom('Widget', Object.keys(WG).filter((w) => w !== 'xem').map((w) => m('wg', `${ic(WG[w][0])}${WG[w][0]}${dau(boCuc().includes(w))}`, `data-g="${w}"`)).join('') + m('menu', `${ic('Bố cục')}Bố cục và lưới…`, 'data-g="bc"')) : '')
    + nhom('Hỗ trợ', m('cnBat', `${ic('Cẩm nang')}Cẩm nang quy trình`) + (p ? m('hdBat', 'Hàng đợi sinh (lỗi, tiền)') + m('nkBat', 'Nhật ký từng cảnh') : '') + '<button type="button" class="mn-muc" data-gop-y-mo>💬 Góp ý / báo lỗi</button>')
    + nhom('Sửa', m('lui', '↶ Hoàn tác', E.lui.length ? '' : 'disabled') + m('toi', '↷ Làm lại', E.toi.length ? '' : 'disabled'))
    + '</div>'; }
/** HÀNG ĐỢI SINH của cả phim (anh 20/11/2026: "cần chỗ quản lý các queue sinh ảnh, video, voice… để xem lỗi, thành công cũng như chi phí"): 300 việc mới nhất
 *  trong sổ việc của studio (hangDoiS2) — ảnh cảnh, ảnh mẫu, lời đọc, nhạc, clip, chữ, xuất — kèm trạng thái, lỗi nguyên văn, tiền thật. Tự đọc lại theo vòng theo dõi. */
const HD_LOAI = { anh: 'Ảnh', video: 'Clip', am: 'Tiếng', chu: 'Chữ', xuat: 'Xuất' }, HD_TT = { cho: 'Đang chờ', hang: 'Trong hàng H3', hang_h3: 'Chờ máy thuê', chay: 'Đang chạy', xong: 'Xong', loi: 'Lỗi' };
async function napHd(ep) { const t = D.that; if (!t) return; if (!ep && E.hd?.phim === t.phim) return;
  try { const r = await goi('hangDoiS2', t.phim); if (D.that?.phim !== t.phim) return; E.hd = { phim: t.phim, ...r, loi: '' }; } catch (e) { E.hd = { phim: t.phim, viec: E.hd?.viec || [], tong: E.hd?.tong || null, loi: e.message }; }
  if (co('hd')) veHd(); if (co('qt')) { const o = document.querySelector('#qtHd'); if (o) o.textContent = nhanHd(); } if (xemQt()) { veTlClip(); E.veTq?.(); } }
const nhanHd = () => { const g = E.hd?.tong; return g ? `Hàng đợi${g.cho + g.chay ? ` · ${g.cho + g.chay} đang chờ` : ''}${g.loi ? ` · ${g.loi} lỗi` : ''}` : 'Hàng đợi'; };
function veHd() { const el = $('#dHd'), t = D.that; if (!t) { el.innerHTML = '<div class="trong-w sang">Hàng đợi chỉ có ở phim của studio.</div>'; return; }
  if (E.hd?.phim !== t.phim) { el.innerHTML = '<span class="nho">Đang đọc hàng đợi từ studio…</span>'; return void napHd(); }
  const g = E.hd.tong || { cho: 0, chay: 0, loi: 0, xong: 0, cents: 0 }, loc = E.hdLoc || 'het', LOC = [['het', 'Tất cả'], ['dang', `Chờ + chạy (${g.cho + g.chay})`], ['loi', `Lỗi (${g.loi})`], ['anh', 'Ảnh'], ['video', 'Clip'], ['am', 'Tiếng']];
  const ds = (E.hd.viec || []).filter((v) => loc === 'het' || (loc === 'dang' ? ['cho', 'hang', 'hang_h3', 'chay'].includes(v.trang_thai) : loc === 'loi' ? v.trang_thai === 'loi' : v.loai === loc));
  const gioN = (x) => { const d = new Date(x); return Number.isNaN(d.getTime()) ? '' : d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }); }, giay = (v) => { const a = new Date(v.luc), b = new Date(v.xong_luc), k = Math.round((b - a) / 1000); return v.trang_thai === 'xong' && k > 0 ? ` · ${k < 90 ? `${k} giây` : `${Math.round(k / 60)} phút`}` : ''; };
  el.innerHTML = `<div class="qt-dau"><b>Hàng đợi sinh</b><span class="nho">${g.xong} xong · tổng ${tienDo(g.cents) || KHONG()}${xemQt() ? '' : ' · không giới hạn credits'}</span><button type="button" class="bt ic-bt" data-d="hdTai" title="Đọc lại từ studio" aria-label="Đọc lại từ studio">↻</button></div>`
    + (E.hd.loi ? `<div class="bao">Không đọc được hàng đợi: ${esc(E.hd.loi)}</div>` : '')
    + `<div class="day-bt hd-loc">${LOC.map(([k, ten]) => `<button type="button" class="bt" data-d="hdLoc" data-g="${k}" aria-pressed="${loc === k}">${ten}</button>`).join('')}</div>`
    + (ds.length ? ds.map((v) => `<div class="hd-v ${v.trang_thai}"><b>${HD_LOAI[v.loai] || esc(v.loai)}</b><span class="hd-ten">${esc(v.doi_tuong || v.nhan || '')}${v.doi_tuong && v.nhan ? `<small>${esc(v.nhan)}</small>` : ''}</span><u>${HD_TT[v.trang_thai] || esc(v.trang_thai)}</u>`
      + `<small class="hd-phu">#${v.id} · ${gioN(v.luc)}${giay(v)} · ${esc((v.model || v.provider || '').replace(/^.*[:/]/, ''))}${v.cents ? ` · ${tienDo(v.cents)}` : ''}</small>${v.loi ? `<div class="bao">${esc(v.loi)}</div>` : ''}</div>`).join('') : '<span class="nho">Không có việc nào ở mục này.</span>'); }
/** thành phần câu lệnh của một shot; đọc lại sau 5 giây để thêm bớt trên mặt bằng hiện ra (góp ý #2003) */
function napTpl(id) {
  const o = E.tpl?.[id]; if (o && (o.d === 'dang' || Date.now() - o.luc < 5000)) return o.d;
  E.tpl = { ...(E.tpl || {}), [id]: { d: o?.d && o.d !== 'dang' ? o.d : 'dang', luc: Date.now() } }; if (!o) E.tpl[id].d = 'dang';
  goi('thanhPhanLenhS2', id).then((d) => d || { loi: 'không có dữ liệu' }, (e) => ({ loi: String(e?.message || e) })).then((d) => { const cu = o?.d; E.tpl[id] = { d, luc: Date.now() }; if (JSON.stringify(cu) !== JSON.stringify(d) && $('#dNk')?.offsetParent) veNk(); });
  return E.tpl[id].d;
}
function veNk() {
  const el = $('#dNk'); if (!D.that) { el.innerHTML = '<div class="trong-w sang">Nhật ký chỉ có ở phim của studio.<br>Mở một phim thật trong menu tên phim.</div>'; return; }
  if (E.nk?.tap !== D.that.tap) napNk();
  const { c, i } = canhTai(Math.min(E.t, tong() - 0.001)), g = GOC[c.id]; if (!g) { el.innerHTML = '<div class="trong-w sang">Cảnh này mới thêm ở đây nên studio chưa có nhật ký.</div>'; return; }
  const B = buocCanh(c), b = E.nkBuoc, [tt, cau] = B[b], js = luotCanh(g), cua = js.filter((j) => buocLuot(j) === b), tien = js.reduce((a, j) => a + j.cents, 0), ct = E.nkCt[g.id];
  const pre = (t, chu) => (chu ? `<details class="nk-ct"><summary>${t}</summary><pre>${esc(chu)}</pre></details>` : ''), anh = (u, chu) => (u ? `<figure class="nk-anh"><img src="${nho(u, 320)}" alt=""><figcaption>${chu}</figcaption></figure>` : '');
  const nguon = (u) => (u && g.nguon_tep?.[u] ? `<span class="nho" title="${esc(g.nguon_tep[u].day)}">${esc(g.nguon_tep[u].ngan)}</span>` : '');
  let than = '';
  if (b === 'kb') than = `<p class="nk-chu">${esc(g.hanh_dong_vi || g.hanh_dong || 'Chưa có mô tả hành động.')}</p>${g.goc_may ? `<p class="nho">Máy: ${esc(g.goc_may)}</p>` : ''}${c.loi ? `<p class="nk-chu">“${esc(c.loi)}”</p>` : ''}`;
  if (b === '3d') than = anh(g.khung_xam?.mau, 'Khung 3D máy đang thấy') + (Array.isArray(g.khung_xam?.kiem) ? g.khung_xam.kiem.filter((k) => k.bat_buoc).map((k) => `<div class="soat ${k.trong_khung ? 'ok' : 'loi'}"><i></i><span>${esc(k.nhan_vat)} ${k.trong_khung ? 'có trong khung' : 'KHÔNG thấy trong khung'}</span></div>`).join('') : '');
  // góp ý #2003: thành phần THẬT gửi AI (đọc lại từ dữ liệu hiện tại → thêm bớt trên mặt bằng là đổi theo) + thứ vô hình chi phối kết quả
  const tp = (b === 'anh' || b === 'clip') ? napTpl(g.id) : null;
  const veTp = (laAnh) => { if (!tp || tp === 'dang') return '<span class="nho">Đang đọc thành phần gửi AI…</span>'; if (tp.loi) return `<div class="bao">Không đọc được thành phần gửi AI: ${esc(tp.loi)}</div>`;
    const doi = tp.doi.filter((x) => x.startsWith(laAnh ? 'Ảnh' : 'Clip')), trong = tp.mon.filter((m) => m.trong), ngoai = tp.mon.filter((m) => !m.trong);
    const mon = (m) => `<li><b>${esc(m.ten)}</b> <span class="nho">${esc(m.loai)}${m.mo_ta ? ` · ${esc(m.mo_ta)}` : ''}</span></li>`;
    return `<div class="nk-tp">${doi.length ? `<div class="bao"><b>Đã đổi sau lần ${laAnh ? 'vẽ ảnh' : 'sinh clip'} đang dùng</b> (sinh lại mới theo):<br>${doi.map((x) => esc(x.replace(/^(Ảnh|Clip): /, ''))).join('<br>')}</div>` : ''}`
      + `<details class="nk-ct"><summary>Thành phần gửi AI · ${tp.anh.length} ảnh kèm · ${tp.mon.length} thành phần · ${tp.vo_hinh.length} thứ vô hình</summary><h3>Ảnh gửi kèm câu lệnh (${tp.anh.length})</h3>${tp.anh.length ? `<div class="nk-tp-anh">${tp.anh.map((a) => `<figure><img src="${nho(a.url, 160)}" alt=""><figcaption>${esc(a.nhan)}</figcaption></figure>`).join('')}</div>` : '<span class="nho">Không có ảnh tham chiếu nào.</span>'}`
      + (trong.length ? `<h3>Trong shot</h3><ul>${trong.map(mon).join('')}</ul>` : '')
      + (ngoai.length ? `<h3>Ngoài khung, vẫn chi phối kết quả</h3><ul>${ngoai.map(mon).join('')}</ul>` : '')
      + (tp.vo_hinh.length ? `<h3>Vô hình — không thấy trong khung nhưng ảnh hưởng ảnh ra</h3><dl>${tp.vo_hinh.map((v) => `<dt>${esc(v.ten)}</dt><dd>${v.url ? `<img src="${nho(v.url, 120)}" alt=""> ` : ''}${esc(v.chu)}</dd>`).join('')}</dl>` : '') + '</details>'
      + pre(laAnh ? 'Câu lệnh vẽ ảnh nếu bấm vẽ lại bây giờ' : 'Câu lệnh dựng clip nếu bấm sinh lại bây giờ', laAnh ? tp.prompt_anh : tp.prompt_video) + '</div>'; };
  if (b === 'anh') than = anh(g.keyframe_url, `Ảnh đang dùng${g.keyframe_luc ? ` · vẽ ${gioVn(g.keyframe_luc)}` : ''} ${nguon(g.keyframe_url)}`) + ((g.keyframe_uv || []).length > 1 ? `<span class="nho">Đã vẽ ${g.keyframe_uv.length} bản, đang dùng một.</span>` : '') + veTp(true) + pre('Câu lệnh đã vẽ ảnh đang dùng', g.prompt_anh);
  if (b === 'clip') than = ((g.video_phien_ban || []).length ? `<div class="nk-pb">${g.video_phien_ban.map((v, k) => { const dung = v.url === g.video_cuoi_url || v.url === g.video_url; return `<span class="${dung ? 'pb-dung' : ''}" title="${esc([v.model, v.luc ? gioVn(v.luc) : '', dung ? 'đang dùng' : ''].filter(Boolean).join(' · '))}">${k + 1}${v.nhan ? ` ${esc(v.nhan)}` : ''}</span>`; }).join('')}</div><span class="nho">${g.video_phien_ban.length} bản clip, bản tô đậm đang dùng. ${nguon(g.video_cuoi_url || g.video_url)}</span>` : '') + veTp(false) + pre('Câu lệnh đã dựng clip đang dùng', g.prompt_video);
  if (b === 'giong') than = (Array.isArray(g.thoai) ? g.thoai : []).filter((t) => t.loi).map((t) => `<div class="soat ${t.url ? 'ok' : 'canh'}"><i></i><span><b>${esc(t.nhan_vat || 'Lời dẫn')}:</b> ${esc(t.loi)}</span></div>`).join('');
  if (b === 'soat') than = (g.soi_clip && !g.soi_clip.bo_qua ? (g.soi_clip.loi || []).map((s) => `<div class="soat canh"><i></i><span>${esc(s)}</span></div>`).join('') : '') + (g.loi ? `<div class="soat loi"><i></i><span>${esc(g.loi)}</span></div>` : '');
  const dongLuot = (j) => { const [k, ten] = ttLuot(j), mo = E.nkMo === j.id, d = mo && ct && ct !== 'dang' ? ct[j.id] : null;
    return `<div class="nk-l ${k}${mo ? ' mo' : ''}"><button type="button" data-d="nkMo" data-g="${j.id}" aria-expanded="${mo}"><i></i><span class="so">${gioVn(j.luc)}</span><b>${esc(j.model || j.provider)}</b><span class="nk-tt">${ten}</span><span class="so">${tienDo(j.cents)}</span></button>`
      + (mo ? `<div class="nk-mo">${j.loi ? `<div class="bao"><b>Máy báo:</b> ${esc(j.loi)}</div>` : ''}${ct === 'dang' || !ct ? '<span class="nho">Đang đọc câu lệnh…</span>' : ct.loi ? `<div class="bao">Không đọc được chi tiết: ${esc(ct.loi)}</div>` : d ? `${d.cau_lenh ? `<span class="nho">Câu lệnh đã gửi</span><pre>${esc(d.cau_lenh)}</pre>` : ''}${Object.keys(d.chi_tiet || {}).length ? `<dl>${Object.entries(d.chi_tiet).map(([x, y]) => `<dt>${esc(x)}</dt><dd>${esc(Array.isArray(y) ? y.join('\n') : String(y))}</dd>`).join('')}</dl>` : ''}` : ''}${j.output_url ? `<a href="${esc(j.output_url)}" target="_blank" rel="noopener">Mở tệp kết quả ↗</a>` : ''}<span class="nho">Lượt #${j.id}${j.nhan ? ` · ${esc(j.nhan)}` : ''}${j.provider ? ` · qua ${esc(j.provider)}` : ''}</span></div>` : '') + '</div>'; };
  el.innerHTML = `<div class="nk-dau"><b>Cảnh ${i + 1}</b><span class="nho">${esc(c.nhan)}</span><span class="so" title="Tổng tiền các lượt sinh của cảnh này">${tienDo(tien)}</span></div>
    <div class="nk-buoc" role="tablist">${BUOC_NK.map(([k, ten, icn]) => `<button type="button" role="tab" data-d="nkBuoc" data-g="${k}" aria-selected="${b === k}" class="${B[k][0]}" title="${ten}: ${esc(B[k][1])}">${ic(icn)}<span>${ten}</span><i></i></button>`).join('')}</div>
    <div class="nk-than"><div class="nk-cau ${tt}"><i></i><span>${esc(cau)}</span></div>${than}
    ${E.nk?.loi ? `<div class="bao">Không đọc được sổ lượt sinh: ${esc(E.nk.loi)}</div>` : !E.nk?.ds ? '<span class="nho">Đang đọc sổ lượt sinh…</span>' : b === 'kb' || b === '3d' ? '' : cua.length ? `<h3>${cua.length} lượt sinh</h3>${cua.slice(0, 40).map(dongLuot).join('')}${cua.length > 40 ? `<span class="nho">Còn ${cua.length - 40} lượt cũ hơn.</span>` : ''}` : '<span class="nho">Bước này chưa có lượt sinh nào trong sổ.</span>'}</div>`;
}

// ── vẽ
// chú giải nút ngăn Thuộc tính — câu lấy thẳng từ thư viện điện ảnh studio.on.tc (apps/xuong-video/src/lib/xuong-video/dien-anh.ts); góp ý #giao-20261120T1045-chuyen-7dc1
const GIAI_NUT = {
  'Toàn': 'Toàn cảnh — Thấy trọn người và không gian quanh: hành động lớn, vị trí nhân vật.',
  'Trung': 'Trung cảnh — Từ hông trở lên: hội thoại, cử chỉ tay. Cỡ cảnh "kể chuyện" mặc định.',
  'Trung cận': 'Cận trung — Từ ngực trở lên: thoại có cảm xúc, nói vào máy (UGC).',
  'Cận': 'Cận mặt — Cảm xúc chiếm trọn khung: phản ứng, nước mắt, quyết định.',
  'Đặc tả': 'Đặc tả — Chỉ một chi tiết: mắt, bàn tay, giọt mồ hôi. Căng thẳng tột độ hoặc chi tiết sản phẩm.',
  'Ngang': 'Ngang tầm mắt — Trung tính, gần gũi: khán giả ngang hàng nhân vật.',
  'Thấp': 'Góc thấp (hất lên) — Nhân vật trông mạnh, oai, đáng sợ hoặc anh hùng.',
  'Cao': 'Góc cao (nhìn xuống) — Nhân vật nhỏ bé, yếu thế, cô đơn.',
  'Rộng': 'Góc rộng 24mm — Không gian giãn, gần mà méo nhẹ: phiêu lưu, hài.',
  'Chuẩn': 'Chuẩn 35–50mm — Gần mắt người, tự nhiên.',
  'Chân dung': 'Chân dung 85mm — Nền xoá mịn, mặt nổi bật: cảm xúc, sản phẩm.',
  'Macro': 'Macro — Chi tiết siêu cận: chất vải, đường may, giọt nước.',
  'Phóng gần': 'Đẩy chậm vào (push-in) — Máy tiến dần vào mặt: khoảnh khắc nhận ra, cảm xúc dâng.',
  'Lùi xa': 'Lùi ra (pull-out) — Máy lùi xa: hé lộ bối cảnh, cô đơn, kết cảnh.',
  'Lia ngang': 'Lia ngang (pan) — Quét không gian, theo hướng nhìn của nhân vật.',
  'Đứng yên': 'Máy đứng yên — Để diễn xuất tự nói; hợp hài (đúng nhịp) và chính kịch.',
  'Cắt thẳng': 'Cắt thẳng — Sang cảnh kế ngay, không hiệu ứng: mặc định, gọn, giữ nhịp nhanh cho video ngắn.',
  'Đậm': 'Chữ đậm — Chữ trắng nét dày, dễ đọc trên mọi nền; mặc định cho phụ đề, lời thoại.',
  'Viền vàng': 'Viền vàng — Chữ có viền màu nhấn: dùng cho câu hook, từ khoá, con số cần người xem để ý.',
  'Hộp nền': 'Hộp nền — Chữ nằm trên ô nền tối: dùng khi ảnh nền rối hoặc sáng, chữ thường khó đọc.',
  'Tắt chữ': 'Tắt chữ — Cảnh không có chữ: để hình tự nói, khoảnh khắc cảm xúc hoặc cảnh chuyển.',
  'Mờ dần': 'Hoà tan (dissolve) — Hình chồng mờ: thời gian trôi, hồi ức.',
  'Trên': 'Chữ ở trên — Đặt chữ phía trên khung, chừa chỗ cho mặt và hành động ở giữa, dưới.',
  'Giữa': 'Chữ ở giữa — Chữ là tâm điểm của cảnh (câu hook, con số); dùng khi không có mặt người ở giữa khung.',
  'Dưới': 'Chữ ở dưới — Kiểu phụ đề quen mắt, người xem đọc mà không rời hành động.',
  'cx0': 'Mức 0 — Bình thường: cảnh dẫn, thông tin, người xem nghỉ nhịp.',
  'cx1': 'Mức 1 — Hơi gợn: tò mò, bắt đầu để ý.',
  'cx2': 'Mức 2 — Căng: lo lắng, hồi hộp, cảm xúc dâng.',
  'cx3': 'Mức 3 — Đỉnh: khoảnh khắc nhận ra, nước mắt, cú sốc. Người xem nín thở.',
  'lop': 'Lớp — Ảnh dựng từ các lớp (nền, nhân vật, đồ vật) tách riêng, sửa từng lớp không phải sinh lại cả ảnh.',
  '3d': '3D — Khung dựng sơ bộ 3D: kiểm vị trí, góc máy trước khi sinh ảnh thật.',
  'anh': 'Ảnh — Khung hình chính của cảnh, dùng làm khung đầu khi sinh clip.',
  'clip': 'Clip — Đoạn video đã sinh của cảnh.',
};
const giaiNut = (k) => (GIAI_NUT[k] ? ` title="${esc(GIAI_NUT[k])}"` : '');
const chipD = (ds, cur, d, k) => `<div class="day-bt">${ds.map((x) => `<button type="button" class="bt" data-d="${d}"${k ? ` data-k="${k}"` : ''} data-g="${esc(x)}" aria-pressed="${cur === x}"${giaiNut(x)}>${esc(x)}</button>`).join('')}</div>`;
const muc = (t, than) => `<div class="muc"><h3>${t}</h3>${than}</div>`, hg = (t, than) => `<div class="hg"><span>${t}</span><div>${than}</div></div>`;
const nutIc = (t, d, g = '', them = '') => `<button type="button" class="bt ic-bt" data-d="${d}" data-g="${g}" title="${t}" aria-label="${t}" ${them}>${ic(t)}</button>`;
function veD() {
  const el = $('#dung'); el.classList.toggle('pro', pro()); el.dataset.o = E.o; veBoCuc(); veTren();
  if (co('tv')) veTv(); if (co('tt')) veTt(); if (co('pc')) vePc(); if (co('kb')) veKb(); if (co('mb')) veMb(); if (co('lp')) veLp(); if (co('nk')) veNk(); if (co('hd')) veHd(); if (co('cn')) veCn(); if (co('qt')) veQt(); if (co('mu')) veMu();
  veTl(); apKhung(); veKhung(); veKim(); vePhu(); veMenu(); window.aiDockLai?.(); veVung();
  document.querySelectorAll('.d-doi .bt').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.g === E.o)));
}
function veBoCuc() {
  const ds = boCuc(), nhT = luoiBat() ? nhomTab(ds) : {}, chuT = {}; for (const [c, x] of Object.entries(nhT)) for (const m of x.ds) chuT[m] = c;
  $('#dGiua').style.gridTemplateColumns = luoiBat() ? '' : pro() ? ds.filter((w) => w !== 'tl').map((w) => WG[w][1]).join(' ') : '292px minmax(0, 1fr) 304px';
  for (const w in WG) { const el = $(`#w-${w}`), i = w === 'tl' && !luoiBat() ? -1 : ds.indexOf(w); el.hidden = i < 0; el.style.order = i + 10; if (i < 0 || !pro()) continue;
    let them = '';
    if (w === 'xem') { const ng = nguonCo(), ten = TEN_NG;
      them = (ng.length > 1 ? `<span class="doan-bt">${ng.map((n) => `<button type="button" class="bt" data-d="nguon" data-g="${n}" aria-pressed="${E.nguon === n}">${ten[n]}</button>`).join('')}</span>` + `<button type="button" class="bt" data-d="ss" aria-pressed="${!!E.ss}" title="Xem các nguồn cạnh nhau cùng lúc để so sánh">So sánh</button>${E.nguon === 'pass' ? '<button type="button" class="bt" data-d="taiPass" title="Tải pass của shot đang xem (độ sâu + màu nhân vật, đúng đường máy) thành video WebM để đưa vào model video-sang-video">Tải pass</button>' : ''}` : '')
        + (D.canh.some((c) => c.hop) ? `<button type="button" class="bt ic-bt" data-d="hopBat" title="Khung nhân vật trên hình 3D" aria-label="Khung nhân vật trên hình 3D" aria-pressed="${E.hop}">${ic('Khung')}</button>` : '')
        + (coClip() ? `<button type="button" class="bt ic-bt" data-d="tat" title="${E.tat ? 'Bật tiếng' : 'Tắt tiếng'}" aria-label="${E.tat ? 'Bật tiếng' : 'Tắt tiếng'}">${ic(E.tat ? 'Tắt tiếng' : 'Tiếng')}</button>` : ''); }
    const gr = nhT[chuT[w]];
    $(`#wd-${w}`).innerHTML = (gr ? `<span class="w-tabs" role="tablist" aria-label="Các widget trong ô này">${gr.ds.map((m) => `<button type="button" role="tab" class="w-tab" data-d="tabMo" data-g="${m}" aria-selected="${m === gr.mo}" title="${WG[m][0]}">${ic(WG[m][0])}<b>${WG[m][0]}</b></button>`).join('')}</span>` : `<span class="w-ten" tabindex="0" role="button" data-wg="${w}" aria-label="Widget ${WG[w][0]}: kéo để dời tới ô khác, phím mũi tên trái phải để đổi chỗ với widget bên cạnh" title="Kéo để dời · thả lên đầu widget khác để xếp thành tab · kéo mép hoặc góc widget để co giãn · phím ← → đổi chỗ">${ic(WG[w][0])}<b>${WG[w][0]}</b></span>`) + `<span class="w-them">${them}</span><span class="w-nut">${gr ? `<button type="button" class="bt w-tach" data-d="tabTach" data-g="${w}" title="Đưa tab đang mở ra ô riêng">Tách</button>` : ''}${w === 'xem' ? '' : `<button type="button" class="bt ic-bt" data-d="wg" data-g="${w}" title="Ẩn widget này" aria-label="Ẩn widget này">${ic('Đóng')}</button>`}</span>`; }
  // Timeline trong lưới (#1752): lưới bật + có ô Timeline thì khung timeline chuyển vào ô; không thì về chỗ cũ dưới màn
  const tl = $('#dTl'), oTl = luoiBat() && ds.includes('tl');
  if (oTl && tl.parentNode !== $('#dTlW')) $('#dTlW').append(tl); else if (!oTl && tl.parentNode === $('#dTlW')) $('#dGiua').after(tl);
  $('#dung').classList.toggle('tl-o', oTl);
  dongBoLuoi(ds);
}
const chipMoi = () => (E.nhuMoi && laQtThat() ? '<button type="button" class="thu canh nut" data-d="nhuMoi" title="Đang ẩn phim cũ của studio, phim mẫu và mọi thứ chỉ quản trị thấy. Bấm để về lại chế độ quản trị.">Đang xem như người mới · Thoát</button>' : '');
function veTren() {
  const p = pro(), ten = (t, d, them = '') => (p ? nutIc(t, d, '', them) : `<button type="button" class="bt" data-d="${d}" ${them}>${t === 'Hoàn tác' ? '↶ ' : t === 'Làm lại' ? '↷ ' : ''}${t}</button>`);
  $('#dTren').innerHTML = `<button type="button" class="bt ic-bt mn-tong-nut" data-d="menu" data-g="tong" title="Menu: mọi chức năng" aria-label="Menu tổng" aria-haspopup="true" aria-expanded="${E.menu?.loai === 'tong'}">☰</button><span class="ten-hang">Studio 2</span>
  <button type="button" class="bt da-nut" data-d="menu" data-g="da" aria-haspopup="true" aria-expanded="${E.menu?.loai === 'da'}"><b>${esc(D.ten)}</b><small>${LOAI[D.loai]}</small><span aria-hidden="true">▾</span></button>
  ${D.that && chiXem() ? `<span class="thu that" title="Người khác chia sẻ video này cho bạn để xem. Nhân bản thì có bản của bạn, sửa thoải mái; video gốc không đổi.">Được chia sẻ · chỉ xem</span><button type="button" class="bt chinh" data-d="nhanBan">Nhân bản để sửa</button>${chipMoi()}` : D.that ? `<span class="thu that">${nguoiMoi() ? 'Video của bạn' : 'Phim của studio'}</span><span id="dLuu">${veLuuNut()}</span>${chipMoi()}` : `<span class="thu">${E.dangMo ? 'Đang đọc…' : D.trongTrang ? 'Chưa mở video nào' : 'Phim mẫu · dữ liệu đóng sẵn'}</span>${E.nguoi && !laQuanTri() && !E.nguoi.quyen.dung ? '<span class="thu canh" title="Phim mẫu vẫn xem được. Muốn tạo và làm video thật thì nhờ quản trị cấp quyền ở mục Đội.">Tài khoản chưa được cấp quyền dùng phim thật</span>' : ''}${chipMoi()}`}
  <span class="day"><span class="doan-bt" role="group" aria-label="Phiên bản">${[['gon', 'Gọn'], ['pro', 'Pro']].map(([k, t]) => `<button type="button" class="bt" data-d="ban" data-g="${k}" aria-pressed="${E.ban === k}">${t}</button>`).join('')}</span>
  ${p ? `<button type="button" class="bt ic-bt" data-d="menu" data-g="bc" title="Bố cục widget" aria-label="Bố cục widget" aria-haspopup="true" aria-expanded="${E.menu?.loai === 'bc'}">${ic('Bố cục')}</button>` : ''}
  ${ten('Hoàn tác', 'lui', E.lui.length ? '' : 'disabled')}${ten('Làm lại', 'toi', E.toi.length ? '' : 'disabled')}
  ${laQtThat() ? `<button type="button" class="bt qt-xem" data-d="qtXem" aria-pressed="${!!E.qtXem}" title="Chế độ quản trị: rê chuột vào ảnh, clip, lời đọc, nhạc, ảnh mẫu để xem tiền thật và các lượt đã sinh ra chúng. Tắt = giao diện như mọi người">${E.qtXem ? 'Quản trị: bật' : 'Quản trị'}</button>` : ''}
  <button type="button" class="bt gop-y" data-gop-y-mo title="Góp ý / báo lỗi về Studio 2: gửi kèm ảnh, xem trả lời và theo dõi từng góp ý ở tab Của tôi" aria-label="Góp ý, báo lỗi">💬${p ? '' : ' Góp ý'}</button>
  ${p ? `<button type="button" class="bt ic-bt" data-d="taoThat" title="Tạo video mới trên studio" aria-label="Tạo video mới trên studio">${ic('Thêm')}</button>` : '<button type="button" class="bt" data-d="taoThat">＋ Tạo video mới</button>'}<button type="button" class="bt chinh" data-d="xuat">Xuất video</button></span>`;
}
function veMenu() {
  const m = $('#dMenu'); m.hidden = !E.menu; if (!E.menu) { m.innerHTML = ''; return; } let h = '';
  if (E.menu.loai === 'tong') h = veMenuTong();
  else if (E.menu.loai === 'da') h = `<h3>${nguoiMoi() ? 'Video của bạn' : 'Phim của studio'}</h3><input type="text" id="mnTim" placeholder="Tìm theo tên" value="${esc(E.tim)}" aria-label="Tìm video" autocomplete="off"><div class="mn-kq" id="mnKq">${veKqTim()}</div>`
    + (laQuanTri() ? '<div class="day-bt"><button type="button" class="bt" data-d="doiMo">Đội và quyền</button><button type="button" class="bt" data-d="nhuMoi" title="Ẩn phim cũ của studio, phim mẫu và mọi thứ chỉ quản trị thấy, để tự đi thử đúng lối của một người mới">Xem như người mới</button></div>' : '')
    + (nguoiMoi() ? '<div><button type="button" class="bt chinh" data-d="taoThat">＋ Tạo video mới</button></div>' : `<h3>Video mẫu để thử</h3>${Object.entries(DU_AN).map(([k, a]) => `<button type="button" class="mn-da" data-d="duAn" data-g="${k}" aria-pressed="${E.da === k}"><img src="${a.bia}" alt=""><span><b>${esc(a.ten)}</b><small>${LOAI[a.loai]} · ${a.so} cảnh · ${gio(a.dai)}</small></span></button>`).join('')}`);
  else { const ds = boCuc();
    h = `<h3>Bố cục cho loại “${LOAI[D.loai]}”</h3><div class="mn-wg">${Object.keys(WG).map((w) => `<button type="button" class="bt" data-d="wg" data-g="${w}" aria-pressed="${ds.includes(w)}" ${w === 'xem' ? 'disabled' : ''}${wgKhongCo(w) ? ` aria-disabled="true" title="${esc(wgKhongCo(w))}"` : ''}>${ic(WG[w][0])}${WG[w][0]}</button>`).join('')}</div>${Object.keys(WG).filter(wgKhongCo).map((w) => `<p class="mn-wg-vi">${ic(WG[w][0])}<b>${WG[w][0]}</b>: ${esc(wgKhongCo(w))}</p>`).join('')}
    <h3>Bố cục đặt sẵn theo loại video</h3><div class="mn-bc">${Object.entries(BO_CUC).map(([k, b]) => `<button type="button" data-d="bcMau" data-g="${k}" aria-pressed="${dangBc() === k}" title="${esc(b.cho)}"><svg viewBox="-.5 -.5 25 17" aria-hidden="true">${Object.entries(b.o).map(([w, [x, y, rong, cao]]) => `<rect class="${w === 'xem' ? 'xem' : ''}" x="${x + 0.3}" y="${y + 0.3}" width="${rong - 0.6}" height="${cao - 0.6}" rx=".8"/>`).join('')}</svg><span><b>${b.ten}${k === D.loai ? ' <i>mặc định</i>' : ''}</b><small>${Object.keys(b.o).map((w) => WG[w][0]).join(' · ')}</small></span></button>`).join('')}</div>
    <h3>Lưới</h3><div class="day-bt">${[[6, 'Thô 6 × 4'], [12, 'Vừa 12 × 8'], [24, 'Mịn 24 × 16'], [48, 'Dày 48 × 32']].map(([n, t]) => `<button type="button" class="bt" data-d="luoi" data-g="${n}" aria-pressed="${E.luoi.n === n}">${t}</button>`).join('')}</div>
    <div class="day-bt"><button type="button" class="bt" data-d="luoiHien" aria-pressed="${E.luoi.hien}">Luôn hiện lưới</button><button type="button" class="bt" data-d="luoiLai">Xếp lại một hàng</button></div>
    <span class="nho">Kéo đầu widget để dời tới ô khác, kéo mép hoặc góc widget để co giãn ngang và dọc; giữ Shift khi kéo mép để hai widget sát nhau cùng co giãn theo mép chung. Mỗi loại hình video nhớ một bố cục riêng.</span>`; }
  m.innerHTML = h; datMenu();
}
function veTv() {
  const T = ['Mẫu', 'Hình', 'Nhân vật', 'Chữ', 'Giọng', 'Nhạc']; let h = '';
  if (E.tab === 'Mẫu') h = `<span class="nho">${D.that ? 'Các kiểu video dựng sẵn để tham khảo. Tập đang mở là tập thật nên bấm mẫu không đổi tập.' : 'Bấm một mẫu để dựng sẵn cả video theo kiểu đó, rồi sửa từng cảnh.'}</span><div class="luoi2">${KIEU.map((k) => `<button type="button" class="o-mau" data-d="mau" data-g="${k.ma}" aria-pressed="${D.kieu === k.ma}"><img src="${ANH(k.ma)}" alt="" loading="lazy"><span>${k.ten}</span></button>`).join('')}</div>`;
  if (E.tab === 'Hình') h = `${muc('Vẽ hình mới', `<input type="text" id="tvMoTa" placeholder="Tả hình bạn cần, vd: sư tử nằm dưới trăng"><div><button type="button" class="bt" data-d="veHinh">Vẽ và thêm vào timeline</button></div>`)}
    ${muc('Hình có sẵn', `<span class="nho">Bấm một hình để thêm thành cảnh mới sau cảnh đang chọn.</span><div class="luoi3">${khoHinh().map((a) => `<button type="button" class="o-hinh cong" data-d="hinh" data-g="${a}" aria-label="Thêm hình thành cảnh mới"><img src="${a}" alt="" loading="lazy"></button>`).join('')}</div>`)}`;
  if (E.tab === 'Nhân vật') { const con = KHO_NV.filter(([i]) => !D.nvs.some((n) => n.id === i)), nhom = [...new Set(D.nvs.map((n) => n.vai))];
    h = `<span class="nho">Mỗi nhân vật, đồ vật giữ một vẻ ngoài suốt video. Gắn vào cảnh ở bảng Thuộc tính.</span>
    ${nhom.map((v) => `${nhom.length > 1 ? `<h3>${v}</h3>` : ''}${D.nvs.filter((n) => n.vai === v).map((n) => `<div class="o-nv">${/^n\d+$/.test(n.id) ? `<button type="button" class="o-nv-mo" data-d="muMo" data-g="${n.id.slice(1)}" title="Mở mẫu, ra Lệnh AI cho mẫu này"><img src="${anhNv(n)}" alt=""></button>` : `<img src="${anhNv(n)}" alt="">`}<div>${/^n\d+$/.test(n.id) ? `<button type="button" class="o-nv-mo" data-d="muMo" data-g="${n.id.slice(1)}"><b>${esc(n.ten)}</b></button>` : `<b>${esc(n.ten)}</b>`}<span class="nho">có mặt ở ${D.canh.filter((c) => c.nv.includes(n.id)).length} cảnh</span>
      <input type="text" data-f="nvmo" data-id="${n.id}" id="nv-${n.id}" placeholder="Tả vẻ ngoài" value="${esc(n.mo)}"><span class="day-bt"><button type="button" class="bt" data-d="veNv" data-g="${n.id}">Vẽ lại</button><button type="button" class="bt" data-d="boNv" data-g="${n.id}">Bỏ</button></span></div></div>`).join('')}`).join('') || '<span class="nho">Video này chưa có nhân vật.</span>'}
    ${E.moNv ? muc('Chọn nhân vật', `<div class="day-bt">${con.map(([i, t]) => `<button type="button" class="bt" data-d="themNv" data-g="${i}">${t}</button>`).join('')}</div><span class="nho">Bản thật: gõ tên hoặc tải hình để tạo nhân vật riêng.</span>`) : `<div><button type="button" class="bt" data-d="moNv">＋ Thêm nhân vật</button></div>`}`; }
  if (E.tab === 'Chữ') h = `<span class="nho">Kiểu chữ dùng chung cho cả video. Nội dung chữ sửa ở từng đoạn trên hàng Chữ.</span><div class="luoi2">${KCHU.map((k, i) => `<button type="button" class="o-chu" data-d="kchu" data-g="${k}" aria-pressed="${D.kieuChu === k}"${giaiNut(k)}><small>${k}</small>${i < 3 ? `<span class="k-chu kc-${i}" style="position:static;font-size:15px;transform:none">Your sign</span>` : ''}</button>`).join('')}</div>`;
  const hang = (ds, cur, d) => ds.map((x) => `<div class="hang${cur === x ? ' dang' : ''}"><b>${x}</b><button type="button" class="bt tron" data-d="nghe" data-g="${x}">▶ Nghe thử</button><button type="button" class="bt" data-d="${d}" data-g="${x}" aria-pressed="${cur === x}">${cur === x ? '✓ Đang dùng' : 'Dùng'}</button></div>`).join('');
  if (E.tab === 'Giọng') h = `<span class="nho">Một giọng đọc cho cả video.</span>${hang(GIONG, D.giong, 'giong')}`;
  if (E.tab === 'Nhạc') h = `<span class="nho">Nhạc nền chạy suốt video, tự nhỏ lại khi có giọng đọc.</span>${hang(NHAC, D.nhac, 'nhac')}`;
  $('#dTv').innerHTML = `<div class="tv-tab">${T.map((t) => `<button type="button" data-d="tab" data-g="${t}" title="${t}" aria-pressed="${E.tab === t}">${ic(t)}<span>${t}</span></button>`).join('')}</div><div class="tv-than">${h}</div>`;
}
const veCb = (c) => (dai(c) ? `<div class="bao">${c.khop != null ? `Cảnh đang ngắn hơn lời đã thu (${c.khop} giây) nên lời sẽ bị cắt.` : `Lời này đọc mất khoảng ${docS(c).toFixed(1)} giây, cảnh chỉ dài ${c.tg} giây nên sẽ bị cắt.`}<button type="button" class="bt" data-d="vuaLoi">Kéo dài cảnh cho vừa</button></div>`
  : c.loi.trim() ? `<span class="nho">${c.khop != null ? 'Lời đã thu, vừa với cảnh' : `Đọc hết khoảng ${docS(c).toFixed(1)} giây · cảnh dài ${c.tg} giây`}</span>` : '');
function canhBao() {
  const o = D.canh.map((c, i) => (dai(c) ? `Cảnh ${i + 1} (${c.nhan}): lời dài hơn cảnh` : !c.loi.trim() && ['hinh', 'tailieu', 'may'].includes(D.loai) ? `Cảnh ${i + 1} (${c.nhan}): chưa có lời đọc` : null)).filter(Boolean);
  if (pro()) { const n = D.canh.filter((c) => c.soi?.length || c.loi3?.length || khungLoi(c).length || machCua(c).do.length || machCua(c).vang.length || tayCua(c).loi.length).length; if (n) o.push(`${n} cảnh còn điểm cần xem ở thẻ Soát`); }
  if (D.tile === '9:16' && tong() > 60) o.push(`Video dài ${Math.round(tong())} giây: Shorts và Reels chỉ nhận tới 60 giây`);
  return o;
}
function veTt() {
  const ch = E.chon, c = canhChon(), o = [];
  let dau = 'Video';
  if (!ch) { const cb = canhBao();
    o.push(muc('Tên video', `<input type="text" id="dTen" data-f="ten" value="${esc(D.ten)}">`), muc('Tỉ lệ khung', chipD(Object.keys(TILE), D.tile, 'tile') + veTiLe()), muc('Tổng quan', `<span>${D.canh.length} cảnh · dài <b class="so">${gio(tong())}</b></span>`),
      cb.length ? `<div class="bao"><b>${cb.length} chỗ nên xem</b>${cb.slice(0, 4).map((x) => `<span>${esc(x)}</span>`).join('')}${cb.length > 4 ? `<span>và ${cb.length - 4} chỗ nữa</span>` : ''}${D.canh.some(dai) ? '<button type="button" class="bt" data-d="suaHet">Sửa giúp tôi</button>' : ''}</div>` : '',
      `<span class="nho">Bấm một đoạn trên timeline để sửa đoạn đó. Kéo mép phải của cảnh để đổi độ dài, kéo cả cảnh để đổi thứ tự.</span>`);
  } else if (ch.id === 'nhac') { dau = 'Nhạc nền';
    o.push(muc('Bản nhạc', chipD(NHAC, D.nhac, 'nhac')), muc(`Âm lượng · <span id="iAmSo">${D.am}</span>%`, `<input type="range" id="iAm" data-f="am" min="0" max="100" value="${D.am}" aria-label="Âm lượng nhạc">`),
      `<label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="iNho" data-f="nhoLai" ${D.nhoLai ? 'checked' : ''}> Tự nhỏ lại khi có giọng đọc</label>`, nhacSinh());
  } else if (pro()) { dau = `${vt(c.id) + 1} · ${esc(c.nhan)}`;
    const mbTen = E.mbNv === '__may' ? '🎥 Máy quay' : E.mbNv ? E.mbNv : E.mbSet != null ? (typeof setVat === 'function' && setVat()?.[E.mbSet]?.ten) || 'Đồ set' : '';
    if (mbTen && c.m3) o.push(`<span class="nho">Đang chọn trên mặt bằng: <b>${esc(mbTen)}</b></span>`);
    // cấu hình máy + người TẠI KIM (khoá ◆, đầu, cuối, hay mốc bất kỳ) — Thuộc tính là chỗ đọc khi khung Mặt bằng thấp / đang 3D
    if (c.m3 && E.mbNv === '__may') o.push(`<div class="mb-kim-cfg">${cfgKim()}</div>`);
    o.push(veTtPro(c));
  } else { const i = vt(c.id); dau = `Cảnh ${i + 1} · ${esc(c.nhan)}`;
    o.push(`<div class="day-bt" role="group" aria-label="Phần đang sửa">${[['canh', 'Hình'], ['chu', 'Chữ'], ['giong', 'Lời đọc']].map(([l, t]) => `<button type="button" class="bt" data-d="loai" data-g="${l}" aria-pressed="${ch.loai === l}">${t}</button>`).join('')}</div>`);
    if (ch.loai === 'canh') o.push(
      `<div class="tt-anh"><img src="${hinh(c)}" alt=""><div class="day-bt"><button type="button" class="bt" data-d="moDoi" aria-pressed="${E.moDoi}">Đổi hình</button><button type="button" class="bt" data-d="veLai">${c.ve ? 'Đang vẽ…' : 'Vẽ lại cảnh'}</button></div></div>`, luoiDoi(c), banSinh(c, 'av'),
      muc('Tả cảnh bạn muốn thấy', `<input type="text" id="iMoTa" data-f="mota" placeholder="vd: Heracles ôm cổ sư tử trong hang tối" value="${esc(c.mota)}">`), chipNv(c, true),
      muc('Chuyển động', chipD(CD, c.cd, 'cd')), muc('Thời lượng', nutTg(c)),
      `<details id="iThem" ${E.moThem ? 'open' : ''}><summary>Thêm: cách vào cảnh, thứ tự, tên cảnh</summary>${[muc('Vào cảnh bằng', chipD(CHUYEN, c.chuyen, 'chuyen')), muc('Thứ tự', nutThuTu(i)), muc('Tên cảnh', `<input type="text" id="iNhan" data-f="nhan" value="${esc(c.nhan)}">`)].join('')}</details>`);
    if (ch.loai === 'chu') o.push(muc('Chữ trên màn hình', `<textarea id="iChu" data-f="chu" rows="2" placeholder="Một cụm ngắn, dưới 6 từ">${esc(c.chu)}</textarea>${nutGiongThoai(c)}<span class="nho">Chữ ngắn thì người xem đọc kịp trong lúc nghe.</span>`),
      muc('Vị trí', chipD(VITRI, c.viTri, 'viTri')), muc('Kiểu chữ (cả video)', chipD(KCHU, D.kieuChu, 'kchu')));
    if (ch.loai === 'giong') o.push(muc('Lời đọc của cảnh này', `<textarea id="iLoi" data-f="loi" rows="4" placeholder="Gõ lời đọc bằng tiếng Anh">${esc(c.loi)}</textarea><div id="iCb">${veCb(c)}</div>
        <div class="day-bt"><button type="button" class="bt" data-d="nganLoi">Rút gọn</button>${i === 0 ? '<button type="button" class="bt" data-d="goiY">↻ Câu mở khác</button>' : ''}</div>`),
      muc('Giọng đọc (cả video)', chipD(GIONG, D.giong, 'giong')), muc('Tốc độ đọc', chipD(Object.keys(TOC), D.toc, 'toc')), banSinh(c, 'g'));
  }
  $('#dTt').innerHTML = `<div class="tt-dau"><b>${dau}</b>${ch ? '<button type="button" class="bt tron" data-d="boChon">Bỏ chọn</button>' : ''}</div>${o.join('')}`;
}
/** BẢN ĐÃ SINH (anh 21/11/2026): mọi ảnh / clip / giọng đã sinh của cảnh, chọn lại bản nào cũng được (0đ). Nạp lười theo cảnh đang chọn, tươi 20 giây. */
/** nạp lười một bộ bản đã sinh (khoá k), tươi 20 giây; về thì vẽ lại nếu vẫn đang chọn mục đó; lỗi thì báo, không im */
const napBs = (k, ham, arg, chonId) => { const o = (E.bs ||= {})[k];
  if ((!o || Date.now() - o.luc > 20000) && !o?.dang) { E.bs[k] = { ...(o || {}), dang: true }; goi(ham, arg).then((d) => { E.bs[k] = { d, luc: Date.now() }; if (E.chon?.id === chonId) veD(); }, (e) => { E.bs[k] = { d: o?.d, luc: Date.now() }; bao(`Studio không đọc được các bản đã sinh: ${e.message}`, false, 8000); }); }
  return o?.d; };
/** khung xem Clip: shot phim thật chưa có clip riêng thì hiện ảnh, không mượn đoạn video cả tập (có thể là bản xuất cũ) */
const vidTap = (c) => (D.that && GOC[c.id] ? null : D.vid);
const banSinh = (c, phan) => { if (!D.that || !GOC[c.id]) return ''; const d = napBs(c.id, 'banDaSinhS2', GOC[c.id].id, c.id); if (!d) return ''; const r = [];
  if (phan.includes('v') && d.video.lech) r.push(`<div class="bao"><b>${d.video.lech === 'anh_khac' ? 'Clip đang dùng dựng từ ảnh cũ, chưa có ảnh đang dùng' : 'Ảnh đang dùng chưa có clip'}</b><span>${d.video.lech === 'anh_khac' ? 'Khung xem Clip vẫn phát clip cũ.' : 'Khung xem Clip đang hiện ảnh thay cho clip.'} Dựng clip từ ảnh này để khớp (tốn credits, giá hiện khi bấm).</span><button type="button" class="bt" data-d="dungClip">Dựng clip từ ảnh này</button></div>`);
  const nut = (loai, u, dung, i = 0) => `<button type="button" class="bt" data-d="bsChon" data-k="${loai}" data-i="${i}" data-g="${esc(u)}" aria-pressed="${dung}">${dung ? 'Đang dùng' : 'Dùng bản này'}</button>`;
  if (phan.includes('a') && d.anh.ds.length > 1) r.push(muc(`Ảnh đã vẽ · ${d.anh.ds.length} bản`, `<div class="luoi3">${d.anh.ds.slice().reverse().map((u) => `<button type="button" class="o-hinh" data-d="bsChon" data-k="anh" data-g="${esc(u)}" aria-pressed="${u === d.anh.dung}" aria-label="Dùng ảnh này"><img src="${esc(u)}" alt="" loading="lazy">${d.video.ds.some((v) => v.kf === u) ? '<small>có clip</small>' : ''}</button>`).join('')}</div>`));
  if (phan.includes('v') && d.video.ds.length > 1) r.push(muc(`Clip đã dựng · ${d.video.ds.length} bản`, `<div class="bs-ds">${d.video.ds.slice().reverse().map((v) => { const dung = v.url === (v.ban === 'cuoi' ? d.video.cuoi : d.video.nhap);
    return `<div class="bs-o"><video src="${esc(v.url)}" preload="metadata" muted controls playsinline></video><span class="nho">${v.ban === 'cuoi' ? 'Bản cuối' : 'Nháp'}${v.model ? ` · ${esc(v.model)}` : ''}${v.luc ? ` · ${gioVn(v.luc)}` : ''}</span>${nut('video', v.url, dung)}</div>`; }).join('')}</div>`));
  if (phan.includes('g')) d.giong.filter((x) => x.ds.length > 1).forEach((x) => r.push(muc(`Giọng dòng ${x.dong + 1} · ${x.ds.length} bản${x.loi ? ` · “${esc(x.loi.slice(0, 40))}”` : ''}`, `<div class="bs-ds">${x.ds.map((v) => `<div class="bs-o"><audio src="${esc(v.url)}" preload="none" controls></audio><span class="nho">${v.luc ? gioVn(v.luc) : ''}</span>${nut('giong', v.url, v.url === x.dung, x.dong)}</div>`).join('')}</div>`)));
  return r.join(''); };
const nhacSinh = () => { if (!D.that) return ''; const d = napBs(`t${D.that.tap}`, 'banNhacS2', D.that.tap, 'nhac'); if (!d || d.ds.length < 2) return '';
  return muc(`Nhạc đã sinh · ${d.ds.length} bản`, `<div class="bs-ds">${d.ds.map((v) => `<div class="bs-o"><audio src="${esc(v.url)}" preload="none" controls></audio><span class="nho">${v.luc ? gioVn(v.luc) : ''}</span><button type="button" class="bt" data-d="bsChon" data-k="nhac" data-g="${esc(v.url)}" aria-pressed="${v.url === d.dung}">${v.url === d.dung ? 'Đang dùng' : 'Dùng bản này'}</button></div>`).join('')}</div>`); };
const luoiDoi = (c) => (E.moDoi ? `<div class="luoi3">${khoHinh().slice(0, 18).map((a) => `<button type="button" class="o-hinh" data-d="doiHinh" data-g="${a}" aria-pressed="${c.anh === a}" aria-label="Dùng hình này"><img src="${a}" alt="" loading="lazy"></button>`).join('')}</div>` : '');
const chipNv = (c, coTieuDe) => { if (!D.nvs.length) return ''; const h = `<div class="day-bt">${D.nvs.map((n) => `<button type="button" class="bt nv-bt" data-d="nvCanh" data-g="${n.id}" aria-pressed="${c.nv.includes(n.id)}"><img src="${anhNv(n)}" alt="">${esc(n.ten)}</button>`).join('')}</div>`; return coTieuDe ? muc('Nhân vật trong cảnh', h) : h; };
/** chữ trên màn giống hệt lời thoại của cảnh: bật = chép lời vào chữ và giữ theo khi sửa lời (lưu về studio như chữ màn); bấm lần nữa = bỏ chữ */
const giongThoai = (c) => !!c.loi.trim() && c.chu.trim() === c.loi.trim();
const nutGiongThoai = (c) => `<button type="button" class="bt" data-d="chuThoai" aria-pressed="${giongThoai(c)}" ${c.loi.trim() ? '' : 'disabled'} title="${c.loi.trim() ? 'Chữ trên màn hình lấy đúng nguyên lời thoại của cảnh, sửa lời thì chữ đổi theo. Bấm lần nữa để bỏ chữ.' : 'Cảnh chưa có lời thoại để chép'}">${giongThoai(c) ? '✓ ' : ''}Giống hệt thoại</button>`;
const nutTg = (c) => `<div class="tg"><button type="button" class="bt" data-d="tg" data-g="-0.5" aria-label="Bớt nửa giây">−</button><b class="so">${c.tg} giây</b><button type="button" class="bt" data-d="tg" data-g="0.5" aria-label="Thêm nửa giây">+</button></div>`;
const nutThuTu = (i) => `<div class="day-bt"><button type="button" class="bt" data-d="doiCho" data-g="-1" ${i ? '' : 'disabled'}>← Đưa lên trước</button><button type="button" class="bt" data-d="doiCho" data-g="1" ${i < D.canh.length - 1 ? '' : 'disabled'}>Đưa ra sau →</button></div>`;
/** bảng Thuộc tính bản Pro: năm thẻ theo việc (Máy · Diễn · Thoại · Hình · Soát), mỗi thẻ là các hàng nhãn trái, điều khiển phải */
function veTtPro(c) {
  const i = vt(c.id), n = soLoi(c), T = [['may', 'Máy'], ['dien', 'Diễn'], ['thoai', 'Thoại'], ['hinh', 'Hình'], ['soat', 'Soát']], t = E.ttTab; let h = '';
  if (t === 'may') h = hg('Cỡ cảnh', chipD(CO, c.co, 'dat', 'co')) + hg('Góc', chipD(GM, c.gm, 'dat', 'gm')) + hg('Ống kính', chipD(ONG, c.ong, 'dat', 'ong')) + hg('Máy', chipD(CD, c.cd, 'cd')) + hg('Vào cảnh', chipD(CHUYEN, c.chuyen, 'chuyen'))
    + hg('Dài', nutTg(c)) + hg('Thứ tự', nutThuTu(i)) + hg('Đoạn', `<input type="text" id="iPd" data-f="pd" value="${esc(c.pd)}" placeholder="Tên đoạn">`) + hg('Tên', `<input type="text" id="iNhan" data-f="nhan" value="${esc(c.nhan)}">`);
  if (t === 'dien') h = `<textarea id="iMoTa" data-f="mota" rows="4" placeholder="Chuyện gì xảy ra trong cảnh này">${esc(c.mota)}</textarea>` + hg('Có mặt', chipNv(c) || '<span class="nho">Chưa có nhân vật</span>')
    + hg('Cảm xúc', `<div class="cx">${[0, 1, 2, 3].map((v) => `<button type="button" data-d="dat" data-k="cx" data-g="${v}" aria-pressed="${c.cx === v}" aria-label="Mức ${v}"${giaiNut(`cx${v}`)}></button>`).join('')}</div>`);
  if (t === 'thoai') h = (c.thoai.length ? c.thoai.map((l, k) => `<div class="thoai-d"><i class="dau" title="${esc(l.ai)}">${esc(l.ai[0])}</i><textarea id="iTh${k}" data-f="thoai" data-i="${k}" rows="2">${esc(l.cau)}</textarea></div>`).join('')
      : `<textarea id="iLoi" data-f="loi" rows="4" placeholder="Lời đọc của cảnh này">${esc(c.loi)}</textarea>`) + `<div id="iCb">${veCb(c)}</div>`
    + veLopLoi(c)
    + hg('Chữ', `<div class="chu-o"><input type="text" id="iChu" data-f="chu" value="${esc(c.chu)}" placeholder="Chữ trên màn hình">${nutGiongThoai(c)}</div>`) + hg('Vị trí', chipD(VITRI, c.viTri, 'viTri')) + hg('Tiếng', `<input type="text" id="iTd" data-f="td" value="${esc(c.td)}" placeholder="Tiếng động của cảnh">`) + banSinh(c, 'g');
  if (t === 'hinh') { const ng = nguonCo(), ten = TEN_NG;
    h = `<div class="ba-anh">${ng.map((g) => `<button type="button" class="o-hinh" data-d="nguon" data-g="${g}" aria-pressed="${E.nguon === g}"${giaiNut(g)}><img src="${g === 'lop' && c.nen ? c.nen : g === '3d' && c.k3 ? c.k3 : c.anh}" alt="" style="aspect-ratio:${TILE[D.tile]}"><small>${ten[g]}</small></button>`).join('')}</div>`
      + (D.that && GOC[c.id] ? banSinh(c, 'av') : c.pb ? hg('Bản dựng', `<div class="day-bt">${[...Array(Math.min(c.pb, 6))].map((_, k) => `<button type="button" class="bt" data-d="banPb" aria-pressed="${k === Math.min(c.pb, 6) - 1}">${c.pb - Math.min(c.pb, 6) + k + 1}</button>`).join('')}</div>`) : '')
      + `<div class="day-bt"><button type="button" class="bt" data-d="moDoi" aria-pressed="${E.moDoi}">Đổi ảnh</button>${GOC[c.id] && D.that ? '' : `<button type="button" class="bt" data-d="veLai">${c.ve ? 'Đang vẽ…' : 'Vẽ lại ảnh'}</button><button type="button" class="bt" data-d="dungClip">Dựng lại clip</button>`}</div>` + (GOC[c.id] && D.that ? `<div class="qt-nut">${nutBuoc(`kf1:${c.id}`)}${nutBuoc(`duyet1:${c.id}`)}${c.thoai.length || c.loi ? nutBuoc(`giong1:${c.id}`) : ''}${nutBuoc(`clip1:${c.id}`)}</div>${(GOC[c.id].keyframe_uv || []).length > 1 ? `<span class="nho">Các ảnh đã vẽ của cảnh này, bấm để dùng:</span><div class="luoi3">${GOC[c.id].keyframe_uv.slice(-9).map((u) => `<button type="button" class="o-hinh" data-d="uvChon" data-g="${esc(u)}" aria-pressed="${GOC[c.id].keyframe_url === u}" aria-label="Dùng ảnh này"><img src="${esc(nho(u, 320))}" alt="" loading="lazy"></button>`).join('')}</div>` : ''}` : '') + luoiDoi(c); }
  if (t === 'soat') { const r = [], d = (l, chu, nut = '') => r.push(`<div class="soat ${l}"><i></i><span>${chu}</span>${nut}</div>`);
    if (c.kiem?.length) { const th = c.kiem.filter((k) => !k.ok).map((k) => k.n); if (th.length) d('loi', `Thiếu trong khung 3D: ${esc(th.join(', '))}`); else d('ok', 'Đủ nhân vật trong khung 3D'); }
    if (dai(c)) d('loi', 'Lời dài hơn cảnh', '<button type="button" class="bt" data-d="vuaLoi">Kéo dài</button>'); else if (c.loi.trim()) d('ok', 'Lời vừa thời lượng');
    for (const s of c.loi3 || []) d('canh', `Mặt bằng: ${esc(s)}`);
    { const mc = machCua(c); mc.do.forEach((s) => d('loi', `Liền mạch: ${esc(s)}`)); mc.vang.forEach((s) => d('canh', `Liền mạch: ${esc(s)}`)); }
    if (D.that) for (const s of tayCua(c).loi) d('canh', `Đồ ở tay: ${esc(s)}`);
    (c.soi || []).forEach((s, k) => d('canh', `Clip: ${esc(s.toLowerCase())}`, `<button type="button" class="bt" data-d="boSoi" data-g="${k}">Đã xem</button>`));
    if (i) d('ok', 'Nối với cảnh trước');
    // SỔ CHẤM của shot — mọi điểm soát / chấm studio đã lưu (giống trang shot của studio.on): soat.*, kiem_khung, soi_mat, diem_prompt, soi_clip
    { const g = GOC[c.id] || {}, kl = khungLoi(c), chu = (x) => (typeof x === 'string' ? x : x?.mo_ta || x?.loi || x?.sua || x?.ten || JSON.stringify(x)).toString().slice(0, 300);
      if (kl.length) kl.forEach((x) => d('loi', `Khung hình: ${esc(x.ghi)}`, '<button type="button" class="bt" data-d="mbSuaKhung">Sửa máy theo chuẩn</button>')); else if (rawCua(c)?.dat && MBC?.soatKhung) d('ok', 'Khung hình đạt chuẩn vùng an toàn');
      const TEN_SOAT = { khung: 'Khung hình (đã lưu)', clip: 'Soát clip', may: 'Soát máy', anh: 'Soát ảnh' }, luc = (x) => (x?.luc ? ` · ${new Date(x.luc).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' })}` : '');
      for (const [k, x] of Object.entries(g.soat || {})) { if (k !== 'khung' || kl.length) continue;   /* keyframe / clip / may hiện qua soatKeyframe / soatClip / mayClip (chỉ khi còn khớp ảnh / clip đang dùng) */ if (x?.dat) d('ok', `${esc(TEN_SOAT[k] || k)}: đạt${luc(x)}${x.sua?.length ? ` · đã sửa: ${esc(x.sua.join(', '))}` : ''}`); else (x?.loi?.length ? x.loi : ['chưa đạt']).forEach((l) => d('canh', `${esc(TEN_SOAT[k] || k)}: ${esc(chu(l))}${luc(x)}`)); }
      const so = SO && D.that && SO.tapId === D.that.tap ? SO.shot?.[g.id] : null, mau = (x) => (x >= 75 ? 'ok' : x >= 55 ? 'canh' : 'loi');
      if (so?.murch) { const m = so.murch; d(mau(m.tong), `<b>Điểm Murch ${m.tong}/100</b>${SO.canh?.[c.pd] != null ? ` · phân cảnh ${SO.canh[c.pd]}` : ''}${SO.tap != null ? ` · cả tập ${SO.tap}` : ''} <span class="nho">(ước lượng để so shot trong tập)</span>`);
        for (const [k, tc] of Object.entries(SO.tieu_chi || {})) { const v = Math.round((+m.phan?.[k] || 0) * 100); d(mau(v), `${esc(tc.ten)} ${v} <span class="nho">· trọng số ${tc.trong_so}%${m.ly_do?.[k] ? ` · ${esc(m.ly_do[k])}` : ''}</span>`); } }
      if (so?.prompt) { const p = so.prompt; d(mau(p.diem), `<b>Điểm prompt ${p.diem}</b> · ảnh ${p.diem_keyframe} · video ${p.diem_video}${luc(p)}`); (p.loi || []).forEach((l) => d(l.phat >= 20 ? 'loi' : 'canh', `Prompt ${esc(l.buoc)}: ${esc(l.chu)} <span class="nho">(−${l.phat}${l.phat >= 20 ? ', chặn sinh' : ''})</span>`)); }
      const kq = (ten, x) => { if (!x) return; if (x.dat || x.ket === 'dat') d('ok', `${ten}: đạt${luc(x)}`); else if (x.ket === 'can_mat') (x.loi?.length ? x.loi : ['cần mắt người xem lại']).forEach((l) => d('canh', `${ten}: ${esc(chu(l))}${luc(x)}`)); else (x.loi?.length ? x.loi : ['chưa đạt']).forEach((l) => d(x.ket === 'truot' ? 'loi' : 'canh', `${ten}: ${esc(chu(l))}${luc(x)}`)); };
      kq('Kiểm khung ảnh', so?.kiem_khung || g.kiem_khung); kq('Soát ảnh khung', so?.soat_keyframe); kq('Soát clip', so?.soat_clip); kq('Máy chấm clip', so?.may_clip);
      const sm = so?.soi_mat || g.soi_mat; if (sm) d(sm.dat ? 'ok' : 'canh', `Soi mặt: ${sm.dat ? 'đạt' : 'lệch'}${(sm.ket || []).map((x) => ` · ${esc(x.ten || '')} giống ${Math.round((+x.giong || 0) * 100)}%`).join('')}${luc(sm)}`);
      if (so?.cam_xuc) d(mau(so.cam_xuc.diem), `Cảm xúc đo được ${so.cam_xuc.diem} · ${esc(so.cam_xuc.ly_do || '')}`);
      (so?.thieu_bieu_cam || []).forEach((l) => d('canh', `Biểu cảm: ${esc(chu(l))}`));
      const sc = so?.soi_clip || g.soi_clip; if (sc && !sc.bo_qua && sc.dat) d('ok', `Soi clip: đạt${luc(sc)}`); }
    // SỬA BẰNG AI (anh 04/12/2026): gom mọi dòng lỗi / cảnh báo → Lệnh AI sửa shot → chấm lại bằng bộ chấm độc lập (soShotS2 + soát khung, không phải AI vừa sửa)
    const loiS = r.filter((x) => /class="soat (loi|canh)"/.test(x)).map((x) => x.replace(/<button[\s\S]*?<\/button>/g, '').replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&amp;/g, '&').trim()).filter(Boolean);
    (E.soatLoi ||= {})[c.id] = loiS; const kqAi = E.soatAi?.[c.id];
    const dauAi = kqAi ? `<div class="soat ${kqAi.dang ? 'canh' : kqAi.sau == null ? 'loi' : kqAi.sau >= kqAi.truoc ? 'ok' : 'loi'}"><i></i><span>${kqAi.dang ? `AI đang sửa${kqAi.buoc ? ` · ${esc(kqAi.buoc)}` : ''}…` : `<b>Lần sửa AI ${esc(kqAi.luc)}</b>: ${kqAi.truoc != null && kqAi.sau != null ? `Murch ${kqAi.truoc} → ${kqAi.sau} · ` : ''}lỗi ${kqAi.n0} → ${kqAi.n1 ?? '?'}${kqAi.ghi ? ` · ${esc(kqAi.ghi)}` : ''} <span class="nho">(chấm lại độc lập)</span>`}</span></div>` : '';
    const nutAi = D.that && !chiXem() && (loiS.length || kqAi) ? `<div><button type="button" class="bt" data-d="soatAiSua" ${kqAi?.dang || !loiS.length ? 'disabled' : ''} title="Gửi ${loiS.length} điểm lỗi cho Lệnh AI sửa shot này, rồi chấm lại bằng bộ chấm độc lập (↶ hoàn tác ở Lệnh AI)">✦ Sửa bằng AI${loiS.length ? ` (${loiS.length} điểm)` : ''} · chấm lại</button></div>` : '';
    h = nutAi + dauAi + (r.join('') || '<span class="nho">Chưa có gì để soát.</span>') + (D.that && !co('nk') ? '<div><button type="button" class="bt" data-d="nkBat">Xem từng bước sinh của cảnh</button></div>' : ''); }
  return `<div class="tt-tab" role="tablist">${T.map(([k, ten]) => `<button type="button" role="tab" data-d="ttTab" data-g="${k}" aria-selected="${t === k}" title="${ten}">${ic(ten)}<span>${ten}</span>${k === 'soat' && n ? `<u>${n}</u>` : ''}</button>`).join('')}</div><div class="tt-pro">${h}</div>`;
}
/** các phân cảnh liền nhau theo thứ tự timeline: [{ k = tên ('' = chưa phân cảnh), ds = các shot }] */
function nhomPc() { const g = []; D.canh.forEach((c) => { const k = c.pd || ''; if (!g.length || g.at(-1).k !== k) g.push({ k, ds: [] }); g.at(-1).ds.push(c); }); return g; }
function vePc() {
  const g = []; D.canh.forEach((c, i) => { const k = c.pd || ''; if (!g.length || g.at(-1).k !== k) g.push({ k, ds: [] }); g.at(-1).ds.push([c, i]); });
  const { c: dang } = canhTai(Math.min(E.t, tong() - 0.001));
  $('#dPc').innerHTML = g.map(({ k, ds }) => `${k ? `<h3>${esc(k)}<span class="so">${gio(ds.reduce((a, [c]) => a + c.tg, 0))}</span></h3>` : ''}<div class="pc-luoi" style="--cot:${D.tile === '16:9' ? 104 : 66}px">${ds.map(([c, i]) => `<button type="button" class="pc-o${E.chon?.id === c.id ? ' chon' : ''}${dang.id === c.id ? ' dang' : ''}" data-d="chonCanh" data-g="${c.id}" title="${esc(c.nhan)}" style="aspect-ratio:${TILE[D.tile]}">
    <img src="${E.nguon === '3d' && c.k3 ? c.k3 : hinh(c)}" alt="" loading="lazy"><b>${i + 1}</b>${la2d(c) ? '<em class="pc-2d" title="Khung nháp chụp từ mặt bằng 3D — chưa có keyframe">Nháp</em>' : ''}<i>${c.tg}s</i>${(() => { const m = SO && D.that && SO.tapId === D.that.tap ? SO.shot?.[GOC[c.id]?.id]?.murch : null; return m ? `<em class="pc-diem" style="position:absolute;top:2px;right:2px;font:700 10px system-ui;padding:1px 4px;border-radius:4px;background:rgba(0,0,0,.65);color:${m.tong >= 75 ? '#4ade80' : m.tong >= 55 ? '#f2c770' : '#f87171'}" title="Điểm Murch ${m.tong}/100 — mở thẻ Soát để xem 6 tiêu chí">${m.tong}</em>` : ''; })()}${soLoi(c) ? '<u title="Có điểm cần xem"></u>' : ''}</button>`).join('')}</div>`).join('');
}
function veKb() {
  $('#dKb').innerHTML = D.canh.map((c, i) => `<button type="button" class="kb-d${E.chon?.id === c.id ? ' chon' : ''}" data-d="chonLoi" data-g="${c.id}"><b class="so">${i + 1}</b><span class="kb-than">${c.mota ? `<small class="kb-hd">${esc(c.mota)}</small>` : ''}<span class="kb-loi">${c.thoai.length ? c.thoai.map((l) => `<em>${esc(l.ai)}</em> ${esc(l.cau)}`).join(' ') : esc(c.loi) || '<span class="nho">Không lời</span>'}</span>${c.td ? `<small class="kb-td">♪ ${esc(c.td)}</small>` : ''}</span><i class="so">${c.tg}s</i></button>`).join('');
}
/** widget Lớp: các thành phần ghép nên cảnh đang ở kim, lớp trên cùng đứng đầu (như bảng lớp của AE). Mắt = ẩn / hiện, bấm tên = chỉ xem lớp đó. */
function veLp() {
  const { c, i } = canhTai(Math.min(E.t, tong() - 0.001)), el = $('#dLp');
  if (!c.lop) { el.innerHTML = `<div class="trong-w sang">${coLop() ? 'Cảnh này chưa tách lớp.' : 'Video này dựng từ ảnh và clip nên không tách lớp.<br>Lớp dùng cho video ghép từ bản đồ, hình dán và chữ.'}</div>`; return; }
  const an = c.an || [], solo = E.solo?.id === c.id ? E.solo.k : null;
  const thu = (l) => { const [x0, y0, x1, y1] = l.hop, w = x1 - x0 + 1, h = y1 - y0 + 1, z = Math.min(40 / w, 40 / h, 0.6); return `background-image:url('${l.anh}');background-size:${360 * z}px ${640 * z}px;background-position:${(44 - w * z) / 2 - x0 * z}px ${(44 - h * z) / 2 - y0 * z}px`; };
  el.innerHTML = `<div class="lp-dau"><span class="nho">Cảnh ${i + 1} · ${c.lop.length} lớp trên bản đồ</span>${solo || an.length ? '<button type="button" class="bt tron" data-d="lopHet">Hiện tất cả</button>' : ''}</div>`
    + [...c.lop].reverse().map((l) => `<div class="lp-d${solo === l.k ? ' solo' : ''}${an.includes(l.k) ? ' an' : ''}"><button type="button" class="bt ic-bt" data-d="lopAn" data-g="${l.k}" aria-pressed="${!an.includes(l.k)}" title="${an.includes(l.k) ? 'Hiện lớp' : 'Ẩn lớp'}" aria-label="Ẩn hoặc hiện lớp ${l.ten}">${ic(an.includes(l.k) ? 'Mắt tắt' : 'Mắt')}</button>
      <button type="button" class="lp-than" data-d="lopSolo" data-g="${l.k}" title="Chỉ xem lớp này" aria-pressed="${solo === l.k}"><span class="lp-anh" style="${thu(l)}"></span><span><b>${ic(l.bt)}${l.ten}</b><small>${esc(l.chi)}</small></span></button></div>`).join('')
    + `<div class="lp-d nen"><span class="bt ic-bt" aria-hidden="true">${ic('Mắt')}</span><span class="lp-than"><span class="lp-anh" style="background-image:url('${c.nen}');background-size:cover"></span><span><b>${ic('Mặt bằng')}Bản đồ nền</b><small>Luôn hiện</small></span></span></div>`;
}
/** mặt bằng nhìn từ trên xuống của cảnh đang ở kim: bối cảnh, người, máy quay và vùng máy thấy. Kéo người / máy / điểm ngắm để sửa. */
// ── mặt bằng của shot: 2D (SVG, kéo trên mặt sàn) hoặc 3D (three.js, mb3d.js) — MẶT BẰNG RIÊNG CỦA STUDIO 2 (anh 30/11/2026: không phụ thuộc studio):
//    shot đọc qua dsCanhS2 (may_3d = xv_canh.mb_s2, chưa có thì mặt bằng studio làm điểm khởi đầu), bộ set của tập + khối người / đồ qua docMbS2.
//    Tạo mới (taoMbS2), kéo / gõ số (luuMbS2), thêm bớt người / đồ (nvMbS2), sửa bộ set (luuSetS2) — tất cả 0₫, không cần Blender hay khung xám.
let MB3 = null, MBC = null, B3_TAI = null;
const huyMb3 = () => { if (!MB3) return; try { MB3.api?.huy(); } catch {} MB3 = null; };
/** bối cảnh 3D cả tập (bộ set + khối nhân vật) + luật mặt bằng dùng chung (mb-chung.js): tải một lần khi mở mặt bằng */
let MBC_TAI = null;
function taiB3() { const t = D.that?.tap;
  // phim mẫu không có tập trên studio: vẫn phải nạp trình mặt bằng 2D, không thì kẹt "Đang tải mặt bằng…" mãi (góp ý #1995)
  if (!t) { if (!MBC && !MBC_TAI) MBC_TAI = import('./mb-chung.js?v=__BAN__').then((M) => { MBC = M; veMb(); }, (e) => { MBC = { loi: e.message }; veMb(); }); return; }
  if ( (D.b3?.tap === t && MBC) || B3_TAI === t) return; B3_TAI = t;
  const tuS2 = (b) => ({ tap: t, sets: Object.fromEntries(Object.entries(b?.sets || { tap: { ten: 'Bộ set chung của tập', vat: b?.set?.vat || [] } }).map(([k, v]) => [k, { id: k, ten: v.ten, du_lieu: { vat: v.vat || [] }, luu: JSON.stringify(v.vat || []) }])), khoi: b?.khoi || {}, loai: b?.loai || {}, dien: b?.dien || {} });
  Promise.all([D.b3?.tap === t ? D.b3 : goi('docMbS2', t).then(tuS2, (e) => ({ ...tuS2(null), loi: e.message })), MBC || import('./mb-chung.js?v=__BAN__')])
    .then(([b, M]) => { MBC = M; if (D.that?.tap === t) D.b3 = b; if (b.loi) bao(`Không đọc được bộ set của tập: ${b.loi}`, false, 8000); },
      (e) => { MBC = { loi: e.message }; bao(`Không tải được trình mặt bằng: ${e.message}`, false, 8000); })
    .finally(() => { B3_TAI = null; if (D.that?.tap === t) { anim3d(); if (co('mb')) veMb(); dungDienTap().catch((e) => bao(`Không dựng được bản diễn cả cảnh: ${e.message}`, false, 9000)); } }); }
/** bộ set Studio 2: một bộ chung cho cả tập (phim thật: docMbS2; phim mẫu: D.set.vat trong trang) */
const canhMb = () => canhTai(Math.min(E.t, tong() - 0.001)).c;
/** BỘ SET CỦA SHOT theo BỐI CẢNH gắn ở shot (anh 30/11/2026: mỗi bối cảnh một bộ set): 'bc<id>' của bối cảnh đầu tiên có trong danh sách shot, không có → 'tap' (chung của tập) */
/** BỘ SET CỦA SHOT = bộ set của CẢNH (anh 03/12/2026 "không liền mạch giữa các shot"): các shot cùng phan_doan đứng chung MỘT bộ set — bối cảnh có mặt ở nhiều shot
 *  của cảnh nhất (hoà thì bối cảnh của shot đầu cảnh); shot lẻ (không phan_doan) theo bối cảnh đầu tiên của chính nó. Trước đây mỗi shot lấy bối cảnh đứng đầu danh sách của nó → nền nhảy giữa hai shot liền nhau. */
const khoaSet = (c) => { if (!D.that || !c) return 'tap'; const bcs = (x) => x.nv.map(mauNv).filter((y) => y?.loai === 'boi_canh' && D.b3?.sets?.[`bc${y.id}`]).map((y) => y.id);
  const ds = c.pd ? D.canh.filter((x) => x.pd === c.pd) : [c], dem = new Map(); for (const x of ds) for (const id of new Set(bcs(x))) dem.set(id, (dem.get(id) || 0) + 1);
  if (!dem.size) return 'tap'; const thu = ds.flatMap(bcs); const b = [...dem.entries()].sort((p, q) => q[1] - p[1] || thu.indexOf(p[0]) - thu.indexOf(q[0]))[0][0]; return `bc${b}`; };
const setCua = (c = canhMb()) => (D.that ? D.b3?.sets?.[khoaSet(c)] || D.b3?.sets?.tap || null : D.set ? { id: 'mau', ten: 'Bộ set', du_lieu: { vat: (D.set.vat ||= []) } } : null);
const setVat = () => setCua()?.du_lieu?.vat || null;
/** KHUNG ANIMATIC từ cảnh 3D của mặt bằng (mb3d.js › chupShot) cho mọi shot có mặt bằng: đầu + cuối shot. Ô nhỏ trên mặt bằng và Khung xem dùng chung (B2D). */
let hA3 = 0, M3D = null, hSong = 0;
/** XEM SỐNG lúc kéo trên mặt bằng 2D: chụp lại khung máy của shot từ đúng chỗ đang kéo (2D và 3D là một cảnh) → ô nhỏ đổi theo tay */
function xemSong(c) { if (!M3D || !c.m3 || hSong) return; hSong = requestAnimationFrame(() => { hSong = 0; const img = mbEl.querySelector('.mb-anim img'); if (!img) return; const raw = rawCua(c) || {};
  try { img.src = M3D.chupShot({ set: setCua(c), khoi: D.that ? D.b3?.khoi : khoiMau(), may: { ...raw, ...m3Raw(c.m3), them: raw.them }, doc: D.tile === '9:16', u: E.mbLuc === 'ket' ? 1 : 0, khongNhan: khongNhan(), nhan: `#${D.canh.indexOf(c) + 1} · ${setCua(c)?.ten || ''}` }); } catch {} }); }
/** dải nhãn "ĐẦU shot · bối cảnh" vẽ thẳng vào ảnh animatic → tắt ở menu Hiện hoặc Ẩn tạm thì vẽ lại không nhãn (góp ý #2002) */
function khongNhan() { return (E.anKhung || []).includes('nhan') || !!E.anTam; }
function anim3d() { const t = D.that?.tap; if (!t || !D.b3 || D.b3.tap !== t || B2D_TAP !== t) return; clearTimeout(hA3);
  hA3 = setTimeout(() => import('./tu-the.js?v=__BAN__').then((T) => T.napMocap()).then(() => import('./mb3d.js?v=__BAN__')).then((M) => { M3D = M; if (D.that?.tap !== t || !D.b3) return; const doc = D.tile === '9:16';
    D.canh.forEach((c, i) => { if (!c.m3) return; const set = setCua(c), raw = rawCua(c), o = { set, khoi: D.b3.khoi, may: { ...raw, vi_tri: Array.isArray(raw.vi_tri) ? raw.vi_tri : [] }, doc, khongNhan: khongNhan(), nhan: `#${i + 1} · ${set?.ten || ''}` };
      try { const n = M.coDong(o.may) ? Math.max(6, Math.min(40, Math.round(c.tg * 8))) : 1, k = [...Array(n)].map((_, j) => M.chupShot({ ...o, u: n === 1 ? 0 : j / (n - 1) }));
        B2D[c.id] = { dau: k[0], ket: k[n - 1], khung: k };
        // pass điều khiển: cùng số khung, cùng thời điểm; màu nhân vật cố định theo thứ tự tên trong cả tập (một người một màu ở mọi shot)
        if (E.nguon === 'pass' || E.ss) { const kp = [...Array(n)].map((_, j) => M.chupShot({ ...o, pass: true, mauPass: mauPassTap(), u: n === 1 ? 0 : j / (n - 1) })); B2P[c.id] = { dau: kp[0], ket: kp[n - 1], khung: kp }; } } catch (e) { console.error('[animatic 3D]', e); } });
    veD(); }), 300); }
/** một nhân vật một màu pass cho cả tập: xếp theo thứ tự tên xuất hiện */
function mauPassTap() { const m = {}; let i = 0; for (const c of D.canh) for (const v of rawCua(c)?.vi_tri || []) if (!(v.ten in m)) m[v.ten] = i++; return m; }
/** TẢI PASS của shot đang chọn thành video WebM (8 khung/giây, đúng thời lượng shot) — đưa vào model video-sang-video (VACE / Runway / Luma) làm bản điều khiển */
async function taiPass() { const c = canhTai(Math.min(E.t, tong() - 0.001)).c, b = B2P[c?.id]; if (!b?.khung?.length) { anim3d(); return bao('Đang chụp pass của shot, bấm lại sau vài giây.'); }
  const img = await Promise.all(b.khung.map((u) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = u; }))), cv = document.createElement('canvas'); cv.width = img[0].width; cv.height = img[0].height;
  const g = cv.getContext('2d'), st = cv.captureStream(0), tr = st.getVideoTracks()[0], rec = new MediaRecorder(st, { mimeType: 'video/webm' }), ph = []; rec.ondataavailable = (e) => ph.push(e.data);
  const dt = (c.tg * 1000) / img.length; rec.start(); for (const i of img) { g.drawImage(i, 0, 0); tr.requestFrame?.(); await new Promise((z) => setTimeout(z, dt)); } rec.stop(); await new Promise((z) => (rec.onstop = z));
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(ph, { type: 'video/webm' })); a.download = `pass-shot-${D.canh.indexOf(c) + 1}.webm`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  bao(`Đã tải pass shot ${D.canh.indexOf(c) + 1} (${img.length} khung, ${c.tg}s).`); }
/** khối 3D cho phim mẫu (không có docMbS2): người = ma-nơ-canh 170 cm, đồ = hộp 30 cm, màu theo mặt bằng 2D */
const khoiMau = () => Object.fromEntries(Object.entries(D.set?.khoi || {}).map(([t, o]) => [t, o.nguoi ? { hinh: 'nguoi', co: [44, 26, 170], mau: '#c99a74', ao: o.mau } : { hinh: 'hop', co: [30, 30, 30], mau: o.mau }]));
/** may_3d thô của shot: phim thật = bản Studio 2 vừa đọc; phim mẫu = dựng lại từ m3 */
const rawCua = (c) => GOC[c.id]?.may_3d || (c.m3 ? m3Raw(c.m3) : null);
/** bản 2D (animatic) vẽ từ mặt bằng: sửa xong thì vẽ lại (gom các lần thả tay liền nhau) */
const lam2d = () => anim3d();
/** áp một patch lên m3 trong trang (phim mẫu: không có máy chủ) */
function apM3(c, p) { if (c.m3) c.m3 = m3Tu(apRaw(m3Raw(c.m3), p)); }
/** lưu bộ set của tập (phim mẫu: chỉ trong trang) */
async function luuSet(c = canhMb()) { const vat = setCua(c)?.du_lieu?.vat; if (!vat) return; E.m3v = (E.m3v || 0) + 1;
  if (D.that) { const k = khoaSet(c), s0 = D.b3?.sets?.[k]; try { const kq = await ghiSv('luuSetS2', D.that.tap, vat, k); if (s0) datSetMoi(k, kq.set.vat, 'sửa bộ set'); } catch (e) { bao(`Không lưu được bộ set: ${e.message}`, false, 9000); D.b3 = null; } }
  veMb(); anim3d(); }
/** bộ set của khoá k vừa đổi trên máy chủ: ghi sổ hoàn tác (bản đã lưu trước → bản mới) rồi nhận làm bản đã lưu */
function datSetMoi(k, vat, ten) { const s0 = D.b3?.sets?.[k]; if (!s0) return; const truoc = s0.luu ? JSON.parse(s0.luu) : null;
  if (truoc) ghiLs({ k: 'set', khoa: k, ten: `${ten} ${s0.ten}`, truoc, sau: sach(vat) }); s0.du_lieu.vat = vat; s0.luu = JSON.stringify(vat); }
/** MẶT BẰNG MỚI cho phim mẫu: người / đồ của shot đứng thành hàng trước máy (phim thật do máy chủ dựng — taoMbS2) */
function taoMbMau(c) { if (c.m3) return; D.set ||= { vat: [], khoi: {} }; const ds = c.nv.map((id) => D.nvs.find((n) => n.id === id)).filter(Boolean);
  ds.forEach((n) => { D.set.khoi[n.ten] ??= { w: 45, h: 45, nguoi: !/đồ|vật|đạo cụ|sản phẩm/i.test(n.vai || ''), mau: MAU_NV[Object.keys(D.set.khoi).length % MAU_NV.length] }; });
  c.m3 = { dat: [0, -300, 150], nhin: [0, 0, 140], mm: 35, vt: ds.map((n, k) => ({ ten: n.ten, x: Math.round((k - (ds.length - 1) / 2) * 90), y: 0, z: 0, h: ds.length === 2 ? (k ? 300 : 60) : 0 })) }; }
/** ghi một thay đổi mặt bằng lên studio; studio trả may_3d mới + cảnh báo trục 180° / hướng nhìn của shot này và shot sau */
/** HOÀN TÁC / LÀM LẠI MẶT BẰNG (anh 01/12/2026): mỗi lượt lưu ghi bản trước + bản sau (mặt bằng shot, danh sách người của shot, bộ set) vào sổ của tập.
 *  ↶ / ↷ ở thanh mặt bằng, hoặc Ctrl/⌘ + Z / Shift + Z khi đang làm trong khung Mặt bằng. Áp lại = ghi nguyên bản đó lên máy chủ (datMbS2, luuSetS2). */
const sach = (x) => (x == null ? x : JSON.parse(JSON.stringify(x)));
function soMb() { const t = D.that?.tap; if (!E.mbLs || E.mbLs.tap !== t) E.mbLs = { tap: t, lui: [], toi: [] }; return E.mbLs; }
/** GÓC NHÌN THEO SHOT (lưu máy chủ, mb_s2.xem): d3 = máy xem 3D, d2 = khung 2D — F5 / mở lại vẫn đúng góc đã để */
const hXem = {};
function luuXem(c, phan, v) { const r = GOC[c?.id]?.may_3d; if (!r || !D.that) return; r.xem = { ...(r.xem || {}), [phan]: v }; const id = GOC[c.id].id;
  clearTimeout(hXem[id]); hXem[id] = setTimeout(() => ghiSv('luuXemS2', id, { [phan]: v }).catch(() => {}), 900); }
function ghiLs(muc) { if (!D.that || E.mbApLs) return; const so = soMb(); so.lui.push(muc); if (so.lui.length > 100) so.lui.shift(); so.toi = []; }
/** danh sách người / đồ / bối cảnh của shot theo dữ liệu máy chủ → chip n<id> của trang */
const nvTu = (ds) => [...new Set((ds || []).map((v) => { const a = typeof v === 'number' ? (D.that.mau || []).find((m) => m.id === v) : mauTen(v); return a ? `n${a.id}` : null; }).filter(Boolean))];
async function apLs(huong) { const so = soMb(), muc = (huong < 0 ? so.lui : so.toi).pop(); if (!muc) return bao(huong < 0 ? 'Không còn gì để hoàn tác trên mặt bằng.' : 'Không còn gì để làm lại.');
  const ban = huong < 0 ? muc.truoc : muc.sau; E.mbApLs = true;
  try {
    if (muc.k === 'dien') { await ghiSv('luuDienS2', D.that.tap, muc.khoa, ban.dien, ban.views); apDien(muc.khoa, ban.dien, ban.views); }
    else if (muc.k === 'set') { const kq = await ghiSv('luuSetS2', D.that.tap, ban, muc.khoa); const s0 = D.b3?.sets?.[muc.khoa]; if (s0) { s0.du_lieu.vat = kq.set.vat; s0.luu = JSON.stringify(kq.set.vat); } }
    else { const kq = await ghiSv('datMbS2', muc.id, ban.mb, ban.nv); const c = D.canh.find((x) => GOC[x.id]?.id === muc.id); const r = c && GOC[c.id];
      if (r) { r.may_3d = kq.may_3d; r.nhan_vat = kq.nhan_vat; c.m3 = kq.may_3d ? m3Tu(kq.may_3d) : null; if (ban.nv) c.nv = nvTu(kq.nhan_vat);
        if (D.set && c.m3) for (const v of c.m3.vt) D.set.khoi[v.ten] ??= { w: 45, h: 45, nguoi: mauTen(v.ten)?.loai === 'nhan_vat', mau: MAU_NV[Object.keys(D.set.khoi).length % MAU_NV.length] }; } }
    (huong < 0 ? so.toi : so.lui).push(muc); bao(`${huong < 0 ? 'Đã hoàn tác' : 'Đã làm lại'}: ${muc.ten}`, false, 3500);
  } catch (e) { (huong < 0 ? so.lui : so.toi).push(muc); bao(`Không ${huong < 0 ? 'hoàn tác' : 'làm lại'} được: ${e.message}`, false, 9000); }
  E.mbApLs = false; E.m3v = (E.m3v || 0) + 1; veD(); veMb(); napMach().then(() => veD()); lam2d(); }
/** ───────── DIỄN CẢ CẢNH (dien.js — khuôn master scene): người / đồ diễn MỘT lần trên thời gian cả cảnh (các shot cùng phan_doan), shot chỉ là máy quay + khoảng thời gian.
 *  Mọi lần sửa người / đồ ở một shot: cắt bản xem từ bản diễn cảnh → áp sửa → ghép lại vào cảnh → cắt lại bản xem cho MỌI shot cùng cảnh → lưu một lần. */
let DIEN = null; const DIEN_TAI = import('./dien.js?v=__BAN__').then((x) => { DIEN = x; return x; });
function canhDien(c) { const id = GOC[c.id]?.id, ds = c.pd ? D.canh.filter((x) => x.pd === c.pd && x.m3 && GOC[x.id]?.may_3d) : [c];
  const T = ds.reduce((a, x) => a + (+x.tg || 4), 0) || 1; let t = 0;
  return { khoa: c.pd ? `pd:${c.pd}` : `shot:${id}`, shots: ds.map((x) => { const a = t / T; t += +x.tg || 4; return { c: x, a: Math.round(a * 10000) / 10000, b: Math.round((t / T) * 10000) / 10000 }; }) }; }
const tenShot = (x) => (GOC[x.id]?.may_3d?.vi_tri || []).filter((v) => Array.isArray(v.tam)).map((v) => v.ten);
function apDien(khoa, dien, views) { D.b3.dien = { ...(D.b3.dien || {}) }; if (dien) D.b3.dien[khoa] = dien; else delete D.b3.dien[khoa];
  for (const x of D.canh) { const r = GOC[x.id]; if (!r?.may_3d || !views[r.id]) continue; r.may_3d = { ...r.may_3d, vi_tri: views[r.id] }; x.m3 = m3Tu(r.may_3d); }
  E.m3v = (E.m3v || 0) + 1; veD(); veMb(); lam2d(); }
/** bản diễn cảnh hiện có (chưa có thì dựng từ các shot, nối đuôi) — kèm mọi tên đang có mặt ở các shot */
function dienHienCo(cd) { let dien = D.b3?.dien?.[cd.khoa] ? sach(D.b3.dien[cd.khoa]) : null, lech = [];
  if (!dien) { const r = DIEN.tuShots(cd.shots.map((s) => ({ a: s.a, b: s.b, vi_tri: GOC[s.c.id].may_3d.vi_tri || [] }))); dien = { vi_tri: r.vi_tri }; lech = r.lech; }
  for (const s of cd.shots) for (const v of GOC[s.c.id].may_3d.vi_tri || []) if (Array.isArray(v.tam) && !dien.vi_tri.some((x) => x.ten === v.ten)) dien.vi_tri.push(DIEN.ghepShot(null, v, s.a, s.b));
  return { dien, lech }; }
async function ghiDien(cd, dien, ten, truoc) { const views = Object.fromEntries(cd.shots.map((s) => [GOC[s.c.id].id, DIEN.xemShot(dien, s.a, s.b, tenShot(s.c))]));
  const truocV = Object.fromEntries(cd.shots.map((s) => [GOC[s.c.id].id, sach(GOC[s.c.id].may_3d.vi_tri || [])]));
  await ghiSv('luuDienS2', D.that.tap, cd.khoa, dien, views);
  ghiLs({ k: 'dien', khoa: cd.khoa, ten, truoc: { dien: truoc, views: truocV }, sau: { dien: sach(dien), views } }); apDien(cd.khoa, dien, views); }
async function luuDien(c, pv) { await DIEN_TAI; const cd = canhDien(c), me = cd.shots.find((s) => s.c === c); if (!me) return;
  const truoc = sach(D.b3.dien?.[cd.khoa] ?? null), { dien } = dienHienCo(cd), raw = GOC[c.id].may_3d;
  const moi = apRaw({ ...raw, vi_tri: DIEN.xemShot(dien, me.a, me.b, tenShot(c)) }, { vi_tri: pv }).vi_tri;
  for (const q of pv) { const v = moi.find((x) => x.ten === q.ten); if (!v) continue; const i = dien.vi_tri.findIndex((x) => x.ten === v.ten), sv = DIEN.ghepShot(i >= 0 ? dien.vi_tri[i] : null, v, me.a, me.b); if (i >= 0) dien.vi_tri[i] = sv; else dien.vi_tri.push(sv); }
  try { await ghiDien(cd, dien, `diễn ${pv.map((q) => q.ten).join(', ')} · cảnh ${D.canh.indexOf(c) + 1}`, truoc); } catch (e) { bao(`Không lưu được bản diễn cả cảnh: ${e.message}`, false, 9000); return taiLai(true); }
  bao(cd.shots.length > 1 ? `Đã lưu vào bản diễn cả cảnh (${cd.shots.length} shot dùng chung) — shot liền kề tự khớp.` : 'Đã lưu mặt bằng.', false, 3500); }
/** lần đầu mở tập: cảnh nhiều shot chưa có bản diễn thì DỰNG từ các shot (nối đuôi, nắn chỗ lệch) rồi lưu, báo chỗ đã nắn */
async function dungDienTap() { if (!D.that || !D.b3) return; await DIEN_TAI; if (!MBC?.choTai) return; const xong = new Set(), nan = [];
  for (const c of D.canh) { if (!c.pd || !c.m3 || !GOC[c.id]?.may_3d) continue; const cd = canhDien(c); if (xong.has(cd.khoa)) continue; xong.add(cd.khoa);
    if (D.b3.dien?.[cd.khoa] || cd.shots.length < 2) continue; const { dien, lech } = dienHienCo(cd);
    await ghiDien(cd, dien, `dựng bản diễn cả cảnh "${c.pd}"`, null);
    // người bị nắn → MÁY QUAY của shot đó dời cùng khoảng (máy đang ngắm quanh người đó, ≤ 250 cm) để khung giữ nguyên như lúc dựng shot
    for (const l of lech) { nan.push(`${l.ten} ở cảnh "${c.pd}" lệch ${l.cm} cm`); const s0 = cd.shots.find((x) => Math.abs(x.a - l.a) < 1e-4), m = s0?.c.m3; if (!m) continue;
      if (Math.hypot(m.nhin[0] - l.tu[0], m.nhin[1] - l.tu[1]) > 250) continue; const d = (p) => p && [p[0] + l.d[0], p[1] + l.d[1], p[2]];
      await luu3(s0.c, { dat: d(m.dat), nhin: d(m.nhin), ...(m.datDen ? { dat_den: d(m.datDen) } : {}), ...(m.nhinDen ? { nhin_den: d(m.nhinDen) } : {}), ...(m.kh?.length ? { khoa: m.kh.map((k) => ({ ...k, dat: d(k.dat), ...(k.nhin ? { nhin: d(k.nhin) } : {}) })) } : {}) }); } }
  if (nan.length) bao(`Đã nối diễn cả cảnh — nắn chỗ lệch giữa các shot: ${nan.join(' · ')} (↶ hoàn tác được).`, false, 12000); }
async function luu3(c, patch, tu3d) {
  if (D.that && GOC[c.id] && patch?.vi_tri?.length && D.b3) { const { vi_tri, ...con } = patch; if (Object.keys(con).length) await luu3(c, con, tu3d); return luuDien(c, vi_tri); }
  if (!D.that || !GOC[c.id]) { apM3(c, patch); if (!tu3d) E.m3v = (E.m3v || 0) + 1; return veMb(); }
  const truoc = sach(GOC[c.id].may_3d);
  let kq; try { kq = await ghiSv('luuMbS2', GOC[c.id].id, patch); } catch (e) { bao(`Không lưu được mặt bằng: ${e.message}`, false, 9000); return taiLai(true); }
  ghiLs({ k: 'shot', id: GOC[c.id].id, ten: `mặt bằng cảnh ${D.canh.indexOf(c) + 1}`, truoc: { mb: truoc }, sau: { mb: sach(kq.may_3d) } });
  GOC[c.id].may_3d = kq.may_3d; c.m3 = m3Tu(kq.may_3d); c.loi3 = kq.canh || [];
  const k = D.canh.findIndex((x) => x.id === c.id), sau = D.canh.slice(k + 1).find((x) => x.m3); if (sau) sau.loi3 = kq.sau || [];
  // sửa từ 2D / bảng nút: khung 3D đang mở đúng shot này thì cập nhật tại chỗ; khác dạng (thêm đường đi, máy chạy…) mới dựng lại
  if (tu3d && MB3?.k?.startsWith(`${c.id}|`)) { const raw = GOC[c.id].may_3d; MB3.api?.nhan?.({ ...raw, vi_tri: Array.isArray(raw.vi_tri) ? raw.vi_tri : [] }); }
  if (!tu3d) { const raw = GOC[c.id].may_3d; if (!(MB3?.k?.startsWith(`${c.id}|`) && MB3.api?.capNhat?.({ ...raw, vi_tri: Array.isArray(raw.vi_tri) ? raw.vi_tri : [] }))) E.m3v = (E.m3v || 0) + 1; }
  const cb = [...c.loi3, ...(kq.sau || []).map((s) => `với cảnh sau: ${s}`)], gh = kq.gioi_han || [];
  GOC[c.id].mb_canh_bao = gh;
  if (gh.length) bao(`Đã lưu. Cảnh báo (không chặn): ${gh.join(' · ')} — cố ý (viễn tưởng) thì để nguyên, không thì bấm "✦ Nhờ AI sửa" ở góc mặt bằng.`, false, 10000);
  else bao(cb.length ? `Đã lưu mặt bằng. Cần xem: ${cb.join(' · ')}` : 'Đã lưu mặt bằng · trục 180° và hướng nhìn khớp cảnh liền kề.', false, cb.length ? 9000 : 4000);
  veD(); napMach().then(() => veD()); lam2d();
}
/** anchor của phim theo mã chip `n<id>` / theo tên trên mặt bằng */
const mauNv = (g) => (D.that?.mau || []).find((m) => `n${m.id}` === g), mauTen = (ten) => (D.that?.mau || []).find((m) => m.ten === ten);
const LEN_MB = new Set(['nhan_vat', 'dao_cu']);   // bối cảnh chỉ nằm trong danh sách, không đặt lên mặt bằng
/** chỗ danh sách nhân vật / đồ vật của shot lệch mặt bằng: thiếu = có trên mặt bằng mà không có trong danh sách; chuaDat = có trong danh sách mà chưa đặt */
function lechMb(c) { if (!c.m3) return { thieu: [], chuaDat: [] }; const ten = new Set(c.m3.vt.map((v) => v.ten));
  return { thieu: c.m3.vt.map((v) => mauTen(v.ten)).filter((x) => x && !c.nv.includes(`n${x.id}`)),
    chuaDat: c.nv.map(mauNv).filter((x) => x && LEN_MB.has(x.loai) && !ten.has(x.ten)) }; }
/** thêm / bỏ một nhân vật hay đồ vật khỏi shot: studio ghi cùng lúc danh sách (nhan_vat) và mặt bằng (may_3d.vi_tri) */
async function nvShot(c, g, co) {
  if (!D.that || !GOC[c.id]) { const i = c.nv.indexOf(g); if (co && i < 0) c.nv.push(g); else if (!co && i >= 0) c.nv.splice(i, 1);
    const n = D.nvs.find((x) => x.id === g); if (c.m3 && n) { const k = c.m3.vt.findIndex((v) => v.ten === n.ten);
      if (co && k < 0) { D.set ||= { vat: [], khoi: {} }; D.set.khoi[n.ten] ??= { w: 45, h: 45, nguoi: true, mau: MAU_NV[Object.keys(D.set.khoi).length % MAU_NV.length] }; c.m3.vt.push({ ten: n.ten, x: c.m3.nhin[0] + 60 * c.m3.vt.length, y: c.m3.nhin[1], z: 0, h: 0 }); }
      else if (!co && k >= 0) c.m3.vt.splice(k, 1); E.m3v = (E.m3v || 0) + 1; }
    return veD(); }
  const x = mauNv(g), truoc = { mb: sach(GOC[c.id].may_3d), nv: sach(GOC[c.id].nhan_vat || []) }; let kq; try { kq = await ghiSv('nvMbS2', GOC[c.id].id, +g.slice(1), co); } catch (e) { return bao(`Studio không lưu được ${x?.ten || 'nhân vật'} của cảnh: ${e.message}`, false, 9000); }
  ghiLs({ k: 'shot', id: GOC[c.id].id, ten: `${co ? 'thêm' : 'bỏ'} ${x?.ten || 'nhân vật'} ở cảnh ${D.canh.indexOf(c) + 1}`, truoc, sau: { mb: sach(kq.may_3d), nv: sach(kq.nhan_vat) } });
  const r = GOC[c.id]; r.nhan_vat = kq.nhan_vat; r.may_3d = kq.may_3d;
  c.nv = nvTu(kq.nhan_vat);
  for (const id of c.nv) if (!D.nvs.some((n) => n.id === id)) { const a = mauNv(id); if (a) D.nvs.push({ id, ten: a.ten, vai: S_VAI[a.loai] || 'Nhân vật', anh: nho(a.anh_ref?.[0] || a.anh, 320), mo: (a.mo_ta || '').slice(0, 140) }); }
  const m = kq.may_3d; if (m && Array.isArray(m.dat) && Array.isArray(m.nhin)) { c.m3 = m3Tu(m); c.loi3 = kq.canh || [];
    if (D.set) for (const v of c.m3.vt) D.set.khoi[v.ten] ??= { w: 45, h: 45, nguoi: mauTen(v.ten)?.loai === 'nhan_vat', mau: MAU_NV[Object.keys(D.set.khoi).length % MAU_NV.length] };
    const k = D.canh.findIndex((y) => y.id === c.id), sau = D.canh.slice(k + 1).find((y) => y.m3); if (sau) sau.loi3 = kq.sau || []; E.m3v = (E.m3v || 0) + 1; }
  // đã ghi lên studio: mốc "chưa lưu" của cảnh nhận danh sách mới, không báo nút Lưu
  if (NEN[c.id]) { try { const a = JSON.parse(NEN[c.id].khac); a[5] = c.nv; NEN[c.id].khac = JSON.stringify(a); } catch { NEN[c.id] = nenCanh(c); } }
  const cb = [...(c.loi3 || []), ...(kq.sau || []).map((s) => `với cảnh sau: ${s}`)], ten = x?.ten || 'nhân vật', len = x && LEN_MB.has(x.loai) && m;
  bao(`${co ? 'Đã thêm' : 'Đã bỏ'} ${ten} ${co ? 'vào' : 'khỏi'} cảnh${len ? ' · danh sách và mặt bằng cùng đổi' : ''}${cb.length ? `. Cần xem: ${cb.join(' · ')}` : ''}`, false, cb.length ? 9000 : 4000);
  veD(); napMach().then(() => veD()); lam2d();
}
/** đồ bộ set đặt nhanh (cm: rộng, sâu, cao — tam z = đáy đồ) */
const MAU_SET = [['Tường', [400, 15, 280], '#cfc6b4'], ['Cửa', [90, 10, 210], '#8a6a4a'], ['Cửa sổ', [120, 10, 120], '#9cc4d8'], ['Bàn', [120, 70, 75], '#a87a4e'], ['Ghế', [45, 45, 90], '#7a5a3a'], ['Ghế dài', [160, 50, 45], '#7a7a7a'],
  ['Giường', [200, 160, 50], '#d8d0c0'], ['Tủ', [100, 50, 200], '#8a6a4a'], ['Kệ hàng', [150, 40, 180], '#9a8a70'], ['Quầy', [180, 60, 105], '#b08a5a'], ['Cột', [30, 30, 300], '#a0a0a0'], ['Cây', [60, 60, 220], '#4f8a4a'], ['Hộp', [50, 50, 50], '#b08a5a'], ['Sàn', [1600, 1600, 2], '#9a948a']];
/** chân mặt bằng — phần SỬA: thêm / bỏ người hoặc đồ của cảnh, thêm đồ set, chọn đồ set; đồ set đang chọn hiện ô tên, cỡ, xoay, màu, nhân bản, xoá */
/** THANH CÔNG CỤ MẶT BẰNG (anh 01/12/2026 "tối ưu lại khu vực menu") — khuôn trình sửa (Figma / Blockout): MỘT hàng gồm kiểu xem, lúc trong shot, công cụ vẽ,
 *  bối cảnh, menu ＋ Thêm, Máy quay, menu ⋯; thông số máy (ống, cao, nghiêng) nằm trong bảng Máy quay; người / đồ / đồ set đang chọn hiện bảng nổi riêng. */
function veHang(c, o) {
  const vat = setVat() || [], coTrong = new Set(c.m3.vt.map((v) => v.ten)), LK = E.mbLuc === 'ket', laBc = (x) => x.loai === 'boi_canh', KIEU = { nhan_vat: 'Người', dao_cu: 'Đồ', san_pham: 'Đồ' };
  const ung = D.that ? (D.that.mau || []).filter((x) => KIEU[x.loai] && !coTrong.has(x.ten)).map((x) => [`n${x.id}`, x.ten, KIEU[x.loai]]) : D.nvs.filter((n) => !coTrong.has(n.ten)).map((n) => [n.id, n.ten, 'Người']);
  const dang = c.m3.vt.map((v) => [D.that ? (mauTen(v.ten) ? `n${mauTen(v.ten).id}` : '') : D.nvs.find((n) => n.ten === v.ten)?.id || '', v.ten]).filter(([g]) => g);
  const nut = (d, g, chu, tip = '', them = '') => `<button type="button" class="bt" data-d="${d}"${g != null ? ` data-g="${esc(String(g))}"` : ''}${tip ? ` title="${esc(tip)}"` : ''}${them}>${chu}</button>`;
  const muc = (tieuDe, ds) => (ds.length ? `<div class="mb-menu-nhom"><b>${tieuDe}</b>${ds.join('')}</div>` : '');
  const menu = (ten, chu, noiDung, tip) => `<details class="mb-menu" data-mbm="${ten}"><summary class="bt" title="${esc(tip)}">${chu}</summary><div class="mb-menu-ds">${noiDung}</div></details>`;
  let bcO = '';
  if (D.that) { const bcs = (D.that.mau || []).filter(laBc), k = khoaSet(c), dg = k === 'tap' ? '' : `n${k.slice(2)}`;
    bcO = `<label class="mb-bc" title="Bối cảnh của shot — mỗi bối cảnh một bộ set"><select aria-label="Bối cảnh của shot" class="mb-chon" data-mbbc>${[['', '(chung của tập)'], ...bcs.map((x) => [`n${x.id}`, x.ten])].map(([g, t]) => `<option value="${g}"${g === dg ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`; }
  const so = vat.length, k = khoaSet(c);
  const them = muc('Người / đồ vào cảnh', ung.map(([g, t, l]) => nut('mbThem', g, `${esc(t)} <i>${l}</i>`))) + muc('Đồ set (bộ set của bối cảnh)', MAU_SET.map(([t], j) => nut('mbThemSet', j, esc(t))));
  const khac = muc('Khung nhìn', [nut('mbVua', null, 'Vừa khung', 'Đưa cả tập vào khung; lăn chuột để phóng, kéo nền để dời')])
    + muc('Bối cảnh', [...(D.that ? [nut('mbDungBc', null, E.mbDung === k ? 'Bấm lần nữa: dựng lại' : so <= 1 ? 'Máy dựng bối cảnh' : 'Dựng lại bối cảnh', 'Máy dựng nền, tường, nhà, đồ lớn theo mô tả bối cảnh (~0,01¢)')] : []),
      ...(o.giu.length ? [nut('giuCho', null, 'Giữ chỗ như shot trước', `Đặt ${o.giu.map(([v]) => v.ten).join(', ')} đúng chỗ và hướng như cảnh ${D.canh.indexOf(o.tr0) + 1}`)] : []),
      ...(c.m3.ve?.length ? [nut('mbXoaVe', null, '↶ Xoá nét vẽ cuối')] : [])])
    + muc('Sửa đồ set', vat.map((v, j) => nut('mbChonSet', j, `${esc(v.ten)}${v.nen ? ' <i>nền</i>' : ''}`)))
    + muc('Bỏ khỏi cảnh', dang.map(([g, t]) => nut('mbBo', g, esc(t))));
  const ls = D.that ? soMb() : null;
  return (ls ? `<div class="mb-che" role="group" aria-label="Hoàn tác">${nut('mbLui', null, '↶', ls.lui.length ? `Hoàn tác: ${ls.lui[ls.lui.length - 1].ten} (Ctrl/⌘ + Z)` : 'Chưa có gì để hoàn tác', ls.lui.length ? '' : ' disabled')}${nut('mbToi', null, '↷', ls.toi.length ? `Làm lại: ${ls.toi[ls.toi.length - 1].ten} (Ctrl/⌘ + Shift + Z)` : 'Chưa có gì để làm lại', ls.toi.length ? '' : ' disabled')}</div>` : '')
    + `<div class="mb-che" role="group" aria-label="Kiểu xem">${nut('mbChe', 2, '2D', 'Nhìn từ trên xuống', ` aria-pressed="${!E.mb3}"`)}${nut('mbChe', 3, '3D', 'Xoay xem tự do', ` aria-pressed="${!!E.mb3}"`)}</div>`
    + `<div class="mb-che" role="group" aria-label="Lúc trong shot">${nut('mbLuc', 'dau', 'Đầu', 'Chỗ đứng, hướng, máy lúc MỞ shot', ` aria-pressed="${!LK}"`)}${nut('mbLuc', 'ket', 'Cuối', 'Kéo người / máy tới chỗ KẾT shot — tạo đường đi', ` aria-pressed="${LK}"`)}${nut('mbKhoa', null, '◆', 'Khoá máy tại kim timeline (giữa shot): đặt một khoá ở chỗ máy lúc đó — kéo ◆ trên mặt bằng để uốn đường máy cong qua')}</div>`
    + nut('mbVe', 'tu_do', '✎ Vẽ', 'Vẽ tự do lên mặt bằng (ghi chú, lối đi, vùng)', ` aria-pressed="${E.mbVe === 'tu_do'}"`)
    + bcO
    + menu('them', '＋ Thêm', them, 'Thêm người, đồ vào cảnh hoặc đồ vào bộ set')
    + nut('mbDang', null, '🧍 Dáng người', 'Thư viện dáng người (quay đầu, cúi, ngồi, quỳ, co ro, giơ tay…) — chọn dáng đầu shot và cuối shot, bấm Phát thấy chuyển dần')
    + nut('mbKieu', null, '🎬 Kiểu máy', 'Thư viện kiểu máy có tên trong ngành (establishing, crane, reveal, follow…) — xem demo, áp vào shot')
    +  nut('mbChonMay', null, '🎥 Máy', 'Ống kính, độ cao, độ nghiêng, chuyển động máy', ` aria-pressed="${E.mbNv === '__may'}"`)
    + menu('khac', '⋯', khac, 'Vừa khung, dựng bối cảnh, sửa đồ set, bỏ khỏi cảnh')
    + nut('mbBen', null, '▤', 'Cột chi tiết bên phải (phím N)', ` aria-pressed="${benBat()}"`);
}
/** bảng nổi trên sàn: người / máy đang chọn, đồ set đang chọn */
function veNoi(c) { const vat = setVat(), s = vat && E.mbSet != null ? vat[E.mbSet] : null; let h = veChonMb(c);
  if (s) { const co = 'phan' in s ? null : s.co;
    h += `<div class="mb-set-sua" role="group" aria-label="Sửa ${esc(s.ten)}"><input class="mb-ten-o" data-ms="ten" value="${esc(s.ten)}" aria-label="Tên đồ set">`
      + (co ? ['Rộng', 'Sâu', 'Cao'].map((t, j) => `<label class="mb-so">${t} <input type="number" data-ms="co${j}" min="1" max="20000" step="5" value="${Math.round(co[j])}"> cm</label>`).join('') : '')
      + `<label class="mb-so">Xoay <input type="number" data-ms="xoay" min="-360" max="360" step="5" value="${Math.round(s.xoay || 0)}">°</label>`
      + (co ? `<label class="mb-so">Màu <input type="color" data-ms="mau" value="${esc(/^#[0-9a-f]{6}$/i.test(s.mau || '') ? s.mau : '#8a8f9c')}"></label>` : '')
      + `<button type="button" class="bt" data-d="msNhan">Nhân bản</button><button type="button" class="bt" data-d="msXoa">Xoá</button><button type="button" class="bt" data-d="msBo">Xong</button><span class="nho">bộ set dùng chung cả tập</span></div>`; }
  return h;
}
/** đổi bối cảnh của shot: gắn bối cảnh mới vào danh sách shot rồi gỡ bối cảnh cũ (shot đứng trong bộ set của bối cảnh mới) */
async function doiBoiCanh(c, g) { const cu = c.nv.filter((id) => mauNv(id)?.loai === 'boi_canh' && id !== g); if (g) await nvShot(c, g, true); for (const id of cu) await nvShot(c, id, false); E.m3v = (E.m3v || 0) + 1; veMb(); anim3d(); }
/** máy dựng bộ set cho các bối cảnh mà shot có mặt bằng đang đứng trên bộ set trống (≤ 1 khối) — gọi sau khi tạo mặt bằng */
async function dungBcTrong() { const t = D.that?.tap; if (!t || !D.b3) return; const ks = [...new Set(D.canh.filter((c) => c.m3).map(khoaSet))].filter((k) => (D.b3.sets?.[k]?.du_lieu?.vat || []).length <= 1);
  for (const k of ks) { bao(`Máy đang dựng bối cảnh ${D.b3.sets[k]?.ten || ''}…`); try { const kq = await ghiSv('goiYSetS2', t, k); datSetMoi(k, kq.set.vat, 'máy dựng'); } catch (e) { bao(`Máy không dựng được bối cảnh ${D.b3?.sets?.[k]?.ten || ''}: ${e.message}`, false, 9000); } }
  if (ks.length) { E.m3v = (E.m3v || 0) + 1; bao(`Đã dựng ${ks.length} bối cảnh — sửa tiếp bằng "Sửa đồ set…" hoặc kéo khối trên mặt bằng.`, false, 6000); veMb(); anim3d(); } }
/** dời một đồ set theo độ dời (cm) — từ khung 3D thả tay */
function doiSet(k, d) { const v = setVat()?.[k]; if (!v) return; const key = 'phan' in v ? 'goc' : 'tam', o = v[key] || [0, 0, 0];
  v[key] = [Math.round(o[0] + d[0]), Math.round(o[1] + d[1]), ...(key === 'tam' || o.length > 2 ? [Math.round((o[2] || 0) + d[2])] : [])]; E.mbSet = k; luuSet(); }
/** ô sửa đồ set ở chân mặt bằng (đổi xong là lưu bộ set của tập) */
function suaSet(t) { const vat = setVat(); if (!vat) return; const f = t.dataset.ms, c = canhTai(Math.min(E.t, tong() - 0.001)).c;
  if (f === 'them') { const mau = MAU_SET[+t.value]; if (t.value === '' || !mau) return; const [ten, co, mc] = mau, n = vat.filter((v) => v.ten === ten || v.ten.startsWith(`${ten} `)).length, q = c.m3?.nhin || [0, 0];
    vat.push({ ten: n ? `${ten} ${n + 1}` : ten, hinh: 'hop', co: [...co], tam: ten === 'Sàn' ? [Math.round(q[0]), Math.round(q[1]), -2] : [Math.round(q[0]), Math.round(q[1] + 150), 0], mau: mc, ...(ten === 'Sàn' ? { nen: true } : {}) });
    E.mbSet = vat.length - 1; return luuSet(); }
  if (f === 'chon') { E.mbSet = t.value === '' ? null : +t.value; return veMb(); }
  const v = vat[E.mbSet]; if (!v) return;
  if (f === 'ten') { const x = t.value.trim(); if (!x) return veMb(); v.ten = x.slice(0, 80); }
  else if (f === 'mau') v.mau = t.value;
  else if (f === 'xoay') v.xoay = ((Math.round(+t.value || 0) % 360) + 360) % 360;
  else if (/^co\d$/.test(f)) { const n = +t.value; if (!(n > 0) || !v.co) return veMb(); v.co[+f[2]] = Math.min(20000, Math.round(n)); }
  luuSet(); }
/** mặt bằng lúc KẾT shot: người ở chỗ kết (chưa khai = đứng yên), hướng kết, máy ở chỗ kết */
const mKet = (m) => ({ ...m, dat: m.datDen || m.dat, nhin: m.nhinDen || m.nhin, vt: m.vt.map((v) => ({ ...v, x: v.den ? v.den[0] : v.x, y: v.den ? v.den[1] : v.y, h: v.hd ?? v.h })) });
/** chuyển động máy: tên + chỗ máy / điểm ngắm lúc kết shot máy tự đặt khi chọn (kéo tiếp trên mặt bằng ở "Cuối shot") */
const MAY_CD = [['', 'Đứng yên'], ['day_vao', 'Đẩy vào (dolly in)'], ['keo_ra', 'Kéo ra (dolly out)'], ['lia_trai', 'Lia trái (pan)'], ['lia_phai', 'Lia phải (pan)'], ['nghieng_len', 'Ngửa lên (tilt)'], ['nghieng_xuong', 'Chúc xuống (tilt)'],
  ['truot_trai', 'Trượt trái (truck)'], ['truot_phai', 'Trượt phải (truck)'], ['theo', 'Đi theo nhân vật'], ['vong', 'Quay vòng quanh (arc)'], ['cau_len', 'Cẩu lên (crane)'], ['cau_xuong', 'Cẩu xuống (crane)'], ['zoom_vao', 'Zoom vào'], ['zoom_ra', 'Zoom ra'], ['cam_tay', 'Máy cầm tay rung']];
function cdPatch(m, cd) { const [ax, ay, az] = m.dat, [bx, by, bz] = m.nhin, dx = bx - ax, dy = by - ay, L0 = Math.hypot(dx, dy) || 1, ux = dx / L0, uy = dy / L0, r = Math.round;
  const quay = (cx, cy, px, py, g) => { const a = (g * Math.PI) / 180, x = px - cx, y = py - cy; return [r(cx + x * Math.cos(a) - y * Math.sin(a)), r(cy + x * Math.sin(a) + y * Math.cos(a))]; };
  const t = m.vt.find((v) => v.ten === m.nham) || m.vt.find((v) => v.den) || m.vt[0], dd = t?.den ? [t.den[0] - t.x, t.den[1] - t.y] : [0, 0];
  const P = { dat_den: null, nhin_den: null };
  if (cd === 'day_vao') P.dat_den = [r(ax + ux * L0 * 0.45), r(ay + uy * L0 * 0.45), az];
  else if (cd === 'keo_ra') P.dat_den = [r(ax - ux * L0 * 0.6), r(ay - uy * L0 * 0.6), az];
  else if (cd === 'lia_trai' || cd === 'lia_phai') P.nhin_den = [...quay(ax, ay, bx, by, cd === 'lia_trai' ? 35 : -35), bz];
  else if (cd === 'nghieng_len' || cd === 'nghieng_xuong') P.nhin_den = [bx, by, r(bz + (cd === 'nghieng_len' ? 1 : -1) * L0 * 0.5)];
  else if (cd === 'truot_trai' || cd === 'truot_phai') { const k = cd === 'truot_trai' ? 1 : -1, px = -uy * 150 * k, py = ux * 150 * k; P.dat_den = [r(ax + px), r(ay + py), az]; P.nhin_den = [r(bx + px), r(by + py), bz]; }
  else if (cd === 'theo') { P.dat_den = [ax + dd[0], ay + dd[1], az]; P.nhin_den = [bx + dd[0], by + dd[1], bz]; }
  else if (cd === 'vong') P.dat_den = [...quay(bx, by, ax, ay, 60), az];
  else if (cd === 'cau_len') P.dat_den = [ax, ay, az + 150];
  else if (cd === 'cau_xuong') P.dat_den = [ax, ay, Math.max(20, az - 100)];
  return { chuyen_may: cd || null, ...P }; }
// điểm giữa đường của người giữ ĐÚNG mốc u đã đặt (khoá ở kim timeline); điểm thêm bằng nút thì chia đều
const nhipP = (v) => (v.nhip.length ? v.nhip.map((q, j) => ({ u: v.nhipU?.length === v.nhip.length && v.nhipU[j] > 0 && v.nhipU[j] < 1 ? v.nhipU[j] : (j + 1) / (v.nhip.length + 1), p: q, ...(v.nhipN?.[j] ? { noi: v.nhipN[j] } : {}), ...(v.nhipH?.[j] != null ? { h: v.nhipH[j] } : {}) })) : null);
const nvTho = (v) => ({ tam: [v.x, v.y, v.z || 0], den: v.den, bay: v.bay, huong_tu_do: v.htd, nhip: nhipP(v), noi: v.noi || '', huong: v.h, huong_den: v.hd ?? v.h });
/** may_3d thô tối thiểu của c.m3 cho luật đường máy dùng chung (MBC.khoaDs / mayTai) */
const mayTho = (m) => ({ dat: m.dat, nhin: m.nhin, ...(m.datDen ? { dat_den: m.datDen } : {}), ...(m.nhinDen ? { nhin_den: m.nhinDen } : {}), khoa: m.kh || [], noi: m.noi || '', nham: m.nham || '', nham_tu: m.nhamTu || 0, vi_tri: m.vt.map((v) => ({ ten: v.ten, ...nvTho(v) })) });
/** NGƯỜI / MÁY đang chọn trên mặt bằng: hướng đầu / cuối, nhìn ai lúc đầu / cuối, người cầm (đồ), đi trong shot / đứng yên, điểm giữa đường, vẽ đường đi; máy: chuyển động, nhắm theo, máy di chuyển */
function veChonMb(c) { const m = c.m3, kh = D.set?.khoi || {}, vs = setVat() || [];
  const chon = (thuoc, gt, ds, lab) => `<label class="mb-so">${lab} <select class="mb-chon" ${thuoc}>${ds.map(([g, t]) => `<option value="${esc(String(g))}"${String(g) === String(gt ?? '') ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
  const ngh = Math.round((Math.atan2(m.nhin[2] - m.dat[2], Math.hypot(m.nhin[0] - m.dat[0], m.nhin[1] - m.dat[1]) || 1) * 180) / Math.PI);
  if (E.mbNv === '__may') return `<div class="mb-set-sua" role="group" aria-label="Máy quay"><b>Máy quay</b>`
    + `<label class="mb-so" title="Tiêu cự ống kính">Ống <input type="number" data-mb="mm" min="12" max="135" step="1" value="${m.mm}"> mm</label>`
    + `<label class="mb-so" title="Độ cao máy quay so với sàn">Cao <input type="number" data-mb="cao" min="10" max="600" step="5" value="${m.dat[2]}"> cm</label>`
    + `<label class="mb-so" title="Âm là máy chúc xuống, dương là ngửa lên">Nghiêng <input type="number" data-mb="ng" min="-80" max="80" step="1" value="${ngh}">°</label>`
    + `${chon('data-mm="cm"', m.cm, MAY_CD, 'Chuyển động')}${chon('data-mm="nham"', m.nham, [['', 'Tự đặt (theo khoá)'], ...m.vt.map((v) => [v.ten, `Bám theo ${v.ten}`])], 'Điểm ngắm')}`
    + (m.datDen || m.nhinDen ? '<button type="button" class="bt" data-d="mmYen">Máy đứng yên</button>' : '<button type="button" class="bt" data-d="mmDi">Máy di chuyển</button>')
    + `<span class="nho">${m.datDen || m.nhinDen ? 'bấm "Cuối shot" rồi kéo máy / điểm ngắm tới chỗ kết' : 'máy giữ nguyên chỗ suốt shot'}</span>`
    + `<div class="mb-kim-cfg">${cfgKim()}</div>`
    // KHOÁ MÁY (keyframe): danh sách khoá giữa shot + giữ máy từ kim tới hết shot
    + `<span class="mb-khoa-ds" title="Khoá máy giữa shot — bấm để đưa kim tới khoá, ✕ để bỏ">Khoá: ${(m.kh || []).map((k, j) => `<button type="button" class="bt" data-d="kfTua" data-g="${c.id}|${k.u}">◆ ${Math.round(k.u * 100)}%</button><button type="button" class="bt" data-d="mbBoKhoa" data-g="${j}" aria-label="Bỏ khoá ${Math.round(k.u * 100)}%">✕</button>`).join('') || '<i class="nho">chưa có</i>'}</span>`
    + '<button type="button" class="bt" data-d="mbKhoa" title="Đặt khoá máy ở mốc kim timeline đang chỉ (phím I)">◆ Khoá tại kim</button><button type="button" class="bt" data-d="mbGiu" title="Máy tới chỗ lúc kim rồi đứng im tới hết shot">⏸ Đứng tới hết shot</button>'
    + `<button type="button" class="bt" data-d="mpXong">Xong</button></div>`;
  const v = m.vt.find((x) => x.ten === E.mbNv); if (!v) return '';
  const nguoi = !!kh[v.ten]?.nguoi, khac = m.vt.filter((x) => x.ten !== v.ten).map((x) => [x.ten, x.ten]), dich = [['', '(không)'], ...khac, ...vs.filter((x) => !x.nen).map((x) => [x.ten, `${x.ten} (bộ set)`])];
  const di = v.den || v.nhip.length;
  return `<div class="mb-set-sua" role="group" aria-label="${esc(v.ten)}"><b>${esc(v.ten)}</b>`
    + `<label class="mb-so">Hướng đầu <input type="number" data-mp="h" min="-360" max="360" step="15" value="${Math.round(v.h)}">°</label>`
    + `<label class="mb-so">Hướng cuối <input type="number" data-mp="hd" min="-360" max="360" step="15" value="${v.hd ?? ''}" placeholder="${Math.round(v.h)}">°</label>`
    + chon('data-mp="na"', v.na, dich, 'Nhìn lúc đầu') + chon('data-mp="nad"', v.nad, dich, 'Nhìn lúc cuối')
    + (!nguoi && !v.dn?.length ? chon('data-mp="cam"', v.cam, [['', '(không ai cầm)'], ...m.vt.filter((x) => kh[x.ten]?.nguoi && x.ten !== v.ten).map((x) => [x.ten, x.ten])], 'Cầm bởi') : '')
    + (GAN ? ganUi(v, m) : '')
    + (di ? '<button type="button" class="bt" data-d="mpYen">Đứng yên cả shot</button><button type="button" class="bt" data-d="mpDiem">＋ Điểm giữa đường</button>' : '<button type="button" class="bt" data-d="mpDi">Đi trong shot</button>')
    + `<button type="button" class="bt" data-d="mpBay" aria-pressed="${!!v.bay}" title="Bay (phim thần thoại / viễn tưởng): thân chúi theo đường bay, nghiêng khi rẽ; đặt Cao ở từng khoá">🕊 Bay</button>`
    + `<button type="button" class="bt" data-d="mbVe" data-g="duong" aria-pressed="${E.mbVe === 'duong'}">✎ Vẽ đường đi</button><button type="button" class="bt" data-d="mpBo">Bỏ khỏi cảnh</button><button type="button" class="bt" data-d="mpXong">Xong</button>`
    + `<span class="nho">${E.mbVe === 'duong' ? `kéo chuột trên mặt bằng từ ${esc(v.ten)} tới chỗ kết` : di ? 'kéo chấm cam trên đường để uốn; "Cuối shot" để kéo chỗ kết' : 'đứng yên suốt shot'}</span></div>`; }
let mbDaChon = '';
/** GẮN VÀO người / đồ theo thời gian (gan.js, anh 03/12/2026: con bọ bò khắp người rồi chui vào trong): mỗi đoạn = gắn vào ai · từ–đến % shot · bám mặt · trạng thái · các điểm đi qua */
let GAN = null; import('./gan.js?v=__BAN__').then((x) => { GAN = x; try { veMb(); } catch { /* mặt bằng chưa mở */ } });
function ganUi(v, m) { const ds = v.dn || [], cha = m.vt.filter((x) => x.ten !== v.ten).map((x) => [x.ten, x.ten]);
  const opt = (a, cur) => a.map(([k, t]) => `<option value="${esc(k)}"${k === cur ? ' selected' : ''}>${esc(t)}</option>`).join('');
  const rows = ds.map((d, i) => { const DM = laNguoiMb(d.cha) ? Object.entries(GAN.DIEM_NGUOI).map(([k, x]) => [k, x[2]]) : Object.entries(GAN.DIEM_DO);
    return `<div class="gan-d" data-gi="${i}"><select data-gan="cha" aria-label="Gắn vào">${opt(cha, d.cha)}</select>`
      + `<label class="mb-so">từ <input type="number" data-gan="tu" min="0" max="100" step="5" value="${Math.round(d.tu * 100)}">%</label><label class="mb-so">đến <input type="number" data-gan="den" min="0" max="100" step="5" value="${Math.round(d.den * 100)}">%</label>`
      + `<label class="mb-so" title="Bò / đậu trên mặt (côn trùng, giọt nước) — bỏ chọn = cầm trong tay, nằm giữa đoạn thân"><input type="checkbox" data-gan="bam"${d.bam ? ' checked' : ''}> bám mặt</label>`
      + `<select data-gan="tt" aria-label="Trạng thái">${opt(Object.entries(GAN.TT), d.tt || 'ngoai')}</select>`
      + `<span class="gan-diem">${d.diem.map((x, j) => `<select data-gan="k" data-gj="${j}" aria-label="Điểm ${j + 1}">${opt(DM, x.k)}</select>${d.bam && laNguoiMb(d.cha) ? `<select data-gan="mat" data-gj="${j}" aria-label="Mặt của điểm ${j + 1}">${opt(Object.entries(GAN.TEN_MAT), x.mat || 'truoc')}</select>` : ''}${d.diem.length > 1 ? `<button type="button" class="bt" data-d="ganBoDiem" data-g="${i}|${j}" aria-label="Bỏ điểm ${j + 1}">✕</button>` : ''}`).join(' → ')}</span>`
      + `<button type="button" class="bt" data-d="ganThemDiem" data-g="${i}">＋ Điểm</button><button type="button" class="bt" data-d="ganBo" data-g="${i}">Bỏ đoạn</button></div>`; }).join('');
  return `<div class="gan" role="group" aria-label="Gắn vào người / đồ"><b>Gắn vào</b> <span class="nho">${ds.length ? 'vật đi theo người / đồ trong khoảng đó; nhiều điểm = đi qua lần lượt' : v.cam ? `đang trong tay ${esc(v.cam)} cả shot — thêm đoạn để tả đường bò / chui vào` : 'vật chưa gắn vào ai — đi theo đường trên sàn'}</span>${rows}<button type="button" class="bt" data-d="ganThem">＋ Đoạn gắn từ kim</button></div>`; }
const luuGan = (c, v, ds) => luu3(c, { vi_tri: [{ ten: v.ten, doan: ds.length ? ds : null, ...(ds.length ? { cam: null } : {}) }] });
/** CỘT CHI TIẾT bên phải Mặt bằng (anh 01/12/2026 — khuôn Sidebar › Item của Blender, phím N bật / tắt): đối tượng đang chọn →
 *  TẠI KIM (giá trị đúng mốc kim, sửa số = tự đặt khoá như Auto Keying; cách đi tới điểm kế = Interpolation Cong / Thẳng / Đứng) → SHOT NÀY (các chỉnh cũ) */
/** cột chi tiết có hiện không: anh bật / tắt tay (N, ▤) thì theo đó; chưa chọn thì tự theo bề rộng ô — ô hẹp (< 760 px) để khung 3D / 2D đủ chỗ kéo thả (anh 01/12/2026: cột 270 px bóp khung 3D còn 335 × 100 px, không kéo được người) */
const benBat = () => (typeof E.mbBen === 'boolean' ? E.mbBen : (mbEl?.clientWidth || 0) >= 760);
/** khoá đối tượng đang chọn theo cách khung 3D gọi (nv:i theo thứ tự vi_tri của bản thô, may, set:i) */
// máy: nhớ đúng phần đang cầm (thân máy / quả cầu ngắm / khoá)
const khoaChon3 = () => { const c = canhMb(); if (E.mbNv === '__may') return /^(may|nhin|kh:|kd:)/.test(E.mb3Khoa || '') ? E.mb3Khoa : 'may'; if (E.mbNv) { const i = (rawCua(c)?.vi_tri || []).findIndex((v) => v.ten === E.mbNv); return i >= 0 ? `nv:${i}` : null; } return E.mbSet != null ? `set:${E.mbSet}` : null; };
function veMb() { const r = veMb0(); try { MB3?.api?.chon?.(khoaChon3()); } catch { /* khung 3D đang dựng — moMb3d xong sẽ tự gắn */ } try { datBen(); } catch (e) { console.warn('cột chi tiết mặt bằng', e); const a = mbEl?.querySelector(':scope > .mb-ben'); if (a) a.innerHTML = `<div class="bao loi">Cột chi tiết lỗi: ${esc(e?.message || String(e))}</div>`; } return r; }
// kim sát đầu / cuối shot (≤ 2%) coi là ĐÚNG mốc 0 / 1 — số đọc và số ghi cùng một mốc, không lệch vài cm
const uKim = (c) => { const u = Math.min(1, Math.max(0, (E.t - batDau(D.canh.indexOf(c))) / (c.tg || 1))); return u < 0.02 ? 0 : u > 0.98 ? 1 : u; };
/** các điểm của đường máy: đầu (0) · khoá giữa · cuối (1), mỗi điểm mang cách đi của đoạn sau nó */
const diemMay = (m) => [{ u: 0, dat: m.dat, nhin: m.nhin, noi: m.noi || 'cong' }, ...(m.kh || []).map((k, j) => ({ ...k, j, noi: k.noi || 'cong' })), { u: 1, dat: m.datDen || m.dat, nhin: m.nhinDen || m.nhin }];
const doanTai = (m, u) => { const P = diemMay(m); if (u > 0.98) return -1; let i = 0; for (let j = 0; j < P.length - 1; j++) if (P[j].u <= u + 0.02) i = j; return i; };
function benKim(c) { const m = c.m3, u = uKim(c), r = Math.round, so = (k, v, t) => `<label class="ben-so">${t}<input type="number" data-kc="${k}" step="5" value="${r(v)}"></label>`;
  if (E.mbNv === '__may') { const t = MBC.mayTai(mayTho(m), u), ki = (m.kh || []).findIndex((k) => Math.abs(k.u - u) < 0.02), dau = u < 0.02, cuoi = u > 0.98, P = diemMay(m), di = doanTai(m, u), noi = di >= 0 ? P[di].noi : '';
    const nhan = dau ? '◆ Đầu shot' : cuoi ? '◆ Cuối shot' : ki >= 0 ? `◆ Khoá ${r(m.kh[ki].u * 100)}%` : `${r(u * 100)}% shot · chưa có khoá`;
    return `<h4>Tại kim ${gio(E.t)} <span class="${dau || cuoi || ki >= 0 ? 'ben-khoa' : 'nho'}">${nhan}</span></h4>`
      + `<div class="ben-luoi"><span class="nho">Máy</span>${so('dx', t.dat[0], 'X')}${so('dy', t.dat[1], 'Y')}${so('dz', t.dat[2], 'Cao')}<span class="nho">Ngắm</span>${m.nham ? `<label class="ben-so">X<input type="number" value="${r(t.nhin[0])}" disabled></label><label class="ben-so">Y<input type="number" value="${r(t.nhin[1])}" disabled></label>` : `${so('nx', t.nhin[0], 'X')}${so('ny', t.nhin[1], 'Y')}`}${so('nz', t.nhin[2], 'Z')}</div>`
      // điểm ngắm BÁM một người / đồ (Track To): người vẫn đi, máy đứng đâu cũng nhìn theo
      + `<label class="ben-bam">Điểm ngắm <select data-mm="nham"><option value="">Tự đặt (theo khoá)</option>${m.vt.map((v) => `<option value="${esc(v.ten)}"${m.nham === v.ten ? ' selected' : ''}>Bám theo ${esc(v.ten)}</option>`).join('')}</select></label>`
      + (m.nham ? `<label class="ben-so" title="Mốc bắt đầu bám (pick-up): trước mốc máy ngắm theo khoá, sau mốc chuyển êm sang người. 0 = bám suốt shot">Bám từ %<input type="number" min="0" max="95" step="5" data-mm="nham_tu" value="${Math.round((m.nhamTu || 0) * 100)}"></label>` : '')
      + (dau || cuoi || ki >= 0 ? '' : '<p class="nho">Sửa số ở đây là tự đặt khoá tại kim (như Auto Keying của Blender).</p>')
      + (di >= 0 ? `<div class="ben-noi" role="group" aria-label="Máy đi từ ${di ? 'khoá' : 'đầu shot'} tới điểm kế"><span class="nho">${di ? `Từ khoá ${r(P[di].u * 100)}%` : 'Từ đầu shot'} tới ${di + 1 < P.length - 1 ? `khoá ${r(P[di + 1].u * 100)}%` : 'cuối shot'}</span>`
        + [['cong', 'Cong', 'Đi cong mượt qua các khoá (Bézier)'], ['thang', 'Thẳng', 'Đi thẳng, tốc độ đều (Linear)'], ['dung', 'Đứng', 'Máy đứng im ở điểm này, không đi theo đường (Constant)']].map(([k, t2, tip]) => `<button type="button" class="bt" data-d="mbNoi" data-g="${k}" title="${tip}" aria-pressed="${noi === k}">${t2}</button>`).join('') + '</div>' : '')
      + `<div class="ben-nut">${!dau && !cuoi && ki < 0 ? '<button type="button" class="bt" data-d="mbKhoa" title="Đặt khoá máy tại kim (phím I)">◆ Khoá tại kim</button>' : ''}${ki >= 0 ? `<button type="button" class="bt" data-d="mbBoKhoa" data-g="${ki}">✕ Bỏ khoá</button>` : ''}${!cuoi ? '<button type="button" class="bt" data-d="mbGiu" title="Máy tới chỗ lúc kim rồi đứng im tới hết shot">⏸ Đứng tới hết shot</button>' : ''}</div>`; }
  const v = m.vt.find((x) => x.ten === E.mbNv); if (!v) return '';
  const vr = nvTho(v), p = MBC.choTai(vr, u), h = ((r(gocU(v, u)) % 360) + 360) % 360, dau = u < 0.02, cuoi = u > 0.98, ni = (nhipP(v) || []).findIndex((q) => Math.abs(q.u - u) < 0.02);
  const nhan = dau ? '◆ Đầu shot' : cuoi ? '◆ Cuối shot' : ni >= 0 ? `◆ Khoá ${r(nhipP(v)[ni].u * 100)}%` : `${r(u * 100)}% shot · chưa có khoá`;
  const soN = (k, val, t, ro) => `<label class="ben-so">${t}<input type="number" data-kn="${k}" step="5" value="${r(val)}"${ro ? ' disabled' : ''}></label>`;
  return `<h4>Tại kim ${gio(E.t)} <span class="${dau || cuoi || ni >= 0 ? 'ben-khoa' : 'nho'}">${nhan}</span></h4><div class="ben-luoi ba">${soN('x', p[0], 'X')}${soN('y', p[1], 'Y')}${soN('z', p[2] ?? 0, 'Cao')}${soN('h', h, 'Hướng°', !dau && !cuoi)}</div>`
    + (dau || cuoi || ni >= 0 ? '' : '<p class="nho">Sửa X / Y ở đây là tự đặt khoá chỗ đứng tại kim.</p>')
    + (() => { const P = diemNv(v), di = cuoi ? -1 : P.reduce((a, q, j) => (j < P.length - 1 && q.u <= u + 0.02 ? j : a), 0); if (di < 0 || !(v.den || v.nhip.length)) return '';
      return `<div class="ben-noi" role="group" aria-label="${esc(v.ten)} đi tới điểm kế"><span class="nho">${di ? `Từ khoá ${Math.round(P[di].u * 100)}%` : 'Từ đầu shot'} tới ${di + 1 < P.length - 1 ? `khoá ${Math.round(P[di + 1].u * 100)}%` : 'cuối shot'}</span>`
        + [['cong', 'Cong', 'Đi cong mượt qua các khoá'], ['thang', 'Thẳng', 'Đi thẳng, tốc độ đều'], ['dung', 'Đứng', `${esc(v.ten)} đứng im ở điểm này, không đi tiếp theo đường`], ['nhay', 'Nhảy', `${esc(v.ten)} nhảy vòng cung tới điểm kế (đỉnh ~35% quãng)`]].map(([k, t2, tip]) => `<button type="button" class="bt" data-d="mbNoiNv" data-g="${k}" title="${tip}" aria-pressed="${(P[di].noi || 'cong') === k}">${t2}</button>`).join('') + '</div>'; })()
    + `<div class="ben-nut">${!dau && !cuoi && ni < 0 ? '<button type="button" class="bt" data-d="mbKhoaNv" title="Đặt khoá chỗ đứng tại kim (phím I)">◆ Khoá tại kim</button>' : ''}${ni >= 0 ? `<button type="button" class="bt" data-d="mbBoKhoaNv" data-g="${ni}">✕ Bỏ khoá</button>` : ''}${!cuoi ? `<button type="button" class="bt" data-d="mbGiuNv" title="${esc(v.ten)} tới chỗ lúc kim rồi đứng im tới hết shot">⏸ Đứng tới hết shot</button>` : ''}</div>`; }
/** các điểm đường đi của người / đồ: đầu (0) · khoá giữa · cuối (1), mỗi điểm mang cách đi của đoạn sau nó */
const diemNv = (v) => [{ u: 0, p: [v.x, v.y], noi: v.noi || 'cong' }, ...(nhipP(v) || []).map((q, j) => ({ ...q, j, noi: q.noi || 'cong' })), { u: 1, p: v.den || [v.x, v.y] }];
function datBen() { const el = mbEl; if (!el) return; let a = el.querySelector(':scope > .mb-ben'); const c = canhMb(), bat = benBat() && !!c?.m3 && !!MBC?.mayTai;
  el.classList.toggle('co-ben', bat); if (!bat) { a?.remove(); return; } if (!a) { a = document.createElement('aside'); a.className = 'mb-ben'; a.setAttribute('aria-label', 'Chi tiết đối tượng'); el.appendChild(a); }
  const m = c.m3, s0 = E.mbSet != null ? setVat()?.[E.mbSet] : null, ten = E.mbNv === '__may' ? '🎥 Máy quay' : E.mbNv || s0?.ten || '';
  const ds = `<button type="button" class="bt" data-d="mbChonMay">🎥 Máy quay</button>${m.vt.map((v) => `<button type="button" class="bt" data-d="mbChonNv" data-g="${esc(v.ten)}">${esc(v.ten)}</button>`).join('')}`;
  a.innerHTML = `<div class="ben-dau"><b>${esc(ten || 'Chưa chọn')}</b><button type="button" class="bt ben-x" data-d="mbBen" title="Ẩn cột chi tiết (phím N)" aria-label="Ẩn cột chi tiết">×</button></div>`
    + (!ten ? `<p class="nho">Bấm máy quay, người hoặc đồ trên mặt bằng — hoặc chọn ở đây:</p><div class="ben-ds">${ds}</div>`
      : `${E.mbNv ? `<section class="ben-kim">${benKim(c)}</section>` : ''}<section class="ben-shot"><h4>Shot này · cảnh ${D.canh.indexOf(c) + 1}</h4>${veNoi(c)}</section>`); }
function veMb0() {
  const { c, i } = canhTai(Math.min(E.t, tong() - 0.001)), el = $('#dMb');
  // góp ý #2001: chọn trên mặt bằng (máy · người · đồ set) → Thuộc tính nhảy theo: máy → thẻ Máy, người → Diễn, đồ set → Hình
  const kMb = E.mbNv ? `nv:${E.mbNv}` : E.mbSet != null ? `set:${E.mbSet}` : '';
  if (kMb !== mbDaChon) { mbDaChon = kMb; if (kMb && pro()) { E.ttTab = E.mbNv === '__may' ? 'may' : E.mbNv ? 'dien' : 'hinh'; if (!E.chon || E.chon.id !== c.id) E.chon = { id: c.id, loai: 'canh', tu: true }; E.moDoi = false; } try { veTt(); } catch {} }
  if (!c.m3) { huyMb3(); const thieu = D.canh.filter((x) => !x.m3 && (!D.that || GOC[x.id])).length;
    el.innerHTML = `<div class="trong-w">Cảnh ${i + 1} chưa có mặt bằng.<br>Máy đặt người, đồ của cảnh và máy quay theo cỡ cảnh (0₫) — sau đó kéo thả, thêm bớt người, sửa bộ set tuỳ ý.`
      + `<div class="mb-tao"><button type="button" class="bt chinh" data-d="mbTao" data-g="1">Tạo mặt bằng cảnh này</button>${thieu > 1 ? `<button type="button" class="bt" data-d="mbTao" data-g="all">Tạo cho ${thieu} cảnh chưa có</button>` : ''}</div></div>`; return; }
  D.set ||= { vat: [], khoi: {} };
  const a0 = document.activeElement; if (a0?.matches?.('input[data-mb], input[data-ms], input[data-mp], input[data-gan]') && el.contains(a0) && E.mbK?.id === c.id) return;   // đang gõ số ở chân: không vẽ đè ô
  taiB3();
  const LK = E.mbLuc === 'ket', m = LK ? mKet(c.m3) : c.m3, doc = D.tile === '9:16', raw = rawCua(c), mc = machCua(c), kl = khungLoi(c), loi = [...(c.loi3 || []), ...mc.do, ...mc.vang, ...(D.that ? tayCua(c).loi : []), ...kl.map((x) => `Khung: ${x.ghi}`)];
  const lechTap = D.that ? D.canh.filter((x) => x.m3 && khungLoi(x).length).length : 0;
  // bóng shot trước + nút giữ chỗ: người / đồ chung với cảnh liền trước có mặt bằng, chưa đứng y chỗ cũ (đồ đang trong tay ai thì đi theo tay, bỏ qua)
  const tr0 = truocMb(c), camT = (x, ten) => !!GOC[x.id]?.may_3d?.vi_tri?.find((v) => v.ten === ten)?.cam;
  const giu = tr0 ? m.vt.filter((v) => !camT(c, v.ten)).map((v) => [v, tr0.m3.vt.find((w) => w.ten === v.ten && !camT(tr0, w.ten))]).map(([v, w]) => [v, w && cuoiNv(w)]).filter(([v, w]) => w && (Math.hypot(v.x - w.x, v.y - w.y) > 2 || Math.abs((((gocU(v, 0) - w.h) % 360) + 540) % 360 - 180) > 2)) : [];
  const ngh = Math.round((Math.atan2(m.nhin[2] - m.dat[2], Math.hypot(m.nhin[0] - m.dat[0], m.nhin[1] - m.dat[1]) || 1) * 180) / Math.PI);
  const cbm = GOC[c.id]?.mb_canh_bao || [], loiT = [...loi, ...cbm];
  const tieu = `<div class="mb-tieu${E.mb3 ? ' o3' : ''}${loiT.length ? ' loi' : ''}"${loiT.length ? ` title="${esc(loiT.join(' · '))}"` : ''}>Cảnh ${i + 1} · ${esc(setCua(c)?.ten || '')}${loiT.length ? ` · ${loiT.length} điểm cần xem` : ''}`
    + `${kl.length ? ' <button type="button" class="bt mb-ai-sua" data-d="mbSuaKhung" title="Máy lùi / xoay máy quay quanh điểm ngắm tới khi người chính vào khung, không ai sát ống kính, không bị che (0₫, ↶ hoàn tác được)">Sửa máy theo chuẩn</button>' : ''}${lechTap > (kl.length ? 1 : 0) ? ` <button type="button" class="bt mb-ai-sua" data-d="mbSuaKhungTap" title="Soát và sửa máy mọi shot lệch khung của tập (0₫)">Sửa máy cả tập (${lechTap} shot lệch)</button>` : ''}`
    + `${cbm.length && D.that ? ' <button type="button" class="bt mb-ai-sua" data-d="mbAiSua" title="Gửi các điểm bất thường cho Lệnh AI để đưa về hợp lý (↶ hoàn tác được)">✦ Nhờ AI sửa</button>' : ''}</div>`;
  // 3D: bảng chi tiết không nổi đè lên khung (che mất người / quả cầu ngắm, bấm trúng bảng thay vì vật) — ở cột ▤ / Thuộc tính
  const chan = `${tieu}<div class="mb-chan">${benBat() || E.mb3 ? '' : veNoi(c)}<div class="mb-hang">${veHang(c, { giu, tr0, loi, i })}</div>`
    + (() => { const { thieu, chuaDat } = lechMb(c); if (!thieu.length && !chuaDat.length) return '';
      const nut = (x, co, chu, tip) => `<button type="button" class="bt" data-d="nvLech" data-g="n${x.id}" data-co="${co}" title="${esc(tip)}">${esc(chu)}</button>`;
      return `<div class="mb-lech" role="status" aria-label="Danh sách nhân vật lệch mặt bằng"><b>Lệch</b>${thieu.map((x) => `<span>${esc(x.ten)} trên mặt bằng, thiếu trong danh sách ${nut(x, 1, 'Thêm vào cảnh', `Ghi ${x.ten} vào danh sách nhân vật của cảnh`)}${nut(x, 0, 'Bỏ khỏi mặt bằng', `Gỡ ${x.ten} khỏi mặt bằng cảnh này`)}</span>`).join('')}`
        + `${chuaDat.map((x) => `<span>${esc(x.ten)} trong danh sách, chưa đặt ${nut(x, 1, 'Đặt lên mặt bằng', `Đặt ${x.ten} theo chỗ ở cảnh gần nhất, chưa có thì cạnh điểm ngắm`)}${nut(x, 0, 'Bỏ khỏi cảnh', `Gỡ ${x.ten} khỏi danh sách cảnh này`)}</span>`).join('')}</div>`; })() + '</div>';
  const chu = (t) => { huyMb3(); el.innerHTML = `<div class="mb-than"><div class="trong-w">${t}</div></div>${chan}`; };
  if (E.mb3) {
    const b3 = D.that ? D.b3 : { khoi: khoiMau() };
    if (!b3) return chu('Đang tải bộ set của tập…');
    const k = `${c.id}|${E.m3v || 0}`;
    // cùng shot, cùng dạng: giữ khung 3D đang mở (không nháy) — đổi Đầu / Cuối chỉ dời người, máy ngay trong cảnh
    if (MB3?.k === k && MB3.than.isConnected) { const ch = el.querySelector('.mb-chan'); if (ch) ch.outerHTML = chan; kim3d(); return; }
    huyMb3(); el.innerHTML = `<div class="mb-than"></div>${chan}`;
    const tt = { k, than: el.querySelector('.mb-than'), api: null }; MB3 = tt;
    import('./mb3d.js?v=__BAN__').then((M) => { if (MB3 !== tt) return;
      const kx = D.that?.tap || D.ten; tt.api = M.moMb3d(tt.than, { set: setCua(c), suaSet: true, ket: E.mbLuc === 'ket', u: uKim(c), xem: GOC[c.id]?.may_3d?.xem?.d3 || (E.m3Xem?.tap === kx ? E.m3Xem : null), khoi: b3.khoi, may: { ...raw, vi_tri: Array.isArray(raw.vi_tri) ? raw.vi_tri : [] }, doc, mauCd: MAY_CD, cm: raw.chuyen_may || '' },
        { doi: (p) => (p.set != null ? doiSet(p.set, p.doi) : luu3(D.canh.find((x) => x.id === c.id) || c, p, true)),
          mau: (kieu) => { const c2 = D.canh.find((x) => x.id === c.id) || c; if (c2.m3) luu3(c2, cdPatch(c2.m3, kieu)); }, xem: (v, nguoi) => { E.m3Xem = { ...v, tap: kx }; if (nguoi) luuXem(c, 'd3', v); }, luc: () => { E.mbLuc = E.mbLuc === 'ket' ? 'dau' : 'ket'; veMb(); },
          // góp ý #2006: bấm chọn người / đồ / máy trong khung 3D → hiện bảng chi tiết ở chân + Thuộc tính nhảy theo, như mặt bằng 2D
          chon: (key) => { const k = key || ''; E.mbNv = null; E.mbSet = null; E.mb3Khoa = k;
            if (k.startsWith('nv:')) E.mbNv = raw.vi_tri?.[+k.slice(3)]?.ten || null; else if (k === 'may' || k === 'nhin' || k.startsWith('kh:') || k.startsWith('kd:')) E.mbNv = '__may'; else if (k.startsWith('set:')) E.mbSet = +k.slice(4);
            // ô widget có Thuộc tính đang mở thẻ khác (Nhật ký…) → lật sang Thuộc tính; bỏ qua ô đang chứa chính Mặt bằng để khung 3D không bị che
            const gs = k ? (E.luoi?.nhom?.[D.loai] || []).filter((x) => x.ds.includes('tt') && !x.ds.includes('mb') && x.mo !== 'tt') : [];
            if (gs.length) { gs.forEach((x) => { x.mo = 'tt'; }); luu(); return veD(); } veMb(); } }); tt.api.chon?.(khoaChon3()); kim3d(); },
    (e) => { if (MB3 === tt) tt.than.innerHTML = `<div class="trong-w">Không mở được trình 3D: ${esc(e.message)}</div>`; });
    return;
  }
  if (!MBC?.chieu) return chu(MBC?.loi ? `Không tải được trình mặt bằng: ${esc(MBC.loi)}` : 'Đang tải mặt bằng…');
  huyMb3();
  const kh = D.set.khoi, Y = (y) => -y, nguoi = m.vt.filter((v) => kh[v.ten]?.nguoi);
  // TRỤC 180°: shot so trục do studio chọn (machTapS2.soTruc: cùng set, bỏ shot cố ý vượt trục); hai nhân vật đầu chung với shot đó = đầu trục (cùng vuotTruc)
  const truc = (() => { const sid = D.mach?.soTruc?.[GOC[c.id]?.id]; const tr = sid && D.canh.find((x) => GOC[x.id]?.id === sid && x.m3); if (!tr) return null;
    const laNv = (t) => (D.mach.nhanVat || []).some((n) => n.trim().toLowerCase() === t.trim().toLowerCase());
    // shot đơn (người kia ngoài khung) vẫn cần trục: ai vắng ở shot này lấy chỗ của họ ở shot so trục, và ngược lại
    const ten = [...new Set([...m.vt, ...tr.m3.vt].map((v) => v.ten).filter(laNv))].slice(0, 2); if (ten.length < 2) return null;
    const o = (ds1, ds2, t) => ds1.find((w) => w.ten === t) || ds2.find((w) => w.ten === t);
    const [a, b] = ten.map((t) => o(m.vt, tr.m3.vt, t)), [a0, b0] = ten.map((t) => o(tr.m3.vt, m.vt, t));
    const phia = (d, A, B) => { const x = (B.x - A.x) * (d[1] - A.y) - (B.y - A.y) * (d[0] - A.x); return Math.abs(x) < 1e-6 ? 0 : Math.sign(x); };
    const s0 = phia(tr.m3.dat, a0, b0), s1 = phia(m.dat, a, b);
    return { tr, a, b, vuot: !!(s0 && s1 && s0 !== s1), so: D.canh.indexOf(tr) + 1 }; })();
  // KHUNG NHÌN CỐ ĐỊNH (anh 30/11/2026 "mặt bằng không được tự zoom"): vừa khung MỘT lần theo mọi shot của tập rồi giữ nguyên khi đổi shot / kéo / lưu;
  // chỉ đổi khi người dùng lăn chuột (phóng quanh con trỏ), kéo nền (dời) hoặc bấm "Vừa khung". E.mbV = { tap, cx, cy, u (cm mỗi px) }
  const Wp = el.clientWidth || 300, Hp = Math.max(120, el.clientHeight || 340), khoaV = D.that?.tap || D.ten;
  { const d2 = GOC[c.id]?.may_3d?.xem?.d2; if (d2 && E.mbVShot !== c.id) E.mbV = { tap: khoaV, cx: d2.cx, cy: d2.cy, u: d2.u }; E.mbVShot = c.id; }
  if (!E.mbV || E.mbV.tap !== khoaV) { const ds = D.canh.filter((x) => x.m3).flatMap((x) => [x.m3.dat, x.m3.nhin, x.m3.datDen, ...x.m3.vt.flatMap((v) => [[v.x, v.y], v.den, ...v.nhip])]).filter(Boolean);
    const xs = ds.map((q) => q[0]), ys = ds.map((q) => q[1]), le = 150, w = Math.max(600, Math.max(...xs) - Math.min(...xs) + 2 * le), h = Math.max(600, Math.max(...ys) - Math.min(...ys) + 2 * le);
    E.mbV = { tap: khoaV, cx: (Math.max(...xs) + Math.min(...xs)) / 2, cy: (Math.max(...ys) + Math.min(...ys)) / 2, u: Math.max(w / Wp, h / Hp) }; }
  { const V0 = E.mbV, w = Wp * V0.u, h = Hp * V0.u; E.mbK = { id: c.id, x: V0.cx - w / 2, y: V0.cy + h / 2, w, h, u: V0.u }; }
  const K = E.mbK, u = K.u, set = setCua(c);
  // bộ set: vết chân từng khối (bỏ đồ treo cao > 2 m), tấm nền mờ hơn, kính mờ nhất. Đồ không phải mặt nền: bấm để chọn (sửa ở chân), kéo để dời
  const vs = set?.du_lieu?.vat || [], hienS = new Set(set ? MBC.vatHien(vs, raw?.them) : []);
  const nen = vs.map((v, k) => (!hienS.has(v) ? '' : MBC.vetChan(v).map((p) => `<polygon class="mb-set${E.mbSet === k ? ' chon' : ''}${v.nen ? ' nen' : ''}"${v.nen ? '' : ` data-keo="set:${k}"`} points="${p.q.map(([x, y]) => `${Math.round(x)},${Math.round(Y(y))}`).join(' ')}" fill="${esc(p.mau)}" opacity="${MBC.laKinh(v) ? 0.2 : v.nen ? 0.35 : 0.8}" stroke-width="${2 * u}"><title>${esc(v.ten)}${v.nen ? ' · mặt nền' : ' · bấm để sửa, kéo để dời'}</title></polygon>`).join(''))).join('');
  // bóng mờ cảnh trước: chỗ đứng + hướng người, chỗ đồ (không bắt chuột)
  const bong = tr0 ? tr0.m3.vt.map((w) => { const o = kh[w.ten]; if (!o || camT(tr0, w.ten)) return ''; if (!o.nguoi) { const s = 16 * u; return `<rect class="mb-bong" x="${w.x - s / 2}" y="${Y(w.y) - s / 2}" width="${s}" height="${s}" rx="${3 * u}" fill="${o.mau}" stroke-width="${1.2 * u}"/>`; }
    const g = (w.h * Math.PI) / 180, L = 26 * u; return `<g class="mb-bong"><line x1="${w.x}" y1="${Y(w.y)}" x2="${w.x + Math.sin(g) * L}" y2="${Y(w.y - Math.cos(g) * L)}" stroke-width="${2 * u}"/><circle cx="${w.x}" cy="${Y(w.y)}" r="${11 * u}" fill="${o.mau}" stroke-width="${1.2 * u}" stroke-dasharray="${3 * u} ${2 * u}"/></g>`; }).join('') : '';
  const trucSvg = truc ? (() => { const { a, b, tr } = truc, dl = Math.hypot(b.x - a.x, b.y - a.y) || 1, ex = ((b.x - a.x) / dl) * 2000, ey = ((b.y - a.y) / dl) * 2000, [mx, my] = tr.m3.dat, [qx, qy] = tr.m3.nhin, ga = Math.atan2(qy - my, qx - mx);
    return `<line class="mb-truc${truc.vuot ? ' vuot' : ''}" x1="${a.x - ex}" y1="${Y(a.y - ey)}" x2="${b.x + ex}" y2="${Y(b.y + ey)}" stroke-width="${1.6 * u}" stroke-dasharray="${8 * u} ${5 * u}"/>`
      + `<g class="mb-may-ma" transform="translate(${mx} ${Y(my)}) rotate(${(-ga * 180) / Math.PI}) scale(${u})"><circle r="11"/><path d="M-7 -4.500h9v9h-9zM2 0l6 -4v8z"/><title>Máy cảnh ${truc.so} (shot so trục)</title></g>`; })() : '';
  const vat = m.vt.map((v, k) => { const o = kh[v.ten]; if (!o) return '';
    if (!o.nguoi) { const s = 16 * u, cam = GOC[c.id]?.may_3d?.vi_tri?.find((x) => x.ten === v.ten)?.cam;
      return `<g class="mb-do${cam ? ' cam' : ''}${E.mbNv === v.ten ? ' chon' : ''}"${cam ? '' : ` data-keo="nv:${k}"`}><rect x="${v.x - s / 2}" y="${Y(v.y) - s / 2}" width="${s}" height="${s}" rx="${3 * u}" fill="${o.mau}" stroke-width="${1.5 * u}"/><text x="${v.x}" y="${Y(v.y) + 3.5 * u}" font-size="${9 * u}">${esc(v.ten[0])}</text><title>${esc(v.ten)}${cam ? ` · đang trong tay ${esc(cam)}` : ''} · kéo để dời</title></g>`; }
    const g = (v.h * Math.PI) / 180, L = 26 * u, tx = v.x + Math.sin(g) * L, ty = v.y - Math.cos(g) * L;   // mặt nhìn (sin h, −cos h)
    return `<g class="mb-nv${E.mbNv === v.ten ? ' chon' : ''}" data-keo="nv:${k}"><line x1="${v.x}" y1="${Y(v.y)}" x2="${tx}" y2="${Y(ty)}" stroke-width="${2.5 * u}"/><circle cx="${v.x}" cy="${Y(v.y)}" r="${11 * u}" fill="${o.mau}" stroke-width="${1.5 * u}"/><text x="${v.x}" y="${Y(v.y) + 4 * u}" font-size="${11 * u}">${esc(v.ten[0])}</text><title>${esc(v.ten)} · kéo để dời</title></g>`
      + `<path class="mb-non" d="M${v.x} ${Y(v.y)} L${v.x + Math.sin(g - 0.45) * L * 2.2} ${Y(v.y - Math.cos(g - 0.45) * L * 2.2)} L${v.x + Math.sin(g + 0.45) * L * 2.2} ${Y(v.y - Math.cos(g + 0.45) * L * 2.2)} Z"/>`
      + `<circle class="mb-xoay" data-keo="hu:${k}" cx="${tx}" cy="${Y(ty)}" r="${8 * u}" stroke-width="${1.5 * u}"><title>Kéo để xoay hướng ${esc(v.ten)} (${v.h}°)</title></circle>`; }).join('');
  const [dx, dy] = m.dat, [nx, ny] = m.nhin, a = Math.atan2(ny - dy, nx - dx), L = Math.max(260, Math.hypot(nx - dx, ny - dy) * 1.25), f = MBC.nuaGocNgang(m.mm, doc);
  const p = (g) => `${dx + Math.cos(g) * L},${Y(dy + Math.sin(g) * L)}`;
  // ô nhỏ: máy quay nhìn thấy gì (chiếu lỗ kim theo tiêu cự, độ cao, độ nghiêng thật)
  const OW = doc ? 92 : 176, OH = doc ? 164 : 99, pt = (q) => [((q[0] + 1) / 2) * OW, ((1 - q[1]) / 2) * OH];
  const hinh = nguoi.map((v) => { const Hn = D.b3?.khoi?.[v.ten]?.co?.[2] || 170, z0 = v.z || 0, ch = (z) => MBC.chieu(m.dat, m.nhin, m.mm, doc, [v.x, v.y, z]);
    const q = [ch(z0), ch(z0 + Hn * 0.82), ch(z0 + Hn * 0.86), ch(z0 + Hn)]; if (q.some((x) => !x)) return null;
    const [ch0, vai, cam, dinh] = q.map(pt), rr = Math.hypot(dinh[0] - cam[0], dinh[1] - cam[1]) / 2, mau = kh[v.ten].mau;
    return { z: q[0][2], s: `<line x1="${ch0[0].toFixed(1)}" y1="${ch0[1].toFixed(1)}" x2="${vai[0].toFixed(1)}" y2="${vai[1].toFixed(1)}" stroke="${mau}" stroke-width="${(rr * 3.4).toFixed(1)}" stroke-linecap="round" opacity=".9"/><circle cx="${((cam[0] + dinh[0]) / 2).toFixed(1)}" cy="${((cam[1] + dinh[1]) / 2).toFixed(1)}" r="${rr.toFixed(1)}" fill="${mau}"/>` }; })
    .filter(Boolean).sort((x, y) => y.z - x.z).map((x) => x.s).join('');
  const anim = la2dTap() && B2D[c.id] ? B2D[c.id][LK ? 'ket' : 'dau'] : '';
  const o = anim ? `<figure class="mb-o mb-anim" style="width:${doc ? 112 : 200}px"><img src="${anim}" alt="Khung animatic cảnh ${i + 1} lúc ${LK ? 'cuối' : 'đầu'} shot"><figcaption>Animatic · ${LK ? 'cuối' : 'đầu'} shot · ${m.mm} mm</figcaption></figure>` : `<svg class="mb-o" viewBox="0 0 ${OW} ${OH}" width="${OW}" height="${OH}" role="img" aria-label="Khung máy quay cảnh ${i + 1}">${hinh || `<text x="${OW / 2}" y="${OH / 2}" text-anchor="middle" class="mb-o-chu">Không ai trong khung</text>`}<text x="4" y="${OH - 4}" class="mb-o-chu">${m.mm} mm · ${m.dat[2]} cm</text></svg>`;
  // ĐẦU / CUỐI SHOT: đường đi từng người (chỗ mở → điểm giữa → chỗ kết) có mũi tên, bóng mờ ở đầu kia, điểm giữa kéo được; máy di chuyển = đường máy
  const m0 = c.m3, la = (q) => `${q[0]},${Y(q[1])}`;
  const duong = m0.vt.map((v, k) => { if (!v.den && !v.nhip.length) return ''; const vr = nvTho(v), pts = v.nhip.length ? [...Array(41)].map((_, j) => MBC.choTai(vr, j / 40)) : [[v.x, v.y], v.den || [v.x, v.y]], ma = LK ? [v.x, v.y] : v.den;
    return `<polyline class="mb-duong" points="${pts.map(la).join(' ')}" stroke-width="${2 * u}" stroke-dasharray="${6 * u} ${4 * u}" marker-end="url(#mbMui)"/>`
      + v.nhip.map((q, j) => `<circle class="mb-np" data-keo="np:${k}:${j}" cx="${q[0]}" cy="${Y(q[1])}" r="${5 * u}" stroke-width="${1.5 * u}"><title>Điểm giữa đường của ${esc(v.ten)} · kéo để uốn</title></circle>`).join('')
      + (ma ? `<circle class="mb-bong mb-doi-luc" data-doi-luc="${LK ? 'dau' : 'ket'}" cx="${ma[0]}" cy="${Y(ma[1])}" r="${11 * u}" fill="${kh[v.ten]?.mau || '#888'}" stroke-width="${1.2 * u}" stroke-dasharray="${3 * u} ${2 * u}"><title>${esc(v.ten)} lúc ${LK ? 'đầu' : 'cuối'} shot · bấm để sang lúc đó</title></circle>` : ''); }).join('');
  // đường máy CONG qua các khoá (◆) — khoá kéo được để uốn
  const mayDuong = (m0.datDen || m0.kh?.length ? `<polyline class="mb-duong may" points="${MBC.mauDuong(MBC.khoaDs(mayTho(m0), 'dat'), 60).map(la).join(' ')}" stroke-width="${2 * u}" stroke-dasharray="${6 * u} ${4 * u}" marker-end="url(#mbMui)"/>`
    + (m0.kh || []).map((q, j) => `<rect class="mb-khoa" data-keo="kh:${j}" x="${q.dat[0] - 7 * u}" y="${Y(q.dat[1]) - 7 * u}" width="${14 * u}" height="${14 * u}" transform="rotate(45 ${q.dat[0]} ${Y(q.dat[1])})" stroke-width="${1.5 * u}"><title>Khoá máy ở ${Math.round(q.u * 100)}% shot · kéo để uốn đường máy</title></rect>`).join('') : '')
    + (m0.datDen ? `<circle class="mb-bong mb-doi-luc" data-doi-luc="${LK ? 'dau' : 'ket'}" cx="${(LK ? m0.dat : m0.datDen)[0]}" cy="${Y((LK ? m0.dat : m0.datDen)[1])}" r="${14 * u}" fill="#f2c770" stroke-width="${1.2 * u}"><title>Máy lúc ${LK ? 'đầu' : 'cuối'} shot · bấm để sang lúc đó</title></circle>` : '');
  // hướng nhìn: người nhìn ai / nhìn đồ set nào (đúng lúc đang xem)
  const choTen = (t) => { const w = m.vt.find((x) => x.ten === t); if (w) return [w.x, w.y]; const q = vs.find((x) => x.ten === t), p0 = q && ('phan' in q ? q.goc : q.tam); return p0 ? [p0[0], p0[1]] : null; };
  const nhinAi = m.vt.map((v) => { const t = LK ? v.nad || v.na : v.na, q = t && choTen(t); return q ? `<line class="mb-nhin-ai" x1="${v.x}" y1="${Y(v.y)}" x2="${q[0]}" y2="${Y(q[1])}" stroke-width="${1.4 * u}" stroke-dasharray="${2 * u} ${3 * u}"><title>${esc(v.ten)} nhìn ${esc(t)}</title></line>` : ''; }).join('');
  const netVe = (m0.ve || []).map((n) => `<polyline class="mb-ve" points="${n.d.map(la).join(' ')}" stroke="${esc(n.mau || '#e0457b')}" stroke-width="${3 * u}"/>`).join('');
  const dinh = '<defs><marker id="mbMui" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="mb-mui"/></marker></defs>';
  el.innerHTML = `<div class="mb-than${E.mbVe ? ' dang-ve' : ''}"><svg class="mb-ban" viewBox="${K.x} ${-K.y} ${K.w} ${K.h}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Mặt bằng cảnh ${i + 1} lúc ${LK ? 'cuối' : 'đầu'} shot">${dinh}${nen}${netVe}${bong}${trucSvg}${duong}${mayDuong}${nhinAi}${vat}<polygon class="mb-thay" points="${dx},${Y(dy)} ${p(a - f)} ${p(a + f)}" stroke-width="${1.2 * u}"/><line class="mb-ngam" x1="${dx}" y1="${Y(dy)}" x2="${nx}" y2="${Y(ny)}" stroke-width="${1.2 * u}" stroke-dasharray="${5 * u} ${4 * u}"/>
    <circle class="mb-diem" data-keo="nhin" cx="${nx}" cy="${Y(ny)}" r="${11 * u}" stroke-width="${2 * u}"><title>Điểm ngắm · kéo để đổi hướng máy</title></circle><g class="mb-may${E.mbNv === '__may' ? ' chon' : ''}" data-keo="may" transform="translate(${dx} ${Y(dy)}) rotate(${(-a * 180) / Math.PI}) scale(${u})"><circle r="12"/><path d="M-7 -4.500h9v9h-9zM2 0l6 -4v8z"/><title>Máy quay · kéo để dời</title></g></svg>${o}${truc ? `<div class="mb-bao${truc.vuot ? ' vuot' : ''}" role="status">${truc.vuot ? `Máy đã sang bên kia trục ${esc(truc.a.ten)}–${esc(truc.b.ten)} so với cảnh ${truc.so} — hướng trên màn sẽ đảo` : `Trục ${esc(truc.a.ten)}–${esc(truc.b.ten)} · cùng phía cảnh ${truc.so}`}</div>` : ''}</div>${chan}`;
}
/** nhân vật (nguoi) / đồ vật (do) có mặt trong shot — lấy từ danh sách của shot */
const nvO = (c, k) => c.nv.map(mauNv).filter((x) => x && (k === 'nguoi' ? x.loai === 'nhan_vat' : x.loai === 'dao_cu'));
/** các hàng của timeline: bản Gọn có 4 hàng cố định; Pro thêm hàng theo dữ liệu dự án có (đoạn, 3D, từng người nói, tiếng động, cảm xúc) */
/** các hàng của timeline; tatCa = cả hàng người dùng đã ẩn (menu Hàng) */
function hangTl(tatCa) {
  const p = pro(), r = [['thuoc', p ? 20 : 22, '']];
  if (p) r.push(['doan', 18, 'Phân cảnh']);
  if (!p || D.canh.some((c) => c.chu)) r.push(['chu', p ? 22 : 30, 'Chữ']); r.push(['hinh', p ? 46 : 58, 'Hình']);
  if (p && D.canh.some((c) => c.k3)) r.push(['k3', 22, '3D']);
  if (p && coLop()) r.push(['lp', 22, 'Lớp']);
  const ng = nguoiNoi(); if (p && ng.length) ng.forEach((n) => r.push([`noi:${n}`, 22, n])); else r.push(['giong', p ? 22 : 30, 'Lời đọc']);
  if (p && D.canh.some((c) => nvO(c, 'nguoi').length)) r.push(['nvg', 22, 'Nhân vật']);
  if (p && D.canh.some((c) => nvO(c, 'do').length)) r.push(['nvd', 22, 'Đồ vật']);
  if (p && D.that && D.canh.some((c) => doCua(c).some((d) => d.ai))) r.push(['tay', 22, 'Đồ ở tay ai']);
  if (p && D.canh.some((c) => c.td)) r.push(['td', 22, 'Tiếng động']);
  r.push(['nhac', p ? 22 : 30, 'Nhạc']);
  if (p && D.canh.some((c) => c.cx)) r.push(['cx', 26, 'Cảm xúc']);
  // ẨN HÀNG (anh 01/12/2026: "có option cho các thành phần này không hiện lên nếu muốn"): menu Hàng trên thanh timeline, nhớ trong trình duyệt (E.anHang)
  return tatCa ? r : r.filter(([k]) => k === 'thuoc' || !(E.anHang || []).includes(k));
}
function veTl() { veTlCong(); veTlClip(); }
function veTlClip() {
  const p = pro(), R = hangTl(), T = tong(), W = T * E.pxs, kc = p ? 3 : 4, buoc = E.pxs >= 34 ? 1 : E.pxs >= 16 ? 2 : E.pxs >= 9 ? 5 : 10, la = (id, l) => (E.chon?.id === id && (p ? id !== 'nhac' || l === 'nhac' : E.chon.loai === l) ? ' chon' : '');
  let vach = ''; for (let s = 0; s <= T; s += buoc) vach += `<span style="left:${s * E.pxs}px">${gio(s)}</span>`;
  const H = {}, them = (k, h) => { H[k] = (H[k] || '') + h; }, coNoi = p && nguoiNoi().length > 0; let x = 0, doan = null; const diem = [];
  const dongDoan = () => { if (doan) them('doan', `<div class="dn${doan.k ? '' : ' trong'}${E.chon && doan.ids.includes(E.chon.id) ? ' chon' : ''}" data-doan="${doan.i}" style="left:${doan.x}px;width:${doan.w - 2}px" title="${doan.k ? `Phân cảnh ${esc(doan.k)} · kéo để dời cả phân cảnh` : 'Các shot chưa thuộc phân cảnh nào'}">${doan.k ? esc(doan.k) : 'chưa phân cảnh'}</div>`); };
  D.canh.forEach((c, i) => { const w = c.tg * E.pxs, st = `left:${x}px;width:${Math.max(4, w - 2)}px`, a = `role="button" tabindex="0" data-clip="${c.id}"`;
    if (doan && doan.k === (c.pd || '')) { doan.w += w; doan.ids.push(c.id); } else { dongDoan(); doan = { k: c.pd || '', x, w, i, ids: [c.id] }; }
    if (D.kieuChu !== 'Tắt chữ' && (c.chu || !p)) them('chu', `<div class="clip chu${la(c.id, 'chu')}" ${a} data-loai="chu" style="${st}"><span>${esc(c.chu) || '＋ chữ'}</span></div>`);
    them('hinh', `<div class="clip canh${la(c.id, 'canh')}${c.vid ? ' co-clip' : ''}" ${a} data-loai="canh" aria-label="Cảnh ${i + 1} ${esc(c.nhan)}, ${c.tg} giây${c.vid ? ', đã có clip' : ', chưa có clip'}" title="${i + 1} · ${esc(c.nhan)}${c.vid ? ' · đã có clip' : ' · chưa có clip (đang dùng ảnh)'}"${GOC[c.id] ? tqAttr(`Cảnh ${i + 1} · ${c.nhan}`, ['anh', c.id], ...(c.vid ? [['clip', c.id]] : [])) : ''} style="${st};background-image:url('${c.anh}')"><b>${w < 76 ? i + 1 : `${i + 1} · ${esc(c.nhan)}`}</b>${w >= 44 ? `<i>${c.tg}s</i>` : ''}${c.vid ? '<em class="nhan-clip" aria-hidden="true">▶ clip</em>' : ''}${p && soLoi(c) ? `<u class="${machCua(c).do.length ? 'do' : ''}" title="${esc([...machCua(c).do, ...machCua(c).vang, ...(c.loi3 || [])].join(' · ') || 'Còn điểm cần xem ở thẻ Soát')}"></u>` : ''}<span class="tay" data-tay="${c.id}"></span></div>`);
    if (c.k3) them('k3', `<div class="clip k3${c.loi3?.length ? ' loi' : ''}" ${a} data-loai="k3" title="Khung 3D cảnh ${i + 1}" style="${st};background-image:url('${c.k3}')"></div>`);
    if (c.lop) them('lp', `<div class="clip lp${la(c.id, 'lp')}" ${a} data-loai="lp" title="${c.lop.filter((l) => !['nam', 'tem', 'tu'].includes(l.k)).map((l) => l.ten).join(', ') || 'Chỉ có bản đồ'}" style="${st}">${c.lop.filter((l) => !['nam', 'tem', 'tu'].includes(l.k)).map((l) => ic(l.bt)).join('')}</div>`);
    if (coNoi) c.thoai.forEach((l) => them(`noi:${l.ai}`, `<div class="clip giong${la(c.id, 'giong')}${dai(c) ? ' loi' : ''}" ${a} data-loai="giong" style="${st}"${GOC[c.id] ? tqAttr(`Lời đọc cảnh ${i + 1}`, ['giong', c.id]) : ''}><span>${esc(l.cau)}</span></div>`));
    else if (c.loi || !p) them('giong', `<div class="clip giong${la(c.id, 'giong')}${dai(c) ? ' loi' : ''}" ${a} data-loai="giong" style="${st}"${GOC[c.id] ? tqAttr(`Lời đọc cảnh ${i + 1}`, ['giong', c.id]) : ''}><span>${esc(c.loi) || '＋ lời đọc'}</span></div>`);
    if (p) for (const [h, k] of [['nvg', 'nguoi'], ['nvd', 'do']]) { const ds = nvO(c, k); if (!ds.length) continue; const lc = lechMb(c), le = [...lc.thieu, ...lc.chuaDat].filter((x) => (k === 'nguoi') === (x.loai === 'nhan_vat'));
      them(h, `<div class="clip nvt${le.length ? ' loi' : ''}" ${a} data-loai="canh" style="${st}" title="${esc(ds.map((x) => x.ten).join(', '))}${le.length ? ` · lệch mặt bằng: ${esc(le.map((x) => x.ten).join(', '))}` : ''}"><span>${esc(ds.map((x) => x.ten).join(' · '))}</span></div>`); }
    if (p && D.that) { const tc = tayCua(c), cam = tc.ds.filter((d) => d.ai); if (cam.length || tc.loi.length) them('tay', `<div class="clip nvt${tc.loi.length ? ' loi' : ''}" ${a} data-loai="canh" style="${st}" title="${esc(cam.map((d) => `${d.ten} trong tay ${d.ai}`).join(', ') || 'Không ai cầm đồ')}${tc.loi.length ? ` · ${esc(tc.loi.join(' · '))}` : ''}"><span>${esc(cam.map((d) => `${d.ten} → ${d.ai}`).join(' · ') || '—')}</span></div>`); }
    // ◆ KHOÁ của shot trên timeline (đầu, khoá máy giữa shot, cuối) — bấm là kim tới đúng khoá đó (anh 01/12/2026, kiểu keyframe Blender)
    if (c.m3 && (c.m3.datDen || c.m3.nhinDen || c.m3.kh?.length || c.m3.vt.some((v) => v.den || v.nhip.length))) them('hinh', [[0, 'đầu shot'], ...(c.m3.kh || []).map((k) => [k.u, `khoá máy ${Math.round(k.u * 100)}%`]), [1, 'cuối shot']]
      .map(([uu, t]) => `<button type="button" class="kf${uu > 0 && uu < 1 ? ' giua' : ''}" data-d="kfTua" data-g="${c.id}|${uu}" style="left:${x + Math.min(w - 6, Math.max(2, uu * w)) - 5}px" title="Cảnh ${i + 1} · ${t} · bấm để đưa kim tới"></button>`).join(''));
    if (c.td) them('td', `<div class="clip td" ${a} data-loai="td" style="${st}"><span>${esc(c.td)}</span></div>`);
    diem.push([Math.round(x + w / 2), 21 - (c.cx / 3) * 16]); x += w; });
  dongDoan();
  H.hinh += `<button type="button" class="them" data-d="themCanh" style="left:${W + 4}px" aria-label="Thêm cảnh">＋</button>`;
  H.nhac = `<div class="clip nhac${la('nhac', 'nhac')}" role="button" tabindex="0" data-clip="nhac" data-loai="nhac" style="left:0;width:${W - 2}px"${tqAttr('Nhạc nền', ['nhac', ''])}><span>♪ ${esc(D.nhac)}${D.nhac === 'Không nhạc' ? '' : ` · ${D.am}%`}</span></div>`;
  H.cx = `<svg class="cx-ve" width="${Math.ceil(W)}" height="26" aria-hidden="true"><polyline points="${diem.map((d) => d.join(',')).join(' ')}"/>${diem.map(([a, b]) => `<circle cx="${a}" cy="${b}" r="2.5"/>`).join('')}</svg>`;
  const tpl = R.map((r) => `${r[1]}px`).join(' '), tr = $('#tlTrong'), nh = $('#tlNhan'); let y = 0; for (const r of R) { if (r[0] === 'hinh') break; y += r[1] + kc; }
  tr.style.width = `${W + 70}px`; tr.style.gridTemplateRows = tpl; tr.style.gap = `${kc}px`; nh.style.gridTemplateRows = tpl; nh.style.gap = `${kc}px`;
  nh.innerHTML = R.map(([k, , t]) => (k === 'thuoc' ? '<span></span>' : `<span title="${esc(t)}">${k.startsWith('noi:') ? `<i class="dau">${esc(t[0])}</i>` : ic(t)}<b>${esc(t)}</b></span>`)).join('');
  tr.innerHTML = R.map(([k]) => (k === 'thuoc' ? `<div class="thuoc" id="thuoc">${vach}</div>` : `<div class="track">${H[k] || ''}</div>`)).join('')
    + `<div class="kim" id="kim"><i></i></div><div class="tha" id="tha" hidden style="top:${y}px;height:${p ? 46 : 58}px"></div>`;
  veKim(); veAm();
}
function veTlCong() {
  const p = pro(), c = canhChon(), n = (t, d, them = '') => (p ? `<button type="button" class="bt ic-bt" data-d="${d}" title="${t}" aria-label="${t}" ${them}>${ic(t)}</button>` : `<button type="button" class="bt" data-d="${d}" ${them}>${t === 'Tách' ? '✂ Tách tại kim' : t}</button>`);
  $('#tlCong').innerHTML = `${n('Tách', 'tach')}${n('Nhân đôi', 'nhanDoi', c ? '' : 'disabled')}${n('Xoá', 'xoa', c ? '' : 'disabled')}${p ? `<button type="button" class="bt" data-d="pcMoi" ${c ? '' : 'disabled'} title="Mở phân cảnh mới bắt đầu từ shot đang chọn (các shot sau nó trong cùng phân cảnh đi theo)">＋ Phân cảnh</button><button type="button" class="bt" data-d="pcBo" ${c ? '' : 'disabled'} title="Bỏ phân cảnh chứa shot đang chọn: các shot của nó gộp vào phân cảnh liền trước">－ Phân cảnh</button>` : ''}
    <span class="gian"></span><details class="tl-hang" id="tlHang"${E.moHang ? ' open' : ''}><summary class="bt" title="Chọn hàng hiện trên timeline">Hàng${(E.anHang || []).length ? ` (ẩn ${(E.anHang || []).filter((k) => hangTl(true).some(([x]) => x === k)).length})` : ''} ▾</summary><div class="tl-hang-ds" role="group" aria-label="Hàng hiện trên timeline">${hangTl(true).filter(([k]) => k !== 'thuoc').map(([k, , t]) => `<label><input type="checkbox" data-an-hang="${esc(k)}"${(E.anHang || []).includes(k) ? '' : ' checked'}> ${esc(t)}</label>`).join('')}</div></details><span class="so" id="tlGio"></span><button type="button" class="bt" data-d="vua">Vừa khung</button><input type="range" id="tlZoom" min="6" max="70" value="${Math.round(E.pxs)}" aria-label="Phóng to timeline">`;
}
function veKim(theo) {
  const k = $('#kim'); if (!k) return; k.style.left = `${E.t * E.pxs}px`;
  const g = `${gio(E.t)} / ${gio(tong())}`, tg = $('#tlGio'); if (tg) tg.textContent = g; $('#kGio').textContent = g;
  if (theo) { const cu = $('#tlCuon'), x = E.t * E.pxs; if (x > cu.scrollLeft + cu.clientWidth - 60 || x < cu.scrollLeft) cu.scrollLeft = Math.max(0, x - 40); }
  kim3d();
}
/** CẤU HÌNH TẠI KIM (anh 01/12/2026 "xem config ở vị trí như vậy ở đâu"): máy, điểm ngắm, ống, khoảng cách tới từng người và máy thấy mặt / nghiêng / gáy — đúng lúc kim đang chỉ, đứng trên khoá thì ghi ◆ */
function cfgKim() { const { c, s } = canhTai(Math.min(E.t, tong() - 0.001)); if (!c?.m3 || !MBC?.mayTai || !(c.tg > 0)) return '';
  const m = c.m3, u = Math.min(1, Math.max(0, (E.t - s) / c.tg)), t = MBC.mayTai(mayTho(m), u), r = Math.round, k = (m.kh || []).find((x) => Math.abs(x.u - u) < 0.02);
  const nhan = u < 0.02 ? 'đầu shot' : u > 0.98 ? 'cuối shot' : k ? `◆ khoá ${r(k.u * 100)}%` : `${r(u * 100)}% shot`;
  const kh = D.set?.khoi || {}, ng = m.vt.filter((v) => (kh[v.ten] ? kh[v.ten].nguoi : true)).map((v) => { const p = MBC.choTai(nvTho(v), u), h = gocU(v, u), hr = (h * Math.PI) / 180;
    const dx = t.dat[0] - p[0], dy = t.dat[1] - p[1], L = Math.hypot(dx, dy) || 1, g = (Math.acos(Math.max(-1, Math.min(1, (Math.sin(hr) * dx - Math.cos(hr) * dy) / L))) * 180) / Math.PI;
    return `<span>${esc(v.ten)} (${r(p[0])}, ${r(p[1])}) · hướng ${r(((h % 360) + 360) % 360)}° · cách máy ${r(L)} cm · máy thấy ${g <= 60 ? 'mặt' : g <= 110 ? 'nghiêng' : 'gáy'}</span>`; }).join('');
  return `<b>Tại kim ${gio(E.t)} · ${nhan}</b><span>Máy (${r(t.dat[0])}, ${r(t.dat[1])}) cao ${r(t.dat[2])} cm · ngắm (${r(t.nhin[0])}, ${r(t.nhin[1])}, ${r(t.nhin[2])}) · ống ${m.mm} mm</span>${ng}`; }
/** máy quay tại kim trên khung 3D (góp ý #2005): kim nằm trong shot đang mở 3D → máy đỏ đứng đúng chỗ máy lúc đó; kim sang shot khác → giấu */
function kim3d() {
  const bk = mbEl?.querySelector('.mb-ben .ben-kim'); if (bk && !bk.contains(document.activeElement)) { const c0 = canhMb(); if (c0?.m3) bk.innerHTML = benKim(c0); }
  const ck = document.querySelectorAll('.mb-kim-cfg'); if (ck.length && D.canh?.length) { const h = cfgKim(); ck.forEach((x) => { x.innerHTML = h; }); }   // bảng Máy + Thuộc tính: cấu hình tại kim, cả 2D lẫn 3D
  if (!MB3?.api?.kim || !D.canh?.length) return; const { c, s } = canhTai(Math.min(E.t, tong() - 0.001));
  MB3.api.kim(c && MB3.k.startsWith(`${c.id}|`) && c.tg > 0 ? (E.t - s) / c.tg : null, gio(E.t));
}
/** menu Hiện + nút Ẩn tạm của Khung xem (góp ý #2002): bỏ tick = luôn ẩn thứ đó (nhớ trong trình duyệt), Ẩn tạm = ẩn hết đồ đè để xem hình gốc */
function apKhung() { const k = $('#k'); if (!k) return; const a = new Set(E.anKhung || []);
  for (const x of ['mo', 'chu', 'nhan', 'hop', 'phu']) k.classList.toggle(`an-${x}`, a.has(x)); k.classList.toggle('an-tam', !!E.anTam);
  document.querySelectorAll('[data-an-khung]').forEach((i) => { i.checked = !a.has(i.dataset.anKhung); });
  $('#kAnTam')?.setAttribute('aria-pressed', String(!!E.anTam)); const b = $('#kAnTam'); if (b) b.textContent = E.anTam ? 'Hiện lại' : 'Ẩn tạm';
  const h = $('#kHien'); if (h) { h.classList.toggle('co-an', a.size > 0); h.querySelector('summary')?.setAttribute('title', a.size ? `Đang tắt ${a.size} thứ đè trên hình — bấm để bật lại` : 'Chọn thứ đè lên hình trong khung xem: bỏ tick là không bao giờ hiện (trình duyệt nhớ)'); } }
function veKhung() {
  const T = tong(), { c, s } = canhTai(Math.min(E.t, T - 0.001)), p = Math.min(1, Math.max(0, (E.t - s) / c.tg)), a = $('#kA'), v = $('#kV');
  const ng = pro() && nguonCo().includes(E.nguon) ? E.nguon : 'anh', rieng = ng === 'clip' ? c.vid : ng === '3d' ? c.vid3 : null, src = rieng || (ng === 'clip' ? vidTap(c) : ng === '3d' ? D.vid3 : null), tu0 = rieng ? (ng === 'clip' ? c.tuV : c.tu3) : c.tu, hopBat = pro() && E.hop && ng === '3d' && !E.chay && !!c.hop && Math.abs(E.t - s) < 0.05, coVid = !!src && tu0 != null && !hopBat, laLop = ng === 'lop' && !!c.lop, anh = laLop ? c.nen : ng === '3d' && c.k3 ? c.k3 : ng === 'pass' ? passTai(c, p) : hinh(c, p);
  $('#w-xem').style.setProperty('--r', TILE[D.tile]);
  // cảnh báo lệch khung ngay trên Khung xem (soát theo chuẩn — mb-chung.js › soatKhung)
  { const kl = khungLoi(c); let bl = $('#kLech'); if (!bl && a.parentElement) { bl = document.createElement('div'); bl.id = 'kLech'; bl.style.cssText = 'position:absolute;left:6px;right:6px;bottom:6px;z-index:5;padding:4px 8px;border-radius:6px;background:rgba(180,40,30,.88);color:#fff;font:600 12px system-ui;pointer-events:none'; a.parentElement.append(bl); }
    if (bl) { bl.hidden = !kl.length; if (kl.length) bl.textContent = `⚠ Lệch khung: ${kl.map((x) => x.ghi).join(' · ')} — Mặt bằng › Sửa máy theo chuẩn`; } }
  doiAnh(a, anh); const kk = D.canh[D.canh.indexOf(c) + 1]; if (kk) napAnh(ng === 'lop' && kk.nen ? kk.nen : ng === '3d' && kk.k3 ? kk.k3 : hinh(kk));
  a.style.transform = ng !== 'anh' && !(ng === 'lop' && !laLop) ? 'none' : { 'Phóng gần': `scale(${1 + 0.14 * p})`, 'Lùi xa': `scale(${1.14 - 0.14 * p})`, 'Lia ngang': `scale(1.12) translateX(${(p - 0.5) * 7}%)`, 'Đứng yên': 'none' }[c.cd];
  // HOÀ TAN thật (dissolve): ảnh cuối shot trước nằm dưới, shot mới hiện dần lên trên — không mờ từ nền đen (thấy như nháy tối)
  const hoa = ng === 'anh' && E.chay && c.chuyen === 'Mờ dần' && s > 0 && E.t - s < 0.5, truoc = hoa ? D.canh[D.canh.indexOf(c) - 1] : null;
  let a0 = $('#kA0'); if (!a0) { a0 = document.createElement('img'); a0.id = 'kA0'; a0.alt = ''; a.before(a0); }
  a0.hidden = !truoc; if (truoc) doiAnh(a0, hinh(truoc, 1));
  a.style.opacity = truoc ? ((E.t - s) / 0.5).toFixed(2) : 1;
  v.hidden = !coVid;
  // góp ý #2031: đổi shot = đổi tệp video → khung trống nền tối một nhịp (nháy). Giữ video trong suốt tới khi có khung đầu (ảnh shot mới nằm dưới đỡ), và nạp trước video shot kế.
  if (coVid) { if (v.dataset.src !== src) { v.dataset.src = src; v.classList.add('nap'); if (!v.dataset.ngheNap) { v.dataset.ngheNap = '1'; const xong = () => v.classList.remove('nap'); v.addEventListener('seeked', xong); v.addEventListener('loadeddata', xong); } v.src = src; }
    napTruoc(ng, c); v.muted = ng === '3d' || E.tat; const d = tu0 + Math.min(E.t - s, c.tg);
    if (E.chay) { if (v.paused) { try { v.currentTime = d; } catch {} v.play().catch(() => {}); } else if (Math.abs(v.currentTime - d) > 0.35) v.currentTime = d; }
    else { if (!v.paused) v.pause(); if (Math.abs(v.currentTime - d) > 0.04) { try { v.currentTime = d; } catch {} } }
  } else if (!v.paused) v.pause();
  const kl = laLop ? `${c.id}|${(c.an || []).join()}|${E.solo?.id === c.id ? E.solo.k : ''}` : '', L = $('#kLop');
  if (L.dataset.k !== kl) { L.dataset.k = kl; L.innerHTML = laLop ? c.lop.filter((l) => (E.solo?.id === c.id ? l.k === E.solo.k : !(c.an || []).includes(l.k))).map((l) => `<img src="${l.anh}" alt="">`).join('') : ''; }
  const chu = (ng === 'anh' || (ng === 'lop' && !laLop)) && D.kieuChu !== 'Tắt chữ' ? c.chu : '', ch = $('#kChu'); ch.textContent = chu; ch.className = `k-chu kc-${KCHU.indexOf(D.kieuChu)} kv-${VITRI.indexOf(c.viTri)}`;
  $('#kMo').hidden = !chu; $('#kVe').hidden = !c.ve;
  // PHỤ ĐỀ ANIMATIC (anh 03/12/2026 "xem preview không nhìn được cốt truyện"): khuôn animatic của ngành = khung + dòng diễn biến + phụ đề thoại.
  // Diễn biến (hành động của shot) ở trên, thoại (Ai: câu) ở dưới; bỏ tick "Diễn biến + thoại" trong menu Hiện để tắt.
  let ph = $('#kPhu'); if (!ph) { ph = document.createElement('div'); ph.id = 'kPhu'; ph.className = 'k-phu'; ph.innerHTML = '<p class="k-phu-db"></p><p class="k-phu-th"></p>'; $('#k').append(ph); }
  const coPhu = ng === 'anh' || ng === 'lop', db = coPhu ? c.mota || '' : '', th = coPhu ? (c.thoai || []).map((x) => `${x.ai}: “${x.cau}”`).join('  ') : '';
  if (ph.dataset.k !== `${c.id}|${db}|${th}`) { ph.dataset.k = `${c.id}|${db}|${th}`; ph.firstChild.textContent = db; ph.lastChild.textContent = th; ph.firstChild.hidden = !db; ph.lastChild.hidden = !th; }
  const hop = hopBat ? c.id : '', lop = $('#kHop');
  if (lop.dataset.k !== hop) { lop.dataset.k = hop; lop.innerHTML = hop ? Object.entries(c.hop).filter(([, b]) => b[2] - b[0] > 0.02).map(([t, b]) => `<div style="left:${b[0] * 100}%;top:${b[1] * 100}%;width:${(b[2] - b[0]) * 100}%;height:${(b[3] - b[1]) * 100}%"><span>${esc(t)}</span></div>`).join('') : ''; }
  veSs(c, s, ng);
  if (E.canhDang !== c.id) { E.canhDang = c.id; E.solo = null; if (pro()) { if (E.chay) E.nangCho = true; else veNangShot(); document.querySelectorAll('.pc-o.dang').forEach((x) => x.classList.remove('dang')); document.querySelector(`.pc-o[data-g="${c.id}"]`)?.classList.add('dang'); } }
}
// Đổi ảnh khung xem không nháy (góp ý #2031): gán src thẳng thì trình duyệt xoá ảnh cũ, hiện nền tối tới khi ảnh mới tải xong.
// Giữ ảnh cũ, tải + giải mã ảnh mới ở ngoài rồi mới thay; ảnh đã nạp sẵn (shot kế) thì thay ngay.
const ANH_SAN = new Map();
function napAnh(src) { if (!src) return null; let x = ANH_SAN.get(src); if (!x) { x = new Image(); x.decoding = 'async'; x.src = src; x.p = x.decode().catch(() => {}); ANH_SAN.set(src, x); if (ANH_SAN.size > 24) ANH_SAN.delete(ANH_SAN.keys().next().value); } return x; }
function doiAnh(a, src) {
  if (a.dataset.src === src) return; a.dataset.src = src; if (!src) { a.removeAttribute('src'); return; }
  const x = napAnh(src); if (x.complete && x.naturalWidth) { a.src = src; return; }
  x.p.then(() => { if (a.dataset.src === src) a.src = src; });
}
// Nạp trước tệp video của shot kế (góp ý #2031) để lúc chuyển shot trình duyệt đã có sẵn, không chờ mạng
const NAP_TRUOC = new Map();
function napTruoc(ng, c) {
  const i = D.canh.indexOf(c), k = D.canh[i + 1]; if (!k) return;
  const src = (ng === 'clip' ? k.vid : ng === '3d' ? k.vid3 : null) || (ng === 'clip' ? vidTap(k) : ng === '3d' ? D.vid3 : null);
  if (!src || src === $('#kV').dataset.src || NAP_TRUOC.has(src)) return;
  const x = document.createElement('video'); x.muted = true; x.preload = 'auto'; x.src = src; NAP_TRUOC.set(src, x);
  if (NAP_TRUOC.size > 4) NAP_TRUOC.delete(NAP_TRUOC.keys().next().value);
}
// So sánh (góp ý #1714): các nguồn khác (Lớp / 3D / Ảnh / Clip) hiện cạnh khung chính, cùng cảnh, cùng thời điểm
function veSs(c, s, ng) {
  const k = $('#k'), vg = k.parentElement, ds = E.ss && pro() ? nguonCo().filter((n) => n !== ng) : [], key = ds.join();
  vg.classList.toggle('ss', ds.length > 0); vg.style.setProperty('--n', ds.length + 1); k.dataset.ten = ds.length ? TEN_NG[ng] : '';
  if (vg.dataset.ss !== key) { vg.dataset.ss = key; vg.querySelectorAll('.k-ss').forEach((x) => x.remove());
    ds.forEach((n) => vg.insertAdjacentHTML('beforeend', `<div class="k k-ss" data-ng="${n}" data-ten="${TEN_NG[n]}"><img alt=""><video playsinline muted preload="metadata" hidden></video></div>`)); }
  vg.querySelectorAll('.k-ss').forEach((o) => { const n = o.dataset.ng, a = o.querySelector('img'), v = o.querySelector('video');
    const rieng = n === 'clip' ? c.vid : n === '3d' ? c.vid3 : null, src = rieng || (n === 'clip' ? vidTap(c) : n === '3d' ? D.vid3 : null), tu0 = rieng ? (n === 'clip' ? c.tuV : c.tu3) : c.tu, coVid = !!src && tu0 != null;
    const anh = n === 'lop' && c.nen ? c.nen : n === '3d' && c.k3 ? c.k3 : n === 'pass' ? passTai(c, Math.min(1, Math.max(0, (E.t - s) / c.tg))) : hinh(c, Math.min(1, Math.max(0, (E.t - s) / c.tg))); doiAnh(a, anh);
    v.hidden = !coVid; if (!coVid) { if (!v.paused) v.pause(); return; }
    if (v.dataset.src !== src) { v.dataset.src = src; v.src = src; } const d = tu0 + Math.min(E.t - s, c.tg);
    if (E.chay) { if (v.paused) { try { v.currentTime = d; } catch {} v.play().catch(() => {}); } else if (Math.abs(v.currentTime - d) > 0.35) v.currentTime = d; }
    else { if (!v.paused) v.pause(); if (Math.abs(v.currentTime - d) > 0.04) { try { v.currentTime = d; } catch {} } } });
}
function vePhu() {
  const p = $('#dPhu'); p.hidden = !E.xuat && !E.tao && !E.doi; if (!E.xuat && !E.tao && !E.doi) { p.innerHTML = ''; return; } let h = '';
  if (E.doi) { const o = E.doi;
    h = `<h2>Đội và quyền dùng Studio 2</h2><span class="nho">Mặc định chưa ai trong đội dùng được phim thật. Cấp “Dùng” thì người đó tạo và làm video của riêng mình (không thấy phim của người khác). Cấp thêm “Bấm bước tốn tiền” thì họ chạy được máy viết, vẽ ảnh, giọng, clip, nhạc. Mỗi lượt bấm đều ghi sổ.</span>
    ${o.loi ? `<div class="bao">${esc(o.loi)}</div>` : ''}${!o.ds ? '<span class="nho">Đang đọc danh sách…</span>' : `<div class="doi-ds">${o.ds.map((m) => `<div class="doi-d"><span><b>${esc(m.ten)}</b><small>${m.role === 'admin' ? 'quản trị · đủ quyền' : `${m.role === 'viewer' ? 'chỉ xem' : 'thành viên'}${m.so_phim ? ` · ${m.so_phim} phim` : ''}`}</small></span>${m.role === 'admin' ? '' : `<button type="button" class="bt" data-d="doiDat" data-g="${m.user_id}" data-k="dung" aria-pressed="${m.dung}">Dùng</button><button type="button" class="bt" data-d="doiDat" data-g="${m.user_id}" data-k="sinh" aria-pressed="${m.sinh}" ${m.dung ? '' : 'disabled'}>Bấm bước tốn tiền</button>`}</div>`).join('')}</div>`}
    <h3>Credits theo người</h3><span class="nho">1 credit = 0,1 cent. Hiện mọi người không giới hạn; số dưới đây là credit đã dùng qua Studio 2 (tính từ tiền thật các lượt sinh).</span>${!o.cr ? '' : !o.cr.length ? '<span class="nho">Chưa ai dùng credit nào.</span>' : `<table class="cr-bang"><tr><th>Người</th><th>Lượt</th><th>Credits</th><th>Tiền thật</th><th>Lần cuối</th></tr>${o.cr.map((x) => `<tr><td>${esc(x.email)}</td><td>${x.luot}</td><td>${x.credit.toLocaleString('vi-VN')}</td><td>$${(x.cents / 100).toFixed(2)}</td><td>${x.luc ? gioVn(x.luc) : ''}</td></tr>`).join('')}</table>`}
    <div class="day-bt"><button type="button" class="bt" data-d="doiDong">Đóng</button></div>`; }
  if (E.tao && nguoiMoi()) { const o = E.tao;
    h = `<h2>Bạn muốn làm video gì?</h2><div class="tao-loai" role="group" aria-label="Loại video">${LOAI_MOI.map(([k, t, m]) => `<button type="button" data-d="taoLoai" data-g="${k}" aria-pressed="${o.loai === k}"><b>${t}</b><span>${m}</span></button>`).join('')}</div>
    <label class="nho" for="taoY">Ý tưởng — kể bằng lời thường</label><textarea id="taoY" rows="4" placeholder="Ví dụ: video 45 giây giới thiệu quán cà phê nhỏ của mình cho dân văn phòng gần đó, nhấn vào chỗ ngồi yên tĩnh và giá dưới 40 nghìn">${esc(o.y)}</textarea>
    <span class="nho">Dài khoảng</span><div class="day-bt">${[30, 45, 60, 90, 120].map((x) => `<button type="button" class="bt" data-d="taoGiay" data-g="${x}" aria-pressed="${E.kb.giay === x}">${x} giây</button>`).join('')}</div>
    <label class="nho" for="taoTen">Tên video (để trống thì lấy câu đầu của ý tưởng)</label><input type="text" id="taoTen" value="${esc(o.ten)}" autocomplete="off">
    ${o.loi ? `<div class="bao">Studio không tạo được: ${esc(o.loi)}</div>` : ''}
    <div class="day-bt"><button type="button" class="bt chinh" data-d="taoChay" ${o.dang ? 'disabled' : ''}>${o.dang ? 'Đang tạo…' : 'Bắt đầu'}</button><button type="button" class="bt" data-d="taoDong">Thôi</button></div>
    <span class="nho">Bắt đầu không tốn tiền. Sau đó máy dẫn bạn qua 5 chặng: kịch bản → nhân vật & bối cảnh → ảnh & clip → giọng & nhạc → xuất. Bước nào tốn tiền, nút ghi giá trước khi bấm.</span>`; }
  else if (E.tao) { const o = E.tao, g = o.goiDs?.find((x) => x.key === o.goi);
    h = `<h2>Tạo video mới trên studio</h2><div class="tt-tab tao-tab" role="tablist">${[['moi', 'Tạo mới'], ['tpl', 'Từ template']].map(([k, t]) => `<button type="button" role="tab" data-d="taoTab" data-g="${k}" aria-selected="${o.tab === k}">${t}</button>`).join('')}</div>`;
    if (o.tab === 'moi') h += `<label class="nho" for="taoTen">Tên video</label><input type="text" id="taoTen" value="${esc(o.ten)}" placeholder="Ví dụ: Vì sao tôi không sợ Sao Thổ quay về" autocomplete="off">
    <span class="nho">Thể loại${g ? `: <b>${esc(g.ten)}</b> · ${g.ti_le} · ${g.do_dai_s[0]}–${g.do_dai_s[1]} giây` : ' (chọn một gói của studio, hoặc để trống và chọn loại bên dưới)'}</span>
    <input type="text" id="taoTimGoi" value="${esc(o.timGoi)}" placeholder="Tìm thể loại: kinh dị, quảng cáo, giải thích…" autocomplete="off" aria-label="Tìm thể loại"><div class="tao-goi" id="taoGoi">${veGoiTao()}</div>
    ${g ? '' : `<span class="nho">Loại video</span><div class="day-bt">${[['short', 'Short video'], ['phim', 'Phim nhiều tập'], ['quang_cao', 'Quảng cáo']].map(([k, t]) => `<button type="button" class="bt" data-d="taoLoai" data-g="${k}" aria-pressed="${o.loai === k}">${t}</button>`).join('')}</div>`}
    <label class="nho" for="taoY">Ý tưởng (để sau cũng được)</label><textarea id="taoY" rows="3" placeholder="Bạn muốn chia sẻ điều gì về chiêm tinh, bạn nghĩ gì về nó">${esc(o.y)}</textarea>
    ${o.loi ? `<div class="bao">Studio không tạo được: ${esc(o.loi)}</div>` : ''}
    <div class="day-bt"><button type="button" class="bt chinh" data-d="taoChay" ${o.dang ? 'disabled' : ''}>${o.dang ? 'Đang tạo…' : 'Tạo video'}</button><button type="button" class="bt" data-d="taoDong">Thôi</button></div>
    <details class="nk-ct"><summary>Hoặc bắt đầu từ một mẫu dựng sẵn</summary><div class="tao-mau" id="taoMau">${veMauTao()}</div></details>
    <span class="nho">Tạo khung phim không tốn tiền. Phim nằm trong studio; tạo xong ở đây mở widget Quy trình để làm từng bước.${nguoiMoi() ? '' : ' <button type="button" class="lk" data-d="moTao">Xem lối 5 bước (bản bấm thử)</button>'}</span>`;
    else if (!o.tpl) h += `<span class="nho">Template là phim đã dựng sẵn kịch bản, cảnh, chữ; chỉ cần điền vài ô (sản phẩm, ưu đãi…) là ra phim mới. Tạo từ template không tốn tiền.</span>${o.loi ? `<div class="bao">${esc(o.loi)}</div>` : ''}
    ${!o.tplDs ? '<span class="nho">Đang đọc danh sách template…</span>' : !o.tplDs.length ? '<span class="nho">Studio chưa có template nào.</span>' : `<div class="tao-tpl">${o.tplDs.map((t) => `<button type="button" class="mn-da" data-d="taoTpl" data-g="${t.id}" title="${esc(t.mo_ta)}"><img src="${nho(t.anh, 160)}" alt="" loading="lazy"><span><b>${esc(t.ten.replace(/^Template · /, ''))}</b><small>${t.so_shot} cảnh</small></span></button>`).join('')}</div>`}
    <div class="day-bt"><button type="button" class="bt" data-d="taoDong">Thôi</button></div>`;
    else h += `<div class="day-bt"><button type="button" class="bt" data-d="taoTplLui">← Template khác</button><b class="tpl-ten">${esc(o.tpl.ten.replace(/^Template · /, ''))}</b></div>
    ${!o.tpl.o ? '<span class="nho">Đang đọc các ô cần điền…</span>' : `<label class="nho" for="tplTen">Tên phim mới</label><input type="text" id="tplTen" value="${esc(o.tpl.tenPhim)}" placeholder="Ví dụ: Bra không gọng · ưu đãi tháng 12" autocomplete="off">
      <div class="tpl-o">${o.tpl.o.map((x) => `<label class="nho" for="tplO-${esc(x.k)}">${esc(x.ten || x.k)}</label>${x.dai || /\n/.test(o.tpl.gt[x.k] || '') ? `<textarea id="tplO-${esc(x.k)}" data-tpl-o="${esc(x.k)}" rows="2" placeholder="${esc(x.goi_y || '')}">${esc(o.tpl.gt[x.k] || '')}</textarea>` : `<input type="text" id="tplO-${esc(x.k)}" data-tpl-o="${esc(x.k)}" value="${esc(o.tpl.gt[x.k] || '')}" placeholder="${esc(x.goi_y || '')}" autocomplete="off">`}`).join('')}</div>`}
    ${o.loi ? `<div class="bao">Studio không tạo được: ${esc(o.loi)}</div>` : ''}
    <div class="day-bt"><button type="button" class="bt chinh" data-d="taoTplChay" ${o.dang || !o.tpl.o ? 'disabled' : ''}>${o.dang ? 'Đang tạo…' : 'Tạo từ template'}</button><button type="button" class="bt" data-d="taoDong">Thôi</button></div>`; }
  if (E.xuat === 'that') { const x = E.xuatThat, t = D.that;
    h = `<h2>Xuất video</h2>${x?.tt === 'xong' && x.url ? `<video src="${esc(x.url)}" controls playsinline preload="metadata" style="aspect-ratio:${TILE[D.tile]}"></video><span class="nho">Bản vừa xuất nằm trong studio. <a href="${esc(x.url)}" target="_blank" rel="noopener">Mở tệp ↗</a></span>`
      : x?.tt === 'chay' ? `<p class="phu">Studio đang ghép video (lượt #${x.job})…</p><div class="thanh"><i style="width:60%"></i></div><span class="nho">Có thể đóng hộp này; xong thì bản mới hiện ở nguồn Clip.</span>`
      : `<span class="nho">Studio ghép các clip, giọng, nhạc, chữ của tập thành một tệp MP4. Mục nào trong Quy trình gác cổng xuất mà chưa đạt thì studio từ chối và nói rõ thiếu gì.</span>${t.xuatUrl ? `<span class="nho">Tập này đã có một bản xuất trước đó: <a href="${esc(t.xuatUrl)}" target="_blank" rel="noopener">mở ↗</a></span>` : ''}`}
    ${x?.tt === 'loi' ? `<div class="bao">Xuất hỏng: ${esc(x.loi)}</div>` : ''}<div class="qt-nut">${x?.tt === 'chay' ? '' : nutBuoc('xuat')}</div><div class="day-bt"><button type="button" class="bt" data-d="dong">Đóng</button></div>`; }
  if (E.xuat === 'kiem') { const cb = canhBao(), sua = D.canh.some((c) => dai(c));
    h = `<h2>${cb.length} chỗ nên xem trước khi xuất</h2><ul>${cb.slice(0, 6).map((x) => `<li>${esc(x)}</li>`).join('')}${cb.length > 6 ? `<li>và ${cb.length - 6} chỗ nữa</li>` : ''}</ul>
    <div class="day-bt">${sua ? '<button type="button" class="bt chinh" data-d="suaHet">Sửa giúp tôi</button>' : ''}<button type="button" class="bt" data-d="xuatChay">Vẫn xuất</button><button type="button" class="bt" data-d="dong">Quay lại sửa</button></div>`; }
  if (E.xuat === 'dang') h = `<h2>Đang làm video của bạn</h2><p class="phu" id="xChu">Đang khớp lời với từng cảnh…</p><div class="thanh"><i id="xThanh"></i></div><span class="nho">Bản thật mất khoảng một giờ; xong sẽ có tin báo kèm link. Trong lúc chờ bạn vẫn mở video khác ra làm được.</span>`;
  if (E.xuat === 'xong') h = `<h2>Video đã xong</h2><video src="${D.vid || VID(D.kieu)}" poster="${D.canh[0].anh}" controls playsinline preload="metadata" style="aspect-ratio:${D.vid ? TILE[D.tile] : 0.5625}"></video><span class="nho">${D.vid ? 'Đây là bản đã xuất của phim này trong studio.' : 'Đây là video mẫu của kiểu đang dùng; bản thật mang đúng timeline bạn vừa dựng.'}</span><div id="xTai"></div>
    <div class="day-bt"><button type="button" class="bt chinh" data-d="tai">⬇ Tải video</button><button type="button" class="bt" data-d="dong">Chưa ưng, sửa tiếp</button></div>`;
  p.innerHTML = `<div class="hop-phu${E.tao || E.doi ? ' rong' : ''}" role="dialog" aria-modal="true" aria-label="${E.doi ? 'Đội và quyền' : E.tao ? 'Tạo video mới' : 'Xuất video'}">${h}</div>`;
}

// ── phát
let rf = 0, moc = 0;
function nutChay() { const n = $('#kChay'); n.textContent = E.chay ? '❚❚ Dừng' : '▶ Phát'; n.setAttribute('aria-pressed', String(E.chay)); }
/** bảng nặng theo shot (mặt bằng 3D, lớp, nhật ký): ĐANG PHÁT thì không dựng lại mỗi lần qua shot — dựng lại làm khung xem giật ~0,1 s và ô mặt bằng chớp
 *  (anh 03/12/2026 "chuyển giữa các shot cứ bị nháy 1 cái"); dừng phát mới dựng một lần cho shot đang đứng */
function veNangShot() { if (co('mb')) veMb(); if (co('lp')) veLp(); if (co('nk')) { E.nkMo = null; veNk(); } }
function dungChay() { E.chay = false; cancelAnimationFrame(rf); nutChay(); veKhung(); luuSau(); if (E.nangCho && pro()) { E.nangCho = false; veNangShot(); } }
/** PHÁT ĐÚNG SHOT VỪA SỬA (anh 01/12/2026: "sau mỗi lần làm xong, sẽ play đúng đoạn vừa sửa"): chờ khung nháp vẽ lại xong, tua về đầu shot, phát hết shot rồi dừng */
function phatDoan(c) { setTimeout(() => { const i = D.canh.indexOf(c); if (i < 0) return; if (E.chay) dungChay(); const s0 = batDau(i); tua(s0 + 0.001); E.dungTai = s0 + c.tg - 0.05; chay(); }, 1200); }   // dừng ngay trước cuối shot: mặt bằng vẫn ở shot vừa sửa
function chay() {
  if (E.chay) return dungChay();
  // VÙNG PHÁT (anh 03/12/2026: "chọn multiple shots… play thì chỉ chạy trong vùng được chọn, không phụ thuộc việc đang chọn đối tượng nào"):
  // các shot đang chọn (một shot, hay nhiều shot bằng Shift / ⌘) → phát lần lượt đúng các shot đó, nhảy qua shot không chọn, hết shot cuối thì dừng. Không chọn shot nào = cả phim.
  const vg = E.dungTai == null ? doanVung() : null;
  if (vg) { const o = vg.find(([a, b]) => E.t >= a && E.t < b - 0.06); if (!o) E.t = vg[0][0] + 0.001; }
  else if (E.t >= tong() - 0.05) E.t = 0;
  E.chay = true; moc = performance.now() - E.t * 1000; nutChay(); veKhung();
  const vong = (n) => { if (!E.chay) return; E.t = (n - moc) / 1000;
    if (vg) { const i = vg.findIndex(([a, b]) => E.t < b - 0.05); if (i < 0) { E.t = vg.at(-1)[1] - 0.05; veKim(true); return dungChay(); } if (E.t < vg[i][0]) { E.t = vg[i][0] + 0.001; moc = n - E.t * 1000; } }
    const het = vg ? Infinity : E.dungTai ?? tong(); if (E.t >= het) { E.t = Math.min(het, tong() - 0.001); E.dungTai = null; veKim(true); return dungChay(); } veKhung(); veKim(true); rf = requestAnimationFrame(vong); };
  rf = requestAnimationFrame(vong);
}
/** các đoạn [đầu, cuối] (giây) của vùng phát: shot chọn nhiều (E.vung) hoặc một shot đang chọn; null = cả phim. Shot liền nhau gộp thành một đoạn. */
// E.chon.tu = máy tự chọn shot theo đối tượng bấm ở mặt bằng: không thành vùng phát (chỉ shot người dùng tự bấm mới giới hạn Phát)
// góp ý #2081: chỉ chọn MỘT shot thì không thành vùng phát (phát từ shot đó chạy tiếp cả phim) — vùng phát chỉ khi chọn từ 2 shot trở lên
function doanVung() { const ids = E.vung?.length > 1 ? E.vung : null; if (!ids) return null;
  const ds = ids.map((id) => vt(id)).filter((i) => i >= 0).sort((a, b) => a - b), r = []; for (const i of ds) { const a = batDau(i), b = a + D.canh[i].tg; if (r.length && Math.abs(r.at(-1)[1] - a) < 0.01) r.at(-1)[1] = b; else r.push([a, b]); } return r.length ? r : null; }
/** chọn thêm shot: 'dai' (Shift) = cả dải từ shot đang chọn tới shot bấm; 'le' (⌘ / Ctrl) = bật / tắt riêng shot bấm */
function chonVung(id, kieu) { const goc = E.vung?.length ? E.vung : E.chon && E.chon.id !== 'nhac' && canh(E.chon.id) ? [E.chon.id] : [];
  let ds; if (kieu === 'dai' && goc.length) { const i0 = vt(E.vungGoc || goc[0]), i1 = vt(id); ds = D.canh.slice(Math.min(i0, i1), Math.max(i0, i1) + 1).map((c) => c.id); }
  else { const s = new Set(goc); if (s.has(id) && s.size > 1) s.delete(id); else s.add(id); ds = [...s]; }
  E.vungGoc = E.vungGoc && ds.includes(E.vungGoc) ? E.vungGoc : goc[0] || id;
  const dau = ds.map((x) => vt(x)).sort((a, b) => a - b)[0]; E.chon = { id: D.canh[dau].id, loai: 'canh' }; E.vung = ds.length > 1 ? ds : null; if (!E.vung) E.vungGoc = null;
  dungChay(); E.t = batDau(dau) + 0.001; veD(); }
/** đánh dấu vùng chọn trên Phân cảnh + Timeline, ghi vùng lên nút Phát */
function veVung() { const s = new Set(E.vung || []); document.querySelectorAll('#dPc [data-g], #dTl .clip[data-clip]').forEach((el) => el.classList.toggle('vung', s.has(el.dataset.g || el.dataset.clip)));
  const n = $('#kChay'), vg = doanVung(); if (n) n.title = vg ? `Phát trong vùng chọn: ${E.vung?.length ? `${E.vung.length} shot` : 'shot đang chọn'} (Shift / ⌘ + bấm shot để chọn nhiều; Bỏ chọn = cả phim)` : 'Phát cả phim'; }
document.addEventListener('click', (e) => { const b = e.target.closest?.('#dPc [data-d=chonCanh]'); if (!b || !(e.shiftKey || e.metaKey || e.ctrlKey)) return; e.stopPropagation(); e.preventDefault(); chonVung(b.dataset.g, e.shiftKey ? 'dai' : 'le'); }, true);
// MỌI THỨ ĐANG ĐỨNG phải còn sau F5 (anh 01/12/2026: "vị trí con trỏ…"): kim, Đầu / Cuối, phóng + cuộn timeline lưu theo phim + tập (luu → VT_K) — tua / dừng / cuộn / đóng trang đều lưu
let hLuuVt = 0; const luuSau = () => { clearTimeout(hLuuVt); hLuuVt = setTimeout(luu, 400); };
function tua(t) { E.t = Math.max(0, Math.min(tong(), t)); if (E.chay) moc = performance.now() - E.t * 1000; veKhung(); veKim(); if (!E.chay) luuSau(); }
function chon(id, loai) {
  E.aiMau = null; E.amL = ['giong', 'td', 'nhac'].includes(loai) ? loai : null;
  if (loai === 'k3') { loai = 'canh'; E.ttTab = 'hinh'; if (nguonCo().includes('3d')) E.nguon = '3d'; } else if (loai === 'lp') { loai = 'canh'; E.nguon = 'lop'; } else if (loai === 'td') { loai = 'giong'; E.ttTab = 'thoai'; }
  else if (loai !== 'canh') E.ttTab = 'thoai'; else if (E.ttTab === 'thoai') E.ttTab = 'may';
  // BẤM LẠI shot đang chọn = BỎ CHỌN (anh 04/12/2026 "không thể bỏ chọn shot hiện tại") → Phát chạy cả phim
  if (loai === 'canh' && E.chon?.id === id && E.chon.loai === 'canh' && !E.chon.tu && !E.vung?.length) { E.chon = null; luu(); veD(); window.aiChon?.(); return bao('Đã bỏ chọn shot · Phát chạy cả phim.'); }
  E.chon = { id, loai }; E.moDoi = false; E.o = 'tt'; E.mbNv = null; E.mbSet = null; E.vung = null;   // góp ý #2001: chọn trên timeline thì bỏ chọn ở mặt bằng — Thuộc tính theo thứ vừa bấm
  if (id !== 'nhac') { const i = vt(id), s = batDau(i); if (E.t < s || E.t >= s + D.canh[i].tg) E.t = s + 0.001; }
  luu(); veD(); window.aiChon?.();
}
function vuaKhung() { const w = $('#tlCuon').clientWidth - 90; E.pxs = Math.max(6, Math.min(70, w / tong())); }

// ── hành động
function lamD(a, d = {}, nut) {
  const c = canhChon(), g = d.g;
  const doi = (f) => { ghi(); f(); veD(); };
  switch (a) {
    case 'tab': E.tab = g; E.moNv = false; luu(); return veTv();
    case 'muMo': { E.muMo = E.muMo === +g ? null : +g; E.muSua = null; E.aiMau = E.muMo; veMu(); const r = veNgan(); window.aiChon?.(); return r; }
    case 'muSua': E.muSua = g ? +g : null; return veMu();
    case 'muThem': E.muThem = !!g; return veMu();
    case 'muZoom': { const x = (D.that?.mau || []).find((m) => m.id === +g); return x?.anh ? muZoom(x) : undefined; }
    case 'muLuu': return void muLuu(nut);
    case 'o': E.o = g; return veD();
    case 'lui': return hoan(E.lui, E.toi);
    case 'toi': return hoan(E.toi, E.lui);
    case 'chay': return chay();
    case 'dau': dungChay(); return tua(0);
    case 'cuoi': dungChay(); return tua(tong());
    case 'boChon': E.chon = null; E.vung = null; return veD();
    case 'loai': return chon(E.chon.id, g);
    case 'chonCanh': return chon(g, 'canh');
    case 'chonLoi': return chon(g, 'giong');
    case 'ttTab': E.ttTab = g; E.moDoi = false; luu(); return veTt();
    case 'menu': { const r = ((nut.closest('#dMenu') && document.querySelector(`#dTren [data-d=menu][data-g=${g}]`)) || nut).getBoundingClientRect(); E.menu = E.menu?.loai === g ? null : { loai: g, r: { left: r.left, top: r.top, bottom: r.bottom } }; veTren(); veMenu(); if (E.menu?.loai === 'da' && E.kq === undefined) timPhim(); return; }
    case 'ban': dungChay(); E.ban = g; E.banChon = true; E.menu = null; luu(); E.nguon = nguonDau(); E.vua = false; return man('dung');
    case 'duAn': soMo++; E.dangMo = false; dungChay(); E.menu = null; moDuAn(g); E.vua = false; return man('dung');
    case 'phimThat': return void moPhimThat(g, d.k || null);
    case 'nhanBan': return void nhanBanThat(nut);
    case 'nguon': E.nguon = g; if (g === 'pass') anim3d(); return veD();
    case 'taiPass': return void taiPass();
    case 'ss': E.ss = !E.ss; return veD();
    case 'hopBat': E.hop = !E.hop; if (E.hop && E.nguon !== '3d' && nguonCo().includes('3d')) { dungChay(); E.nguon = '3d'; } return veD();
    case 'tat': E.tat = !E.tat; return veD();
    case 'anTam': E.anTam = !E.anTam; apKhung(); return anim3d();
    case 'lopAn': { const y = canhTai(Math.min(E.t, tong() - 0.001)).c; ghi(); y.an = y.an || []; const k = y.an.indexOf(g); if (k >= 0) y.an.splice(k, 1); else y.an.push(g); E.solo = null; E.nguon = 'lop'; dungChay(); return veD(); }
    case 'lopSolo': { const y = canhTai(Math.min(E.t, tong() - 0.001)).c; E.solo = E.solo?.id === y.id && E.solo.k === g ? null : { id: y.id, k: g }; E.nguon = 'lop'; dungChay(); return veD(); }
    case 'lopHet': { const y = canhTai(Math.min(E.t, tong() - 0.001)).c; if (y.an?.length) { ghi(); y.an = []; } E.solo = null; return veD(); }
    case 'tabMo': { const gr = (E.luoi.nhom?.[D.loai] || []).find((x) => x.ds.includes(g)); if (gr && gr.mo !== g) { gr.mo = g; luu(); veD(); } return; }
    case 'tabTach': return tachTab(g);
    case 'wg': { if (wgKhongCo(g)) return bao(`${WG[g][0]}: ${wgKhongCo(g)}`, false, true);   // phim không có dữ liệu cho widget này: nói rõ, không âm thầm bật một khung sẽ không hiện (góp ý #1996)
      const ds = E.bc[D.loai], i = ds.indexOf(g), nhom = (E.luoi.nhom?.[D.loai] || []).filter((x) => x.ds.includes(g)), moTab = () => nhom.forEach((x) => { x.mo = g; });
      // Bấm tên widget trong menu Bố cục = MỞ nó: đang bật mà nằm ở tab chưa mở thì chuyển sang tab đó, không ẩn (góp ý #1996)
      if (i >= 0 && nut?.closest?.('.mn-wg') && nhom.some((x) => x.mo !== g)) { moTab(); luu(); return veD(); }
      delete E.luoi.ten[D.loai]; if (i >= 0) ds.splice(i, 1); else moTab(), ds.splice(g === 'tt' || g === 'mb' || g === 'lp' || g === 'nk' || g === 'qt' ? (ds.includes('tt') && g !== 'tt' ? ds.indexOf('tt') : ds.length) : Math.max(0, ds.indexOf('xem')), 0, g); luu(); return veD(); }
    case 'wgDi': { if (luoiBat() && GS) { ghiLuoi(); delete E.luoi.ten[D.loai]; } const ds = E.bc[D.loai], vi = E.luoi.vi[D.loai], hien = luoiBat() && vi ? boCuc().filter((w) => vi[w]).sort((a, b) => vi[a].y - vi[b].y || vi[a].x - vi[b].x) : boCuc(), kia = hien[hien.indexOf(g) + +d.k]; if (!kia) return;
      if (luoiBat() && vi) [vi[g], vi[kia]] = [vi[kia], vi[g]]; else { const i = ds.indexOf(g), j = ds.indexOf(kia); [ds[i], ds[j]] = [ds[j], ds[i]]; } luu(); veD(); return document.querySelector(`.w-ten[data-wg="${g}"]`)?.focus(); }
    case 'buoc': return void chayBuoc(g);
    case 'qtMo': E.qtMo = E.qtMo === g ? '-' : g; return veQt();
    case 'qtTai': E.loiBuoc = null; return void taiLai(true);
    case 'qtGiay': E.kb.giay = +g; return veQt();
    case 'kbDau': E.kb.dau = g === '1'; return veQt();
    case 'soLuu': return void luuSoTay();
    case 'csThem': if (E.cs.nguoi.length < 3) E.cs.nguoi.push({}); return veQt();
    case 'qtBat': { const ds = E.bc[D.loai]; if (!ds.includes('qt')) ds.unshift('qt'); delete E.luoi.ten[D.loai]; luu(); return veD(); }
    case 'taoThat': dungChay(); E.menu = null; E.xuat = null; E.tao = { ten: '', loai: 'short', y: '', dang: false, loi: '', mau: null, mauCho: '', tab: 'moi', goi: '', goiDs: null, timGoi: '', tplDs: null, tpl: null }; vePhu(); goi('dsGoiTheLoai').then((ds) => { if (E.tao) { E.tao.goiDs = ds || []; const o = $('#taoGoi'); if (o) o.innerHTML = veGoiTao(); } }).catch(() => { if (E.tao) E.tao.goiDs = []; }); veTren(); veMenu(); $('#taoTen')?.focus(); goi('dsMauPhim').then((ds) => { if (E.tao) { E.tao.mau = ds || []; const o = $('#taoMau'); if (o) o.innerHTML = veMauTao(); } }).catch(() => { if (E.tao) E.tao.mau = []; }); return;
    case 'nhuMoi': E.nhuMoi = !E.nhuMoi; E.menu = null; E.kq = undefined; E.tim = ''; luu(); if (E.nhuMoi) return void veNhaMoi(); if (D.trongTrang) { moDuAn('cn'); return man('dung'); } return veD();
    case 'luuVe': return void luuVeStudio();
    case 'boSua': return void taiLai(true);
    case 'doiMo': E.menu = null; E.doi = { ds: null, loi: '' }; veTren(); veMenu(); vePhu(); return void napDoi();
    case 'doiDat': { const m = E.doi?.ds?.find((x) => x.user_id === +g); if (!m) return; const dung = d.k === 'dung' ? !m.dung : m.dung || true, sinh = d.k === 'sinh' ? !m.sinh : m.sinh; ghiSv('datQuyenS2', m.user_id, dung, dung && sinh).then(napDoi).catch((e) => { E.doi.loi = e.message; vePhu(); }); return; }
    case 'doiDong': E.doi = null; return vePhu();
    case 'taoTab': E.tao.tab = g; E.tao.loi = ''; vePhu(); if (g === 'tpl' && !E.tao.tplDs) goi('dsTemplateS2').then((ds) => { if (E.tao) { E.tao.tplDs = ds || []; vePhu(); } }).catch((e) => { if (E.tao) { E.tao.tplDs = []; E.tao.loi = e.message; vePhu(); } }); return;
    case 'taoGoi': E.tao.goi = E.tao.goi === g ? '' : g; return vePhu();
    case 'taoTpl': E.tao.tpl = { id: +g, ten: E.tao.tplDs.find((x) => x.id === +g)?.ten || '', o: null, gt: {}, tenPhim: '' }; vePhu(); goi('docTemplate', +g).then((r) => { if (!E.tao?.tpl || E.tao.tpl.id !== +g) return; if (!r?.ok) { E.tao.loi = r?.loi || 'không đọc được template'; E.tao.tpl = null; return vePhu(); } E.tao.tpl.o = r.data.o.filter((o) => o.dung); for (const o of E.tao.tpl.o) E.tao.tpl.gt[o.k] = o.mau || ''; vePhu(); }).catch((e) => { if (E.tao) { E.tao.loi = e.message; E.tao.tpl = null; vePhu(); } }); return;
    case 'taoTplLui': E.tao.tpl = null; E.tao.loi = ''; return vePhu();
    case 'taoTplChay': return void taoTuTemplate();
    case 'taoGiay': E.kb.giay = +g; document.querySelectorAll('[data-d=taoGiay]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.g === g))); return;
    case 'taoLoai': E.tao.loai = g; document.querySelectorAll('[data-d=taoLoai]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.g === g))); return;
    case 'taoChay': return void taoVideo(null);
    case 'taoMau': if (E.tao.mauCho !== g) { E.tao.mauCho = g; $('#taoMau').innerHTML = veMauTao(); return; } return void taoVideo(g);
    case 'taoDong': E.tao = null; return vePhu();
    case 'nkBuoc': E.nkBuoc = g; E.nkMo = null; luu(); return veNk();
    case 'nkMo': E.nkMo = E.nkMo === +g ? null : +g; veNk(); if (E.nkMo) napNkCanh(); return;
    case 'hdBat': { const ds = E.bc[D.loai]; if (!ds.includes('hd')) ds.splice(ds.includes('tt') ? ds.indexOf('tt') : ds.length, 0, 'hd'); delete E.luoi.ten[D.loai]; luu(); return veD(); }
    case 'qtXem': E.qtXem = !E.qtXem; luu(); if (E.qtXem) napHd(true); veTren(); veTlClip(); if (co('qt')) veQt(); return bao(E.qtXem ? 'Đã bật chế độ quản trị: rê chuột vào ảnh, clip, lời đọc, nhạc, ảnh mẫu để xem tiền thật.' : 'Đã tắt chế độ quản trị: giao diện như mọi người.');
    case 'cnBat': { const ds = E.bc[D.loai]; if (!ds.includes('cn')) ds.splice(ds.includes('tt') ? ds.indexOf('tt') : ds.length, 0, 'cn'); delete E.luoi.ten[D.loai]; luu(); return veD(); }
    case 'cnGoi': E.cn = { ...(E.cn || {}), goi: g }; return veCn();
    case 'hdLoc': E.hdLoc = g; return veHd();
    case 'hdTai': return void napHd(true);
    case 'slMo': { const tu = nut.closest('#tlAm') ? '#tlAm ' : nut.closest('#s2Ngan') ? '#s2Ngan ' : ''; E.sl = E.sl?.k === g ? null : { k: g, yc: '', moi: !!d.moi }; veBuoc(); return void document.querySelector(`${tu}#slYc`)?.focus(); }
    case 'slThoi': E.sl = null; return veBuoc();
    case 'slChay': { E.slYc = ((nut.closest('.sl-hop') || document).querySelector('#slYc')?.value || '').trim(); E.sl = null; E.cho = g; return void chayBuoc(g); }
    case 'nkBat': { const ds = E.bc[D.loai]; if (!ds.includes('nk')) ds.splice(ds.includes('tt') ? ds.indexOf('tt') : ds.length, 0, 'nk'); if (g) E.nkBuoc = g; luu(); return veD(); }
    case 'bcMau': apBoCuc(g, D.loai); luu(); return veD();
    case 'luoi': E.luoi.n = +g; tatLuoi(); luu(); return veD();
    case 'luoiHien': E.luoi.hien = !E.luoi.hien; luu(); return veD();
    case 'luoiLai': delete E.luoi.ten[D.loai]; E.luoi.vi[D.loai] = luoiMau(boCuc(), 24, 16); luu(); return veD();
    case 'moTao': dungChay(); E.menu = null; E.tao = null; vePhu(); return man('tao');
    case 'veDung': return man('dung');
    case 'moDung': { const hm = HINH.find((h) => h[0] === S.hinh)?.[1];
      D = duAnTu(S.kieu, { ai: S.ai, mo: S.mo, ych: S.ych, ket: S.ket, hinhMa: hm, ten: S.y.trim(), giong: S.giong, nhac: S.nhac }); E.da = null; E.nguon = 'anh'; E.lui = []; E.toi = []; E.chon = null; E.t = 0; E.vua = false; return man('dung'); }
    case 'mau': { const k = KIEU.find((x) => x.ma === g); if (!k) return;
      // tập thật trên studio: bấm mẫu KHÔNG được thay cả tập rồi vẽ lại toàn màn (#1751) — chỉ báo, màn đứng yên
      if (D.that) return bao(`Mẫu “${k.ten}” chỉ dùng cho video nháp mới. Tập này là tập thật trên studio nên giữ nguyên, màn không tải lại.`, false, 7000);
      ghi(); D = duAnTu(g, { giong: D.giong, nhac: D.nhac }); E.chon = null; E.t = 0; E.nguon = 'anh'; vuaKhung(); veD(); return bao(`Đã dựng lại theo mẫu “${k.ten}”.`, true); }
    case 'themCanh': if (D.that && a === 'themCanh') { if (coSua()) return bao('Có chỗ sửa chưa lưu. Bấm “Lưu về studio” trước rồi thêm cảnh.', false, 9000); return void ghiSv('themCanh', D.that.tap).then(() => taiLai(true)).then(() => { const c = D.canh[D.canh.length - 1]; if (c) { chon(c.id, 'hinh'); tua(batDau(D.canh.length - 1)); } bao('Đã thêm một cảnh trống vào tập trên studio.'); }).catch((e) => bao(`Studio không thêm được cảnh: ${e.message}`, false, 12000)); }
    // falls through
    case 'hinh': case 'veHinh': {
      const mo = a === 'veHinh' ? $('#tvMoTa').value.trim() : ''; if (a === 'veHinh' && !mo) { $('#tvMoTa').focus(); return bao('Gõ vài chữ tả hình bạn cần rồi bấm lại.'); }
      const sau = c ? vt(c.id) : D.canh.length - 1, moi = canhMoi({ nhan: `Cảnh ${D.canh.length + 1}`, anh: a === 'hinh' ? g : D.canh[sau].anh, mota: mo, ve: a === 'veHinh', tg: 5, pd: D.canh[sau].pd });
      ghi(); D.canh.splice(sau + 1, 0, moi); chon(moi.id, 'canh');
      if (a === 'veHinh') veXongCanh(moi.id, 'Bản thật vẽ hình theo lời tả, đúng nét của mẫu đang dùng.');
      return; }
    case 'uvChon': if (D.that && c && GOC[c.id]) return void ghiSv('chonKeyframe', GOC[c.id].id, g).then(() => taiLai(true), (e) => bao(`Studio không đổi được ảnh: ${e.message}`, false, 8000)); return;
    case 'veLai': if (D.that && c && GOC[c.id]) return void chayBuoc(`kf1:${c.id}`); if (!c || c.ve) return; ghi(); c.ve = true; veD(); return veXongCanh(c.id, 'Bản thật vẽ lại riêng cảnh này, nhân vật giữ nguyên vẻ ngoài.');
    case 'dungClip': if (D.that && c && GOC[c.id]) return void chayBuoc(`clip1:${c.id}`); return bao('Bản thật dựng lại clip của riêng cảnh này và thêm thành một bản dựng mới.');
    case 'bsChon': { if (!D.that) return; const nhac = d.k === 'nhac'; if (!nhac && !(c && GOC[c.id])) return;
      const p = nhac ? ghiSv('chonNhacS2', D.that.tap, g) : ghiSv('chonBanS2', GOC[c.id].id, d.k, g, +d.i || 0);
      bao('Đang đổi sang bản đã chọn…');
      return void p.then(() => { delete E.bs[nhac ? `t${D.that.tap}` : c.id]; bao('Đã đổi sang bản đã chọn.'); return taiLai(true); }, (e) => bao(`Studio không đổi được bản: ${e.message}`, false, 8000)); }
    case 'banPb': return bao('Bản thật đổi cảnh sang bản dựng đó, các cảnh khác giữ nguyên.');
    case 'mbChe': E.mb3 = g === '3'; luu(); return veMb();
    // Đầu / Cuối = đưa kim về đầu / cuối shot (khung 3D luôn đứng đúng mốc kim, như Blender)
    case 'mbLuc': { E.mbLuc = g; const c0 = canhMb(), s0 = batDau(D.canh.indexOf(c0)); tua(g === 'ket' ? s0 + c0.tg - 0.05 : s0 + 0.001); luuSau(); return veMb(); }
    // KHOÁ MÁY (anh 01/12/2026, keyframe kiểu Blender): khoá ở mốc kim; dừng máy từ kim; bỏ khoá; bấm ◆ timeline = kim tới khoá
    case 'mbKhoa': case 'mbGiu': { const c0 = canhMb(); if (!c0?.m3 || !MBC?.mayTai) return; const u0 = Math.round(((E.t - batDau(D.canh.indexOf(c0))) / c0.tg) * 1000) / 1000, m = c0.m3;
      if (a === 'mbKhoa' && !(u0 > 0.02 && u0 < 0.98)) return bao('Đưa kim timeline vào GIỮA shot rồi bấm ◆ (đầu / cuối shot dùng nút Đầu / Cuối).');
      const t = MBC.mayTai(mayTho(m), u0), d3 = t.dat.map(Math.round), n3 = t.nhin.map(Math.round); E.mbNv = '__may';
      if (a === 'mbGiu') { if (u0 <= 0.02) return void luu3(c0, { dat_den: m.dat, nhin_den: m.nhin, khoa: null });
        return void luu3(c0, { khoa: [...(m.kh || []).filter((k) => k.u < u0 - 0.02), { u: u0, dat: d3, nhin: n3 }], dat_den: d3, nhin_den: n3 }); }
      return void luu3(c0, { khoa: [...(m.kh || []).filter((k) => Math.abs(k.u - u0) > 0.02), { u: u0, dat: d3, nhin: n3 }].sort((a, b) => a.u - b.u) }); }
    case 'mbBoKhoa': { const c0 = canhMb(); if (!c0?.m3?.kh) return; const ks = c0.m3.kh.filter((_, j) => j !== +g); return void luu3(c0, { khoa: ks.length ? ks : null }); }
    case 'kfTua': { const [id, uu] = String(g).split('|'), j = D.canh.findIndex((x) => String(x.id) === id); if (j < 0) return; const c0 = D.canh[j], u0 = +uu, s0 = batDau(j);
      if (u0 <= 0) E.mbLuc = 'dau'; else if (u0 >= 1) E.mbLuc = 'ket'; E.mbNv = '__may'; E.mbSet = null; tua(s0 + Math.min(c0.tg - 0.05, Math.max(0.001, u0 * c0.tg))); luuSau(); return veMb(); }
    case 'mbSuaKhung': return void suaMayChuan([canhMb()]);
    case 'mbSuaKhungTap': return void suaMayChuan(D.canh.filter((x) => x.m3));
    case 'soatAiSua': { const c0 = E.chon && D.canh.find((x) => x.id === E.chon.id); if (c0) suaAiShot(c0); return; }
    case 'mbAiSua': { const c0 = canhMb(), cb0 = GOC[c0.id]?.mb_canh_bao || []; if (!cb0.length) return; if (!AI.mo) document.getElementById('aiMoNut')?.click();
      return void aiGui(`Sửa các điểm bất thường trên mặt bằng cảnh ${D.canh.indexOf(c0) + 1}: ${cb0.join('; ')}. Đưa về mức hợp lý, giữ ý chuyển động.`); }
    case 'mbLui': return void apLs(-1);
    case 'mbToi': return void apLs(1);
    case 'mbVua': E.mbV = null; E.m3Xem = null; E.m3v = (E.m3v || 0) + 1; return veMb();
    case 'mbThem': return void nvShot(canhMb(), g, true);
    case 'mbBo': if (E.mbNv && mauNv(g)?.ten === E.mbNv) E.mbNv = null; return void boNv(canhMb(), g);
    case 'mbThemSet': return suaSet({ dataset: { ms: 'them' }, value: String(g) });
    case 'mbChonSet': E.mbSet = +g; E.mbNv = null; return veMb();
    case 'mbDungBc': { if (!D.that) return; const k = khoaSet(canhMb()), so = (setVat() || []).length;
      if (so > 1 && E.mbDung !== k) { E.mbDung = k; setTimeout(() => { if (E.mbDung === k) { E.mbDung = null; veMb(); } }, 6000); return veMb(); }   // bộ set đã có đồ: bấm lần hai mới thay
      E.mbDung = null; bao('Máy đang dựng bối cảnh…');
      return void ghiSv('goiYSetS2', D.that.tap, k).then((kq) => { datSetMoi(k, kq.set.vat, 'máy dựng'); E.m3v = (E.m3v || 0) + 1; bao(`Đã dựng bối cảnh ${D.b3?.sets?.[k]?.ten || ''} (${kq.set.vat.length} khối).`, false, 5000); veMb(); anim3d(); },
        (e) => bao(`Máy không dựng được bối cảnh: ${e.message}`, false, 9000)); }
    case 'mbVe': E.mbVe = E.mbVe === g ? null : g; return veMb();
    case 'mbChonMay': E.mbNv = E.mbNv === '__may' ? null : '__may'; E.mbSet = null; return veMb();
    case 'mbChonNv': E.mbNv = g; E.mbSet = null; return veMb();
    case 'mbBen': E.mbBen = !benBat(); luu(); return veMb();
    case 'mbKieu': return moKieuMay();
    case 'mbDang': return moTuThe();
    // cách máy đi từ điểm đang đứng tới điểm kế (Interpolation): đứng ở đoạn cuối = máy đứng im tới hết shot thật (cuối shot = chỗ điểm đó, không nhảy ở khung cuối)
    case 'mbNoi': { const c0 = canhMb(), m = c0?.m3; if (!m) return; const P = diemMay(m), di = doanTai(m, uKim(c0)); if (di < 0) return; const n = g === 'cong' ? null : g;
      const pt = di === 0 ? { noi: n } : { khoa: m.kh.map((k, j) => (j === P[di].j ? { ...k, noi: n || undefined } : k)) };
      if (g === 'dung' && di === P.length - 2) Object.assign(pt, { dat_den: P[di].dat, nhin_den: P[di].nhin || mayTho(m).nhin });
      return void luu3(c0, pt); }
    // người / đồ: cách đi tới điểm kế (Cong / Thẳng / Đứng); đứng ở đoạn cuối = chỗ kết đặt đúng chỗ điểm đó (đứng im tới hết shot thật)
    case 'mbNoiNv': { const c0 = canhMb(), v = c0?.m3?.vt.find((x) => x.ten === E.mbNv); if (!v) return; const u = uKim(c0), P = diemNv(v); if (u > 0.98) return;
      const di = P.reduce((a, q, j) => (j < P.length - 1 && q.u <= u + 0.02 ? j : a), 0), n = g === 'cong' ? null : g, q = { ten: v.ten };
      if (di === 0) q.noi = n; else q.nhip = nhipP(v).map((x, j) => (j === P[di].j ? { ...x, noi: n || undefined } : x));
      if (g === 'dung' && di === P.length - 2) { q.den = P[di].p; q.huong_den = Math.round(((gocU(v, P[di].u) % 360) + 360) % 360); } return void luu3(c0, { vi_tri: [q] }); }
    case 'mbGiuNv': { const c0 = canhMb(), v = c0?.m3?.vt.find((x) => x.ten === E.mbNv); if (!v) return; const u0 = Math.round(uKim(c0) * 1000) / 1000, p = MBC.choTai(nvTho(v), u0).slice(0, 2).map(Math.round);
      if (u0 <= 0.02) return void luu3(c0, { vi_tri: [{ ten: v.ten, den: null, nhip: null, noi: null }] });
      const h = Math.round(((gocU(v, u0) % 360) + 360) % 360); return void luu3(c0, { vi_tri: [{ ten: v.ten, den: p, huong_den: h, nhip: [...(nhipP(v) || []).filter((x) => x.u < u0 - 0.02), { u: u0, p, h, noi: 'dung' }] }] }); }
    case 'mbKhoaNv': case 'mbBoKhoaNv': { const c0 = canhMb(), v = c0?.m3?.vt.find((x) => x.ten === E.mbNv); if (!v) return; const ds = nhipP(v) || [], u0 = Math.round(uKim(c0) * 1000) / 1000;
      const moi = a === 'mbBoKhoaNv' ? ds.filter((_, j) => j !== +g) : [...ds.filter((q) => Math.abs(q.u - u0) > 0.02), { u: u0, p: MBC.choTai({ ...nvTho(v), nhip: ds }, u0).slice(0, 2).map(Math.round), h: Math.round(((gocU(v, u0) % 360) + 360) % 360) }].sort((x, y) => x.u - y.u);
      if (!v.den && moi.length) return void luu3(c0, { vi_tri: [{ ten: v.ten, den: [v.x, v.y], nhip: moi }] });
      return void luu3(c0, { vi_tri: [{ ten: v.ten, nhip: moi.length ? moi : null }] }); }
    case 'mbXoaVe': { const c0 = canhTai(Math.min(E.t, tong() - 0.001)).c; if (!c0.m3?.ve?.length) return; return void luu3(c0, { ve: c0.m3.ve.slice(0, -1) }); }
    case 'mpXong': E.mbNv = null; E.mbVe = null; return veMb();
    case 'mpBay': { const c0 = canhMb(), v = c0?.m3?.vt.find((x) => x.ten === E.mbNv); if (!v) return; return void luu3(c0, { vi_tri: [{ ten: v.ten, bay: v.bay ? null : true }] }); }
    case 'ganThem': case 'ganBo': case 'ganThemDiem': case 'ganBoDiem': { const c0 = canhMb(), v = c0?.m3?.vt.find((x) => x.ten === E.mbNv); if (!v) return;
      const ds = JSON.parse(JSON.stringify(v.dn || [])), [i, j] = String(g ?? '').split('|').map(Number);
      if (a === 'ganThem') { const tu = Math.min(0.9, Math.round(uKim(c0) * 100) / 100), cha = c0.m3.vt.find((x) => x.ten !== v.ten && laNguoiMb(x.ten)) || c0.m3.vt.find((x) => x.ten !== v.ten);
        if (!cha) return bao('Cần thêm một người hoặc đồ nữa trên mặt bằng để gắn vào.');
        if (ds.some((d) => tu >= d.tu && tu < d.den)) return bao('Kim đang nằm trong một đoạn gắn — dời kim ra ngoài đoạn đó rồi bấm lại.');
        const sau = ds.find((d) => d.tu > tu), ng = laNguoiMb(cha.ten); ds.push({ cha: cha.ten, diem: [{ k: ng ? 'tay_p' : 'tren' }], tu, den: sau ? sau.tu : 1, ...(ng ? { bam: true } : {}) }); ds.sort((x, y) => x.tu - y.tu); }
      else if (a === 'ganBo') ds.splice(i, 1);
      else if (a === 'ganThemDiem') { const d = ds[i]; if (!d) return; d.diem.push({ k: laNguoiMb(d.cha) ? (['cang_tay_p', 'bap_tay_p', 'co', 'dau', 'nguc', 'bung'].find((k) => !d.diem.some((x) => x.k === k)) || 'nguc') : 'tam' }); }
      else if (a === 'ganBoDiem') ds[i]?.diem.splice(j, 1);
      return void luuGan(c0, v, ds); }
    case 'mpDi': case 'mpYen': case 'mpDiem': case 'mpBo': case 'mmDi': case 'mmYen': { const c0 = canhTai(Math.min(E.t, tong() - 0.001)).c, m = c0.m3; if (!m) return;
      if (a === 'mmDi') { const L0 = Math.hypot(m.nhin[0] - m.dat[0], m.nhin[1] - m.dat[1]) || 1; E.mbLuc = 'ket'; return void luu3(c0, { dat_den: [Math.round(m.dat[0] + ((m.nhin[0] - m.dat[0]) / L0) * 100), Math.round(m.dat[1] + ((m.nhin[1] - m.dat[1]) / L0) * 100), m.dat[2]] }); }
      if (a === 'mmYen') return void luu3(c0, { dat_den: null, nhin_den: null, chuyen_may: null });
      const v = m.vt.find((x) => x.ten === E.mbNv); if (!v) return;
      if (a === 'mpBo') { const id = D.that ? (mauTen(v.ten) ? `n${mauTen(v.ten).id}` : '') : D.nvs.find((n) => n.ten === v.ten)?.id; E.mbNv = null; return id ? void boNv(c0, id, v.ten) : bao(`${v.ten} không có trong danh sách người / đồ của phim.`); }
      if (a === 'mpYen') return void luu3(c0, { vi_tri: [{ ten: v.ten, den: null, nhip: null, huong_den: null }] });
      if (a === 'mpDi') { const r = (v.h * Math.PI) / 180; E.mbLuc = 'ket'; return void luu3(c0, { vi_tri: [{ ten: v.ten, den: [Math.round(v.x + Math.sin(r) * 150), Math.round(v.y - Math.cos(r) * 150)], huong_den: v.h }] }); }
      const dau = v.nhip.length ? v.nhip[v.nhip.length - 1] : [v.x, v.y], cuoi = v.den || [v.x, v.y], giua = [Math.round((dau[0] + cuoi[0]) / 2 + 30), Math.round((dau[1] + cuoi[1]) / 2)];
      return void luu3(c0, { vi_tri: [{ ten: v.ten, nhip: nhipP({ nhip: [...v.nhip, giua] }) }] }); }
    case 'mbTao': { const c0 = canhTai(Math.min(E.t, tong() - 0.001)).c;
      if (!D.that) { (g === 'all' ? D.canh : [c0]).forEach(taoMbMau); E.m3v = (E.m3v || 0) + 1; return veMb(); }
      const id = GOC[c0.id]?.id; if (g !== 'all' && !id) return bao('Cảnh này chưa lưu, lưu cảnh trước rồi tạo mặt bằng.');
      bao('Đang tạo mặt bằng…');
      return void ghiSv('taoMbS2', D.that.tap, g === 'all' ? null : [id]).then((r) => { bao(`Đã tạo mặt bằng cho ${+r?.so || 0} cảnh — kéo người, máy quay, đồ set để chỉnh; thêm bớt người và đồ set ở chân khung.`, false, 7000); return taiLai(true).then(() => { lam2d(); let n = 0; const cho = () => (D.b3 ? dungBcTrong() : ++n < 40 && setTimeout(cho, 400)); taiB3(); cho(); }); },
        (e) => bao(`Không tạo được mặt bằng: ${e.message}`, false, 9000)); }
    case 'msXoa': { const vat = setVat(); if (!vat || vat[E.mbSet] == null) return; vat.splice(E.mbSet, 1); E.mbSet = null; return void luuSet(); }
    case 'msNhan': { const vat = setVat(), v = vat?.[E.mbSet]; if (!v) return; const o = JSON.parse(JSON.stringify(v)), key = 'phan' in o ? 'goc' : 'tam';
      o.ten = `${v.ten} (bản sao)`; o[key] = [o[key][0] + 60, o[key][1] + 60, ...o[key].slice(2)]; vat.push(o); E.mbSet = vat.length - 1; return void luuSet(); }
    case 'msBo': E.mbSet = null; return veMb();
    case 'giuCho': { const c = canhTai(Math.min(E.t, tong() - 0.001)).c, tr = truocMb(c); if (!tr || !c.m3) return;   // đặt người / đồ chung y chỗ + hướng cảnh trước
      const cam = (x, t) => !!GOC[x.id]?.may_3d?.vi_tri?.find((v) => v.ten === t)?.cam, vt = c.m3.vt.filter((v) => !cam(c, v.ten)).map((v) => tr.m3.vt.find((w) => w.ten === v.ten && !cam(tr, w.ten))).filter(Boolean);
      return vt.length ? luu3(c, { vi_tri: vt.map((w) => { const e = cuoiNv(w); return { ten: w.ten, tam: [e.x, e.y, e.z], huong: e.h }; }) }) : bao('Cảnh trước không có người hay đồ chung với cảnh này để giữ chỗ.'); }
    case 'boSoi': return doi(() => { c.soi.splice(+g, 1); });
    case 'chuThoai': return doi(() => { c.chu = giongThoai(c) ? '' : c.loi.trim(); });
    case 'amDong': E.amL = null; if (!AM_NGHE.a.paused) AM_NGHE.a.pause(); AM_NGHE.url = ''; return veAm();
    case 'amNghe': return ngheAm(g);
    case 'amNv': return toiDt(`m:${g}`);
    case 'lopLoi': if (g === 'mo') { E.themAi = true; E.ttTab = 'thoai'; E.amL = null; veAm(); if (pro()) { const ds = E.bc[D.loai]; if (ds && !ds.includes('tt')) { ds.push('tt'); luu(); } } veD(); return void setTimeout(() => $('#iAiMoi')?.focus(), 60); }
      E.themAi = !E.themAi; veTt(); return void $('#iAiMoi')?.focus();
    case 'themAi': { const ai = (g || $('#iAiMoi')?.value || '').trim().slice(0, 40); if (!c) return; if (!ai) return bao('Gõ tên người nói mới, hoặc bấm chọn một người có sẵn.'); E.themAi = false;
      doi(() => { if (!c.thoai.length && c.loi) c.thoai.push({ ai: 'Lời dẫn', cau: c.loi }); c.thoai.push({ ai, cau: '' }); c.khop = null; });   // cảnh chỉ có lời đọc trơn: lời đó thành dòng Lời dẫn trước, câu mới đứng sau
      return void setTimeout(() => $(`#iTh${c.thoai.length - 1}`)?.focus(), 40); }
    case 'themThoai': return doi(() => { c.thoai.push({ ai: nguoiNoi()[0], cau: '' }); c.khop = null; });
    case 'dat': doi(() => { const k = d.k; c[k] = k === 'cx' ? +g : c[k] === g ? '' : g; }); if (d.k === 'ong' && c.m3 && MM_ONG[c.ong]) luu3(c, { ong_kinh: MM_ONG[c.ong] }); return;
    case 'moDoi': E.moDoi = !E.moDoi; return veTt();
    case 'doiHinh': return doi(() => { c.anh = g; });
    case 'cd': return doi(() => { c.cd = g; });
    case 'chuyen': return doi(() => { c.chuyen = g; });
    case 'viTri': return doi(() => { c.viTri = g; });
    case 'nvCanh': return c.nv.includes(g) ? boNv(c, g) : nvShot(c, g, true);
    case 'nvLech': return d.co === '1' ? nvShot(canhTai(Math.min(E.t, tong() - 0.001)).c, g, true) : boNv(canhTai(Math.min(E.t, tong() - 0.001)).c, g);   // dải lệch ở mặt bằng: shot đang hiện trên mặt bằng
    case 'tg': return doi(() => { c.tg = Math.max(1, Math.min(30, lam2(c.tg + +g))); });
    case 'doiCho': return doi(() => { const i = vt(c.id); D.canh.splice(i, 1); D.canh.splice(i + +g, 0, c); });
    case 'vuaLoi': return doi(() => { c.tg = canDai(c); });
    case 'suaHet': ghi(); D.canh.forEach((x) => { if (dai(x)) x.tg = canDai(x); }); if (E.xuat) E.xuat = canhBao().length ? 'kiem' : 'dang'; veD(); if (E.xuat === 'dang') chayXuat(); return bao('Đã kéo dài các cảnh cho vừa lời đọc.', true);
    case 'nganLoi': { const m = c.loi.match(/^.*?[.?!](\s|$)/); if (!m || m[0].trim() === c.loi.trim()) return bao('Lời này đã là một câu. Bản thật viết lại cho gọn hơn mà vẫn giữ ý.'); return doi(() => { c.loi = m[0].trim(); c.khop = null; }); }
    case 'goiY': { const k = KIEU.find((x) => x.ma === D.kieu), ds = NHOM[k.nhom].mo(D.nvs[0]?.ten || tenAi(NHOM[k.nhom].chon[0])); return doi(() => { c.loi = ds[(ds.indexOf(c.loi) + 1) % ds.length]; c.khop = null; }); }
    case 'kchu': return doi(() => { D.kieuChu = g; });
    case 'giong': return doi(() => { D.giong = g; });
    case 'toc': return doi(() => { D.toc = g; });
    case 'nhac': return doi(() => { D.nhac = g; });
    case 'tile': { if (g === D.tile) return; if (!D.that) return doi(() => { D.tile = g; }); E.tiLe = g; return veD(); }
    case 'tiLeHuy': E.tiLe = ''; return veD();
    case 'tiLeDoi': return doiTiLe(g === '1');
    case 'nghe': return bao('Bản bấm thử chưa có tiếng mẫu. Bản thật phát mẫu 5 giây.');
    case 'moNv': E.moNv = true; return veTv();
    case 'themNv': return doi(() => { D.nvs.push({ id: g, ten: KHO_NV.find(([i]) => i === g)[1], vai: 'Nhân vật', mo: '' }); E.moNv = false; });
    case 'boNv': return doi(() => { D.nvs = D.nvs.filter((n) => n.id !== g); D.canh.forEach((x) => { x.nv = x.nv.filter((n) => n !== g); }); });
    case 'veNv': return bao('Bản thật vẽ lại theo lời tả, rồi cập nhật mọi cảnh có nhân vật hay đồ vật này.');
    case 'tach': { const { c: x, i, s } = canhTai(Math.min(E.t, tong() - 0.001)), o = Math.round((E.t - s) * 10) / 10;
      if (o < 0.5 || x.tg - o < 0.5) return bao('Đặt kim vào giữa một cảnh, cách hai mép ít nhất nửa giây, rồi bấm Tách.');
      ghi(); const w = x.loi.split(/\s+/).filter(Boolean), k = Math.round(w.length * o / x.tg), sau = canhMoi({ ...x, id: idMoi(), nv: [...x.nv], thoai: [], soi: [], nhan: `${x.nhan} (tiếp)`, loi: w.slice(k).join(' '), tg: lam2(x.tg - o), tu: x.tu != null ? lam2(x.tu + o) : undefined, tuV: x.vid ? lam2(x.tuV + o) : undefined, tu3: x.vid3 ? lam2(x.tu3 + o) : undefined, khop: null });
      if (x.thoai.length) sau.loi = ''; else x.loi = w.slice(0, k).join(' '); x.tg = o; x.khop = null; D.canh.splice(i + 1, 0, sau); E.chon = { id: sau.id, loai: 'canh' }; return veD(); }
    case 'pcMoi': if (!c) return; { const i = vt(c.id), cu = c.pd || '', ten = new Set(D.canh.map((x) => x.pd)); let k = 1; while (ten.has(`Phân cảnh ${k}`)) k++; ghi(); for (let j = i; j < D.canh.length && (D.canh[j].pd || '') === cu; j++) D.canh[j].pd = `Phân cảnh ${k}`; bao(`Đã mở Phân cảnh ${k} từ shot ${i + 1}. Đổi tên ở ô Đoạn của Thuộc tính.`); } return veD();
    case 'pcBo': if (!c) return; { const g = nhomPc(), n = g.findIndex((x) => x.ds.includes(c)), moi = n > 0 ? g[n - 1].k : ''; ghi(); g[n].ds.forEach((x) => { x.pd = moi; }); bao(moi ? `Đã gộp các shot vào phân cảnh ${moi}.` : 'Các shot này giờ chưa thuộc phân cảnh nào.'); } return veD();
    case 'nhanDoi': if (!c) return; ghi(); { const b = canhMoi({ ...JSON.parse(JSON.stringify(c)), id: idMoi() }); D.canh.splice(vt(c.id) + 1, 0, b); E.chon = { id: b.id, loai: 'canh' }; } return veD();
    case 'xoa': if (!c) return;
      if (E.chon.loai === 'chu') return doi(() => { c.chu = ''; });
      if (E.chon.loai === 'giong') return doi(() => { c.loi = ''; c.thoai = []; c.khop = null; });
      if (D.canh.length < 2) return bao('Video cần ít nhất một cảnh.');
      ghi(); D.canh.splice(vt(c.id), 1); E.chon = null; E.t = Math.min(E.t, tong()); veD(); return bao(`Đã xoá cảnh “${c.nhan}”.`, true);
    case 'vua': vuaKhung(); return veTl();
    case 'xuat': dungChay(); if (D.that) { E.xuat = 'that'; return vePhu(); } E.xuat = canhBao().length ? 'kiem' : 'dang'; vePhu(); if (E.xuat === 'dang') chayXuat(); return;
    case 'xuatChay': E.xuat = 'dang'; vePhu(); return chayXuat();
    case 'dong': E.xuat = null; return vePhu();
    case 'tai': $('#xTai').innerHTML = '<div class="bao">Bản bấm thử không tải được tệp. Ở bản thật, nút này tải video, ảnh bìa và lời giới thiệu.</div>'; return;
  }
}
function veXongCanh(id, chu) { bao(chu); setTimeout(() => { const x = canh(id); if (!x) return; const k = khoHinh(); x.ve = false; x.anh = k[(k.indexOf(x.anh) + 1) % k.length]; veD(); }, 1500); }
function chayXuat() {
  const chu = ['Đang khớp lời với từng cảnh…', 'Đang vẽ và dựng hình…', 'Đang đọc lời và ghép nhạc…', 'Đang kiểm lại lần cuối…']; let i = 0;
  const t = setInterval(() => { if (E.xuat !== 'dang') return clearInterval(t); i++; const th = $('#xThanh'); if (th) th.style.width = `${i * 25}%`; const x = $('#xChu'); if (x && chu[i]) x.textContent = chu[i];
    if (i >= 4) { clearInterval(t); E.xuat = 'xong'; vePhu(); } }, 700);
}
function man(m) {
  E.man = m; $('#dung').hidden = m !== 'dung'; $('#tao').hidden = m !== 'tao'; document.documentElement.classList.toggle('dung-mo', m === 'dung'); window.scrollTo({ top: 0 });
  if (m === 'tao') { Object.assign(S, { b: 1, y: '', thamKhao: '', kieu: null, ai: null, luot: 0, mo: null, moTu: '', ych: [], ket: null, cau: 0, hinh: null, giong: null, nhac: null, xong: false, dang: false, chuaUng: false, max: 1, thay: {} }); return ve(); }
  $('#dung').classList.toggle('pro', pro()); if (!E.vua) { E.vua = true; veBoCuc(); vuaKhung(); } veD();
}

// ── timeline: bấm chọn · kéo cảnh đổi thứ tự · kéo mép phải đổi độ dài · bấm / kéo thước để tua
let keo = null;
const cuon = $('#tlCuon'), xT = (e) => e.clientX - $('#tlTrong').getBoundingClientRect().left;
cuon.addEventListener('scroll', datAm, { passive: true });
function denDau(id, dx) { const i0 = vt(id), tam = (batDau(i0) + D.canh[i0].tg / 2) * E.pxs + dx; let den = 0, x = 0; D.canh.forEach((c, i) => { if (i !== i0 && tam > (x + c.tg / 2) * E.pxs) den++; x += c.tg; }); return den; }
cuon.addEventListener('pointerdown', (e) => {
  if (e.button || e.target.closest('[data-d]')) return;
  const tay = e.target.closest('[data-tay]'), cl = e.target.closest('[data-clip]'), dn = e.target.closest('[data-doan]');
  if (dn) { const g = nhomPc(), gi = g.findIndex((x) => x.ds[0] === D.canh[+dn.dataset.doan]); keo = { loai: 'pc', g, gi, x0: e.clientX, el: dn, dong: false }; }
  else if (tay) { const c = canh(tay.dataset.tay); ghi(); E.chon = { id: c.id, loai: 'canh' }; keo = { loai: 'cat', c, x0: e.clientX, tg0: c.tg }; }
  else if (cl) keo = { loai: cl.dataset.loai === 'canh' ? 'doi' : 'bam', id: cl.dataset.clip, l: cl.dataset.loai, x0: e.clientX, el: cl, dong: false, them: e.shiftKey ? 'dai' : e.metaKey || e.ctrlKey ? 'le' : '' };
  else { keo = { loai: 'tua' }; dungChay(); tua(xT(e) / E.pxs); }
  try { cuon.setPointerCapture(e.pointerId); } catch {}
});
cuon.addEventListener('pointermove', (e) => {
  if (!keo) return; const dx = e.clientX - keo.x0;
  if (keo.loai === 'tua') tua(xT(e) / E.pxs);
  else if (keo.loai === 'pc' && (keo.dong || Math.abs(dx) > 6)) { keo.dong = true; keo.el.style.transform = `translateX(${dx}px)`; keo.el.classList.add('dang-keo');
    const dai = (x) => x.ds.reduce((a, c) => a + c.tg, 0); let x = 0, tam = 0; keo.g.forEach((x2, j) => { if (j === keo.gi) tam = (x + dai(x2) / 2) * E.pxs + dx; x += dai(x2); });
    x = 0; keo.den = 0; keo.g.forEach((x2, j) => { if (j !== keo.gi && tam > (x + dai(x2) / 2) * E.pxs) keo.den++; x += dai(x2); }); }
  else if (keo.loai === 'cat') { keo.c.tg = Math.max(1, Math.min(30, Math.round((keo.tg0 + dx / E.pxs) * 2) / 2)); veTlClip(); veKhung(); }
  else if (keo.loai === 'doi' && (keo.dong || Math.abs(dx) > 6)) { keo.dong = true; keo.el.style.transform = `translateX(${dx}px)`; keo.el.classList.add('dang-keo');
    keo.den = denDau(keo.id, dx); const i0 = vt(keo.id), j = keo.den < i0 ? keo.den : keo.den + 1, th = $('#tha'); th.hidden = false; th.style.left = `${batDau(j) * E.pxs - 2}px`; }
});
const tha = () => { if (!keo) return; const k = keo; keo = null;
  if (k.loai === 'cat') return veD();
  if (k.loai === 'pc') { if (!k.dong) { const c = k.g[k.gi].ds[0]; chon(c.id, 'canh'); return tua(batDau(vt(c.id))); } if (k.den !== k.gi) { ghi(); const g = k.g.slice(), [m] = g.splice(k.gi, 1); g.splice(k.den, 0, m); D.canh = g.flatMap((x) => x.ds); } return veD(); }
  if (k.loai === 'doi' && k.dong) { const i0 = vt(k.id); if (k.den !== i0) { ghi(); const [c] = D.canh.splice(i0, 1); D.canh.splice(k.den, 0, c); if (pro()) { const tr = D.canh[k.den - 1], sau = D.canh[k.den + 1]; c.pd = (tr || sau).pd || ''; } } E.chon = { id: k.id, loai: 'canh' }; return veD(); }
  if (k.them && k.id !== 'nhac') return chonVung(k.id, k.them);
  if (k.loai === 'doi' || k.loai === 'bam') chon(k.id, k.l); };
cuon.addEventListener('pointerup', tha);
cuon.addEventListener('pointercancel', () => { const k = keo; keo = null; if (k && (k.loai === 'cat' || k.dong)) veD(); });

// ── mặt bằng: kéo người, máy quay, điểm ngắm
// ── mặt bằng 2D: kéo người, mũi xoay hướng, máy quay, điểm ngắm; thả tay là lưu lên studio (luu3)
let keoMb = null;
const mbEl = $('#dMb'), toaDo = (e) => { const s = mbEl.querySelector('.mb-ban'), p = new DOMPoint(e.clientX, e.clientY).matrixTransform(s.getScreenCTM().inverse()); return [Math.round(p.x), Math.round(-p.y)]; };
let veNet = null, danMb = null;
mbEl.addEventListener('wheel', (e) => { if (!e.target.closest('.mb-ban') || !E.mbV) return; e.preventDefault(); const [x, y] = toaDo(e), k = e.deltaY > 0 ? 1.15 : 1 / 1.15, V0 = E.mbV, u = Math.max(0.25, Math.min(60, V0.u * k)), f = u / V0.u;
  E.mbV = { ...V0, u, cx: x - (x - V0.cx) * f, cy: y - (y - V0.cy) * f }; veMb(); luuXem(canhMb(), 'd2', { cx: Math.round(E.mbV.cx), cy: Math.round(E.mbV.cy), u: +E.mbV.u.toFixed(3) }); }, { passive: false });
mbEl.addEventListener('pointerdown', (e) => { const dl = e.target.closest?.('[data-doi-luc]'); if (dl && !E.mbVe) { E.mbLuc = dl.dataset.doiLuc; e.preventDefault(); return veMb(); }   // bấm máy / người mờ của đầu kia: sang lúc đó
  const ban = e.target.closest('.mb-ban'), k = e.target.closest('[data-keo]');
  if (ban && E.mbVe) { dungChay(); veNet = { pts: [toaDo(e)], c: canhTai(Math.min(E.t, tong() - 0.001)).c }; try { mbEl.setPointerCapture(e.pointerId); } catch {} e.preventDefault(); return; }   // đang vẽ: mọi nét kéo là nét vẽ
  if (!k && ban && E.mbV) { danMb = { x: e.clientX, y: e.clientY, cx: E.mbV.cx, cy: E.mbV.cy, da: false }; try { mbEl.setPointerCapture(e.pointerId); } catch {} e.preventDefault(); return; }   // kéo nền = dời khung nhìn, bấm = bỏ chọn
  if (!k || !mbEl.querySelector('.mb-ban')) return; dungChay(); keoMb = { k: k.dataset.keo, c: canhTai(Math.min(E.t, tong() - 0.001)).c, da: false, p0: toaDo(e) };
  if (keoMb.k.startsWith('set:')) { const v = setVat()?.[+keoMb.k.slice(4)]; if (!v) { keoMb = null; return; } keoMb.t0 = [...(('phan' in v ? v.goc : v.tam) || [0, 0, 0])]; } try { mbEl.setPointerCapture(e.pointerId); } catch {} e.preventDefault(); });
mbEl.addEventListener('pointermove', (e) => {
  if (veNet) { const q = toaDo(e), z = veNet.pts[veNet.pts.length - 1]; if (Math.hypot(q[0] - z[0], q[1] - z[1]) < 4 * (E.mbK?.u || 1)) return; veNet.pts.push(q);
    const sv = mbEl.querySelector('.mb-ban'); let pl = sv?.querySelector('.mb-ve-tam'); if (sv && !pl) { sv.insertAdjacentHTML('beforeend', `<polyline class="mb-ve mb-ve-tam" stroke="${E.mbVe === 'duong' ? '#f2a23a' : '#e0457b'}" stroke-width="${3 * (E.mbK?.u || 1)}"/>`); pl = sv.querySelector('.mb-ve-tam'); }
    pl?.setAttribute('points', veNet.pts.map(([a, b]) => `${a},${-b}`).join(' ')); return; }
  if (danMb) { const dx = e.clientX - danMb.x, dy = e.clientY - danMb.y; if (!danMb.da && Math.hypot(dx, dy) < 3) return; danMb.da = true; E.mbV = { ...E.mbV, cx: danMb.cx - dx * E.mbV.u, cy: danMb.cy + dy * E.mbV.u }; return veMb(); }
  if (!keoMb) return; const [x, y] = toaDo(e), m = keoMb.c.m3, k = keoMb.k, LK = E.mbLuc === 'ket'; keoMb.da = true;
  if (k === 'may') { if (LK) m.datDen = [x, y, (m.datDen || m.dat)[2]]; else m.dat = [x, y, m.dat[2]]; } else if (k === 'nhin') { if (LK) m.nhinDen = [x, y, (m.nhinDen || m.nhin)[2]]; else m.nhin = [x, y, m.nhin[2]]; }
  else if (k.startsWith('np:')) { const [, a, b] = k.split(':'); m.vt[+a].nhip[+b] = [x, y]; }
  else if (k.startsWith('kh:')) { const q = m.kh[+k.slice(3)]; if (q) q.dat = [x, y, q.dat[2]]; }
  else if (k.startsWith('set:')) { const v = setVat()?.[+k.slice(4)], t0 = keoMb.t0; if (v) v['phan' in v ? 'goc' : 'tam'] = [t0[0] + x - keoMb.p0[0], t0[1] + y - keoMb.p0[1], ...t0.slice(2)]; }
  else { const v = m.vt[+k.slice(3)], o = LK && v.den ? v.den : [v.x, v.y];
    if (k.startsWith('hu:')) { const h = Math.round(((Math.atan2(x - o[0], -(y - o[1])) * 180) / Math.PI + 360) % 360); if (LK) v.hd = h; else v.h = h; } else if (LK) v.den = [x, y]; else { v.x = x; v.y = y; } }
  veMb(); xemSong(keoMb.c); });
/** nét vẽ xong: vẽ tự do → thêm vào nét vẽ của shot; vẽ đường đi → người đang chọn đi theo nét (chỗ kết = cuối nét, tối đa 5 điểm giữa, hướng kết theo đoạn cuối) */
function xongNet() { const { pts, c } = veNet; veNet = null; if (pts.length < 2 || !c.m3) return veMb(); const r = (q) => [Math.round(q[0]), Math.round(q[1])], buoc = Math.max(1, Math.ceil(pts.length / 200));
  if (E.mbVe === 'tu_do') return luu3(c, { ve: [...(c.m3.ve || []), { d: pts.filter((_, j) => j % buoc === 0 || j === pts.length - 1).map(r) }] });
  const v = c.m3.vt.find((x) => x.ten === E.mbNv); E.mbVe = null; if (!v) return veMb();
  const cuoi = pts[pts.length - 1], tr = pts[Math.max(0, pts.length - 4)], n = Math.min(5, Math.floor(pts.length / 4)), giua = [...Array(n)].map((_, j) => r(pts[Math.round(((j + 1) * (pts.length - 1)) / (n + 1))]));
  const hd = Math.round(((Math.atan2(cuoi[0] - tr[0], -(cuoi[1] - tr[1])) * 180) / Math.PI + 360) % 360);
  return luu3(c, { vi_tri: [{ ten: v.ten, den: r(cuoi), huong_den: hd, nhip: giua.length ? giua.map((p, j) => ({ u: (j + 1) / (giua.length + 1), p })) : null }] }); }
const thaMb = () => { if (veNet) return xongNet(); if (danMb) { const d = danMb.da; danMb = null; if (d) luuXem(canhMb(), 'd2', { cx: Math.round(E.mbV.cx), cy: Math.round(E.mbV.cy), u: +E.mbV.u.toFixed(3) }); if (!d && (E.mbNv || E.mbSet != null)) { E.mbNv = null; E.mbSet = null; veMb(); } return; } if (!keoMb) return; const { k, c, da } = keoMb; keoMb = null; const LK = E.mbLuc === 'ket';
  if (k.startsWith('set:')) { E.mbSet = +k.slice(4); return da ? luuSet() : veMb(); }   // bấm = chọn để sửa ở chân, kéo = dời rồi lưu bộ set
  if (!da) { if (k.startsWith('nv:')) E.mbNv = c.m3.vt[+k.slice(3)]?.ten || null; else if (k === 'may') E.mbNv = '__may'; else return; E.mbSet = null; return veMb(); }   // bấm = chọn để sửa ở chân
  const m = c.m3;
  if (k.startsWith('np:')) { const v = m.vt[+k.split(':')[1]]; return luu3(c, { vi_tri: [{ ten: v.ten, nhip: nhipP(v) }] }); }
  if (k.startsWith('kh:')) return luu3(c, { khoa: m.kh });
  if (LK && k === 'may') return luu3(c, { dat_den: m.datDen });
  if (LK && k === 'nhin') return luu3(c, { nhin_den: m.nhinDen, ...(m.nham ? { nham: null } : {}) });   // kéo điểm ngắm = tự đặt, thôi bám người
  if (LK && /^(nv|hu):/.test(k)) { const v = m.vt[+k.slice(3)]; return luu3(c, { vi_tri: [{ ten: v.ten, ...(k.startsWith('hu:') ? { huong_den: v.hd } : { den: v.den }) }] }); }
  if (k === 'may') return luu3(c, { dat: m.dat.slice(0, 2) }); if (k === 'nhin') return luu3(c, { nhin: m.nhin.slice(0, 2), ...(m.nham ? { nham: null } : {}) });
  const v = m.vt[+k.slice(3)]; luu3(c, { vi_tri: [{ ten: v.ten, tam: [v.x, v.y], huong: v.h }] }); };
mbEl.addEventListener('pointerup', thaMb); mbEl.addEventListener('pointercancel', thaMb);
// chân mặt bằng: ống kính (mm), độ cao máy (cm), độ nghiêng (°) — nghiêng đổi bằng độ cao điểm ngắm
mbEl.addEventListener('change', (e) => {
  // cột chi tiết: số TẠI KIM — đầu / cuối sửa thẳng, đứng trên khoá sửa khoá, chỗ chưa có khoá thì tự đặt khoá (Auto Keying)
  const kc = e.target.closest('input[data-kc]'), kn = e.target.closest('input[data-kn]');
  if ((kc || kn) && e.target.value !== '' && Number.isFinite(+e.target.value)) { const c0 = canhMb(), m = c0?.m3; if (!m) return; const u = uKim(c0), u0 = Math.round(u * 1000) / 1000, n = Math.round(+e.target.value); e.target.blur();
    if (kc) { const t = MBC.mayTai(mayTho(m), u), d3 = t.dat.map(Math.round), n3 = t.nhin.map(Math.round), f = kc.dataset.kc, ix = { x: 0, y: 1, z: 2 }[f[1]]; (f[0] === 'd' ? d3 : n3)[ix] = n;
      if (u < 0.02) return void luu3(c0, { dat: d3, nhin: n3 }); if (u > 0.98) return void luu3(c0, { dat_den: d3, nhin_den: n3 });
      const ki = (m.kh || []).findIndex((k) => Math.abs(k.u - u) < 0.02);
      return void luu3(c0, { khoa: ki >= 0 ? m.kh.map((k, j) => (j === ki ? { ...k, dat: d3, nhin: n3 } : k)) : [...(m.kh || []), { u: u0, dat: d3, nhin: n3 }].sort((x, y) => x.u - y.u) }); }
    const v = m.vt.find((x) => x.ten === E.mbNv); if (!v) return; const f = kn.dataset.kn;
    if (f === 'h') return void luu3(c0, { vi_tri: [{ ten: v.ten, [u > 0.98 ? 'huong_den' : 'huong']: n }] });
    const ds = nhipP(v) || [], p = MBC.choTai({ ...nvTho(v), nhip: ds }, u).slice(0, 3).map(Math.round); p[{ x: 0, y: 1, z: 2 }[f]] = f === 'z' ? Math.max(-500, Math.min(5000, n)) : n;
    if (u < 0.02) return void luu3(c0, { vi_tri: [{ ten: v.ten, tam: p }] }); if (u > 0.98) return void luu3(c0, { vi_tri: [{ ten: v.ten, den: p }] });
    const moi = [...ds.filter((q) => Math.abs(q.u - u0) > 0.02), { u: u0, p }].sort((x, y) => x.u - y.u);
    return void luu3(c0, { vi_tri: [{ ten: v.ten, nhip: moi, ...(v.den ? {} : { den: [v.x, v.y, v.z || 0] }) }] }); }
  const nv = e.target.closest('select[data-mbnv]'); if (nv) { if (nv.value) { const c1 = canhTai(Math.min(E.t, tong() - 0.001)).c; if (nv.dataset.mbnv === 'them') nvShot(c1, nv.value, true); else { const g1 = nv.value; nv.value = ''; boNv(c1, g1); } } return; }
  const ms = e.target.closest('[data-ms]'); if (ms) return suaSet(ms);
  const gq = e.target.closest('[data-gan]'); if (gq) { const c1 = canhMb(), v = c1?.m3?.vt.find((x) => x.ten === E.mbNv); if (!v) return;
    const ds = JSON.parse(JSON.stringify(v.dn || [])), d = ds[+gq.closest('[data-gi]')?.dataset.gi], f = gq.dataset.gan, j = +gq.dataset.gj; if (!d) return;
    if (f === 'cha') { d.cha = gq.value; d.diem = [{ k: laNguoiMb(d.cha) ? 'tay_p' : 'tren' }]; }
    else if (f === 'tu' || f === 'den') { const x = Math.max(0, Math.min(1, (+gq.value || 0) / 100)); d[f] = Math.round(x * 100) / 100; if (d.den <= d.tu) return bao('Đoạn gắn phải kết SAU lúc bắt đầu.'); }
    else if (f === 'bam') d.bam = gq.checked; else if (f === 'tt') { if (gq.value === 'ngoai') delete d.tt; else d.tt = gq.value; }
    else if (f === 'k' && d.diem[j]) d.diem[j].k = gq.value; else if (f === 'mat' && d.diem[j]) d.diem[j].mat = gq.value;
    return void luuGan(c1, v, ds); }
  const mp = e.target.closest('[data-mp]'), mm = e.target.closest('[data-mm]'), c0 = canhTai(Math.min(E.t, tong() - 0.001)).c, bc = e.target.closest('[data-mbbc]');
  if (bc) return void doiBoiCanh(c0, bc.value);
  if (mp && c0.m3) { const v = c0.m3.vt.find((x) => x.ten === E.mbNv); if (!v) return; const f = mp.dataset.mp, val = mp.value, so = (x) => ((Math.round(+x) % 360) + 360) % 360;
    const q = f === 'h' ? { huong: so(val) } : f === 'hd' ? { huong_den: val === '' ? null : so(val) } : f === 'na' ? { nhin_ai: val || null } : f === 'nad' ? { nhin_ai_den: val || null } : { cam: val || null, ...(val ? { doan: null } : {}) };
    return luu3(c0, { vi_tri: [{ ten: v.ten, ...q }] }); }
  if (mm && c0.m3) return luu3(c0, mm.dataset.mm === 'cm' ? cdPatch(c0.m3, mm.value) : mm.dataset.mm === 'nham_tu' ? { nham_tu: +mm.value > 0 ? Math.min(0.95, +mm.value / 100) : null } : { nham: mm.value || null });
  const t = e.target.closest('input[data-mb]'); if (!t) return; const c = canhTai(Math.min(E.t, tong() - 0.001)).c, m = c.m3, n = +t.value; if (!m || t.value === '' || !Number.isFinite(n)) return; t.blur();
  if (t.dataset.mb === 'mm') return luu3(c, { ong_kinh: Math.max(12, Math.min(135, Math.round(n))) });
  if (t.dataset.mb === 'cao') return luu3(c, { dat: [m.dat[0], m.dat[1], Math.max(10, Math.min(600, Math.round(n)))] });
  const ngang = Math.hypot(m.nhin[0] - m.dat[0], m.nhin[1] - m.dat[1]) || 100, g = (Math.max(-80, Math.min(80, n)) * Math.PI) / 180;
  luu3(c, { nhin: [m.nhin[0], m.nhin[1], Math.round(m.dat[2] + Math.tan(g) * ngang)] }); });

document.addEventListener('keydown', (e) => {
  if (E.man !== 'dung') return; const a = document.activeElement, go = a && /INPUT|TEXTAREA|SELECT/.test(a.tagName), m = e.metaKey || e.ctrlKey;
  if (a?.dataset?.wg && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); return lamD('wgDi', { g: a.dataset.wg, k: e.key === 'ArrowLeft' ? -1 : 1 }); }
  if (e.key === 'Escape' && E.amL && !E.menu && !e.target.closest?.('textarea, input')) { E.amL = null; return veAm(); }
  if (e.key === 'Escape' && E.menu) { E.menu = null; veTren(); return veMenu(); }
  if (e.key === 'Escape' && E.xuat) return lamD('dong');
  if (e.key === 'Escape' && (E.chon || E.vung?.length) && !e.target.closest?.('textarea, input, select, [contenteditable]')) { E.chon = null; E.vung = null; luu(); return veD(); }   // Esc = bỏ chọn shot / vùng → Phát cả phim
  if (go || E.xuat) return;
  if (e.key === 'Enter' && a?.dataset.clip) { e.preventDefault(); return chon(a.dataset.clip, a.dataset.loai); }
  if (e.key === ' ' && a?.tagName !== 'BUTTON') { e.preventDefault(); return chay(); }
  if (!m && E.oMb && (e.key === 'n' || e.key === 'N')) { e.preventDefault(); return lamD('mbBen'); }   // như Blender: N bật / tắt cột chi tiết, I đặt khoá tại kim
  if (!m && E.oMb && (e.key === 'i' || e.key === 'I') && E.mbNv) { e.preventDefault(); return lamD(E.mbNv === '__may' ? 'mbKhoa' : 'mbKhoaNv'); }
  if (m && e.key.toLowerCase() === 'z' && E.oMb && D.that) { e.preventDefault(); return void apLs(e.shiftKey ? 1 : -1); }   // đang làm trong khung Mặt bằng: phím tắt thuộc mặt bằng
  if (m && e.key.toLowerCase() === 'z') { e.preventDefault(); return lamD(e.shiftKey ? 'toi' : 'lui'); }
  if (m && e.key.toLowerCase() === 'b') { e.preventDefault(); return lamD('tach'); }
  if ((e.key === 'Delete' || e.key === 'Backspace') && canhChon()) { e.preventDefault(); return lamD('xoa'); }
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); dungChay(); tua(E.t + (e.key === 'ArrowLeft' ? -1 : 1)); }
});
window.addEventListener('pagehide', () => { try { luu(); } catch {} });
document.addEventListener('scroll', (e) => { if (e.target?.id === 'tlCuon') luuSau(); }, true);
document.addEventListener('pointerdown', (e) => { E.oMb = !!e.target.closest?.('#w-mb'); if (E.oMb) E.mbLanCuoi = Date.now(); }, true);
document.addEventListener('toggle', (e) => { if (e.target.id === 'iThem') E.moThem = e.target.open; if (e.target.id === 'tlHang') E.moHang = e.target.open; }, true);
document.addEventListener('focusin', (e) => { if (e.target.dataset?.f) E.dangGo = false; });
window.addEventListener('resize', () => { if (E.menu) { E.menu = null; veTren(); veMenu(); } if (E.man === 'dung') { veBoCuc(); if (GS) GS.cellHeight(caoO()); } });
/** đang bật Giống hệt thoại mà sửa lời → chữ màn đổi theo, ô Chữ (nếu đang mở) hiện chữ mới */
function dongChu(c) { c.chu = c.loi.trim(); const o = $('#iChu'); if (o) o.value = c.chu; }
/** ô gõ của trình dựng: sửa thẳng vào dự án, không vẽ lại bảng đang gõ (giữ con trỏ) */
function goD(t) {
  const f = t.dataset.f, c = canhChon(); if (!E.dangGo) { ghi(); E.dangGo = true; const n = document.querySelector('#dTren [data-d=lui]'); if (n) n.disabled = false; }
  if (D.that) setTimeout(veLuu, 0);
  if (f === 'ten') { D.ten = t.value; const b = document.querySelector('.da-nut b'); if (b) b.textContent = D.ten; }
  else if (f === 'am') { D.am = +t.value; $('#iAmSo').textContent = D.am; }
  else if (f === 'nhoLai') D.nhoLai = t.checked;
  else if (f === 'nvmo') D.nvs.find((n) => n.id === t.dataset.id).mo = t.value;
  else if (f === 'thoai' && c) { const theo = giongThoai(c); c.thoai[+t.dataset.i].cau = t.value; c.loi = c.thoai.map((l) => l.cau).join(' '); c.khop = null; $('#iCb').innerHTML = veCb(c); if (theo) dongChu(c); }
  else if (c) { const theo = f === 'loi' && giongThoai(c); c[f] = t.value; if (f === 'loi') { c.khop = null; $('#iCb').innerHTML = veCb(c); if (theo) dongChu(c); } else if (f === 'chu') { const n = document.querySelector('[data-d=chuThoai]'); if (n) { n.setAttribute('aria-pressed', giongThoai(c)); n.textContent = (giongThoai(c) ? '✓ ' : '') + 'Giống hệt thoại'; } } }
  veTlClip(); veKhung(); if (pro() && co('kb') && (f === 'loi' || f === 'thoai')) veKb();
}
for (const k in DU_AN) { const p = DU_AN[k].tao(); Object.assign(DU_AN[k], { ten: p.ten, loai: p.loai, so: p.canh.length, dai: p.canh.reduce((a, c) => a + c.tg, 0) }); }
// link có &nk=<bước>: bật widget Nhật ký ở bước đó (đặt ở đây vì BUOC_NK khai sau khối đọc URL đầu tệp)
goi('toiS2').then((t) => { E.nguoi = t; if (!laQtThat()) E.nhuMoi = false; const veGon = !laQtThat() && !E.banChon && E.ban !== 'gon'; if (veGon) { E.ban = 'gon'; E.nguon = nguonDau(); } if (nguoiMoi() && !D.that && (D.trongTrang || !E.dangMo)) return void veNhaMoi(); if (E.man === 'dung') { if (veGon) return man('dung'); veTren(); veMenu(); if (co('qt')) veQt(); } }).catch(() => { if (D.trongTrang) { E.dangMo = false; veD(); } });   // ai đang dùng + quyền (để ẩn thứ chỉ quản trị làm được; máy chủ vẫn tự chặn)
try { const bc = new URLSearchParams(location.search).get('bc'); if (BO_CUC[bc]) E.bcUrl = bc; } catch {}   // link có &bc=<tên bố cục đặt sẵn>: áp bố cục đó khi phim mở xong
try { const nk = new URLSearchParams(location.search).get('nk'); if (BUOC_NK.some((x) => x[0] === nk)) { E.nkBuoc = nk; for (const k in E.bc) if (!E.bc[k].includes('nk')) E.bc[k].splice(E.bc[k].includes('tt') ? E.bc[k].indexOf('tt') : E.bc[k].length, 0, 'nk'); } } catch {}
if (E.nhuMoi && DU_AN[E.da]) { D = duAnTrong(); E.da = null; E.tap = null; E.dangMo = true; }
else if (DU_AN[E.da]) { moDuAn(E.da); if (BO_CUC[E.bcUrl] && E.bcUrl !== D.loai) apBoCuc(E.bcUrl, D.loai); E.bcUrl = ''; } else moPhimThat(E.da, E.tap, true);

// GÓP Ý = hòm chuẩn mos2 (packages/gop-y/CHUAN.md): index.html nạp script https://mos2.on.tc/api/gop-y-ngoai/nut, nút 💬 trên thanh trên mang data-gop-y-mo.
// Hòm đọc hàm này lúc mở để card mang đúng chỗ người gửi đang đứng (phim, tập, bản, bố cục, cảnh đang chọn, bước đang chạy / vừa bị từ chối).
window.__nguCanhTrang = () => { const t = D.that, c = E.chon && E.chon.id !== 'nhac' ? D.canh.findIndex((x) => x.id === E.chon.id) + 1 : 0, dang = Object.keys(E.dangBuoc || {});
  return [`Studio 2 · bản ${E.ban === 'pro' ? 'Pro' : 'Gọn'}${nguoiMoi() ? ' · đang xem như người mới' : ''}`, t ? `phim #${t.phim} "${D.ten}" · tập ${t.tap} · ${D.canh.length} cảnh` : `phim mẫu "${D.ten}"`,
    E.luoi?.ten?.[D.loai] ? `bố cục: ${E.luoi.ten[D.loai]}` : '', c ? `đang chọn cảnh ${c}` : '', t && E.qtMo ? `mục quy trình đang mở: ${E.qtMo}` : '', dang.length ? `bước đang chạy: ${dang.join(', ')}` : '',
    E.loiBuoc ? `studio vừa từ chối bước ${E.loiBuoc.k}: ${E.loiBuoc.loi}` : '',
    AI.gopY && Date.now() - AI.gopY.ts < 60000 ? `từ Lệnh AI: ${AI.gopY.cau}` : ''].filter(Boolean).join(' · ').slice(0, 1000); };

document.addEventListener('change', (e) => { if (e.target.dataset?.f === 'nhoLai') goD(e.target);
  const kk = e.target.dataset?.anKhung; if (kk != null) { const a = new Set(E.anKhung || []); if (e.target.checked) a.delete(kk); else a.add(kk); E.anKhung = [...a]; luu(); apKhung(); if (kk === 'nhan') anim3d(); return; }
  const k = e.target.dataset?.anHang; if (k != null) { const a = new Set(E.anHang || []); if (e.target.checked) a.delete(k); else a.add(k); E.anHang = [...a]; luu(); veTl(); } });
man('dung');

// ── LỆNH AI (anh 20/11/2026): ô chat cố định bên phải. Chọn clip trên timeline → chip "Đang sửa: …" + gợi ý theo loại; gõ lệnh → máy chủ lenhAiS2.
// Sửa chữ chạy ngay (nút Hoàn tác); sinh lại tốn credit hiện thẻ xác nhận, bấm Chạy mới gọi đường ghi. Lịch sử chat lưu trên máy chủ theo tập (xv_s2_ai), mọi máy thấy như nhau; bản trong trình duyệt chỉ để hiện ngay.
const AI = { mo: false /* góp ý #1999: không tự mở khi vào trang, chỉ mở khi bấm ✦ Lệnh AI */, dang: false, ls: {}, xem: {}, tai: {}, ban: {}, dau: {}, cho: {}, loiDay: {}, tab: null,
  may: (() => { try { let m = localStorage.getItem('s2-ai-may'); if (!m) { m = Math.random().toString(36).slice(2, 10); localStorage.setItem('s2-ai-may', m); } return m; } catch { return 'x' + Math.random().toString(36).slice(2, 8); } })() };
const aiNhap = (v) => { const k = aiKhoa(); if (!k) return ''; try { if (v === undefined) return localStorage.getItem(`${k}-nhap`) || ''; if (v) localStorage.setItem(`${k}-nhap`, v); else localStorage.removeItem(`${k}-nhap`); } catch { /* bỏ qua */ } return v; };
const aiKhoa = () => (D.that ? `s2-ai-${D.that.tap}` : '');
const aiId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
const aiMoi = (o) => ({ id: aiId(), ts: Date.now(), u: 1, nguon: AI.may, ...o });
const aiDau = (m) => { const { u, ...r } = m; return JSON.stringify(r); };
/** tab của một tin = đối tượng nó nói tới: m<mẫu> · c<cảnh> · nhac · tap (tin cũ chưa có thì suy từ việc đã làm / nhãn đối tượng) */
const aiTDx = (m) => { for (const v of [...(m?.da_lam || []), ...(m?.de_xuat || [])]) { if (v.mauId != null) return `m${v.mauId}`; if (v.canhId != null) return `c${v.canhId}`; if (v.loai === 'sinh_nhac' || v.truong === 'nhac_mo_ta') return 'nhac'; } return ''; };
const aiTDoi = (doi) => { const s = String(doi || ''); if (/^Nhạc/.test(s)) return 'nhac'; const n = s.match(/cảnh (\d+)/); if (n) { const c = canhThat().find((x) => x && Math.round(+x.thu_tu) === +n[1]); if (c) return `c${c.id}`; } return 'tap'; };
function aiChuan(ls) { let doi = false; const t0 = Date.now() - ls.length * 1000;
  ls.forEach((m, i) => { if (!m.id) { m.id = aiId() + i; doi = true; } if (!m.ts) { m.ts = t0 + i; doi = true; } if (!m.u) { m.u = 1; doi = true; } });
  ls.forEach((m, i) => { if (m.t) return; let t = '';
    if (m.ai === 'nguoi') { for (let j = i + 1; j < ls.length && ls[j]?.ai !== 'nguoi'; j++) { t = aiTDx(ls[j]); if (t) break; } t ||= aiTDoi(m.doi); }
    else { t = aiTDx(m); if (!t) for (let j = i - 1; j >= 0; j--) if (ls[j]?.ai === 'nguoi') { t = ls[j].t || aiTDoi(ls[j].doi); break; } }
    m.t = t || 'tap'; doi = true; });
  return doi; }
const aiLs = () => { const k = aiKhoa(); if (!k) return []; if (!AI.ls[k]) { let a; try { a = JSON.parse(localStorage.getItem(k) || '[]'); } catch { a = []; } a = Array.isArray(a) ? a.filter((m) => m && typeof m === 'object') : [];
  const doi = aiChuan(a); AI.ls[k] = a; for (const m of a) AI.dau[m.id] = aiDau(m); if (doi) { try { localStorage.setItem(k, JSON.stringify(a)); } catch { /* bỏ qua */ } } } return AI.ls[k]; };
const aiVeNhe = () => { const a = document.activeElement; if (AI.mo && !(a && a.closest?.('#aiDock') && /TEXTAREA|INPUT/.test(a.tagName))) aiVe(); };
/** lưu: bộ nhớ trình duyệt ngay (hiện tức thì), máy chủ sau 1,5 giây (gom nhiều lần sửa); tin nào đổi nội dung thì u + 1 */
const aiLuu = () => { const k = aiKhoa(); if (!k) return; const ls = aiLs(); aiChuan(ls); let doi = false;
  for (const m of ls) { const d = aiDau(m); if (AI.dau[m.id] === d) continue; if (AI.dau[m.id] !== undefined) m.u = (m.u || 1) + 1; AI.dau[m.id] = d; doi = true; }
  try { localStorage.setItem(k, JSON.stringify(ls)); } catch { /* bỏ qua */ }
  if (doi) { AI.cho[k] = 1; clearTimeout(AI.hDay); AI.hDay = setTimeout(aiDay, 1500); } };
async function aiDay() { for (const k of Object.keys(AI.cho)) { delete AI.cho[k]; const ls = AI.ls[k] || []; const gui = ls.filter((m) => (m.u || 1) > (AI.ban[m.id] || 0)); if (!gui.length) continue; const u0 = gui.map((m) => m.u || 1);
    try { const ra = await ghiSv('luuAiS2', +k.slice(6), gui); gui.forEach((m, n) => { AI.ban[m.id] = Math.max(AI.ban[m.id] || 0, u0[n]); }); const coLoi = AI.loiDay[k]; delete AI.loiDay[k]; if ((aiTron(k, ra) || coLoi) && k === aiKhoa()) aiVeNhe(); }
    catch (er) { AI.loiDay[k] = er.message || 'lỗi mạng'; AI.cho[k] = 1; clearTimeout(AI.hDay); AI.hDay = setTimeout(aiDay, 15000); if (k === aiKhoa()) aiVeNhe(); } } }
/** trộn bản máy chủ vào bản đang có: tin mới thì thêm, tin có u lớn hơn thì thay */
function aiTron(k, ra) { if (!Array.isArray(ra)) return false; const ls = AI.ls[k] || (AI.ls[k] = []); let doi = false;
  for (const r of ra) { if (!r?.id) continue; const u = r.u || 1; AI.ban[r.id] = Math.max(AI.ban[r.id] || 0, u); const c = ls.find((m) => m.id === r.id);
    if (!c) { ls.push(r); AI.dau[r.id] = aiDau(r); doi = true; } else if (u > (c.u || 1)) { for (const x of Object.keys(c)) delete c[x]; Object.assign(c, r); AI.dau[r.id] = aiDau(c); doi = true; } }
  if (doi) { ls.sort((a, b) => (a.ts || 0) - (b.ts || 0)); try { localStorage.setItem(k, JSON.stringify(ls)); } catch { /* bỏ qua */ } } return doi; }
/** mở dock / đổi tập: đọc lịch sử máy chủ; tin chỉ có ở máy này (lịch sử cũ trước khi có máy chủ) tự đẩy lên */
async function aiNap() { const k = aiKhoa(); if (!k || AI.tai[k]) return; AI.tai[k] = 'dang'; const ls = aiLs();
  try { const r = await goi('docAiS2', +k.slice(6)); aiTron(k, r?.ls); AI.tai[k] = 1;
    if (ls.some((m) => (m.u || 1) > (AI.ban[m.id] || 0))) { AI.cho[k] = 1; clearTimeout(AI.hDay); AI.hDay = setTimeout(aiDay, 300); } }
  catch { AI.tai[k] = 'loi'; setTimeout(() => { if (AI.tai[k] === 'loi') { delete AI.tai[k]; if (AI.mo && k === aiKhoa()) aiVeNhe(); } }, 15000); }
  if (AI.mo && k === aiKhoa()) aiVeNhe(); }
window.addEventListener('focus', () => { const k = aiKhoa(); if (AI.mo && k && AI.tai[k] === 1) { delete AI.tai[k]; aiNap(); } });
function aiDoi() { const d = aiDoi0(); d.t = d.loai === 'mau' ? `m${d.mauId}` : d.canhId != null ? `c${d.canhId}` : d.loai === 'nhac' ? 'nhac' : 'tap'; return d; }
function aiDoi0() {
  if (E.aiMau != null && D.that) { const x = (D.that.mau || []).find((m) => m.id === E.aiMau); if (x) return { loai: 'mau', mauId: x.id, nhan: `${S_VAI[x.loai] || 'Mẫu'} ${x.ten}` }; }
  const c = E.chon; if (!c || !D.that) return { loai: 'tap', nhan: `Cả tập ${D.that?.soTap ? '' : ''}`.trim() || 'Cả tập' };
  if (c.id === 'nhac') return { loai: 'nhac', nhan: 'Nhạc nền của tập' };
  const g = GOC[c.id]; if (!g) return { loai: 'tap', nhan: 'Cả tập' }; const so = Math.round(+g.thu_tu);
  if (c.loai === 'giong') return { loai: E.amL === 'td' ? 'td' : 'giong', canhId: g.id, nhan: `${E.amL === 'td' ? 'Tiếng động' : 'Lời đọc'} cảnh ${so}` };
  if (c.loai === 'td') return { loai: 'td', canhId: g.id, nhan: `Tiếng động cảnh ${so}` };
  return { loai: 'canh', canhId: g.id, nhan: `Keyframe cảnh ${so}` };
}
const AI_GOI_Y = { canh: ['Cận mặt hơn, ánh sáng ấm', 'Rút cảnh còn 3 giây', 'Đổi chữ trên màn cho gọn', 'Sinh lại keyframe, nhân vật nhìn thẳng máy'],
  giong: ['Viết lại lời cho tự nhiên hơn', 'Rút lời còn một câu ngắn', 'Đọc lại giọng hào hứng hơn'], td: ['Thêm tiếng mưa nhẹ', 'Bỏ tiếng ồn, chỉ để gió'],
  nhac: ['Nhạc nhẹ, piano buồn', 'Nhạc nhanh, sôi động hơn'], tap: ['Viết lại tóm tắt tập cho hấp dẫn', 'Đặt tên tập ngắn gọn hơn'],
  mau: ['Vẽ lại ảnh mẫu theo mô tả mới', 'Sửa mô tả cho rõ hơn', 'Đổi tên ngắn gọn hơn'] };
// câu hỏi gợi ý thêm cho mọi loại: hỏi cách dùng + hỏi kiến thức (Lệnh AI tự phân loại, không sửa gì)
const AI_GOI_Y_HOI = ['Sinh lại clip một cảnh thế nào?', 'Móc câu 3 giây đầu của tập này đã ổn chưa?'];
const aiXepTab = (t) => t === 'tap' ? -2 : t === 'nhac' ? -1 : t[0] === 'c' ? (vt('s' + t.slice(1)) + 1 || 1e5) : 2e5;
const aiTenTab = (t) => { if (t === 'tap') return 'Cả tập'; if (t === 'nhac') return 'Nhạc nền'; const id = +t.slice(1);
  if (t[0] === 'c') { const g = GOC['s' + id]; return g ? `Cảnh ${Math.round(+g.thu_tu)}` : 'Cảnh đã xoá'; } const x = (D.that?.mau || []).find((m) => m.id === id); return x ? x.ten : 'Mẫu đã xoá'; };
function aiVe() {
  let o = document.getElementById('aiDock');
  if (!o) { o = document.createElement('aside'); o.id = 'aiDock'; o.className = 'ai-dock'; document.body.append(o);
    const n = document.createElement('button'); n.type = 'button'; n.id = 'aiMoNut'; n.className = 'ai-mo-nut'; n.textContent = '✦ Lệnh AI'; n.title = 'Mở ô lệnh AI: sửa đối tượng đang chọn bằng câu lệnh'; document.body.append(n);
    n.onclick = () => { AI.mo = !AI.mo; if (AI.mo && AI.tai[aiKhoa()] === 1) delete AI.tai[aiKhoa()]; try { localStorage.setItem('s2-ai-mo', AI.mo ? '1' : '0'); } catch { /* bỏ qua */ } aiVe(); if (AI.mo) setTimeout(() => document.getElementById('aiO')?.focus(), 30); };
    o.addEventListener('click', aiBam);
    // nút "Gửi thành góp ý / Hỏi đội" mở hòm góp ý chuẩn (bắt click ở pha capture, aiBam không nhận) → ghi câu hỏi trước khi hòm đọc __nguCanhTrang
    const gopY = (e) => { const b = e.target.closest?.('[data-gop-y-mo][data-cau]'); if (b && (e.type === 'pointerdown' || e.key === 'Enter' || e.key === ' ')) AI.gopY = { cau: b.dataset.cau, ts: Date.now() }; };
    o.addEventListener('pointerdown', gopY); o.addEventListener('keydown', gopY); o.addEventListener('input', (e) => { const t = e.target; if (t.id === 'aiO') { aiNhap(t.value); return; } if (!t.classList.contains('ai-y')) return; const v = aiLs()[+t.dataset.i]?.de_xuat?.[+t.dataset.j]; if (!v) return;
      v.yeu_cau = t.value.slice(0, 600); const g = t.closest('.ai-the')?.querySelector('.ai-gia'); if (g) g.textContent = aiGia(v); const x = AI.xem[`${t.dataset.i}:${t.dataset.j}`]; if (x) x.cu = true; aiLuu(); }); o.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && e.target.id === 'aiO') { e.preventDefault(); aiGui(); } }); }
  o.dataset.tap = D.that?.tap || ''; document.body.classList.toggle('ai-mo', AI.mo); o.hidden = !AI.mo; document.getElementById('aiMoNut').hidden = AI.mo; if (!AI.mo) return;
  if (!D.that) { o.innerHTML = `<div class="ai-dau"><strong>Lệnh AI</strong><button type="button" class="bt" data-ai="dong">Đóng</button></div><p class="nho">Mở một phim thật của studio để dùng lệnh AI.</p>`; return; }
  const d = aiDoi(), ls = aiLs(), giu = document.getElementById('aiO')?.value || aiNhap();
  const k0 = aiKhoa(); if (!AI.tai[k0]) aiNap();
  // tin cuối là câu hỏi chưa có trả lời: chỉ báo ngắt khi chính máy này hỏi (máy khác có thể đang nghĩ) hoặc đã quá 3 phút
  const cuoi = ls.filter((m) => !m.an).at(-1);
  if (cuoi?.ai === 'nguoi' && !AI.dang && AI.tai[k0] === 1 && (cuoi.nguon === AI.may || Date.now() - (cuoi.ts || 0) > 180000)) { ls.push(aiMoi({ ai: 'may', loi: true, chu: 'Lượt này bị ngắt (trang tải lại khi máy đang nghĩ).', gui_lai: cuoi.chu, t: cuoi.t })); aiLuu(); }
  const tab = AI.tab === 'tat' ? 'tat' : d.t;
  const tsT = [...new Set([...ls.filter((m) => !m.an).map((m) => m.t || 'tap'), d.t])].sort((a, b) => aiXepTab(a) - aiXepTab(b) || aiTenTab(a).localeCompare(aiTenTab(b)));
  const hien = ls.map((m, i) => [m, i]).filter(([m]) => !m.an && (tab === 'tat' || (m.t || 'tap') === tab));
  o.innerHTML = `<div class="ai-dau"><strong>Lệnh AI</strong><button type="button" class="bt" data-ai="dong">Đóng</button></div>
    <div class="ai-chip">Đang sửa: <b>${esc(d.nhan)}</b>${d.loai !== 'tap' ? ' <button type="button" class="ai-x" data-ai="bo" title="Bỏ chọn, ra lệnh cho cả tập">×</button>' : ''}</div>
    <div class="ai-tabs"><button type="button" class="ai-tab${tab === 'tat' ? ' on' : ''}" data-ai="tab" data-t="tat">Tất cả</button>${tsT.map((t) => `<button type="button" class="ai-tab${tab === t ? ' on' : ''}" data-ai="tab" data-t="${t}">${esc(aiTenTab(t))}</button>`).join('')}</div>
    ${AI.loiDay[k0] ? `<div class="bao">Chưa lưu được lịch sử lên máy chủ (${esc(AI.loiDay[k0])}), đang thử lại sau 15 giây. Tin vẫn giữ trên máy này.</div>` : ''}
    <div class="ai-ls">${AI.tai[k0] === 'dang' && !ls.length ? '<p class="nho">Đang tải lịch sử…</p>' : AI.tai[k0] === 'loi' && !ls.length ? '<div class="bao">Chưa tải được lịch sử từ máy chủ, đang thử lại sau 15 giây.</div>' : hien.length ? hien.map(([m, i]) => aiTin(m, i)).join('') : ls.some((m) => !m.an) ? `<p class="nho">Chưa có lệnh nào cho ${esc(d.nhan)}. Bấm Tất cả để xem mọi lệnh của tập.</p>` : '<p class="nho">Chọn một clip trên timeline (keyframe, lời, tiếng động, nhạc) rồi gõ điều muốn đổi. Sửa chữ chạy ngay và hoàn tác được; sinh lại hình / clip / giọng tốn credits nên con hỏi trước.</p>'}${AI.dang ? '<div class="ai-tin may"><span class="nho">Đang nghĩ…</span></div>' : ''}</div>
    <div class="ai-goi">${[...(AI_GOI_Y[d.loai] || []), ...AI_GOI_Y_HOI].map((g) => `<button type="button" class="ai-g" data-ai="g">${esc(g)}</button>`).join('')}</div>
    <div class="ai-nhap"><textarea id="aiO" rows="2" placeholder="Ví dụ: cận mặt hơn, lời đọc ngắn lại…"${AI.dang ? ' disabled' : ''}>${esc(giu)}</textarea><button type="button" class="bt chinh" data-ai="gui"${AI.dang ? ' disabled' : ''}>Gửi</button></div>`;
  const l = o.querySelector('.ai-ls'); l.scrollTop = l.scrollHeight;
  if (!E.gia && !AI.napGia && ls.some((m) => (m.de_xuat || []).some((v) => !v.xong))) { AI.napGia = true; napQt(true).catch(() => {}).finally(() => { AI.napGia = false; if (E.gia) aiVe(); }); }
}
const aiGon = (v) => `<details class="ai-gon"><summary>${v.xong === 'Đã bỏ.' ? '✕' : '✓'} ${esc(v.nhan)} · ${esc(v.xong)}</summary>${v.yeu_cau ? `<span class="nho">${esc(v.yeu_cau)}</span>` : ''}</details>`;
/** nhiều bước của MỘT lệnh = một thẻ, một nút Chạy: chạy lần lượt, bước sau đợi bước trước xong (vd tạo đạo cụ → vẽ lại keyframe) */
function aiTheChuoi(m, i, cho) { const tong = cho.reduce((a, [v]) => (a == null || aiCent(v) == null ? null : a + aiCent(v)), 0);
  return `<div class="ai-the"${hlAttr(cho.map(([v]) => v))}><b>${cho.map(([v]) => esc(v.nhan)).join(' → ')}</b>${cho.map(([v, j], n) => `<label class="nho">Bước ${n + 1}: ${esc(v.nhan)}<textarea class="ai-y" rows="2" data-i="${i}" data-j="${j}">${esc(v.yeu_cau || '')}</textarea></label>`).join('')}
    <span class="nho ai-gia">${tong == null ? esc(cho.map(([v]) => aiGia(v)).join(' ')) : esc(`Cả chuỗi khoảng ${tienDo(tong)}.`)}</span>
    <button type="button" class="bt chinh" data-ai="chayhet" data-i="${i}">Chạy</button> <button type="button" class="bt" data-ai="bohet" data-i="${i}">Bỏ</button></div>`; }
function aiTin(m, i) {
  if (m.gui_lai) return `<div class="ai-tin may loi">${esc(m.chu)} <button type="button" class="bt" data-ai="guilai" data-i="${i}">Gửi lại</button></div>`;
  if (m.ai === 'nguoi') return `<div class="ai-tin nguoi"><span class="nho">${esc(m.doi || '')}</span>${esc(m.chu)}</div>`;
  const lam = (m.da_lam || []).map((v) => `<li${hlAttr([v])}>${esc(v.nhan)}: <i>${esc(v.hien ?? (typeof v.moi === 'object' ? (v.moi || []).map((t) => t.loi).join(' / ') : String(v.moi)))}</i></li>`).join('');
  const cho = (m.de_xuat || []).map((v, j) => [v, j]).filter(([v]) => !v.xong);
  const dx = cho.length > 1 && !m.chuoi ? aiTheChuoi(m, i, cho) + (m.de_xuat || []).map((v, j) => v.xong ? aiGon(v) : '').join('') : (m.de_xuat || []).map((v, j) => v.xong ? `<details class="ai-gon"><summary>${v.xong === 'Đã bỏ.' ? '✕' : '✓'} ${esc(v.nhan)} · ${esc(v.xong)}</summary>${v.yeu_cau ? `<span class="nho">${esc(v.yeu_cau)}</span>` : ''}</details>` : `<div class="ai-the"${hlAttr([v])}><b>${esc(v.nhan)}</b>${v.xong ? (v.yeu_cau ? `<span class="nho">${esc(v.yeu_cau)}</span>` : '') : `<label class="nho">Ý bổ sung<textarea class="ai-y" rows="2" data-i="${i}" data-j="${j}">${esc(v.yeu_cau || '')}</textarea></label>`}<span class="nho ai-gia">${esc(aiGia(v))}</span>${laQtThat() && v.loai.startsWith('sinh_') ? aiXemHtml(i, j) : ''}
    ${hlNut(v)}${v.xong ? `<span class="nho ok">${esc(v.xong)}</span>` : `<button type="button" class="bt chinh" data-ai="chay" data-i="${i}" data-j="${j}">Chạy</button> <button type="button" class="bt" data-ai="bodx" data-i="${i}" data-j="${j}">Bỏ</button>`}</div>`).join('');
  if (lam && m.hoan) return `<div class="ai-tin may"><details class="ai-gon"><summary>↶ Đã hoàn tác: ${esc(m.chu)}</summary><ul>${lam}</ul></details>${dx}</div>`;
  // câu hỏi ngoài sổ hướng dẫn / báo lỗi → chuyển cho đội qua hòm góp ý (câu hỏi + trả lời của máy đi kèm card)
  const doi = m.ngoai_hd ? ` <button type="button" class="bt" data-gop-y-mo data-cau="${esc(`hỏi "${String(m.hoi || '').slice(0, 300)}" · máy trả lời "${String(m.chu).slice(0, 300)}"`)}">${m.loai_cau === 'bao_loi' ? 'Gửi thành góp ý' : 'Hỏi đội'}</button>` : '';
  const chi = m.chi_cho && CHO_MAN[m.chi_cho] ? ` <button type="button" class="bt" data-ai="chi" data-i="${i}">Chỉ lại chỗ này</button>` : '';
  return `<div class="ai-tin may${m.loi ? ' loi' : ''}"${hlAttr([...(m.da_lam || []), ...(m.de_xuat || [])])}>${esc(m.chu)}${chi}${doi}${lam ? `<ul>${lam}</ul>${m.hoan ? '<span class="nho">Đã hoàn tác.</span>' : `<button type="button" class="bt" data-ai="hoan" data-i="${i}">Hoàn tác</button>`}` : ''}${dx}</div>`;
}
/** XEM LỆNH SẼ GỬI (chỉ quản trị): gập sẵn, mở ra mới đọc máy chủ (xemLenhS2, 0đ) — đường sinh, model, người trong khung, ảnh tham chiếu, ý riêng nối vào đâu, câu lệnh từng bước */
function aiXemHtml(i, j) {
  const x = AI.xem[`${i}:${j}`];
  const nd = !x?.mo ? '' : x.dang ? '<span class="nho">Đang dựng câu lệnh…</span>' : x.loi ? `<div class="bao">${esc(x.loi)}</div>` : !x.kq ? '<span class="nho">Không xem được (cần quyền quản trị).</span>' : (() => { const k = x.kq;
    return `${x.cu ? '<span class="nho">Ý vừa sửa, bấm Dựng lại để xem bản mới.</span>' : ''}${k.chan.length ? `<div class="bao">Sẽ bị chặn: ${esc(k.chan.join(' · '))}</div>` : ''}
    <dl class="ai-dl"><dt>Đường</dt><dd>${esc(k.duong)}${k.model ? ` · <code>${esc(k.model)}</code>` : ''}</dd>
    <dt>Nhân vật</dt><dd>${k.nguoi.length ? k.nguoi.map((v) => `<span title="${esc(v.mo_ta)}"><b>${esc(v.ten)}</b> ${esc(v.mo_ta.slice(0, 60))}</span>`).join('<br>') : '<i>Cảnh không gắn nhân vật nào: người xuất hiện trong hình do model tự vẽ, không theo ảnh mẫu.</i>'}</dd>
    ${k.thanh_phan?.length ? `<dt>Thành phần</dt><dd>${k.thanh_phan.map((v) => `${esc(v.ten)} <small>(${esc(v.loai)})</small>`).join(', ')}</dd>` : ''}
    ${k.tham_chieu.length ? `<dt>Ảnh mẫu</dt><dd class="ai-ref">${k.tham_chieu.map((r) => `<a href="${esc(r.url)}" target="_blank" rel="noreferrer" title="${esc(r.nhan)}"><img src="${esc(r.url)}" alt="${esc(r.nhan)}" loading="lazy"><small>${esc(r.nhan)}</small></a>`).join('')}</dd>` : ''}
    ${k.them ? `<dt>Ý riêng</dt><dd>${esc(k.them)}</dd>` : ''}</dl>
    ${k.buoc.map((b) => `<details class="ai-p"><summary>${esc(b.ten)} · ${b.prompt.length} ký tự</summary><pre>${esc(b.prompt)}</pre></details>`).join('')}`; })();
  return `<details class="ai-xem" data-i="${i}" data-j="${j}"${x?.mo ? ' open' : ''}><summary>Xem lệnh sẽ gửi${x?.mo && !x.dang ? ' <button type="button" class="ai-x" data-ai="xemlai" data-i="' + i + '" data-j="' + j + '" title="Dựng lại theo ý mới">↻</button>' : ''}</summary>${nd}</details>`;
}
async function aiXem(i, j) {
  const v = aiLs()[i]?.de_xuat?.[j]; if (!v) return; const key = `${i}:${j}`, x = AI.xem[key] = { mo: true, dang: true };
  aiVe(); try { x.kq = await goi('xemLenhS2', v.canhId, v.loai, v.yeu_cau || ''); } catch (e) { x.loi = e.message; } x.dang = false; if (AI.xem[key] === x) aiVe();
}
/** giá thẻ đề xuất: giá bước sinh + một lượt dịch nhỏ khi có ý riêng (giọng không dịch); ý đổi → tính lại ngay */
const aiKhoaGia = (v) => { const sid = `s${v.canhId}`; return { ve_mau: 'mauVe', tao_nhan_vat: 'mauVe', sinh_lai_anh: `kf1:${sid}`, sinh_lai_clip: `clip1:${sid}`, sinh_lai_giong: 'giong', sinh_nhac: 'nhac1', sinh_td: 'td' }[v.loai]; };
/** tiền ước của một thẻ, cent; null = chưa biết (không tự chạy). Clip xếp lô H3 tính giá máy thuê 2.550₫ */
const aiCent = (v) => { const k = aiKhoaGia(v); if (k.startsWith('clip1') && xepHang()) return 2550 / 255; if (!E.gia) return null; const g = giaBuoc(k); return g == null ? null : g + ((v.yeu_cau || '').trim() && v.loai !== 'sinh_lai_giong' ? GIA_CHU.nx / 2 : 0); };
/** dưới ngưỡng này (anh 31/10/2026: chi < 5.000₫ không cần xin) thẻ đề xuất tự chạy, chỉ báo lại */
const AI_NGUONG_CENT = 5000 / 255;
const aiGia = (v) => { const k = aiKhoaGia(v);
  if (k.startsWith('clip1') && xepHang()) return giaSl(k); if (!E.gia) return 'Đang tính credits…';
  const g = giaBuoc(k), dich = (v.yeu_cau || '').trim() && v.loai !== 'sinh_lai_giong' ? GIA_CHU.nx / 2 : 0;
  return g == null ? `Bước này tốn ${xemQt() ? 'tiền' : 'credits'} (studio chưa báo được giá cho bước này).` : `Khoảng ${tienDo(g + dich)}${dich ? ' (gồm một lượt dịch ý riêng)' : ''}.${xemQt() ? '' : ' Hiện tài khoản không giới hạn credits.'}`; };
/** câu lệnh nói về MẶT BẰNG (máy, góc máy, chỗ đứng, hướng nhìn, bộ set…) → lệnh mặt bằng; vừa làm trong khung Mặt bằng (3 phút) thì câu chỉ chỗ / hướng cũng tính */
const MB_CHAC = /kiểu máy|establishing|crane|reveal|pick.?up|follow shot|tracking|trucking|\barc\b|push.?in|pull.?out|locked.?off|mở cảnh|giới thiệu cảnh|mặt bằng|máy quay|camera|\bcam\b|góc máy|góc quay|ống kính|điểm ngắm|bộ set|đồ set|\b3d\b|dolly|lia|cẩu|flycam|drone|zoom|chuyển động máy|máy (đi|đẩy|lùi|bay|hạ|nâng|chạy|xoay|quay)|cúi máy|ngửa máy|toàn cảnh|cận cảnh|từ trên cao|từ dưới lên|góc cao|góc thấp|chiếu (dần |thẳng )?vào|qua vai|over.?the.?shoulder|\bots\b|hai người|two.?shot|đối thoại|đi theo|bám theo|đứng cạnh|đứng sau|sau lưng|chính diện|ba phần tư|3\/4|¾|nhìn nghiêng|góc (nghiêng|ngang|chéo|bên)|quay mặt|thấy mặt|vượt trục|đường trục/i;
const MB_CHO = /đặt|dời|di chuyển|đi tới|đi sang|chạy tới|đứng|quay mặt|quay lưng|nhìn|hướng|sang trái|sang phải|lại gần|ra xa|đầu shot|cuối shot|bối cảnh|thêm|bỏ|xoay/i;
/** shot nêu trong câu ("shot 1", "cảnh 3") — Lệnh AI mặt bằng sửa đúng shot đó, không chỉ shot đang ở kim */
const canhTrongCau = (hoi) => { const n = +((hoi.match(/(?:shot|cảnh)\s*#?(\d+)/i) || [])[1] || 0); return n > 0 && D.canh[n - 1] ? D.canh[n - 1] : null; };
const laLenhMb = (hoi) => { const c = canhTrongCau(hoi) || canhMb(); return !!(D.that && c?.m3 && GOC[c.id] && (MB_CHAC.test(hoi) || (Date.now() - (E.mbLanCuoi || 0) < 180000 && MB_CHO.test(hoi)))); };
/** áp danh sách thao tác AI trả về lên mặt bằng — qua đúng đường sửa tay nên ↶ hoàn tác được từng bước */
async function apThaoTacMb(c, ops) { const thu = { kieu_may: -1, chuyen_may: 0, dung_canh: 1.5, quay_ve_may: 2, can_mat: 3, quanh: 3, qua_vai: 3, hai_nguoi: 3, theo_nguoi: 4 };   // chuyển động trước, chỗ đặt cụ thể sau (không bị đè); xoay người trước khi đặt máy trước mặt
  ops = [...(ops || [])].sort((a, b) => (thu[a.loai] ?? 1) - (thu[b.loai] ?? 1));
  const lam = [], so2 = (a) => Array.isArray(a) && a.length >= 2 && a.slice(0, 2).every(Number.isFinite), mau = (x) => /^#[0-9a-f]{6}$/i.test(x || ''); let doiSet = false;
  for (const op of ops || []) { if (!c.m3) break; const ket = op.luc === 'ket', m = c.m3;
    // op.u trong (0, 1): chỗ máy vừa tính thành KHOÁ ở mốc đó (đường máy cong qua); op.giu: máy dừng ở đó tới hết shot
    const coU = op.u > 0.02 && op.u < 0.98, luuMay = async (pt) => { const d = pt.dat || pt.dat_den, n = pt.nhin || pt.nhin_den; if (!coU || !d) return luu3(c, pt);
      const { dat: _a, dat_den: _b, nhin: _c, nhin_den: _d, ...con } = pt, u0 = Math.round(op.u * 1000) / 1000;
      const ks = [...(m.kh || []).filter((k) => Math.abs(k.u - u0) > 0.02 && (!op.giu || k.u < u0)), { u: u0, dat: d, ...(n ? { nhin: n } : {}) }].sort((a, b) => a.u - b.u);
      return luu3(c, { ...con, khoa: ks, ...(op.giu ? { dat_den: op._cuoi?.dat || d, nhin_den: op._cuoi?.nhin || n || mayTho(m).nhin } : {}) }); };   // giữ khung: người đứng yên → máy dừng hẳn; người còn đi → máy giữ đúng khung đó theo người tới chỗ kết (anh 01/12: dừng mà người đi xa = trông như zoom out)
    try {
      if (op.loai === 'kieu_may') { if (!KM) KM = await import('./kieu-may.js?v=__BAN__'); const k = KM.kieuTheoKey(op.kieu), ctx = k && ctxKieu(c, op.ten);
        if (!k || !ctx) { lam.push(`(không áp được kiểu máy ${op.kieu}${ctx ? '' : ': thiếu nhân vật'})`); continue; }
        const p = k.dung(ctx); if (!('nham_tu' in p)) p.nham_tu = null; p.chuyen_may = null; await luu3(c, p); lam.push(`kiểu máy "${k.ten}" (${k.nganh}) theo ${ctx.ten}`); continue; }
      if (op.loai === 'may') { const p = {}, cu = ket ? m.datDen || m.dat : m.dat, z = op.cao > 0 ? Math.round(op.cao) : cu[2];
        if (so2(op.tam)) p[ket ? 'dat_den' : 'dat'] = [Math.round(op.tam[0]), Math.round(op.tam[1]), z]; else if (op.cao > 0) p[ket ? 'dat_den' : 'dat'] = [cu[0], cu[1], z];
        if (so2(op.nhin)) p[ket ? 'nhin_den' : 'nhin'] = [Math.round(op.nhin[0]), Math.round(op.nhin[1]), Math.round(Number.isFinite(op.nhin[2]) ? op.nhin[2] : m.nhin[2])];
        if (op.ong_kinh > 0) p.ong_kinh = Math.round(op.ong_kinh); if (op.nhin_ai) { p.nham = op.nhin_ai === '-' ? null : op.nhin_ai; if (op.nhin_ai !== '-') p.nham_tu = op.u > 0 && op.u < 1 ? op.u : null; }   // điểm ngắm bám người / đồ
        if (Object.keys(p).length) { await luuMay(p); const d0 = p[ket ? 'dat_den' : 'dat'], n0 = p[ket ? 'nhin_den' : 'nhin'];
          lam.push(`máy lúc ${ket ? 'cuối' : 'đầu'}${d0 ? ` đặt ở (${d0[0]}, ${d0[1]}) cao ${d0[2]} cm` : ''}${n0 ? `, ngắm (${n0[0]}, ${n0[1]}, ${n0[2]})` : ''}${p.ong_kinh ? `, ống ${p.ong_kinh} mm` : ''}`); } }
      else if (op.loai === 'nguoi') { const v = m.vt.find((x) => x.ten === op.ten); if (!v) continue; const q = { ten: v.ten };
        if (so2(op.tam)) q[ket ? 'den' : 'tam'] = [Math.round(op.tam[0]), Math.round(op.tam[1])];
        if (op.huong >= 0) q[ket ? 'huong_den' : 'huong'] = Math.round(op.huong);
        if (op.nhin_ai) q[ket ? 'nhin_ai_den' : 'nhin_ai'] = op.nhin_ai === '-' ? null : op.nhin_ai;
        if (Object.keys(q).length > 1) { await luu3(c, { vi_tri: [q] }); lam.push(`${v.ten} lúc ${ket ? 'cuối' : 'đầu'}`); } }
      // HÌNH HỌC MÁY TỰ TÍNH (AI chỉ chọn thao tác): chỗ người + hướng mặt lúc đó → máy trước mặt / người quay về máy
      else if (op.loai === 'can_mat' || op.loai === 'quay_ve_may') { const v = m.vt.find((x) => x.ten === op.ten); if (!v) continue;
        const p = coU ? MBC.choTai(nvTho(v), op.u) : ket && v.den ? v.den : [v.x, v.y], h = coU ? gocU(v, op.u) : ket ? v.hd ?? v.h : v.h, cao = (D.b3?.khoi?.[v.ten]?.co?.[2] || 170) * 0.9;
        if (coU && op.giu && v.den) { const hk = ((v.hd ?? v.h) * Math.PI) / 180; op._cuoi = { dat: [Math.round(v.den[0] + Math.sin(hk) * (op.khoang > 0 ? op.khoang : 110)), Math.round(v.den[1] - Math.cos(hk) * (op.khoang > 0 ? op.khoang : 110)), op.cao > 0 ? Math.round(op.cao) : Math.round(cao)], nhin: [v.den[0], v.den[1], Math.round(cao)] }; }
        if (op.loai === 'quay_ve_may') { const d = ket ? m.datDen || m.dat : m.dat, hn = Math.round(((Math.atan2(d[0] - p[0], -(d[1] - p[1])) * 180) / Math.PI + 360) % 360);
          await luu3(c, { vi_tri: [{ ten: v.ten, [ket ? 'huong_den' : 'huong']: hn }] }); lam.push(`${v.ten} quay về phía máy lúc ${ket ? 'cuối' : 'đầu'} (${hn}°)`); continue; }
        const r = (h * Math.PI) / 180, L = op.khoang > 0 ? op.khoang : 110, z = op.cao > 0 ? Math.round(op.cao) : Math.round(cao);
        const dat = [Math.round(p[0] + Math.sin(r) * L), Math.round(p[1] - Math.cos(r) * L), z], nhin = [Math.round(p[0]), Math.round(p[1]), Math.round(cao)];
        await luuMay(ket ? { dat_den: dat, nhin_den: nhin, ...(op.ong_kinh > 0 ? { ong_kinh: Math.round(op.ong_kinh) } : {}) } : { dat, nhin, ...(op.ong_kinh > 0 ? { ong_kinh: Math.round(op.ong_kinh) } : {}) });
        lam.push(`máy ${coU ? `tới khoá ${Math.round(op.u * 100)}% shot` : `lúc ${ket ? 'cuối' : 'đầu'}`} trước mặt ${v.ten}, cách ${L} cm, cao ${z} cm${coU && op.giu ? (op._cuoi ? `, giữ khung cận đó tới hết shot (${v.ten} còn đi nên máy đi theo, không để lùi xa)` : ', dừng ở đó tới hết shot') : ''}`); }
      else if (['quanh', 'qua_vai', 'hai_nguoi', 'theo_nguoi', 'dung_canh'].includes(op.loai)) { const t = hinhHocMb(m, op, ket); if (!t) { lam.push(`(không làm được ${op.loai}: thiếu ${op.ten}${op.ten2 ? ' / ' + op.ten2 : ''} trên mặt bằng)`); continue; }
        await luuMay(t.patch); lam.push(coU ? `${t.ta} — khoá ở ${Math.round(op.u * 100)}% shot${op.giu ? ', dừng tới hết shot' : ''}` : t.ta); }
      else if (op.loai === 'gan') { const v = m.vt.find((x) => x.ten === op.ten); if (!v || !m.vt.some((x) => x.ten === op.ten2)) { lam.push(`(không gắn được: thiếu ${op.ten} / ${op.ten2} trên mặt bằng)`); continue; }
        const tu = Math.max(0, Math.min(0.99, +op.u || 0)), den = op.u2 > tu && op.u2 <= 1 ? +op.u2 : 1, ng = laNguoiMb(op.ten2);
        const diem = (op.diem || []).map((x) => { const [k, mat] = String(x).split(':'); return { k: k.trim(), ...(mat ? { mat: mat.trim() } : {}) }; }).filter((x) => (ng ? GAN?.DIEM_NGUOI : GAN?.DIEM_DO)?.[x.k]);
        if (!diem.length) diem.push({ k: ng ? 'tay_p' : 'tren' });
        const d = { cha: op.ten2, diem, tu: Math.round(tu * 1000) / 1000, den: Math.round(den * 1000) / 1000, ...(op.bam ? { bam: true } : {}), ...(['trong', 'lo'].includes(op.tt) ? { tt: op.tt } : {}) };
        const ds = [...(v.dn || []).filter((x) => x.den <= d.tu + 1e-6 || x.tu >= d.den - 1e-6), d].sort((x, y) => x.tu - y.tu);
        await luuGan(c, v, ds); lam.push(`gắn ${v.ten} → ${GAN ? GAN.docDoan(d) : op.ten2}`); }
      else if (op.loai === 'chuyen_may') { await luu3(c, cdPatch(c.m3, op.kieu || '')); lam.push(`chuyển động máy: ${(MAY_CD.find((x) => x[0] === op.kieu) || ['', 'đứng yên'])[1]}`); }
      else if (op.loai === 'them' || op.loai === 'bo') { const a = mauTen(op.ten); if (!a) continue; await nvShot(c, `n${a.id}`, op.loai === 'them'); lam.push(`${op.loai === 'them' ? 'thêm' : 'bỏ'} ${a.ten}`); }
      else if (op.loai === 'boi_canh') { const a = op.ten ? mauTen(op.ten) : null; await doiBoiCanh(c, a ? `n${a.id}` : ''); lam.push(`bối cảnh ${a?.ten || 'chung của tập'}`); }
      else if (String(op.loai).startsWith('set_')) { const vat = setCua(c)?.du_lieu?.vat; if (!vat) continue; const i = vat.findIndex((v) => v.ten === op.ten);
        if (op.loai === 'set_them') { vat.push({ ten: op.ten || 'Khối', hinh: 'hop', co: op.co?.length === 3 ? op.co.map((x) => Math.max(1, Math.round(x))) : [100, 100, 100], tam: so2(op.tam) ? [Math.round(op.tam[0]), Math.round(op.tam[1]), Math.round(op.tam[2] || 0)] : [0, 150, 0], mau: mau(op.mau) ? op.mau : '#8a8f9c', ...(op.xoay >= 0 ? { xoay: Math.round(op.xoay) } : {}) }); doiSet = true; lam.push(`thêm ${op.ten}`); }
        else if (i >= 0 && op.loai === 'set_xoa') { vat.splice(i, 1); doiSet = true; lam.push(`xoá ${op.ten}`); }
        else if (i >= 0) { const v = vat[i], key = 'phan' in v ? 'goc' : 'tam'; if (so2(op.tam)) v[key] = [Math.round(op.tam[0]), Math.round(op.tam[1]), ...(op.tam.length > 2 ? [Math.round(op.tam[2])] : v[key].slice(2))];
          if (op.co?.length === 3 && v.co) v.co = op.co.map((x) => Math.max(1, Math.round(x))); if (op.xoay >= 0) v.xoay = Math.round(op.xoay); if (mau(op.mau)) v.mau = op.mau; doiSet = true; lam.push(`sửa ${op.ten}`); } }
    } catch (e) { lam.push(`(lỗi ở ${op.loai} ${op.ten || ''}: ${e.message})`); } }
  if (doiSet) await luuSet(c); return lam; }
/** hướng mặt người ở mốc u trong shot (xoay theo đường ngắn nhất đầu → cuối, cùng luật animatic) */
const gocU = (v, u) => (MBC?.huongTai ? MBC.huongTai(nvTho(v), u) : v.h + (((((v.hd ?? v.h) - v.h) % 360) + 540) % 360 - 180) * u);
/** HÌNH HỌC GÓC MÁY (máy tự tính, AI chỉ chọn thao tác) — toạ độ cm, mặt người quay về (sin h, −cos h), tầm đầu = 0,9 × chiều cao khối */
function hinhHocMb(m, op, ket) {
  const r = Math.round, nv = (t) => m.vt.find((x) => x.ten === t), coU = op.u > 0.02 && op.u < 0.98, cho = (v) => (coU ? MBC.choTai(nvTho(v), op.u).slice(0, 2) : ket && v.den ? v.den : [v.x, v.y]), huong = (v) => (coU ? gocU(v, op.u) : ket ? v.hd ?? v.h : v.h);
  const dau = (t) => (D.b3?.khoi?.[t]?.co?.[2] || 170) * 0.9, kho = (t) => (ket ? 'dat_den' : 'dat'), nho = ket ? 'nhin_den' : 'nhin', dv = (g) => [Math.sin((g * Math.PI) / 180), -Math.cos((g * Math.PI) / 180)];
  const datTai = (p, z) => [r(p[0]), r(p[1]), r(z)];
  if (op.loai === 'quanh') { const v = nv(op.ten); if (!v) return null; if (coU && op.giu && v.den) { const t2 = hinhHocMb(m, { ...op, u: -1 }, true); if (t2) op._cuoi = { dat: t2.patch.dat_den, nhin: t2.patch.nhin_den }; } const p = cho(v), g = huong(v) + (op.goc > -360 ? op.goc : 0), [dx, dy] = dv(g), L = op.khoang > 0 ? op.khoang : 200, z = op.cao > 0 ? op.cao : dau(v.ten);
    return { patch: { [kho()]: datTai([p[0] + dx * L, p[1] + dy * L], z), [nho]: datTai(p, dau(v.ten)) }, ta: `máy quanh ${v.ten} góc ${r(op.goc || 0)}° so với mặt, cách ${r(L)} cm, cao ${r(z)} cm` }; }
  if (op.loai === 'qua_vai') { const a = nv(op.ten), b = nv(op.ten2); if (!a || !b) return null; const pa = cho(a), pb = cho(b), ux = pa[0] - pb[0], uy = pa[1] - pb[1], L0 = Math.hypot(ux, uy) || 1, lui = op.khoang > 0 ? op.khoang : 60;
    const x = pa[0] + (ux / L0) * lui + (-uy / L0) * 35, y = pa[1] + (uy / L0) * lui + (ux / L0) * 35;
    return { patch: { [kho()]: datTai([x, y], op.cao > 0 ? op.cao : dau(a.ten)), [nho]: datTai(pb, dau(b.ten)) }, ta: `máy qua vai ${a.ten} nhìn ${b.ten}` }; }
  if (op.loai === 'hai_nguoi') { const a = nv(op.ten), b = nv(op.ten2); if (!a || !b) return null; const pa = cho(a), pb = cho(b), mx = (pa[0] + pb[0]) / 2, my = (pa[1] + pb[1]) / 2, dx = pb[0] - pa[0], dy = pb[1] - pa[1], L0 = Math.hypot(dx, dy) || 1;
    let nx = -dy / L0, ny = dx / L0; const cu = ket ? m.datDen || m.dat : m.dat; if ((cu[0] - mx) * nx + (cu[1] - my) * ny < 0) { nx = -nx; ny = -ny; }   // giữ phía máy đang đứng (không vượt trục)
    const L = op.khoang > 0 ? op.khoang : Math.max(250, L0 * 1.8), zh = (dau(a.ten) + dau(b.ten)) / 2;
    return { patch: { [kho()]: datTai([mx + nx * L, my + ny * L], op.cao > 0 ? op.cao : zh), [nho]: datTai([mx, my], zh) }, ta: `máy thu cả ${a.ten} và ${b.ten}, cách ${r(L)} cm` }; }
  if (op.loai === 'theo_nguoi') { const v = nv(op.ten); if (!v?.den) return null; const dx = v.den[0] - v.x, dy = v.den[1] - v.y;
    return { patch: { dat_den: [r(m.dat[0] + dx), r(m.dat[1] + dy), m.dat[2]], nhin_den: [r(v.den[0]), r(v.den[1]), r(dau(v.ten))], chuyen_may: 'theo', nham: v.ten }, ta: `máy đi theo ${v.ten} (${r(Math.hypot(dx, dy))} cm)` }; }
  if (op.loai === 'dung_canh') { const v = nv(op.ten); if (!v) return null; const b = nv(op.ten2), s0 = !b && (setVat() || []).find((x) => x.ten === op.ten2); if (!b && !s0) return null;
    const pb = b ? cho(b) : s0.tam, cam = ket ? m.datDen || m.dat : m.dat, vx = pb[0] - cam[0], vy = pb[1] - cam[1], L0 = Math.hypot(vx, vy) || 1, g = ((op.goc > -360 ? op.goc : 90) * Math.PI) / 180;
    const fx = vx / L0, fy = vy / L0, px = -fx * Math.cos(g) - fy * Math.sin(g), py = -fy * Math.cos(g) + fx * Math.sin(g), k = op.khoang > 0 ? op.khoang : 70;   // 0 = phía trước (về phía máy), 90 = bên phải nhìn từ máy
    const p = [r(pb[0] + px * k), r(pb[1] + py * k)];
    return { patch: { vi_tri: [{ ten: v.ten, [ket ? 'den' : 'tam']: p }] }, ta: `${v.ten} đứng cạnh ${op.ten2} (${r(k)} cm)` }; }
  return null; }
async function aiMb(hoi, d, ls, lich) { const c = canhTrongCau(hoi) || canhMb(), o = document.getElementById('aiO'), so = D.canh.indexOf(c) + 1;
  if (!c.m3) return bao(`Cảnh ${so} chưa có mặt bằng.`);
  ls.push(aiMoi({ ai: 'nguoi', chu: hoi, doi: `Mặt bằng cảnh ${so}`, t: d.t })); AI.tab = null; if (o) o.value = ''; aiNhap(''); AI.dang = true; aiLuu(); aiVe();
  try { const k = await ghiSv('lenhMbS2', GOC[c.id].id, hoi, E.mbLuc === 'ket' ? 'ket' : 'dau', lich), lam = await apThaoTacMb(c, k.thao_tac || []);
    ls.push(aiMoi({ ai: 'may', t: d.t, chu: `${k.tra_loi || 'Xong.'}${lam.length ? ` Đã làm trên mặt bằng cảnh ${so}: ${lam.join('; ')}. Bấm ↶ ở Mặt bằng để hoàn tác từng bước.` : ''}` }));
    if (lam.length && !co('mb')) bao('Đã sửa mặt bằng — mở widget Mặt bằng để xem.', false, 5000);
    if (lam.length) phatDoan(c); }
  catch (e) { ls.push(aiMoi({ ai: 'may', loi: true, t: d.t, chu: `Không chạy được lệnh mặt bằng: ${e.message}` })); }
  AI.dang = false; aiLuu(); aiVe(); }
async function aiGui(cau) {
  const o = document.getElementById('aiO'), hoi = String(cau ?? o?.value ?? '').trim(); if (!hoi || AI.dang || !D.that) return;
  const d = aiDoi(), ls = aiLs(), lich = ls.filter((m) => !m.an && (m.t || 'tap') === d.t && m.chu).slice(-6).map((m) => ({ ai: m.ai, chu: m.chu }));
  if (laLenhMb(hoi)) return aiMb(hoi, d, ls, lich);   // anh 01/12/2026: Lệnh AI điều khiển mặt bằng 3D
  ls.push(aiMoi({ ai: 'nguoi', chu: hoi, doi: d.nhan, t: d.t })); AI.tab = null; if (o) o.value = ''; aiNhap(''); AI.dang = true; aiLuu(); aiVe();
  try { const k = await ghiSv('lenhAiS2', D.that.phim, D.that.tap, { loai: d.loai, canhId: d.canhId ?? null, mauId: d.mauId ?? null }, hoi, lich);
    const m = aiMoi({ ai: 'may', t: d.t, chu: k.tra_loi || 'Xong.', da_lam: k.da_lam || [], de_xuat: k.de_xuat || [], loai_cau: k.loai_cau || 'lenh', ngoai_hd: !!k.ngoai_hd, hoi, chi_cho: k.chi_cho || null, chi_canh: k.chi_canh || null }); ls.push(m);
    if (m.chi_cho && CHO_MAN[m.chi_cho]) { const r = chiCho(m.chi_cho, m.chi_canh); if (r.thay) m.chu = r.t; else if (r.t) m.chu += ` ${r.t}`; } if ((k.da_lam || []).length) { await taiLai(true); const cid = (k.da_lam || []).map((v) => v.canhId).find((x) => x != null), c2 = cid != null ? D.canh.find((x) => GOC[x.id]?.id === +cid) : null; if (c2) phatDoan(c2); }
    // câu hỏi kiến thức chỉ GỢI Ý thẻ sinh lại, không tự chạy kể cả dưới ngưỡng: người dùng hỏi chứ chưa ra lệnh
    if (m.de_xuat.length && m.loai_cau === 'lenh') { if (!E.gia) await napQt(true).catch(() => {}); const tong = m.de_xuat.reduce((a, v) => (a == null || aiCent(v) == null ? null : a + aiCent(v)), 0);
      if (tong != null && tong <= AI_NGUONG_CENT) { m.chu += ` Chi phí khoảng ${tienDo(tong)}, dưới ngưỡng nên tự chạy luôn.`; m.chuoi = true; aiChuoi(m); } }
  } catch (e) { ls.push(aiMoi({ ai: 'may', loi: true, t: d.t, chu: `Không chạy được: ${e.message}` })); }
  AI.dang = false; aiLuu(); aiVe();
}
async function aiBam(e) {
  const b = e.target.closest('[data-ai]'); if (!b) return; const k = b.dataset.ai, ls = aiLs();
  if (k === 'dong') { AI.mo = false; try { localStorage.setItem('s2-ai-mo', '0'); } catch { /* bỏ qua */ } aiVe(); return; }
  if (k === 'bo') { if (E.aiMau != null) E.aiMau = null; else E.chon = null; veD(); aiVe(); return; }
  if (k === 'tab') { const t = b.dataset.t; if (t === 'tat') { AI.tab = 'tat'; aiVe(); return; } AI.tab = null;
    if (t === 'tap') { E.aiMau = null; E.chon = null; veD(); aiVe(); return; } if (t === 'nhac') { E.aiMau = null; chon('nhac', 'nhac'); return; }
    const id = +t.slice(1); if (t[0] === 'c') { if (vt(`s${id}`) < 0) { bao('Cảnh này không còn trong tập.'); aiVe(); return; } chon(`s${id}`, 'canh'); return; }
    if (!(D.that?.mau || []).some((x) => x.id === id)) { bao('Mẫu này không còn trong phim.'); aiVe(); return; } E.aiMau = E.muMo = id; E.muSua = null; veMu(); veNgan(); aiVe(); return; }
  if (k === 'chi') { const m = ls[+b.dataset.i]; if (m?.chi_cho) { const r = chiCho(m.chi_cho, m.chi_canh); if (r.t) bao(r.t); } return; }
  if (k === 'g') { aiGui(b.textContent); return; }
  if (k === 'gui') { aiGui(); return; }
  if (k === 'chayhet' || k === 'bohet') { const m = ls[+b.dataset.i]; if (!m) return; if (k === 'bohet') m.de_xuat.forEach((v) => { if (!v.xong) v.xong = 'Đã bỏ.'; }); else { m.chuoi = true; aiChuoi(m); } aiLuu(); aiVe(); return; }
  if (k === 'xemlai') { e.preventDefault(); aiXem(+b.dataset.i, +b.dataset.j); return; }
  if (k === 'guilai') { const i = +b.dataset.i, m = ls[i]; if (!m) return; const h = m.gui_lai; m.an = true; for (let j = i - 1; j >= 0; j--) if (!ls[j].an && ls[j].ai === 'nguoi') { ls[j].an = true; break; } aiLuu(); aiGui(h); return; }
  const m = ls[+b.dataset.i]; if (!m) return;
  if (k === 'hoan') { b.disabled = true;
    try { const mu = {}; for (const v of [...m.da_lam].reverse()) { if (v.loai === 'sua_mau') (mu[v.mauId] ||= { id: v.mauId })[v.truong] = v.cu;
        else if (v.loai === 'sua_tap') await ghiSv('suaTap', v.tapId, { [v.truong]: v.cu }); else await ghiSv('suaCanh', v.canhId, { [v.truong]: v.cu }); }
      for (const mo of Object.values(mu)) await ghiSv('luuMauS2', D.that.phim, mo);
      m.hoan = true; await taiLai(true); } catch (er) { ls.push(aiMoi({ ai: 'may', loi: true, t: m.t, chu: `Hoàn tác không được: ${er.message}` })); }
    aiLuu(); aiVe(); return; }
  const v = m.de_xuat?.[+b.dataset.j]; if (!v) return;
  if (k === 'bodx') { v.xong = 'Đã bỏ.'; aiLuu(); aiVe(); return; }
  if (k === 'chay') { b.disabled = true; b.textContent = 'Đang gửi…'; await aiChay(m, v); aiLuu(); aiVe(); }
}
/** chạy bước kế của chuỗi khi bước trước đã xong; bước lỗi thì dừng cả chuỗi */
function aiChuoi(m) { const ds = m.de_xuat || []; if (ds.some((v) => v.cho) || ds.some((v) => v.loi)) return; const v = ds.find((x) => !x.xong); if (!v) return; aiChay(m, v).then(() => { aiLuu(); aiVe(); }); }
async function aiChay(m, v) { const ls = aiLs();
    try { if (v.loai === 've_mau') await ghiSv('veLaiAnhMauS2', D.that.phim, v.nhanVatId, v.yeu_cau || '');
      else if (v.loai === 'tao_nhan_vat') await ghiSv('taoNhanVatS2', v.canhId, v.ten || '', v.yeu_cau || '', v.loai_tp || 'nhan_vat');
      else if (v.loai === 'sinh_lai_anh') { const g = GOC[`s${v.canhId}`]; (E.thayUv ||= {})[v.canhId] = Array.isArray(g?.keyframe_uv) ? g.keyframe_uv.length : 0; await ghiSv('sinhLaiCanhS2', v.canhId, 'anh', v.yeu_cau || ''); }   // ảnh mới về → tự dùng ngay (apUvMoi), không để nằm thành ứng viên
      else if (v.loai === 'sinh_lai_clip') await ghiSv('sinhLaiCanhS2', v.canhId, 'clip', v.yeu_cau || '');
      else if (v.loai === 'sinh_lai_giong') await ghiSv('sinhLaiCanhS2', v.canhId, 'giong', v.yeu_cau || '');
      else if (v.loai === 'sinh_td') await ghiSv('sinhAmS2', v.tapId, 'td', v.canhId ?? null, v.yeu_cau || '');
      else if (v.loai === 'sinh_nhac') await ghiSv('sinhAmS2', v.tapId, 'nhac', null, v.yeu_cau || '');
      v.xong = 'Đang chạy bên studio…'; v.cho = Date.now(); taiLai(true).catch(() => {}).finally(theoDoi);
    } catch (er) { v.xong = ''; v.loi = true; ls.push(aiMoi({ ai: 'may', loi: true, t: m.t, chu: `${v.nhan} bị từ chối: ${er.message}` })); }
}
/** thẻ đề xuất đã gửi: đọc cờ đang-chạy của cảnh sau mỗi vòng theo dõi; hết cờ (hoặc vòng theo dõi đã dừng vì hết việc) → Xong */
function aiCapNhat() { let doi = false; const CO = { sinh_lai_anh: 'dang_sinh_anh', tao_nhan_vat: 'dang_sinh_anh', sinh_lai_clip: 'video_dang', sinh_lai_giong: 'dang_sinh_giong', sinh_td: 'dang_sinh_sfx' };
  for (const m of aiLs()) for (const v of m.de_xuat || []) { if (v.xong === 'Đã gửi cho studio, theo dõi ở Hàng đợi.') v.cho = 1; if (!v.cho) continue; const c = v.canhId != null && canhThat().find((x) => x.id === v.canhId), k = CO[v.loai];
    const dang = c && k ? !!c[k] : !!hTheo; if (dang) { v.thay = true; continue; } if (!v.thay && hTheo && Date.now() - v.cho < 60000) continue;
    v.xong = 'Xong, đã cập nhật lên phim.'; delete v.cho; doi = true; if (m.chuoi) aiChuoi(m); }
  if (doi) aiLuu(); return doi; }
/** veD gọi mỗi lần vẽ: dock đang mở mà vẽ cho tập khác (F5: dock vẽ trước khi phim thật nạp xong) → vẽ lại */
window.aiDockLai = () => { const o = document.getElementById('aiDock'); if (AI.mo && (!o || o.dataset.tap !== String(D.that?.tap || ''))) aiVe(); };
window.aiChon = () => { const a = document.activeElement; aiCapNhat(); if (AI.mo && !(a && a.closest?.('#aiDock') && /TEXTAREA|INPUT/.test(a.tagName))) aiVe(); };
document.addEventListener('toggle', (e) => { const t = e.target; if (!t.classList?.contains('ai-xem')) return; const key = `${t.dataset.i}:${t.dataset.j}`;
  if (t.open && !AI.xem[key]?.mo) aiXem(+t.dataset.i, +t.dataset.j); else if (!t.open && AI.xem[key]) AI.xem[key].mo = false; }, true);
setTimeout(aiVe, 0);

// ── SÁNG ĐỐI TƯỢNG + TÌM CHUNG + NGĂN KÉO CHI TIẾT (anh 21/11/2026)
// Khoá đối tượng = "c:<mã cảnh DB>" hoặc "m:<mã mẫu DB>". Một bộ sáng dùng chung cho tin Lệnh AI, kết quả tìm, và mọi chỗ sau này.
const mauTheoTen = (ten) => { const k = khongDau(ten); return k ? (D.that?.mau || []).find((x) => { const t = khongDau(x.ten); return t === k || t.includes(k) || k.includes(t); }) : null; };
function hlKhoa(ds) { const k = new Set();
  for (const v of ds) { if (!v) continue; if (v.canhId != null) k.add(`c:${v.canhId}`); if (v.nhanVatId != null) k.add(`m:${v.nhanVatId}`);
    if (v.loai === 'tao_nhan_vat' && v.ten) { const x = mauTheoTen(v.ten); if (x) k.add(`m:${x.id}`); } if (v.mauId != null) k.add(`m:${v.mauId}`); }
  return [...k]; }
const hlAttr = (ds) => { const k = hlKhoa(ds); return k.length ? ` data-hl="${k.join(',')}"` : ''; };
/** nút nhỏ trên thẻ đề xuất: tới đúng cảnh / mở chi tiết mẫu */
const hlNut = (v) => hlKhoa([v]).map((k) => { const [l, id] = k.split(':'); if (l === 'c') { const i = vt(`s${id}`); return i >= 0 ? `<button type="button" class="bt" data-ai="toi" data-k="${k}">Tới cảnh ${i + 1}</button> ` : ''; }
  const x = (D.that?.mau || []).find((m) => m.id === +id); return x ? `<button type="button" class="bt" data-ai="toi" data-k="${k}">Xem ${esc(x.ten)}</button> ` : ''; }).join('');
const khongDau = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'd').toLowerCase().trim();
function hlEls(k) { const [l, id] = k.split(':');
  return l === 'c' ? [...document.querySelectorAll(`#dTl .clip[data-clip="s${id}"], #dPc [data-clip="s${id}"], #dPc [data-g="s${id}"]`)]
    : [...document.querySelectorAll(`.mu-o[data-g="${id}"], .nv-bt[data-g="n${id}"], #s2Ngan[data-mau="${id}"]`)]; }
/** sáng các đối tượng; cuon = cuộn phần tử đầu tiên vào tầm nhìn */
function sang(khoa, cuon) { document.querySelectorAll('.s2-sang').forEach((e) => e.classList.remove('s2-sang')); const els = (khoa || []).flatMap(hlEls); els.forEach((e) => e.classList.add('s2-sang'));
  if (cuon) for (const k of khoa || []) { const e = hlEls(k)[0]; if (e) e.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); }
  return els.length; }
/** tới đối tượng: cảnh → chọn + cuộn timeline; mẫu → mở ngăn kéo chi tiết */
function toiDt(k) { const [l, id] = k.split(':');
  if (l === 'c') { if (vt(`s${id}`) < 0) return bao('Cảnh này không còn trong tập.'); chon(`s${id}`, 'canh'); }
  else { E.muMo = +id; E.muSua = null; E.aiMau = +id; veMu(); veNgan(); window.aiChon?.(); }
  requestAnimationFrame(() => { sang([k], true); setTimeout(() => sang([]), 2200); }); }
{ let dang = null; document.addEventListener('mouseover', (e) => { const el = e.target.closest?.('#aiDock [data-hl], #s2TimKq [data-hl]'); if (el === dang) return; dang = el; sang(el ? el.dataset.hl.split(',') : [], !!el?.closest('#s2TimKq')); }); }
document.addEventListener('click', (e) => { const b = e.target.closest?.('#aiDock [data-ai=toi]'); if (b) { e.stopPropagation(); toiDt(b.dataset.k); } }, true);
// ── CHỈ CHỖ TRÊN MÀN (anh 24/11/2026: hỏi "nút X ở đâu" thì máy mở đúng bản / widget / tab / mục / cảnh, cuộn tới và tô sáng chỗ đó).
//   Khoá khớp CHO_MAN_S2 ở apps/xuong-video/src/lib/huong-dan-s2.ts (máy chủ đưa danh sách khoá cho Lệnh AI). Mỗi chỗ: w = widget phải hiện, pro = chỉ bản Pro có,
//   tt = tab Thuộc tính, qt = mục Quy trình mở ra, canh = cần chọn một cảnh ('clip' | 'anh' | 'giong' = ưu tiên cảnh đã có thứ đó), sel = phần tử tô sáng, vang = câu báo khi phần tử chưa hiện.
const CHO_MAN = {
  sinh_lai_clip: { w: 'tt', pro: true, tt: 'hinh', canh: 'clip', sel: '#dTt [data-g^="clip1:"]', ten: 'nút ↻ sinh lại clip (Thuộc tính › Hình)' },
  sinh_lai_anh: { w: 'tt', pro: true, tt: 'hinh', canh: 'anh', sel: '#dTt [data-g^="kf1:"]', ten: 'nút ↻ sinh lại keyframe (Thuộc tính › Hình)' },
  sinh_lai_giong: { w: 'tt', pro: true, tt: 'hinh', canh: 'giong', sel: '#dTt [data-g^="giong1:"]', ten: 'nút ↻ sinh lại lời đọc (Thuộc tính › Hình)' },
  luu_ve: { sel: '#dLuu [data-d=luuVe]', ten: 'nút Lưu về studio', du: '#dTren', vang: 'Nút "Lưu N chỗ sửa về studio" chỉ hiện trên thanh trên khi có chỗ sửa chưa lưu; hiện chưa có chỗ nào.' },
  gop_y: { sel: '#dTren [data-gop-y-mo]', ten: 'nút 💬 Góp ý' },
  menu_tong: { sel: '#dTren [data-d=menu][data-g=tong]', ten: 'menu tổng ☰' },
  menu_phim: { sel: '#dTren [data-d=menu][data-g=da]', ten: 'menu tên phim' },
  tao_video: { sel: '#dTren [data-d=taoThat]', ten: 'nút ＋ tạo video', du: '#dTren [data-d=menu][data-g=tong]', vang: 'Bản này không có nút ＋ trên thanh trên: mở menu tổng ☰ › Video › tạo video.' },
  ban_gon_pro: { sel: '#dTren [data-d=ban]', ten: 'nút Gọn / Pro' },
  bo_cuc: { pro: true, sel: '#dTren [data-d=menu][data-g=bc]', ten: 'menu Bố cục' },
  them_canh: { sel: '[data-d=themCanh]', ten: 'nút ＋ cảnh trên timeline' },
  timeline: { sel: '#dTl:not([hidden]), #w-tl:not([hidden])', ten: 'timeline' },
  thuoc_tinh: { w: 'tt', sel: '#w-tt', ten: 'widget Thuộc tính' },
  quy_trinh: { w: 'qt', sel: '#w-qt', ten: 'widget Quy trình' },
  hang_doi: { w: 'hd', pro: true, sel: '#w-hd', ten: 'widget Hàng đợi' },
  cam_nang: { w: 'cn', pro: true, sel: '#w-cn', ten: 'widget Cẩm nang' },
  nhat_ky: { w: 'nk', pro: true, sel: '#w-nk', ten: 'widget Nhật ký' },
  lenh_ai: { sel: '#aiDock', ten: 'khung Lệnh AI' },
  ve_anh: { w: 'qt', qt: 'keyframe', sel: '#dQt [data-d=buoc][data-g=kf]', ten: 'bước vẽ ảnh (Quy trình › Keyframe)' },
  doc_loi: { w: 'qt', qt: 'giong', sel: '#dQt [data-d=buoc][data-g=giong]', ten: 'bước đọc lời (Quy trình › Giọng)' },
  chot_nhip: { w: 'qt', qt: 'clip', sel: '#dQt [data-d=buoc][data-g=animatic]', ten: 'bước Chốt nhịp (Quy trình › Dựng clip)' },
  dung_clip: { w: 'qt', qt: 'clip', sel: '#dQt [data-d=buoc][data-g=clip]', ten: 'bước dựng clip (Quy trình › Dựng clip)' },
  nguoi_xem: { w: 'qt', qt: 'nguoi_xem', sel: '#dQt [data-d=qtMo][data-g=nguoi_xem]', ten: 'mục Người xem hiểu phim (Quy trình)' },
  xuat: { w: 'qt', sel: '#dQt [data-d=buoc][data-g=xuat]', ten: 'bước xuất video (Quy trình)' },
};
/** cảnh để chỉ: số cảnh người dùng nói → cảnh đang chọn → cảnh đầu đã có thứ cần (clip / ảnh / lời) → cảnh 1 */
function chiCanh(loai, so) {
  if (so && D.canh[so - 1]) return D.canh[so - 1].id; if (canhChon()) return canhChon().id;
  const g = (c) => GOC[c.id] || {}, hop = { clip: (c) => g(c).video_url || g(c).video_cuoi_url, anh: (c) => g(c).keyframe_url, giong: (c) => coGiong(c) }[loai];
  return (hop && D.canh.find(hop))?.id || D.canh[0]?.id; }
/** mở tới chỗ k rồi tô sáng; trả { t: câu báo thêm, thay: true khi phần tử chưa hiện — câu "Đã mở tới…" của máy chủ sai, thay hẳn bằng t } */
let hChi = 0;
function chiCho(k, so) {
  const x = CHO_MAN[k]; if (!x || !D.that) return { t: '', thay: false }; const them = []; let thay = false;
  if (x.pro && !pro()) { lamD('ban', { g: 'pro' }); them.push('Đã chuyển sang bản Pro (chỗ này chỉ bản Pro có).'); }
  if (x.w && !co(x.w)) { const ds = E.bc[D.loai]; if (!ds.includes(x.w)) ds.splice(ds.includes('tt') && x.w !== 'tt' ? ds.indexOf('tt') : ds.length, 0, x.w); delete E.luoi.ten[D.loai]; }
  if (x.w) { const gr = (E.luoi.nhom?.[D.loai] || []).find((g) => g.ds.includes(x.w)); if (gr) gr.mo = x.w; }
  if (x.qt) E.qtMo = x.qt;
  // đổi cảnh làm khung Lệnh AI lọc theo cảnh mới → bật "Tất cả" để cuộc hỏi đáp vẫn hiện
  if (x.canh) { const id = chiCanh(x.canh, so); if (id && (E.chon?.id !== id || E.chon?.loai !== 'canh')) { chon(id, 'canh'); AI.tab = 'tat'; } }
  if (x.tt) E.ttTab = x.tt; E.menu = null; luu(); veD();
  // khung hay vẽ lại (aiVe, nạp lại tập, đổi cảnh) nên tô sáng được gắn lại mỗi 250 ms tới hết 4,5 giây, cuộn chỉ một lần khi thấy phần tử
  clearInterval(hChi); document.querySelectorAll('.s2-chi').forEach((e) => e.classList.remove('s2-chi'));
  const tim = () => [...document.querySelectorAll(x.sel)].find((e) => e.getClientRects().length) || (x.du && document.querySelector(x.du)) || (x.w && document.getElementById(`w-${x.w}`));
  let cuon = false; const het = Date.now() + 4500;
  hChi = setInterval(() => { const el = tim(); if (Date.now() > het) { clearInterval(hChi); document.querySelectorAll('.s2-chi').forEach((e) => e.classList.remove('s2-chi')); return; }
    if (!el) return; if (!cuon) { cuon = true; el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'smooth' }); } el.classList.add('s2-chi'); }, 250);
  const coEl = () => [...document.querySelectorAll(x.sel)].some((e) => e.getClientRects().length);
  if (!coEl() && x.vang) { them.length = 0; them.push(x.vang); thay = true; }
  else if (x.sel.includes('clip1') && coEl() && document.querySelector(x.sel)?.disabled) them.push('Nút đang mờ vì ảnh của cảnh chưa duyệt: duyệt ảnh trước, studio mới cho dựng clip.');
  return { t: them.join(' '), thay }; }

// ngăn kéo chi tiết mẫu (người, bối cảnh, đồ vật): nhiều thông tin nên mở ngăn bên phải thay vì bung trong widget
let MU_CT = null;
function veNgan() { let n = document.getElementById('s2Ngan'); const x = E.muMo != null && (D.that?.mau || []).find((m) => m.id === E.muMo);
  if (!x || !MU_CT) { if (n) n.hidden = true; return; }
  if (!n) { n = document.createElement('aside'); n.id = 's2Ngan'; n.className = 's2-ngan d-mu'; n.setAttribute('aria-label', 'Chi tiết'); document.getElementById('dung').append(n); }
  const a = document.activeElement; if (a && n.contains(a) && /TEXTAREA|INPUT|SELECT/.test(a.tagName)) return;   // đang gõ trong ngăn: không vẽ lại dưới tay
  n.dataset.mau = x.id; n.hidden = false;
  n.innerHTML = `<div class="ng-dau"><div><small>${esc(S_VAI[x.loai] || x.loai)}</small><b>${esc(x.ten)}</b></div><button type="button" class="bt" data-d="muMo" data-g="${x.id}" aria-label="Đóng chi tiết">Đóng</button></div><div class="ng-than">${MU_CT(x)}</div>`; }
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && E.muMo != null && !document.getElementById('s2Ngan')?.hidden && !e.target.closest?.('textarea, input, #aiDock')) { E.muMo = null; E.aiMau = null; veMu(); veNgan(); window.aiChon?.(); } });

// ô TÌM CHUNG trên thanh trên: tìm trong chi tiết từng cảnh (tên, chữ màn, lời, thoại, mô tả hình) và mẫu (tên, mô tả); rê = sáng, bấm / Enter = tới
const TIM_TRUONG = [['nhan', 'Tên cảnh'], ['chu', 'Chữ trên màn'], ['loi', 'Lời đọc']], TIM_GOC = [['mo_ta', 'Mô tả hình'], ['hanh_dong_vi', 'Hành động']];
function timDt(q) { const k = khongDau(q); if (k.length < 2) return []; const kq = [];
  const doan = (t) => { const s = String(t), i = khongDau(s).indexOf(k); if (i < 0) return null; const a = Math.max(0, i - 30); return `${a ? '…' : ''}${esc(s.slice(a, i))}<mark>${esc(s.slice(i, i + q.trim().length))}</mark>${esc(s.slice(i + q.trim().length, i + q.trim().length + 50))}…`; };
  for (const x of D.that?.mau || []) for (const [t, nh] of [[x.ten, 'Tên'], [x.moTa, 'Mô tả']]) { const d = t && doan(t); if (d) { kq.push({ k: `m:${x.id}`, dau: `${S_VAI[x.loai] || x.loai}: ${x.ten}`, nh, d }); break; } }
  D.canh.forEach((c, i) => { const g = GOC[c.id] || {}, id = String(c.id).replace(/^s/, ''), ds = [...TIM_TRUONG.map(([f, nh]) => [c[f], nh]), ...(c.thoai || []).map((t) => [t.cau, `Thoại ${t.ai}`]), ...TIM_GOC.map(([f, nh]) => [g[f], nh])];
    for (const [t, nh] of ds) { const d = t && typeof t === 'string' && doan(t); if (d) { kq.push({ k: `c:${id}`, dau: `Cảnh ${i + 1}`, nh, d }); if (kq.filter((r) => r.k === `c:${id}`).length >= 2) break; } } });
  return kq.slice(0, 40); }
const TIM = { o: null, kq: [], chon: 0 };
function veTimKq() { const b = document.getElementById('s2TimKq'); if (!b) return; const q = TIM.o.value; TIM.kq = timDt(q);
  b.hidden = khongDau(q).length < 2; if (b.hidden) { sang([]); return; }
  b.innerHTML = TIM.kq.length ? TIM.kq.map((r, i) => `<button type="button" class="tim-r${i === TIM.chon ? ' chon' : ''}" data-hl="${r.k}" data-i="${i}"><b>${esc(r.dau)}</b><small>${esc(r.nh)}</small><span>${r.d}</span></button>`).join('') : '<p class="nho">Không thấy cảnh hay mẫu nào khớp.</p>';
  sang([...new Set(TIM.kq.map((r) => r.k))]); }
function oTim() { if (TIM.o) return TIM.o.parentNode; const w = document.createElement('span'); w.className = 's2-tim';
  w.innerHTML = '<input type="search" id="s2Tim" placeholder="Tìm cảnh, lời, nhân vật…" aria-label="Tìm trong tập" autocomplete="off"><div class="s2-tim-kq" id="s2TimKq" hidden></div>'; TIM.o = w.firstChild;
  const tat = () => { document.getElementById('s2TimKq').hidden = true; sang([]); };
  TIM.o.addEventListener('input', (e) => { e.stopPropagation(); TIM.chon = 0; veTimKq(); });
  TIM.o.addEventListener('focus', () => { if (TIM.o.value) veTimKq(); });
  TIM.o.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') { TIM.o.value = ''; tat(); TIM.o.blur(); return; }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); TIM.chon = Math.max(0, Math.min(TIM.kq.length - 1, TIM.chon + (e.key === 'ArrowDown' ? 1 : -1))); veTimKq(); document.querySelector('#s2TimKq .chon')?.scrollIntoView({ block: 'nearest' }); const r = TIM.kq[TIM.chon]; if (r) sang([r.k], true); return; }
    if (e.key === 'Enter') { const r = TIM.kq[TIM.chon]; if (r) { tat(); toiDt(r.k); } } });
  w.addEventListener('mousedown', (e) => { const r = e.target.closest('.tim-r'); if (!r) return; e.preventDefault(); const x = TIM.kq[+r.dataset.i]; tat(); if (x) toiDt(x.k); });
  TIM.o.addEventListener('blur', () => setTimeout(tat, 150));
  return w; }
{ const goc = veTren; veTren = function () { const a = document.activeElement === TIM.o; goc(); if (!D.that && !D.canh?.length) return; const w = oTim(), day = document.querySelector('#dTren .day'); if (day) day.before(w); else document.getElementById('dTren').append(w); if (a) TIM.o.focus(); }; }

// ===== THƯ VIỆN KIỂU MÁY (kieu-may.js): danh sách trái theo nhóm → chi tiết phải (mô tả, pha, demo chạy trên đúng shot đang mở, ví dụ video) → Áp vào shot
let KM = null, KM_HEN = 0;
function ctxKieu(c, ten) { const m = c.m3, v = m.vt.find((x) => x.ten === ten) || m.vt.find((x) => x.ten === m.nham) || m.vt.find((x) => x.den) || m.vt[0]; if (!v || !MBC?.choTai) return null;
  const tho = nvTho(v), p = (u) => MBC.choTai(tho, u).slice(0, 2), a = p(0.5), cn = Math.hypot(m.nhin[0] - a[0], m.nhin[1] - a[1]) > 150 ? m.nhin.slice(0, 2) : [a[0], a[1] + 500];
  const k3 = (D.that ? D.b3?.khoi : khoiMau())?.[v.ten], cao = k3?.hinh === 'nguoi' ? +(k3.co?.[2] || 170) : +(k3?.co?.[2] || 0);   // chiều cao THẬT của hình 3D (co[2]); D.set.khoi.h là cỡ chiếm sàn 2D, không phải chiều cao
  const f = (u) => { const h = ((MBC.huongTai ? MBC.huongTai(tho, u) : v.h || 0) * Math.PI) / 180; return [Math.sin(h), -Math.cos(h)]; };
  return { ten: v.ten, p, z: (u) => MBC.choTai(tho, u)[2] ?? 0, canh: cn, mat: cao > 40 ? Math.round(cao * 0.92) : 130, tho, f }; }
async function moKieuMay(key) {
  if (!KM) KM = await import('./kieu-may.js?v=__BAN__');
  const c = canhTai(Math.min(E.t, tong() - 0.001)).c; if (!c?.m3) return;
  let hop = document.getElementById('kmHop'); if (!hop) { hop = document.createElement('div'); hop.id = 'kmHop'; hop.className = 'km-nen'; document.body.appendChild(hop);
    hop.addEventListener('click', (e) => { const t = e.target.closest('[data-km]'); if (e.target === hop || e.target.closest('[data-kmdong]')) return dongKieu();
      if (t) return veKieu(t.dataset.km); if (e.target.closest('[data-kmap]')) return apKieu(); });
    hop.addEventListener('change', (e) => { if (e.target.matches('[data-kmnv]')) veKieu(E.kmKey); }); }
  hop.hidden = false; E.kmCanh = c.id; veKieu(key || E.kmKey || 'cau_xuong'); }
function dongKieu() { const h = document.getElementById('kmHop'); if (h) h.hidden = true; cancelAnimationFrame(KM_HEN); }
function veKieu(key) { const hop = document.getElementById('kmHop'), c = D.canh.find((x) => x.id === E.kmCanh); if (!hop || !c?.m3) return; E.kmKey = key;
  const k = KM.kieuTheoKey(key) || KM.KIEU_MAY[0], nvSel = hop.querySelector('[data-kmnv]')?.value, ctx = ctxKieu(c, nvSel), so = D.canh.indexOf(c) + 1, vd = KM.VI_DU[k.yt];
  const ds = KM.NHOM_KIEU.map((n) => `<div class="km-nhom">${esc(n.ten)}</div>` + KM.KIEU_MAY.filter((x) => x.nhom === n.key).map((x) => `<button type="button" class="km-muc${x.key === k.key ? ' on' : ''}" data-km="${x.key}"><b>${esc(x.ten)}</b><span>${esc(x.nganh)}</span></button>`).join('')).join('');
  const tg = +(c.phat_s || c.thoi_luong_s || 4), cuon = hop.querySelector('.km-ds')?.scrollTop || 0;
  hop.innerHTML = `<div class="km-hop" role="dialog" aria-label="Thư viện kiểu máy"><div class="km-dau"><b>🎬 Thư viện kiểu máy</b><span class="nho">shot ${so} · ${tg}s</span><button type="button" class="bt" data-kmdong>✕</button></div>`
    + `<div class="km-than"><nav class="km-ds">${ds}</nav><section class="km-ct"><h3>${esc(k.ten)}</h3><div class="nho">${esc(k.nganh)}</div><p>${esc(k.mo_ta)}</p><p><b>Khi dùng:</b> ${esc(k.khi_dung)}</p>`
    + `<ol class="km-pha">${k.pha.map(([a, b, t]) => `<li><b>${(a * tg).toFixed(1)}–${(b * tg).toFixed(1)}s</b> ${esc(t)}</li>`).join('')}</ol>`
    + `<canvas class="km-demo" width="520" height="300" aria-label="Demo nhìn từ trên xuống: chấm cam = máy, chấm trắng = nhân vật"></canvas><div class="nho">Demo trên đúng shot ${so} (nhìn từ trên xuống): ● cam = máy + khung nhìn, ● trắng = ${esc(ctx?.ten || 'nhân vật')}, ✕ = giữa khung cảnh. Số góc trái = độ cao máy.</div>`
    + (vd ? `<p class="km-vd-ten">▶ Ví dụ: <b>${esc(vd.ten)}</b> <span class="nho">từ ${Math.floor(vd.tu / 60)}:${String(vd.tu % 60).padStart(2, '0')}</span> · <a href="https://www.youtube.com/watch?v=${vd.yt}&t=${vd.tu}s" target="_blank" rel="noopener">mở YouTube ↗</a></p><div class="km-vd"><iframe src="https://www.youtube-nocookie.com/embed/${vd.yt}?start=${vd.tu}&rel=0" title="${esc(vd.ten)}" loading="lazy" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>` : '')
    + `<div class="km-ap"><label>Nhân vật <select data-kmnv>${c.m3.vt.map((v) => `<option${v.ten === ctx?.ten ? ' selected' : ''}>${esc(v.ten)}</option>`).join('')}</select></label><button type="button" class="bt chinh" data-kmap>Áp vào shot ${so}</button><span class="nho" id="kmTb"></span></div></section></div></div>`;
  hop.querySelector('.km-ds').scrollTop = cuon; demoKieu(hop.querySelector('canvas'), k, ctx, tg); }
function demoKieu(cv, k, ctx, tg) { cancelAnimationFrame(KM_HEN); if (!cv || !ctx) return; const g = cv.getContext('2d'), p = k.dung(ctx), may = { ...p, vi_tri: [{ ten: ctx.ten, ...ctx.tho }] };
  const ds = MBC.mauDuong(MBC.khoaDs(may, 'dat'), 60), nv = [...Array(41)].map((_, j) => ctx.p(j / 40)), all = [...ds, ...nv, ctx.canh];
  const xs = all.map((q) => q[0]), ys = all.map((q) => q[1]), x0 = Math.min(...xs) - 80, x1 = Math.max(...xs) + 80, y0 = Math.min(...ys) - 80, y1 = Math.max(...ys) + 80, s = Math.min(cv.width / (x1 - x0), cv.height / (y1 - y0));
  const X = (q) => [(q[0] - x0) * s + (cv.width - (x1 - x0) * s) / 2, (y1 - q[1]) * s + (cv.height - (y1 - y0) * s) / 2], t0 = performance.now();
  const ve = (now) => { const u = (((now - t0) / 1000) % (tg + 1)) / tg, uu = Math.min(1, u); g.fillStyle = '#15171c'; g.fillRect(0, 0, cv.width, cv.height);
    const dt = (a, mau, w) => { g.strokeStyle = mau; g.lineWidth = w; g.beginPath(); a.forEach((q, j) => { const [x, y] = X(q); j ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); };
    dt(nv, '#666c78', 2); dt(ds, '#a8742c', 2); const [cx, cy] = X(ctx.canh); g.strokeStyle = '#8899aa'; g.beginPath(); g.moveTo(cx - 6, cy - 6); g.lineTo(cx + 6, cy + 6); g.moveTo(cx + 6, cy - 6); g.lineTo(cx - 6, cy + 6); g.stroke();
    const mt = MBC.mayTai(may, uu), [mx, my] = X(mt.dat), [nx, ny] = X(mt.nhin), a = Math.atan2(ny - my, nx - mx), L = 2000;
    g.fillStyle = 'rgba(242,199,112,.16)'; g.beginPath(); g.moveTo(mx, my); g.lineTo(mx + Math.cos(a - 0.47) * L, my + Math.sin(a - 0.47) * L); g.lineTo(mx + Math.cos(a + 0.47) * L, my + Math.sin(a + 0.47) * L); g.fill();
    const [px, py] = X(ctx.p(uu)); g.fillStyle = '#fff'; g.beginPath(); g.arc(px, py, 6, 0, 7); g.fill(); g.fillStyle = '#f2c770'; g.beginPath(); g.arc(mx, my, 7, 0, 7); g.fill();
    g.fillStyle = '#ddd'; g.font = '12px system-ui'; g.fillText(`${(uu * tg).toFixed(1)}s / ${tg}s · máy cao ${Math.round(mt.dat[2])} cm`, 8, 16);
    const ph = k.pha.find(([a0, b0]) => uu >= a0 && uu <= b0); if (ph) g.fillText(ph[2], 8, cv.height - 10);
    KM_HEN = requestAnimationFrame(ve); };
  KM_HEN = requestAnimationFrame(ve); }
async function apKieu() { const c = D.canh.find((x) => x.id === E.kmCanh), hop = document.getElementById('kmHop'); if (!c?.m3 || !hop) return;
  const k = KM.kieuTheoKey(E.kmKey), ctx = ctxKieu(c, hop.querySelector('[data-kmnv]')?.value), tb = hop.querySelector('#kmTb'); if (!k || !ctx) return;
  const p = k.dung(ctx); if (!('nham_tu' in p)) p.nham_tu = null; p.chuyen_may = null;
  try { await luu3(c, p); if (tb) tb.textContent = `✓ Đã áp "${k.ten}" — bấm ↶ ở mặt bằng để trả lại`; } catch (e) { if (tb) tb.textContent = '✕ ' + (e.message || e); } }

/* THƯ VIỆN DÁNG NGƯỜI (anh 03/12/2026): chọn dáng ĐẦU + dáng CUỐI cho một người của shot (tu-the.js), xem thử chuyển dáng, áp vào shot.
 * Lưu vi_tri[].dang / dang_den / dang_tu / dang_xong qua luu3 → animatic + khung 3D chuyển dáng theo kim. */
let TT = null, TT_XEM = null, TT_HEN = 0; const TT_ANH = {};
const laNguoiMb = (ten) => { const k = D.that ? D.b3?.khoi?.[ten] : null; return k ? k.hinh === 'nguoi' : D.set?.khoi?.[ten]?.nguoi !== false; };
async function moTuThe() {
  if (!TT) { TT = await import('./tu-the.js?v=__BAN__'); await TT.napMocap(); } if (!M3D) M3D = await import('./mb3d.js?v=__BAN__');
  const c = canhTai(Math.min(E.t, tong() - 0.001)).c; if (!c?.m3) return bao('Shot này chưa có mặt bằng.');
  const ng = c.m3.vt.filter((v) => !v.cam && laNguoiMb(v.ten)); if (!ng.length) return bao('Shot này chưa có nhân vật người trên mặt bằng.');
  let hop = document.getElementById('ttHop'); if (!hop) { hop = document.createElement('div'); hop.id = 'ttHop'; hop.className = 'km-nen'; document.body.appendChild(hop);
    hop.addEventListener('click', (e) => { if (e.target === hop || e.target.closest('[data-ttdong]')) return dongTuThe(); const m = e.target.closest('[data-tt]'); if (m) { E.tt[E.tt.o] = m.dataset.tt; if (E.tt.o === 'dau' && !E.tt.cuoiChon) E.tt.o = 'cuoi'; else if (E.tt.o === 'cuoi') E.tt.cuoiChon = true; return veTuThe(); }
      const o = e.target.closest('[data-tto]'); if (o) { E.tt.o = o.dataset.tto; return veTuThe(); } if (e.target.closest('[data-ttap]')) return apTuThe(); if (e.target.closest('[data-ttbo]')) { E.tt.cuoi = ''; E.tt.cuoiChon = true; return veTuThe(); } });
    hop.addEventListener('change', (e) => { if (e.target.matches('[data-ttnv]')) { taiTuTheNv(e.target.value); veTuThe(); } else if (e.target.matches('[data-ttk]')) { E.tt[e.target.dataset.ttk] = +e.target.value; veTuThe(); } }); }
  hop.hidden = false; E.ttCanh = c.id; E.tt = { o: 'dau' }; taiTuTheNv((ng.find((v) => v.ten === E.mbNv) || ng[0]).ten); veTuThe(); }
function taiTuTheNv(ten) { const c = D.canh.find((x) => x.id === E.ttCanh), v = c?.m3.vt.find((x) => x.ten === ten); if (!v) return; const tg = +(c.tg || 4);
  E.tt = { ...E.tt, ten, dau: v.dg || 'dung', cuoi: v.dgd || '', cuoiChon: !!v.dgd, tu: Math.round((v.dgt ?? 0.2) * tg * 10) / 10, xong: Math.round((v.dgx ?? 0.8) * tg * 10) / 10 }; }
function dongTuThe() { const h = document.getElementById('ttHop'); if (h) h.hidden = true; cancelAnimationFrame(TT_HEN); if (TT_XEM) { TT_XEM.huy(); TT_XEM = null; } }
let TT_R = null; // MỘT bộ vẽ ảnh nhỏ cho mọi dáng (trình duyệt giới hạn ~16 ngữ cảnh WebGL)
function anhTuThe(d) { if (TT_ANH[d.key]) return TT_ANH[d.key]; if (!TT_R) { const cv = document.createElement('canvas'); cv.width = 120; cv.height = 150; TT_R = M3D.xemDang(cv, { cao: 130 }); } TT_ANH[d.key] = TT_R.anh(TT.dangTai({ dang: d.key }, 0.5)); return TT_ANH[d.key]; }
function veTuThe() { const hop = document.getElementById('ttHop'), c = D.canh.find((x) => x.id === E.ttCanh); if (!hop || !c?.m3) return; const t = E.tt, so = D.canh.indexOf(c) + 1, tg = +(c.tg || 4);
  const ng = c.m3.vt.filter((v) => !v.cam && laNguoiMb(v.ten)), ten = (k) => TT.dangTheoKey(k)?.ten || 'Giữ dáng đầu';
  const ds = TT.NHOM_DANG.map((n) => { const it = [...TT.DANG, ...TT.MOCAP].filter((x) => x.nhom === n.key); return it.length ? `<div class="km-nhom">${esc(n.ten)}</div><div class="tt-luoi">` + it.map((x) => `<button type="button" class="tt-the${x.key === t.dau ? ' tt-dau' : ''}${x.key === t.cuoi ? ' tt-cuoi' : ''}" data-tt="${x.key}" title="${esc(x.mo_ta)}"><img src="${anhTuThe(x)}" alt=""><b>${esc(x.ten)}</b>${x.key === t.dau ? '<i>Đầu</i>' : ''}${x.key === t.cuoi ? '<i class="c">Cuối</i>' : ''}</button>`).join('') + '</div>' : ''; }).join('');
  const dd = TT.dangTheoKey(t.o === 'cuoi' ? t.cuoi || t.dau : t.dau);
  hop.innerHTML = `<div class="km-hop" role="dialog" aria-label="Thư viện dáng người"><div class="km-dau"><b>🧍 Thư viện dáng người</b><span class="nho">shot ${so} · ${tg}s</span><button type="button" class="bt" data-ttdong>✕</button></div>`
    + `<div class="km-than"><nav class="km-ds tt-ds">${ds}</nav><section class="km-ct">`
    + `<label class="tt-nv">Nhân vật <select data-ttnv>${ng.map((v) => `<option${v.ten === t.ten ? ' selected' : ''}>${esc(v.ten)}</option>`).join('')}</select></label>`
    + `<div class="tt-o"><button type="button" class="bt${t.o === 'dau' ? ' chinh' : ''}" data-tto="dau">Đầu shot: <b>${esc(ten(t.dau))}</b></button><span>→</span><button type="button" class="bt${t.o === 'cuoi' ? ' chinh' : ''}" data-tto="cuoi">Cuối shot: <b>${esc(t.cuoi ? ten(t.cuoi) : 'giữ dáng đầu')}</b></button>${t.cuoi ? '<button type="button" class="bt" data-ttbo title="Cả shot giữ một dáng">Bỏ dáng cuối</button>' : ''}</div>`
    + `<div class="nho">Đang chọn cho ô <b>${t.o === 'dau' ? 'ĐẦU' : 'CUỐI'}</b> — bấm một dáng bên trái.</div>`
    + `<canvas class="tt-xem" width="300" height="360" aria-label="Xem thử chuyển dáng"></canvas>`
    + (t.cuoi ? `<div class="tt-k"><label>Bắt đầu chuyển <input type="number" data-ttk="tu" min="0" max="${tg}" step="0.1" value="${t.tu}"> s</label><label>Xong lúc <input type="number" data-ttk="xong" min="0" max="${tg}" step="0.1" value="${t.xong}"> s</label></div>` : '')
    + `<p class="nho">${esc(dd?.mo_ta || '')}</p>`
    + `<div class="km-ap"><button type="button" class="bt chinh" data-ttap>Áp vào shot ${so}</button><span class="nho" id="ttTb"></span></div></section></div></div>`;
  xemTuTheChay(hop.querySelector('.tt-xem'), tg); }
function xemTuTheChay(cv, tg) { cancelAnimationFrame(TT_HEN); if (TT_XEM) { TT_XEM.huy(); TT_XEM = null; } if (!cv) return; TT_XEM = M3D.xemDang(cv, { cao: 130 }); const x = TT_XEM, t0 = performance.now();
  const v = { dang: E.tt.dau, dang_den: E.tt.cuoi || null, dang_tu: E.tt.tu / tg, dang_xong: E.tt.xong / tg };
  const ve = (now) => { if (x !== TT_XEM) return; const u = Math.min(1, (((now - t0) / 1000) % (tg + 1)) / tg); x.ve(TT.dangTai(v, u)); cv.dataset.u = (u * tg).toFixed(1); TT_HEN = requestAnimationFrame(ve); };
  TT_HEN = requestAnimationFrame(ve); }
async function apTuThe() { const c = D.canh.find((x) => x.id === E.ttCanh), tb = document.getElementById('ttTb'), t = E.tt; if (!c?.m3) return; const tg = +(c.tg || 4);
  if (t.cuoi && !(t.xong > t.tu)) { if (tb) tb.textContent = '✕ "Xong lúc" phải sau "Bắt đầu chuyển".'; return; }
  const q = { ten: t.ten, dang: t.dau === 'dung' && !t.cuoi ? null : t.dau, dang_den: t.cuoi || null, dang_tu: t.cuoi ? Math.round((t.tu / tg) * 1000) / 1000 : null, dang_xong: t.cuoi ? Math.round((t.xong / tg) * 1000) / 1000 : null };
  try { await luu3(c, { vi_tri: [q] }); anim3d(); if (tb) tb.textContent = `✓ Đã áp cho ${t.ten} — bấm Phát để xem`; } catch (e) { if (tb) tb.textContent = '✕ ' + (e.message || e); } }

/* Menu thả (details.tl-hang / .mb-menu, góp ý #2025): chuẩn như mos2 — bấm ra ngoài hoặc Esc là đóng, mở cái này thì cái khác đóng */
const POP_SEL = 'details.tl-hang[open], details.mb-menu[open]';
const dongPop = (tru) => { let co = false; for (const d of document.querySelectorAll(POP_SEL)) if (!tru || !d.contains(tru)) { d.open = false; co = true; } return co; };
document.addEventListener('pointerdown', (e) => { dongPop(e.target); }, true);
/* menu thả đặt theo MÀN HÌNH (position fixed, như popover mos2): không khung nào cắt hay ngăn bên cạnh nào đè lên được.
   Mở về phía còn nhiều chỗ (trên / dưới nút), canh phải theo nút, kẹp trong màn; cao tối đa = chỗ còn lại. Cuộn / đổi cỡ màn thì đặt lại. */
const giuPopTrongKhung = (d) => { const m = d.querySelector(':scope > .tl-hang-ds, :scope > .mb-menu-ds'), s = d.querySelector(':scope > summary'); if (!m || !s) return;
  const r = s.getBoundingClientRect(), W = innerWidth, H = innerHeight, gap = 6; m.style.position = 'fixed'; m.style.zIndex = '1000'; m.style.top = m.style.bottom = 'auto'; m.style.left = '0'; m.style.right = 'auto';
  const tren = r.top - gap - 8, duoi = H - r.bottom - gap - 8, len = tren > duoi; m.style.maxHeight = Math.max(120, Math.min(420, len ? tren : duoi)) + 'px';
  const w = m.offsetWidth, h = m.offsetHeight; m.style.left = Math.max(8, Math.min(W - w - 8, r.right - w)) + 'px'; m.style.top = (len ? Math.max(8, r.top - gap - h) : r.bottom + gap) + 'px'; };
document.addEventListener('toggle', (e) => { const d = e.target; if (d.open && d.matches?.('details.tl-hang, details.mb-menu')) { dongPop(d); giuPopTrongKhung(d); } }, true);
const datLaiPop = () => document.querySelectorAll(POP_SEL).forEach(giuPopTrongKhung);
addEventListener('resize', datLaiPop); document.addEventListener('scroll', (e) => { if (!e.target?.closest?.('.tl-hang-ds, .mb-menu-ds')) datLaiPop(); }, true);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && dongPop(null)) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
