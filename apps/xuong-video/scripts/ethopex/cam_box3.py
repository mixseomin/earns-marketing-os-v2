"""CẤM DỰNG VIDEO TRÊN BOX3 (anh 03/11/2026: "giờ đang treo cụ box3 của tao rồi. Tắt nó ngay" → "Cấm mày ren video trên box3").
Box3 chạy mos2 / etp / studio / Postgres cho cả nhà — một lượt cắt Ethopex (cat-cuoi-lo + cat-canh, ffmpeg 124% CPU) đẩy load lên 12 và treo máy.
Mọi script DỰNG / MÃ HOÁ video gọi cam() ngay đầu: trên box3 thì thoát luôn, không mã hoá gì. Đọc khung / cắt ảnh tĩnh / ffprobe không bị cấm.
Video dựng ở iMac (tho.py, máy chạy dòng phim) hoặc máy dựng Cloudflare (cloudflare/dung-video — studio đã dùng)."""
import os, socket, sys

# MỘT kết nối ssh dùng chung tới box3 (ControlMaster) cho mọi máy iMac gọi box3 (dong_phim, anh-tinh, dung-mau, hook_phim):
# mỗi câu SQL một ssh mới thì nhiều việc song song vượt MaxStartups của sshd box3 → "drop connection … Maxstartups", ssh mã 255
# (dòng phim 04/11/2026; máy dựng AD 29/11/2026 #179465 tai_tap lỗi). Cùng ControlPath với dong_phim → cả nhà chung một master.
SSH_O = ["-o", "ConnectTimeout=15", "-o", "ServerAliveInterval=20", "-o", "ControlMaster=auto",
         "-o", f"ControlPath={os.path.expanduser('~/.ssh/cm-etp-dong-%r@%h')}", "-o", "ControlPersist=10m"]
SSH = ["ssh", *SSH_O]
SCP = ["scp", *SSH_O]
RSYNC_E = ["-e", " ".join(["ssh", *SSH_O])]   # rsync -a <RSYNC_E> nguồn đích

def tren_box3():
    return socket.gethostname().split(".")[0] == "box3" or os.path.exists("/opt/earns-marketing-os-v2/.env.production")

def cam(viec="dựng video"):
    if tren_box3():
        print(f"CẤM {viec} trên box3 (anh 03/11/2026) — chạy ở iMac hoặc máy dựng Cloudflare", file=sys.stderr, flush=True)
        raise SystemExit(3)
