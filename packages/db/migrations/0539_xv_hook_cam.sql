-- HOOK BỊ NGỌC CẤM THEO MÁY (19/12/2026, govcalcs: "đề sai luật sau 3 lượt: hook hứa điều thương hiệu không có" mỗi lượt Máy SX —
-- câu Ngọc chặn lúc sinh đề chỉ được nhớ trong một lượt vì đề không bao giờ được lưu, lượt sau máy bốc lại đúng câu đó).
-- may-dung.mts › xetHookNhuCham ghi; khoGocHook đọc gộp vào danh sách biChan (cấm hẳn cho máy theo mã QC và theo chữ).
CREATE TABLE IF NOT EXISTS xv_hook_cam (
  may_id integer NOT NULL REFERENCES xv_may(id),
  qc text NOT NULL,
  chu text,
  ly_do text,
  luc timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (may_id, qc)
);
