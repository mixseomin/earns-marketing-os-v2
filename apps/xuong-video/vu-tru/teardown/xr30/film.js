// SCORPION XR-30, phim tour: nổ máy, lăn bánh, soi cụm bánh + giảm xóc, soi cabin, overdrive, khoá mục tiêu và phóng loạt
// 12 tên lửa, bật khiên xung, tách rời toàn bộ trên bàn xoay, lắp lại rồi đứng chào. Mốc thời gian đọc từ
// ../xr30-film/timeline.json. render(t) là hàm thuần của t.
import {runSim} from 'teardown-kit/runtime.js';
import TL from '../xr30-film/timeline.json';
import {createConsole} from './console.js';
import {integral, makeModel, SPEC, ss} from './kin.js';
import {createStage} from './stage.js';

const E = TL.events;
export const DURATION = TL.duration;
export const SCRIPT = [
  {t: 0, view: 'hero'},
  {t: E.start, btn: 'hero', op: 'HERO · IGNITION', lights: 1},
  {t: E.drive, kmh: 38},
  {t: E.wheels, btn: 'wheels', op: 'ISOLATE · WHEELS', view: 'wheels', labels: 1},
  {t: E.cabin, btn: 'cabin', op: 'ISOLATE · CABIN', view: 'cabin', kmh: 24},
  {t: E.overdrive, btn: 'overdrive', op: 'OVERDRIVE · ENGAGED', view: 'side', od: 1, kmh: 128},
  {t: E.salvo, btn: 'pod', op: 'MISSILE POD · TARGET LOCK', view: 'pod', od: 0, kmh: 26, aim: 1},
  {t: E.fire, btn: 'salvo', op: 'ROCKET SALVO · FIRE'},
  {t: E.shield, btn: 'shield', op: 'SHIELD PULSE · ON', view: 'shield', aim: 0, kmh: 0, shield: 1},
  {t: E.explode, btn: 'exploded', op: 'EXPLODED · ON', view: 'orbit', shield: 0, explode: 1, lights: 0.4},
  {t: E.reassemble, btn: 'exploded', op: 'EXPLODED · OFF', view: 'hero', explode: 0, lights: 1},
  {t: E.final, btn: 'hero', op: 'HERO · READY', view: 'front', labels: 0},
];
const DUR = {kmh: 2.2, od: 0.8, aim: 1.0, shield: 0.9, explode: 1.8, lights: 0.5, labels: 0.4};
const INIT = {kmh: 0, od: 0, aim: 0, shield: 0, explode: 0, lights: 0, labels: 0};
const evAt = (key, t) => {
  let v = INIT[key];
  for (const e of SCRIPT) if (e[key] !== undefined) v += (e[key] - v) * ss(e.t, e.t + DUR[key], t);
  return v;
};
const CH = {
  kmh: (t) => evAt('kmh', t),
  od: (t) => evAt('od', t),
  aim: (t) => evAt('aim', t),
  shield: (t) => evAt('shield', t),
  explode: (t) => evAt('explode', t),
  // bàn xoay lắc ±40° khi tách rời rồi về 0
  turn: (t) => 0.7 * Math.sin(Math.PI * 2 * ss(E.explode + 0.6, E.reassemble + 1.2, t)),
  fireAt: E.fire,
};
const model = makeModel(CH, DURATION);
// bánh hiện ra quay tối đa 11 rad/s: nhanh hơn thì gai lục giác chớp ngược (khung 60 hình/giây), độ nhoè gánh phần còn lại
const SPIN_MAX = 11;
const spinShown = integral((t) => Math.min(SPIN_MAX, Math.max(0, CH.kmh(t)) / 3.6 / SPEC.wheelR), DURATION + 2);
export const stateAt = (t) => {
  const s = model(t);
  s.bodyY = s.heave;
  s.spinShown = spinShown(t);
  s.lights = evAt('lights', t);
  return s;
};

// ------------------------------------------------------------ góc máy (u = giây từ lúc chuyển)
const VIEW_FN = {
  hero: (u, y) => ({tx: 0, ty: y + 1.5, tz: 0, az: 34 + 1.2 * u, el: 13, d: 23}),
  wheels: (u, y) => ({tx: 0.2, ty: y + 0.9, tz: 1.4, az: 72 + 1.1 * u, el: 7, d: 14}),
  cabin: (u, y) => ({tx: 2.1, ty: y + 2.5, tz: 0, az: 30 + 1.2 * u, el: 17, d: 11}),
  side: (u, y) => ({tx: 0, ty: y + 1.3, tz: 0, az: 98 - 1.4 * u, el: 5, d: 20}),
  pod: (u, y) => ({tx: 0.8, ty: y + 2.2, tz: 0.6, az: 44 + 0.9 * u, el: 13, d: 21}),
  shield: (u, y) => ({tx: 0, ty: y + 1.8, tz: 0, az: 48 + 1.6 * u, el: 18, d: 33}),
  orbit: (u, y) => ({tx: 0, ty: y + 1.7, tz: 0, az: 52, el: 15, d: 33}),
  front: (u, y) => ({tx: 0.4, ty: y + 1.6, tz: 0, az: 14 + 1.3 * u, el: 8, d: 21}),
};
const VIEWS = SCRIPT.filter((e) => e.view).map((e) => [e.t, e.view]);
const lerpDeg = (a, b, k) => a + ((((b - a + 540) % 360) - 180) * k);
export const scriptView = (t) => VIEWS.filter(([t0]) => t0 <= t).pop();
export function viewAt(t, y) {
  let i = 0;
  while (i < VIEWS.length - 1 && VIEWS[i + 1][0] <= t) i++;
  const cur = VIEW_FN[VIEWS[i][1]](t - VIEWS[i][0], y);
  if (i === 0) return cur;
  const prev = VIEW_FN[VIEWS[i - 1][1]](t - VIEWS[i - 1][0], y);
  const k = ss(VIEWS[i][0], VIEWS[i][0] + 1.7, t);
  const o = {};
  for (const key in cur) o[key] = key === 'az' ? lerpDeg(prev.az, cur.az, k) : prev[key] + (cur[key] - prev[key]) * k;
  o.d += Math.max(0, Math.max(prev.d, cur.d) - o.d) * Math.sin(Math.PI * k) * 0.5;
  return o;
}

// ------------------------------------------------------------ con trỏ của người điều khiển
const REST = [[820, 470], [700, 520], [960, 420], [760, 560], [640, 450]];
export function makeCursor(spots) {
  const EV = SCRIPT.filter((e) => e.btn).map((e) => ({t: e.t, spot: spots[e.btn]}));
  const WP = [[0, 860, 600]];
  EV.forEach((e, i) => {
    WP.push([e.t - 0.15, ...e.spot], [e.t + 0.25, ...e.spot], [e.t + 1.8, ...REST[i % REST.length]]);
  });
  WP.sort((a, b) => a[0] - b[0]);
  return (t) => {
    let i = 0;
    while (i < WP.length - 2 && t > WP[i + 1][0]) i++;
    const [t0, x0, y0] = WP[i];
    const [t1, x1, y1] = WP[i + 1];
    const k = ss(t0, t1, t);
    const len = Math.hypot(x1 - x0, y1 - y0);
    const bow = Math.sin(Math.PI * k) * Math.min(26, len * 0.07);
    let press = false;
    let ring = 0;
    let rx = 0;
    let ry = 0;
    for (const e of EV) {
      if (t >= e.t - 0.06 && t < e.t + 0.1) press = true;
      if (t >= e.t && t < e.t + 0.55) {
        ring = 1 - (t - e.t) / 0.55;
        [rx, ry] = e.spot;
      }
    }
    return {x: x0 + (x1 - x0) * k + (len ? (-(y1 - y0) / len) * bow : 0), y: y0 + (y1 - y0) * k + (len ? ((x1 - x0) / len) * bow : 0), press, ring, ringX: rx, ringY: ry};
  };
}

// ------------------------------------------------------------ dữ liệu bảng cho một khung
const CALLS = [
  ['wheel', 'HEX-TREAD WHEEL', 'Ø 1.48 M · IN-HUB MOTOR'],
  ['susp', 'COIL-OVER', 'LONG TRAVEL · ±200 MM'],
  ['cabin', 'ARMORED CABIN', 'CREW 1 · FACETED GLAZING'],
  ['lightbar', 'ROOF LIGHT BAR', 'LED ARRAY · 360° SCAN'],
  ['grille', 'SCORPION GRILLE', 'AMBER DRL · SENSOR NOSE'],
  ['pod', 'ROTARY MISSILE POD', '12 TUBES · RAILGUN'],
  ['power', 'HYBRID POWERPACK', '1,280 KW · 210 KWH'],
  ['armor', 'SIDE ARMOR', 'MODULAR PLATE · EMP SHIELD'],
];
const SHOW = {
  wheels: ['wheel', 'susp'],
  cabin: ['cabin', 'lightbar', 'grille'],
  pod: ['pod'],
  orbit: ['wheel', 'susp', 'cabin', 'grille', 'pod', 'power', 'armor'],
};
const SUB_PART = ['power', 'w0', 's0', 'cabin', 'pod', 'armorR', 'nose'];

export function makeFrame(ui, st) {
  const delayOf = Object.fromEntries(SUB_PART.map((n) => [n, st.xe.parts.find((p) => p.name === n).delay]));
  return (t, s, cursor) => {
    const [t0, view] = scriptView(t);
    const since = t - t0;
    const e = s.explode(t);
    const pct = Math.round(e * 100);
    const kmh = Math.round(s.kmh);
    const firing = t >= E.fire && t < E.fire + 12 * 0.13 + 1.2;
    const away = Math.max(0, Math.min(12, Math.floor((t - E.fire) / 0.13) + 1));
    let mode = 'STANDBY';
    let modeSub = 'SYSTEMS CHECK · CREW 1 ABOARD';
    if (t >= E.start) [mode, modeSub] = ['IGNITION', 'HYBRID BUS 768 V · ONLINE'];
    if (s.kmh > 3) [mode, modeSub] = ['CRUISE', `${kmh} KM/H · 6×6 DRIVE`];
    if (view === 'wheels') modeSub = `${kmh} KM/H · TRACTION CONTROL ON`;
    if (view === 'cabin') modeSub = `${kmh} KM/H · CREW STATION · HUD`;
    if (s.od > 0.3) [mode, modeSub] = ['OVERDRIVE', `${Math.round(s.powerKW)} KW · ${kmh} KM/H`];
    if (s.aim > 0.3) [mode, modeSub] = ['TARGET LOCK', 'POD ELEVATED · RAILGUN CHARGED'];
    if (firing) [mode, modeSub] = ['ROCKET SALVO', `TUBE ${away} / 12 AWAY`];
    if (s.shield > 0.3) [mode, modeSub] = ['SHIELD PULSE', 'EMP DOME · R 6.4 M'];
    if (t >= E.explode && e > 0.03) [mode, modeSub] = ['TEARDOWN', `TURNTABLE ${Math.round((s.turn * 180) / Math.PI)}° · ${pct}% APART`];
    if (t >= E.reassemble) [mode, modeSub] = ['REASSEMBLY', e > 0.02 ? `${pct}% APART · PARTS SEATING` : 'ALL PARTS SEATED · TORQUED'];
    if (t >= E.final) [mode, modeSub] = ['READY', 'BUILT TO ENDURE. BUILT TO STRIKE.'];
    const legState = e > 0.1 ? 'DETACHED' : s.kmh > 3 ? 'ACTIVE' : 'STATIC';
    const legLoad = s.travelMM.map((mm) => mm + 0);
    const okOf = [
      s.od > 0.3 ? ['OVERDRIVE', 'o'] : ['ONLINE', ''],
      s.kmh > 3 ? ['TRACTION', ''] : ['BRAKED', 'g'],
      s.kmh > 3 ? ['ACTIVE', ''] : ['LEVEL', 'g'],
      ['SEALED', ''],
      firing ? ['FIRING', 'o'] : s.aim > 0.3 ? ['LOCKED', 'o'] : ['STOWED', 'g'],
      s.shield > 0.3 ? ['SHIELDED', 'o'] : ['NOMINAL', ''],
      ['SCANNING', ''],
    ];
    const subs = SUB_PART.map((n, i) => {
      const ei = s.explode(t - delayOf[n]);
      if (ei > 0.05) return t >= E.reassemble ? ['SEATING', 'o'] : ['DETACHED', 'o'];
      if (t < E.start) return ['STANDBY', 'g'];
      return okOf[i];
    });
    const between = (a, b) => t >= a && t < b;
    const lit = {
      hero: between(E.start, E.wheels) || between(E.reassemble, 99),
      wheels: between(E.wheels, E.cabin),
      susp: between(E.wheels + 1.2, E.cabin),
      cabin: between(E.cabin, E.overdrive),
      pod: between(E.salvo, E.shield),
      armor: between(E.shield, E.explode),
      overdrive: between(E.overdrive, E.salvo),
      shield: between(E.shield, E.explode),
      salvo: firing,
      exploded: between(E.explode, E.reassemble),
    };
    const lastOp = SCRIPT.filter((x) => x.op && x.t <= t).pop()?.op ?? 'SYSTEMS CHECK';
    const waveHist = Array.from({length: 90}, (_, i) => Math.max(0, CH.kmh(t - 6 + (i / 89) * 6)) / SPEC.vmaxKmh);
    const keys = SHOW[view] ?? [];
    const fade = ss(1.3, 1.9, since) * (view === 'orbit' ? ss(E.explode + 1.9, E.explode + 2.5, t) * (1 - ss(E.reassemble - 0.4, E.reassemble, t)) : 1);
    const callouts = CALLS.map(([key, name, sub], i) => {
      if (!keys.includes(key) || fade < 0.02) return null;
      const at = st.project(st.xe.anchors[key]);
      if (!at) return null;
      let left = at[0] < 800;
      if (left && at[0] - 70 - 28 - 190 < 255) left = false;
      if (!left && at[0] + 70 + 28 + 190 > 1345) left = true;
      return {name, sub, at, dx: left ? -70 : 70, dy: i % 2 ? 46 : -46, o: fade};
    });
    ui.update({...s, t, duration: DURATION, mode, modeSub, legState, legLoad, subs, lit, lastOp, waveHist, hold: s.aim > 0.5, callouts, cursor});
  };
}

export function makeFilm() {
  return async ({canvas, capture}) => {
    const st = createStage({canvas});
    const resize = () => st.resize(1600, 900, capture ? devicePixelRatio || 1 : Math.min(devicePixelRatio || 1, 2));
    resize();
    const ui = createConsole(document.getElementById('app'));
    ui.setMarkers(SCRIPT.filter((e) => e.t > 0 && e.btn).map((e) => e.t), DURATION);
    const cursorAt = makeCursor(ui.spots);
    const frame = makeFrame(ui, st);
    window.XR30 = st;
    // tự lái: kéo xoay, lăn phóng, nút trên bảng nhảy tới cảnh; để yên 25 s thì con trỏ tour quay lại
    const live = {off: 0, az: 0, el: 0, zoom: 1, last: -1e9, now: 0};
    if (!capture) {
      const touch = () => (live.last = performance.now());
      let drag = null;
      canvas.addEventListener('pointerdown', (e) => {
        drag = [e.clientX, e.clientY, live.az, live.el];
        canvas.setPointerCapture(e.pointerId);
        touch();
      });
      canvas.addEventListener('pointermove', (e) => {
        if (!drag) return;
        live.az = drag[2] - (e.clientX - drag[0]) * 0.3;
        live.el = Math.max(-8, Math.min(60, drag[3] + (e.clientY - drag[1]) * 0.2));
        touch();
      });
      canvas.addEventListener('pointerup', () => (drag = null));
      canvas.addEventListener('dblclick', () => Object.assign(live, {az: 0, el: 0, zoom: 1}));
      canvas.addEventListener('wheel', (e) => {
        e.preventDefault();
        live.zoom = Math.max(0.45, Math.min(1.8, live.zoom * Math.exp(e.deltaY * 0.0012)));
        touch();
      }, {passive: false});
      canvas.style.cursor = 'grab';
      const JUMP = {
        hero: () => E.start, wheels: () => E.wheels, susp: () => E.wheels, cabin: () => E.cabin, pod: () => E.salvo, armor: () => E.shield,
        overdrive: () => E.overdrive, shield: () => E.shield, salvo: () => E.fire - 0.6,
        exploded: (tt) => (tt >= E.explode && tt < E.reassemble ? E.reassemble : E.explode),
      };
      for (const [k, go] of Object.entries(JUMP)) {
        const b = ui.btn[k];
        b.style.pointerEvents = 'auto';
        b.style.cursor = 'pointer';
        b.addEventListener('click', () => {
          const tt = (((live.now + live.off) % DURATION) + DURATION) % DURATION;
          live.off = go(tt) - 0.25 - live.now;
          touch();
        });
      }
    }
    return {
      resize,
      render(t0) {
        live.now = t0;
        const t = capture ? t0 : (((t0 + live.off) % DURATION) + DURATION) % DURATION;
        const s = stateAt(t);
        const cam = viewAt(t, s.bodyY);
        st.frame(s, {...cam, az: cam.az + live.az, el: cam.el + live.el, d: cam.d * live.zoom, sy: 30});
        const idle = capture || performance.now() - live.last > 25000;
        frame(t, s, idle ? cursorAt(t) : {x: -60, y: -60, press: false, ring: 0, ringX: 0, ringY: 0});
        return {};
      },
    };
  };
}

export const DEFAULTS = {duration: DURATION, fps: 60, theme: 'light', hud: {enabled: false, title: 'Scorpion XR-30', subtitle: ''}, director: {enabled: false}, watermark: ''};
export const run = () => runSim(DEFAULTS, makeFilm());
