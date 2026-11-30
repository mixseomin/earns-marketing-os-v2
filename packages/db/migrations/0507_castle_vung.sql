-- HÀNG ĐỢI VÙNG lâu đài 3D (castle.on.tc) — 30/11/2026. Chia công trình thành VÙNG (mỗi mặt tường "khối#cạnh" + mỗi mái "khối#mai"),
-- mỗi vùng mang ảnh nhìn thấy nó, đi qua các BƯỚC (khung → bố cục → chi tiết); máy AI (apps/castle/scripts/chay-vung.mjs, iMac, chạy tay)
-- lấy từng vùng, xong bước nào ghi bước đó → hết quota / tiền thì vùng về 'tam_dung', lần chạy sau đi tiếp đúng bước dở, không làm lại.
-- Ghi: scripts/chia-vung.mjs (chia + gắn ảnh, KHÔNG đè tiến độ) · chay-vung.mjs (tiến độ). Đọc: castle-kenh GET /mp/vung → lớp 🧭 trên trang.
CREATE SCHEMA IF NOT EXISTS castle;
CREATE TABLE IF NOT EXISTS castle.vung (
  lau         text NOT NULL,
  id          text NOT NULL,                       -- 'way/223110823#3' (mặt) | 'way/223110823#mai' (mái)
  loai        text NOT NULL CHECK (loai IN ('mat', 'mai')),
  khoi        text NOT NULL,
  ten         text,
  thu_tu      int  NOT NULL DEFAULT 0,             -- thứ tự máy lấy (vùng nhiều ảnh, to, lệch nhiều lên trước)
  hinh        jsonb NOT NULL,                      -- mat: {a:[x,z], b:[x,z], n:[nx,nz], y0, y1} · mai: {v:[[x,z]…], y0, y1}
  anh         jsonb NOT NULL DEFAULT '[]',         -- [{tep, nguon, cach_m, goc_do, phu}] ảnh nhìn thấy vùng
  trang_thai  text NOT NULL DEFAULT 'chua' CHECK (trang_thai IN ('thieu_anh', 'chua', 'chuan_bi', 'cho', 'dang', 'tam_dung', 'dat', 'can_nguoi')),
  buoc        text,                                -- bước đang / sẽ làm
  buoc_xong   jsonb NOT NULL DEFAULT '{}',         -- {khung: {luc, diem, ghi}, bo_cuc: {...}} — bước có ở đây thì không làm lại
  diem        jsonb NOT NULL DEFAULT '{}',         -- số đo mới nhất (lệch DOM20, kiểm kê…)
  ghi_chu     text,
  so_luot     int NOT NULL DEFAULT 0,
  chi_usd     numeric(10, 4) NOT NULL DEFAULT 0,
  giu_boi     text,                                -- máy đang giữ vùng (hostname:pid) — chạy lại sau sập thì nhả
  cap_nhat    timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (lau, id)
);
CREATE INDEX IF NOT EXISTS vung_tt ON castle.vung (lau, trang_thai, thu_tu);
CREATE TABLE IF NOT EXISTS castle.vung_luot (     -- nhật ký từng lượt gọi máy / đo, để biết đã tiêu gì, sai gì
  id        bigserial PRIMARY KEY,
  lau       text NOT NULL,
  vung      text NOT NULL,
  buoc      text NOT NULL,
  model     text,
  vao       int, ra int,
  chi_usd   numeric(10, 4) NOT NULL DEFAULT 0,
  ket_qua   text NOT NULL,                         -- 'dat' | 'chua_dat' | 'loi' | 'het_quota' | 'bo'
  chi_tiet  jsonb NOT NULL DEFAULT '{}',
  luc       timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS vung_luot_vung ON castle.vung_luot (lau, vung, luc DESC);
