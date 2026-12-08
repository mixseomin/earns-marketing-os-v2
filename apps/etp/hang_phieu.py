"""HÀNG ĐỢI PHIẾU LÊN CAMP (card #1931, anh 28/11/2026 "Sao phải dừng … Phải tự cho vào hàng đợi"): phiếu gửi khi phim đang có phiếu cùng dạng chờ dựng
nằm 'xep' trong etp.phieu_len; etp.day_hang_phieu() (migration 0495) khởi dựng phiếu kế khi chỗ trống. Trigger đã đẩy ngay lúc phiếu trước rời 'dung';
dong-bo.py gọi chay(q) mỗi lượt 10 phút để thử lại khi máy dựng (mau_dung AD / dòng phim) còn bận lúc đó. Chỉ khởi DỰNG creative — không tạo / bật camp."""


def bu_plan():
    """PLAN TẠO MỚI etp2 — vòng bù sau dựng (anh 05/12/2026 "Fix lỗi ở phần Plan đang chạy lên camp"): phiếu của plan chết lúc dựng thì etp2 gửi phim kế tiếp
    cho đủ số camp anh đặt (etp2 src/lib/actions/etp-plan-moi.ts buPlanMoi — tự dừng 90 phút trước giờ chạy của plan). Nhịp này gọi để không phụ thuộc trang
    etp2 đang mở. Không chờ kết quả lâu: vòng bù có thể mất vài phút (chữ K máy sinh), hết 8 giây thì etp2 vẫn chạy tiếp phía sau."""
    import json, os, urllib.request
    k = os.environ.get("MOS2_AGENT_TOKEN", "")
    if not k: return "thiếu MOS2_AGENT_TOKEN"
    try:
        r = urllib.request.urlopen(urllib.request.Request("http://127.0.0.1:3880/api/hd/etp-plan-moi/buPlanMoi", data=json.dumps([k]).encode(),
                                                          method="POST", headers={"content-type": "application/json"}), timeout=8)
        kq = json.load(r).get("kq") or {}
        return kq.get("loi") or kq.get("ghi") or "?"
    except TimeoutError: return "đang bù (etp2 chạy tiếp)"
    except Exception as e: return ("đang bù (etp2 chạy tiếp)" if "timed out" in str(e) else f"lỗi gọi etp2: {e}")[:160]


# PHIẾU LỖI TẠM THỜI TỰ XẾP LẠI (anh 08/12/2026 "Ko có con nào sửa tự động à ?"): lỗi mạng / cổng ảnh 524 / quá hạn / chữ K chưa vào sổ (dong_phim nay tự
# nạp từ phiếu) → đưa phiếu về 'xep' cho day_hang_phieu dựng lại. Tối đa THU_PHIEU lượt mỗi phiếu, chờ 20 phút sau lỗi, chỉ phiếu 2 ngày gần nhất,
# chưa có camp. Phiếu của Plan Tạo mới (ai 'may-plan') KHÔNG xếp lại: bu_plan đã gửi phim thay → xếp lại sẽ thừa camp. Lỗi nội dung (logo không đọc được, poster 18+, phim nhóm gốc) KHÔNG xếp lại — chạy lại cũng trượt y như cũ.
THU_PHIEU = 3
LOI_TAM = r"không tải được tập|tai_tap|error code: 5[0-9][0-9]|\(5[0-9][0-9],|quá hạn|timed out|Connection (reset|refused|closed)|chưa có phim [0-9]+, không cắt"
SQL_XEP_LAI = f"""update etp.phieu_len set trang_thai = 'xep', lan_tu_thu = lan_tu_thu + 1, cap_nhat = now(),
    loi = 'tự xếp lại lần ' || (lan_tu_thu + 1) || ' sau lỗi: ' || left(coalesce(loi, ''), 300)
  where trang_thai = 'loi' and coalesce(ai, '') <> 'may-plan' and lan_tu_thu < {THU_PHIEU} and tao > now() - interval '2 days' and cap_nhat < now() - interval '20 minutes'
    and coalesce(array_length(camp_ids, 1), 0) = 0 and coalesce(loi, '') ~ $R${LOI_TAM}$R$ returning id"""


def chay(q):
    xl = [x for x in (q(SQL_XEP_LAI) or "").split() if x.isdigit()]
    so = int(q("select etp.day_hang_phieu()") or 0)
    con = int(q("select count(*) from etp.phieu_len where trang_thai = 'xep'") or 0)
    return {"xep_lai": xl, "khoi": so, "con_xep": con, "plan_bu": bu_plan()}
