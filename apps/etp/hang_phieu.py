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


def chay(q):
    so = int(q("select etp.day_hang_phieu()") or 0)
    con = int(q("select count(*) from etp.phieu_len where trang_thai = 'xep'") or 0)
    return {"khoi": so, "con_xep": con, "plan_bu": bu_plan()}
