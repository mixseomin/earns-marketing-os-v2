// Bảng điều khiển XR-30: khung 1600×900 cố định phủ lên sân khấu, cùng bố cục với HB-7. update(d) vẽ lại mọi phần sống từ
// state của khung, nên một khung quay ra chỉ phụ thuộc t. Nền kem, chữ than, một màu nhấn đỏ cho thứ đang thay đổi.
export const C = {ink: '#1c1c1e', mute: '#8d877f', faint: '#c9c2b8', line: 'rgba(40,34,28,.16)', paper: 'rgba(250,248,244,.9)', accent: '#d8322a', green: '#2e9a5c', dark: '#2b2c30'};

const CSS = `
#app{font-family:Inter,system-ui,sans-serif;color:${C.ink};-webkit-font-smoothing:antialiased;font-variant-numeric:tabular-nums}
.ui{position:absolute;left:0;top:0;width:1600px;height:900px;pointer-events:none}
.pn{position:absolute;background:${C.paper};border:1px solid ${C.line}}
.hd{position:absolute;font-size:8.5px;font-weight:700;letter-spacing:1.6px;text-transform:uppercase;white-space:nowrap}
.hd:before{content:'';display:inline-block;width:2px;height:9px;background:${C.accent};margin-right:6px;vertical-align:-1px}
.no{position:absolute;font:600 8px 'JetBrains Mono',monospace;color:${C.mute}}
.lb{position:absolute;font-size:7.5px;font-weight:600;letter-spacing:1.2px;color:${C.mute};text-transform:uppercase;white-space:nowrap}
.mono{font-family:'JetBrains Mono',ui-monospace,monospace}
.big{position:absolute;font:600 25px 'JetBrains Mono',monospace;letter-spacing:-.5px}
.big small{font-size:10px;color:${C.mute};margin-left:2px;letter-spacing:0}
.bt{position:absolute;height:17px;display:flex;align-items:center;justify-content:center;font:700 7.5px Inter;letter-spacing:1.2px;border:1px solid ${C.line};background:#fbfaf7;color:${C.dark}}
.bt.on{background:${C.accent};border-color:${C.accent};color:#fff}
.chip{position:absolute;height:12px;padding:0 5px;display:flex;align-items:center;font:700 6.5px Inter;letter-spacing:1px;color:#fff;background:${C.green}}
.chip.o{background:${C.accent}}.chip.g{background:${C.faint};color:${C.dark}}
.call{position:absolute;white-space:nowrap;padding:3px 6px;background:rgba(250,248,244,.88);border-left:2px solid ${C.accent}}
.call b{display:block;font-size:8px;font-weight:700;letter-spacing:1.3px}
.call span{display:block;font-size:7px;letter-spacing:1px;color:${C.mute};margin-top:1px}
.cur{position:absolute;left:0;top:0;z-index:50;filter:drop-shadow(0 2px 3px rgba(0,0,0,.28))}
.ring{position:absolute;width:36px;height:36px;margin:-18px 0 0 -18px;border-radius:50%;border:1.6px solid ${C.accent};opacity:0;z-index:49}
`;
const el = (h) => {
  const d = document.createElement('div');
  d.innerHTML = h.trim();
  return d.firstElementChild;
};
export const ASSEMBLIES = [['hero', 'HERO'], ['wheels', 'WHEELS'], ['susp', 'SUSP'], ['cabin', 'CABIN'], ['pod', 'MISSILE POD'], ['armor', 'ARMOR']];
export const DISPLAY = [['overdrive', 'OVERDRIVE'], ['shield', 'SHIELD'], ['salvo', 'SALVO'], ['exploded', 'EXPLODED']];
export const SUBSYS = [
  ['HYBRID DRIVE', '1,280 KW · 210 KWH + DIESEL GEN'],
  ['WHEEL HUBS', '6 × IN-HUB MOTOR · HEX TREAD'],
  ['COIL-OVERS', '6 × LONG TRAVEL · ±200 MM'],
  ['ARMORED CABIN', 'CREW 1 · FACETED GLAZING'],
  ['MISSILE POD', '12 TUBES · RAILGUN'],
  ['SIDE ARMOR', 'MODULAR PLATE · EMP SHIELD'],
  ['SENSOR NOSE', 'SCORPION GRILLE · AMBER DRL'],
];
const LEGS = ['FR', 'MR', 'RR', 'FL', 'ML', 'RL'];

export function createConsole(app) {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const ui = el(`<div class="ui"></div>`);
  app.appendChild(ui);
  const add = (h) => {
    const n = el(h);
    ui.appendChild(n);
    return n;
  };
  const canvas = (x, y, w, h) => {
    const c = add(`<canvas style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px"></canvas>`);
    c.width = w * 2;
    c.height = h * 2;
    const g = c.getContext('2d');
    g.scale(2, 2);
    return {g, w, h};
  };
  const panel = (x, y, w, h, title, no) => {
    add(`<div class="pn" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"></div>`);
    add(`<div class="hd" style="left:${x + 10}px;top:${y + 9}px">${title}</div>`);
    add(`<div class="no" style="left:${x + w - 22}px;top:${y + 9}px">${no}</div>`);
  };
  const spots = {};

  // ---------------------------------------------------------------- thanh đầu
  add(`<div style="position:absolute;left:0;right:0;top:0;height:58px;border-bottom:1px solid ${C.line};background:rgba(250,248,244,.7)"></div>`);
  add(`<div style="position:absolute;left:14px;top:10px;width:64px;height:38px;background:${C.accent};color:#fff;display:flex;align-items:center;justify-content:center;font:700 13px 'JetBrains Mono';letter-spacing:1px">XR-30</div>`);
  add(`<div class="lb" style="left:92px;top:10px">HYBRID ASSAULT / RECON ROVER · 6×6</div>`);
  add(`<div style="position:absolute;left:91px;top:20px;font-size:21px;font-weight:600;letter-spacing:.2px">Scorpion XR-30 <span style="color:${C.accent}">/</span></div>`);
  add(`<div class="lb" style="left:92px;top:45px;color:${C.dark}">BUILT TO ENDURE. BUILT TO STRIKE.</div>`);
  add(`<div class="lb" style="left:560px;top:12px">POWER LOAD</div>`);
  const liftVal = add(`<div class="mono" style="position:absolute;left:1000px;top:10px;font-size:10px;font-weight:600;width:40px;text-align:right"></div>`);
  const ticks = [];
  for (let i = 0; i < 64; i++) ticks.push(add(`<div style="position:absolute;left:${560 + i * 7.1}px;top:25px;width:4px;height:12px;background:${C.faint}"></div>`));
  add(`<div class="lb" style="left:560px;top:42px">IDLE</div><div class="lb" style="left:1015px;top:42px">MAX</div>`);
  const meta = {};
  [['SIM ID', 'id', 'XR30-0730'], ['RUNTIME', 'rt', ''], ['STATUS', 'st', ''], ['OPERATOR', 'op', 'CREW 1 · K.V.']].forEach(([k, key, v], i) => {
    add(`<div class="lb" style="left:${1110 + i * 118}px;top:14px">${k}</div>`);
    meta[key] = add(`<div class="mono" style="position:absolute;left:${1110 + i * 118}px;top:27px;font-size:10px;font-weight:600">${v}</div>`);
  });

  // ---------------------------------------------------------------- cột trái
  const L = 14;
  const LW = 230;
  panel(L, 70, LW, 152, 'DRIVE', '01');
  const beat = add(`<div class="big" style="left:${L + 10}px;top:88px"></div>`);
  const amp = add(`<div class="mono" style="position:absolute;left:${L + 150}px;top:96px;font-size:15px;font-weight:600"></div>`);
  add(`<div class="lb" style="left:${L + 10}px;top:120px">GROUND SPEED</div><div class="lb" style="left:${L + 150}px;top:120px">ACCEL</div>`);
  const wave = canvas(L + 10, 134, LW - 20, 60);
  add(`<div class="lb" style="left:${L + 10}px;top:203px">LAST 6 S</div><div class="lb" style="left:${L + 150}px;top:203px">VMAX 145 KM/H</div>`);

  panel(L, 230, LW, 118, 'ENERGY', '02');
  const batt = add(`<div class="big" style="left:${L + 10}px;top:248px"></div>`);
  const cellsBar = [];
  for (let i = 0; i < 12; i++) cellsBar.push(add(`<div style="position:absolute;left:${L + 96 + i * 10.5}px;top:258px;width:7px;height:14px;background:${C.faint}"></div>`));
  add(`<div class="lb" style="left:${L + 10}px;top:280px">BATTERY SOC</div>`);
  const pw = {};
  [['DRAW', 'draw'], ['FUEL', 'cell'], ['TEMP', 'motor']].forEach(([k, key], i) => {
    add(`<div class="lb" style="left:${L + 10 + i * 72}px;top:300px">${k}</div>`);
    pw[key] = add(`<div class="mono" style="position:absolute;left:${L + 10 + i * 72}px;top:313px;font-size:11px;font-weight:600"></div>`);
  });

  panel(L, 356, LW, 196, 'SUSPENSION', '03');
  add(`<div class="lb" style="left:${L + 10}px;top:374px">WHEEL TRAVEL · COMPRESSION</div>`);
  const legChip = add(`<div class="chip g" style="left:${L + LW - 70}px;top:380px"></div>`);
  const legRows = LEGS.map((k, i) => {
    const y = 400 + i * 24;
    add(`<div class="lb" style="left:${L + 10}px;top:${y + 2}px;color:${C.dark}">${k}</div>`);
    add(`<div style="position:absolute;left:${L + 34}px;top:${y + 3}px;width:${LW - 90}px;height:5px;background:rgba(40,34,28,.08)"></div>`);
    const bar = add(`<div style="position:absolute;left:${L + 34}px;top:${y + 3}px;width:0;height:5px;background:${C.dark}"></div>`);
    const val = add(`<div class="mono" style="position:absolute;left:${L + LW - 46}px;top:${y}px;font-size:9px;font-weight:600;width:36px;text-align:right"></div>`);
    return {bar, val};
  });

  // ---------------------------------------------------------------- cột phải
  const R = 1356;
  const RW = 230;
  panel(R, 70, RW, 152, 'ATTITUDE', '04');
  const dial = canvas(R + 10, 88, 86, 86);
  const fl = {};
  [['RANGE', 'alt'], ['TORQUE', 'vs'], ['PITCH', 'pitch'], ['ROLL', 'roll']].forEach(([k, key], i) => {
    add(`<div class="lb" style="left:${R + 108}px;top:${92 + i * 20}px">${k}</div>`);
    fl[key] = add(`<div class="mono" style="position:absolute;left:${R + 150}px;top:${90 + i * 20}px;font-size:10px;font-weight:600;width:68px;text-align:right"></div>`);
  });
  const hold = add(`<div class="bt" style="left:${R + 10}px;top:194px;width:58px">LOCK</div>`);
  add(`<div class="lb" style="left:${R + 76}px;top:199px">TARGET</div>`);
  add(`<div class="lb" style="left:${R + 130}px;top:199px">G LOAD</div>`);
  const air = add(`<div class="mono" style="position:absolute;left:${R + 178}px;top:196px;font-size:9px;font-weight:600"></div>`);

  panel(R, 230, RW, 76, 'ASSEMBLIES', '05');
  const btn = {};
  ASSEMBLIES.forEach(([k, txt], i) => {
    const x = R + 10 + (i % 4) * 53;
    const y = 250 + Math.floor(i / 4) * 24;
    btn[k] = add(`<div class="bt" style="left:${x}px;top:${y}px;width:${i >= 4 ? 70 : 49}px">${txt}</div>`);
    if (i >= 4) btn[k].style.left = `${R + 10 + (i - 4) * 74}px`;
    spots[k] = [(i >= 4 ? R + 10 + (i - 4) * 74 + 35 : x + 24), y + 8];
  });

  panel(R, 314, RW, 76, 'DISPLAY', '06');
  DISPLAY.forEach(([k, txt], i) => {
    const x = R + 10 + (i % 3) * 71;
    const y = 334 + Math.floor(i / 3) * 24;
    btn[k] = add(`<div class="bt" style="left:${x}px;top:${y}px;width:${i === 2 ? 70 : 66}px">${txt}</div>`);
    spots[k] = [x + 33, y + 8];
  });

  panel(R, 398, RW, 196, 'SUBSYSTEMS', '07');
  const subs = SUBSYS.map(([k, sub], i) => {
    const y = 420 + i * 24;
    add(`<div class="mono" style="position:absolute;left:${R + 10}px;top:${y}px;font-size:7.5px;color:${C.mute}">0${i + 1}</div>`);
    add(`<div style="position:absolute;left:${R + 26}px;top:${y - 1}px;font-size:8px;font-weight:700;letter-spacing:1px">${k}</div>`);
    add(`<div class="lb" style="left:${R + 26}px;top:${y + 9}px;font-size:6.5px">${sub}</div>`);
    return add(`<div class="chip" style="left:${R + RW - 64}px;top:${y + 1}px;width:54px;justify-content:center"></div>`);
  });

  // ---------------------------------------------------------------- nhãn chế độ bay và nhật ký bay
  const mode = add(`<div style="position:absolute;left:262px;top:742px;font-size:30px;font-weight:600;letter-spacing:.5px;color:${C.accent}"></div>`);
  const modeSub = add(`<div class="lb" style="left:263px;top:780px;color:${C.dark}"></div>`);
  add(`<div class="lb" style="left:263px;top:730px">DRIVE MODE</div>`);
  panel(250, 812, 1100, 74, 'MISSION LOG', '08');
  add(`<div style="position:absolute;left:262px;top:836px;width:26px;height:26px;border-radius:50%;background:${C.accent};display:grid;place-items:center;color:#fff;font-size:9px">❚❚</div>`);
  add(`<div style="position:absolute;left:300px;top:848px;width:1010px;height:2px;background:${C.faint}"></div>`);
  const prog = add(`<div style="position:absolute;left:300px;top:848px;width:0;height:2px;background:${C.accent}"></div>`);
  const knob = add(`<div style="position:absolute;left:300px;top:844px;width:10px;height:10px;margin-left:-5px;border-radius:50%;background:${C.accent}"></div>`);
  const logOp = add(`<div class="lb" style="left:700px;top:830px;color:${C.accent}"></div>`);
  const logT = add(`<div class="mono" style="position:absolute;left:300px;top:860px;font-size:8px;color:${C.mute}"></div>`);
  add(`<div class="lb" style="left:300px;top:830px">DEPLOY</div><div class="lb" style="left:1290px;top:830px">RTB</div>`);
  const markers = [];
  const setMarkers = (times, dur) => {
    for (const t of times) markers.push(add(`<div style="position:absolute;left:${300 + (t / dur) * 1010}px;top:843px;width:1px;height:12px;background:${C.mute}"></div>`));
  };

  // ---------------------------------------------------------------- chú thích có đường dẫn
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('width', '1600');
  svg.setAttribute('height', '900');
  svg.style.cssText = 'position:absolute;left:0;top:0;overflow:visible';
  ui.appendChild(svg);
  const calls = [];
  const callout = () => {
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
    line.setAttribute('fill', 'none');
    line.setAttribute('stroke', C.accent);
    line.setAttribute('stroke-width', '1');
    const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    dot.setAttribute('r', '3');
    dot.setAttribute('fill', C.accent);
    svg.append(line, dot);
    const box = add(`<div class="call"><b></b><span></span></div>`);
    return {line, dot, box};
  };
  for (let i = 0; i < 8; i++) calls.push(callout());

  const cur = add(`<svg class="cur" width="18" height="22" viewBox="0 0 18 22"><path d="M1 1 L1 17 L5 13 L8 20 L11 19 L8 12 L14 12 Z" fill="#fff" stroke="#1c1c1e" stroke-width="1.3" stroke-linejoin="round"/></svg>`);
  const ring = add(`<div class="ring"></div>`);

  const covered = (x, y) => x < 255 || x > 1345 || y < 64 || y > 800;
  const fmt = (n, d = 0) => Number(n).toFixed(d);
  const mmss = (s) => `00:${String(Math.floor(s)).padStart(2, '0')}`;

  function update(d) {
    // đầu trang
    liftVal.textContent = `${fmt(d.loadPct)}%`;
    ticks.forEach((n, i) => (n.style.background = i < (d.loadPct / 100) * 64 ? (i > 47 ? C.accent : C.dark) : C.faint));
    meta.rt.textContent = `00:00:${String(Math.floor(d.t)).padStart(2, '0')}`;
    meta.st.innerHTML = `<span style="color:${C.accent}">●</span> ${d.mode}`;
    // cánh
    beat.innerHTML = `${fmt(d.kmh)}<small>KM/H</small>`;
    amp.textContent = `${d.acc >= 0 ? '+' : ''}${fmt(d.acc, 1)}`;
    const {g, w, h} = wave;
    g.clearRect(0, 0, w, h);
    g.strokeStyle = C.line;
    g.beginPath();
    for (const k of [0.25, 0.5, 0.75]) {
      g.moveTo(0, h * k);
      g.lineTo(w, h * k);
    }
    g.stroke();
    g.fillStyle = 'rgba(216,50,42,.1)';
    g.strokeStyle = C.accent;
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(0, h);
    d.waveHist.forEach((v, i) => g.lineTo((i / (d.waveHist.length - 1)) * w, h - v * (h - 4)));
    g.lineTo(w, h);
    g.closePath();
    g.fill();
    g.beginPath();
    d.waveHist.forEach((v, i) => {
      const x = (i / (d.waveHist.length - 1)) * w;
      const y = h - v * (h - 4);
      i ? g.lineTo(x, y) : g.moveTo(x, y);
    });
    g.stroke();
    // điện
    batt.innerHTML = `${fmt(d.soc)}<small>%</small>`;
    cellsBar.forEach((n, i) => (n.style.background = i < Math.round((d.soc / 100) * 12) ? C.green : C.faint));
    pw.draw.textContent = `${fmt(d.powerKW)} kW`;
    pw.cell.textContent = `${fmt(d.fuel, 1)} %`;
    pw.motor.textContent = `${fmt(d.tempC)} °C`;
    // chân
    legChip.textContent = d.legState;
    legChip.className = `chip ${d.legState === 'ACTIVE' ? '' : d.legState === 'DETACHED' ? 'o' : 'g'}`;
    legRows.forEach((r, i) => {
      const p = d.legLoad[i];
      r.bar.style.width = `${Math.min(1, Math.abs(p) / 120) * 140}px`;
      r.bar.style.background = Math.abs(p) > 40 ? C.accent : C.dark;
      r.val.textContent = d.legState === 'DETACHED' ? '—' : `${p >= 0 ? '+' : ''}${fmt(p)}mm`;
    });
    // bay
    {
      const {g, w, h} = dial;
      g.clearRect(0, 0, w, h);
      const cx = w / 2;
      const cy = h / 2;
      const r = w / 2 - 3;
      g.save();
      g.beginPath();
      g.arc(cx, cy, r, 0, Math.PI * 2);
      g.clip();
      g.fillStyle = '#f6f3ee';
      g.fillRect(0, 0, w, h);
      g.translate(cx, cy);
      g.rotate((-d.roll * Math.PI) / 180);
      g.fillStyle = 'rgba(216,50,42,.12)';
      g.fillRect(-r, d.pitch * 2.2, r * 2, r);
      g.strokeStyle = C.accent;
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(-r, d.pitch * 2.2);
      g.lineTo(r, d.pitch * 2.2);
      g.stroke();
      g.restore();
      g.strokeStyle = C.line;
      g.lineWidth = 1;
      for (const rr of [r, r * 0.66, r * 0.33]) {
        g.beginPath();
        g.arc(cx, cy, rr, 0, Math.PI * 2);
        g.stroke();
      }
      g.strokeStyle = C.dark;
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(cx - 18, cy);
      g.lineTo(cx - 6, cy);
      g.moveTo(cx + 6, cy);
      g.lineTo(cx + 18, cy);
      g.stroke();
    }
    fl.alt.textContent = `${fmt(d.range)} km`;
    fl.vs.textContent = `${fmt(d.torque / 1000, 1)} kN·m`;
    fl.pitch.textContent = `${d.pitch >= 0 ? '+' : ''}${fmt(d.pitch, 2)}°`;
    fl.roll.textContent = `${d.roll >= 0 ? '+' : ''}${fmt(d.roll, 2)}°`;
    hold.className = `bt${d.hold ? ' on' : ''}`;
    air.textContent = `${fmt(d.gLoad, 2)} G`;
    // nút
    for (const k in btn) btn[k].className = `bt${d.lit[k] ? ' on' : ''}`;
    subs.forEach((n, i) => {
      const [txt, kind] = d.subs[i];
      n.textContent = txt;
      n.className = `chip ${kind}`;
    });
    // chế độ + nhật ký
    mode.textContent = d.mode;
    modeSub.textContent = d.modeSub;
    const k = d.t / d.duration;
    prog.style.width = `${k * 1010}px`;
    knob.style.left = `${300 + k * 1010}px`;
    logOp.textContent = `OPERATOR · ${d.lastOp}`;
    logT.textContent = `${mmss(d.t)} / ${mmss(d.duration)}`;
    // chú thích
    calls.forEach((c, i) => {
      const a = d.callouts[i];
      const show = a && a.o > 0.02 && a.at && !covered(a.at[0], a.at[1]);
      c.line.style.opacity = c.dot.style.opacity = c.box.style.opacity = show ? a.o : 0;
      if (!show) return;
      const [x, y] = a.at;
      const lx = x + a.dx;
      const ly = y + a.dy;
      c.dot.setAttribute('cx', x);
      c.dot.setAttribute('cy', y);
      c.line.setAttribute('points', `${x},${y} ${lx},${ly} ${lx + (a.dx > 0 ? 24 : -24)},${ly}`);
      c.box.querySelector('b').textContent = a.name;
      c.box.querySelector('span').textContent = a.sub;
      c.box.style.left = `${a.dx > 0 ? lx + 28 : lx - 28}px`;
      c.box.style.top = `${ly - 13}px`;
      c.box.style.transform = a.dx > 0 ? '' : 'translateX(-100%)';
    });
    // con trỏ
    const cu = d.cursor;
    cur.style.transform = `translate(${cu.x}px,${cu.y}px) scale(${cu.press ? 0.88 : 1})`;
    ring.style.opacity = cu.ring;
    ring.style.left = `${cu.ringX}px`;
    ring.style.top = `${cu.ringY}px`;
    ring.style.transform = `scale(${1.6 - cu.ring * 0.6})`;
  }
  return {update, spots, setMarkers, covered, btn};
}
