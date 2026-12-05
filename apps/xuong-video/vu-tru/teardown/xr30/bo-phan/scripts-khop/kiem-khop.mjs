#!/usr/bin/env node
// tra-repo-ok: mã dán keo nội bộ — đọc khoi trong chi-tiet.json, chia lưới 10 mm, dò chồng chéo + số khớp lệch.
// Dùng: node scripts-khop/kiem-khop.mjs          (exit 1 khi có lỗi)
//       node scripts-khop/kiem-khop.mjs --pha    (phá thử: đặt lại số cũ trước khi đối chiếu → phải ĐỎ)
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'
const DIR = path.dirname(fileURLToPath(import.meta.url))
const d = JSON.parse(fs.readFileSync(path.join(DIR, '..', 'chi-tiet.json'), 'utf8'))
const PHA = process.argv.includes('--pha')
const B = 10, X0 = 2100, X1 = 3300, Y0 = 0, Y1 = 1800, Z0 = 0, Z1 = 1500
const NX = (X1 - X0) / B, NY = (Y1 - Y0) / B, NZ = (Z1 - Z0) / B

const ma = []  // {id, ten, khoi, lap:Set}
for (const [k, v] of Object.entries(d)) if (Array.isArray(v)) v.forEach((c, i) => c.khoi && ma.push({ id: `${k}.${i + 1}`, c, khoi: structuredClone(c.khoi), lap: new Set(c.lap || []) }))
const tim = id => ma.find(m => m.id === id)

if (PHA) {  // số CŨ trước khi đối chiếu (05/12/2026): dầm ±700, càng 700/850, moay-ơ dày 160, ngàm rộng 120 sát moay-ơ
  tim('khung-xuong.1').khoi = [{ hop: { x: [2100, 3300], y: [600, 800], z: [550, 850] } }]
  tim('gam-cang.1').khoi = [{ cang_a: { x0: 2700, y: [730, 1430], z: [880, 970], rong: 380, chan: 80 } }]
  tim('mam.1').khoi = [{ ong: { a: [2700, 1475, 700], b: [2700, 1635, 700], r: [60, 210] } }]
  tim('dong-co-banh.5').khoi = [{ hop: { x: [2570, 2830], y: [1430, 1550], z: [870, 1010] } }]
}

// điểm (tâm ô) thuộc hình?
function trong(h, x, y, z) {
  if (h.hop) { const { x: a, y: b, z: c } = h.hop; return x >= a[0] && x < a[1] && y >= b[0] && y < b[1] && z >= c[0] && z < c[1] }
  if (h.ong) {
    const { a, b, r } = h.ong, v = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L2 = v[0] ** 2 + v[1] ** 2 + v[2] ** 2
    const w = [x - a[0], y - a[1], z - a[2]], t = (w[0] * v[0] + w[1] * v[1] + w[2] * v[2]) / L2
    if (t < 0 || t >= 1) return false
    const q = (w[0] - t * v[0]) ** 2 + (w[1] - t * v[1]) ** 2 + (w[2] - t * v[2]) ** 2
    return q >= r[0] ** 2 && q < r[1] ** 2
  }
  if (h.cang_a) {
    const { x0, y: yy, z: zz, rong, chan } = h.cang_a
    if (z < zz[0] || z >= zz[1]) return false
    for (const s of [-1, 1]) {   // mỗi chân = dải phẳng từ chốt (x0 ± rong/2, y0) tới khớp cầu (x0, y1), không đầu tròn
      const ax = x0 + s * rong / 2, ay = yy[0], vx = x0 - ax, vy = yy[1] - ay, L2 = vx * vx + vy * vy
      const t = ((x - ax) * vx + (y - ay) * vy) / L2
      if (t < 0 || t > 1) continue
      if ((x - ax - t * vx) ** 2 + (y - ay - t * vy) ** 2 <= (chan / 2) ** 2) return true
    }
    return false
  }
  throw new Error('hình lạ: ' + JSON.stringify(h))
}
function hop(h) {  // hộp bao để bớt việc
  if (h.hop) return [h.hop.x, h.hop.y, h.hop.z]
  if (h.ong) { const { a, b, r } = h.ong; return [0, 1, 2].map(i => [Math.min(a[i], b[i]) - r[1], Math.max(a[i], b[i]) + r[1]]) }
  const c = h.cang_a; return [[c.x0 - c.rong / 2 - c.chan, c.x0 + c.rong / 2 + c.chan], [c.y[0] - c.chan, c.y[1] + c.chan], c.z]
}

const chu = new Int16Array(NX * NY * NZ).fill(-1), dem = new Map(), ngoai = []
ma.forEach((m, mi) => {
  let n = 0
  for (const h of m.khoi) {
    const [bx, by, bz] = hop(h)
    const i0 = Math.max(0, Math.floor((bx[0] - X0) / B)), i1 = Math.min(NX, Math.ceil((bx[1] - X0) / B))
    const j0 = Math.max(0, Math.floor((by[0] - Y0) / B)), j1 = Math.min(NY, Math.ceil((by[1] - Y0) / B))
    const k0 = Math.max(0, Math.floor((bz[0] - Z0) / B)), k1 = Math.min(NZ, Math.ceil((bz[1] - Z0) / B))
    for (let i = i0; i < i1; i++) for (let j = j0; j < j1; j++) for (let k = k0; k < k1; k++) {
      const x = X0 + (i + .5) * B, y = Y0 + (j + .5) * B, z = Z0 + (k + .5) * B
      if (!trong(h, x, y, z)) continue
      n++
      const o = (i * NY + j) * NZ + k, cu = chu[o]
      if (cu < 0 || cu === mi) { chu[o] = mi; continue }
      const A = ma[cu], key = [A.id, m.id].sort().join(' × ')
      if (A.lap.has(m.id) || m.lap.has(A.id)) continue
      const e = dem.get(key) || { n: 0, p: [x, y, z] }; e.n++; dem.set(key, e)
    }
  }
  if (!n) ngoai.push(m.id)   // ngoài lưới góc — dung-khoi.py (build123d, cả xe) mới là chỗ dò chồng toàn xe
})

// số khớp: hai đầu một mối ghép phải cùng số
const kt = id => { const [k, i] = id.split('.'); return d[k][+i - 1].kich_thuoc }
const so = (id, khoa) => { const v = kt(id)[khoa]; if (typeof v === 'number') return v; const t = String(v); return +((t.match(/vòng\s*Ø\s*(\d+)/) || t.match(/Ø\s*(\d+)/) || [])[1]) }
const CAP = [
  ['tanh lốp = lòng vành', ['lop.5', 'đường kính tanh'], ['mam.11', 'đường kính ngoài']],
  ['bề rộng lốp = bề rộng lòng vành', ['lop.5', 'rộng'], ['mam.11', 'rộng']],
  ['khung trong = lòng trong tang trống', ['mam.2', 'đường kính ngoài'], ['mam.11', 'đường kính trong']],
  ['trục ra = lỗ moay-ơ', ['dong-co-banh.3', 'đường kính'], ['mam.1', 'lỗ tâm']],
  ['trục ra = lỗ khung trong', ['dong-co-banh.3', 'đường kính'], ['mam.2', 'lỗ tâm']],
  ['trục ra = lỗ đĩa phanh', ['dong-co-banh.3', 'đường kính'], ['dong-co-banh.4', 'lỗ tâm']],
  ['vòng bu-lông moay-ơ = khung trong', ['mam.1', 'bu-lông bích'], ['mam.2', 'lỗ bắt moay-ơ']],
  ['chốt càng trên = tai', ['gam-cang.1', 'lỗ chốt'], ['khung-xuong.4', 'lỗ chốt']],
  ['chốt càng dưới = tai', ['gam-cang.2', 'lỗ chốt'], ['khung-xuong.4', 'lỗ chốt']],
  ['bạc lót trong = chốt', ['gam-cang.4', 'đường kính trong'], ['khung-xuong.4', 'lỗ chốt']],
  ['mắt giảm xóc = chốt tháp', ['giam-xoc.5', 'lỗ chốt'], ['khung-xuong.3', 'lỗ chốt']],
  ['vòng khoá tanh = vành ghép', ['lop.4', 'đường kính ngoài'], ['mam.5', 'đường kính ngoài']],
]
if (PHA) kt('mam.2')['lỗ tâm'] = 110
const lechSo = []
for (const [ten, [a, ka], [b, kb]] of CAP) { const x = so(a, ka), y = so(b, kb); if (!(x === y)) lechSo.push(`${ten}: ${a} ${ka}=${x} ≠ ${b} ${kb}=${y}`) }

// khối ↔ sổ: ống đơn phải khớp dày/rộng/dài + đường kính
const lechKhoi = []
for (const m of ma) for (const h of m.khoi) {
  if (!h.ong) continue
  const { a, b, r } = h.ong, L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), k = m.c.kich_thuoc
  const dk = ['dày', 'rộng', 'dài'].find(x => typeof k[x] === 'number')
  if (dk && Math.abs(k[dk] - L) > Math.max(2, .02 * L) && m.khoi.length === 1) lechKhoi.push(`${m.id} ${dk} sổ ${k[dk]} ≠ khối ${Math.round(L)}`)
  const ok = ['đường kính ngoài', 'đường kính bích', 'đường kính'].find(x => typeof k[x] === 'number')
  const rMax = Math.max(...m.khoi.filter(x => x.ong).map(x => x.ong.r[1]))   // nhiều ống: so ống to nhất (thân), bỏ ống phụ / chốt
  if (ok && r[1] === rMax && Math.abs(k[ok] - 2 * r[1]) > 2) lechKhoi.push(`${m.id} ${ok} sổ ${k[ok]} ≠ khối ${2 * r[1]}`)
}

const loi = [...dem].map(([k, e]) => `CHỒNG ${k}: ${e.n * B ** 3 / 1e3 | 0} cm³ quanh (${e.p.map(Math.round).join(', ')})`)
console.log(`kiem-khop${PHA ? " (PHÁ THỬ — số cũ)" : ""}: ${ma.length} chi tiết có khối, lưới ${B} mm ở góc trước-trái (${ngoai.length} chi tiết ngoài góc — chồng cả xe: dung-khoi.py)`)
for (const s of [...loi, ...lechSo.map(s => 'SỐ ' + s), ...lechKhoi.map(s => 'KHỐI≠SỔ ' + s), ]) console.log('  ✗ ' + s)
const n = loi.length + lechSo.length + lechKhoi.length
console.log(n ? `ĐỎ: ${n} lỗi` : 'XANH: không chồng, số khớp đều khớp'); process.exit(n ? 1 : 0)
