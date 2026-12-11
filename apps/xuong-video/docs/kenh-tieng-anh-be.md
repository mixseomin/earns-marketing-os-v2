# Kênh YouTube "Mabel & Tup": tiếng Anh tình huống gia đình cho bé 3–10 tuổi

> Đổi 07/12/2026: nhân vật thật là gia đình GẤU con rối giấy (Mabel = Momo, Tup = Pip, Mama, Papa). Bảng gấu trúc đỏ bên dưới là bản nháp đầu, giữ để đối chiếu kịch bản.

Tham chiếu thị trường: Bluey (nhân vật bản quyền BBC/Ludo, KHÔNG dùng). Nhân vật dưới đây do nhà dựng riêng.

## Gia đình nhân vật (cố định mọi tập)

Loài: gấu trúc đỏ (red panda) — dễ nhận, khác hẳn họ chó của Bluey. Phong cách: 2D phẳng mềm, viền dày, màu ấm.

| Nhân vật | Tuổi | Hình nhận diện | Tính cách | Giọng |
|---|---|---|---|---|
| **Momo** | 6 | lông cam, khăn quàng vàng | tò mò, hay hỏi "Why?" | bé gái, rõ, chậm |
| **Pip** | 3 | nhỏ, lông cam nhạt, ôm thú bông cá voi | bắt chước chị, nói câu 2–3 từ | bé trai, vui |
| **Mama** | — | tạp dề xanh lá | dịu, dạy bằng câu hỏi | nữ, ấm |
| **Papa** | — | áo len kẻ đỏ, kính tròn | vui, hay giả vờ làm sai để bé sửa | nam, trầm, vui |

Nhà: căn nhà gỗ một tầng, 5 bối cảnh dùng lại: bếp, phòng tắm, phòng ngủ hai bé, phòng khách, sân sau.

## Khuôn một tập (3–5 phút)

1. Mở 10s: nhạc hiệu ngắn + tên tập.
2. Tình huống (2–3 phút): xung đột nhỏ trong nhà → giải quyết. 3–4 câu chính, mỗi câu lặp ≥ 3 lần trong ngữ cảnh.
3. Ôn 30s: "Let's say it together!" — từng câu chính hiện chữ to, nhân vật nói, ngừng 2s cho bé nhắc lại.
4. Kết 10s: Pip nói câu cuối tập cố định "Bye-bye, see you!".

Câu ≤ 6 từ, tốc độ ~100 từ/phút. Phụ đề song ngữ Anh–Việt (bản EN-only cho thị trường toàn cầu).

## 10 kịch bản tập đầu

| # | Tên tập | Tình huống | Câu chính |
|---|---|---|---|
| 1 | Brush Your Teeth | Pip không chịu đánh răng, Papa giả vờ đánh răng bằng lược | "Time to brush!" · "Up and down." · "Spit it out." · "All clean!" |
| 2 | Breakfast Time | Momo muốn ăn kem buổi sáng | "What do you want?" · "Can I have…?" · "Yes, please." · "No, thank you." |
| 3 | Tidy Up Toys | Đồ chơi bừa, Mama bày trò thi dọn | "Pick it up." · "Put it in the box." · "Where does it go?" · "All done!" |
| 4 | I'm Sorry | Pip làm đổ tháp gạch của Momo | "Are you okay?" · "I'm sorry." · "That's okay." · "Let's build again." |
| 5 | Sharing | Hai bé giành thú bông cá voi | "It's my turn." · "Your turn." · "Let's share." · "Thank you!" |
| 6 | Getting Dressed | Momo mặc ngược áo, Papa đội quần lên đầu | "Put on your shirt." · "It's backwards!" · "Shoes on." · "Ready to go!" |
| 7 | Bath Time | Pip sợ gội đầu | "Close your eyes." · "Bubbles!" · "Rinse, rinse." · "Nice and clean." |
| 8 | Bedtime | Momo chưa muốn ngủ, xin thêm một truyện | "It's bedtime." · "One more story?" · "Good night." · "Sweet dreams." |
| 9 | Helping Mama | Hai bé giúp nấu súp, đếm rau | "Can I help?" · "Wash the carrot." · "One, two, three." · "Smells good!" |
| 10 | Rainy Day | Mưa không ra sân được, cả nhà dựng lều trong phòng khách | "It's raining." · "Let's stay inside." · "What can we do?" · "This is fun!" |

## Các bước

1. Bộ nhân vật + 10 kịch bản — tệp này.
2. Tập thử 1 phút (tập 1, cảnh đánh răng): keyframe → video H3 → giọng `scripts/sinh-giong-tap.mts`, kiểm nhân vật `scripts/thu-nhan-vat.mts`; đo giá thật/phút. Tốn tiền video → báo giá trước.
3. Đạt → 5 tập đầu + dựng kênh (ảnh đại diện, banner thật) + đăng qua máy đăng chung.
4. Nhịp 2 tập/tuần + Shorts 30–60s cắt từ mỗi tập.

## CHUẨN SẢN XUẤT (chốt 07/12/2026, tập 1 "Brush Your Teeth" là bản mẫu)

Gốc: /Users/htuan/Me/GitHub/earns-marketing-os-v2/apps/xuong-video/giay-cat/ (iMac). Mọi tập dùng lại, không chép.

| Phần | Chuẩn | Tệp |
|---|---|---|
| Nhân vật | con rối giấy, mặt vẽ bằng mã; tư thế vay/chi/nam/danh/khoanh/ngoi | con-roi.mjs, mat.mjs, nhan-vat/<nv>/ |
| Giọng | giọng Anh bản xứ đã chốt, mỗi vai một giong.json; cười = cuoi-1/2 của chính vai | nhan-vat/<nv>/giong.json, doc-loi.mjs (+ Rhubarb khẩu hình) |
| Chữ | font Fredoka, màu thương hiệu, mọi chữ qua chu() — KHÔNG dấu câu cuối (luật Phòng Nội dung) | thuong-hieu/thuong-hieu.mjs, thuong-hieu.json |
| Nhạc | bài hát chủ đề d-hat.mp3; mở = câu hát đầu cắt ở chỗ ngắt thật (catNhac); nền ukulele lặp đoạn đều [9,0–18,8] có crossfade, vào chồng câu đầu; kết = câu cuối bài hát tới khi tự hết + nghỉ 1,5s; không lỗ im | tronNhac(), outroGiay() |
| Tiếng động | kho chung, khớp đồ vật theo giây; soatCam() kiểm im lặng | tieng-dong.mjs |
| Khuôn tập | 0–4s tựa + cả nhà vẫy · cảnh (mỗi câu chính lặp ≥3) · ôn "Let's say it together" chữ to + 2s cho bé nói · Tup "Bye-bye, see you" · logo + outro | canh/tap1-danh-rang.mjs |
| Độ dài | GIAY = mốc lời cuối + outroGiay() (≈5,8s), không cắt cứng | |

Duyệt thứ mới (nhân vật / bối cảnh / đồ vật): máy gửi ảnh ghép lên Telegram của anh bằng `guiAnh()` (scripts/lich-su/tg-duyet.mjs, bot mine-tg); anh reply "Duyệt" / "Không …" ngay dưới ảnh, máy đọc bằng `traLoi()` rồi mới đưa vào kho. Không cần anh ngồi phiên Claude.

Chạy một tập: `node giay-cat/doc-loi.mjs tai/mabel/tapN` (giọng) → `node giay-cat/canh/tapN-*.mjs --moc=...` (soát ảnh mốc) → `node giay-cat/canh/tapN-*.mjs` (xuất ra giay-cat/ra/).

Chi phí tập 1 (≈57s): giọng ~17 câu + tiếng động, dưới 5.000₫; nhạc chủ đề đã trả một lần (~19.500₫), các tập sau dùng lại = 0₫.

## Plan sản xuất hàng loạt

1. Khuôn tập từ kịch bản: tách phần chung của tap1 thành khuôn; mỗi tập mới chỉ là một tệp kịch bản (lời, cảnh, tư thế, tiếng động, câu ôn).
2. Viết lời tập 2–10 theo bảng 10 kịch bản, sinh giọng cả loạt (ước dưới 5.000₫/tập).
3. Bối cảnh mới: bếp, phòng ngủ, phòng khách, sân sau (ảnh nền + đồ vật).
4. Soát tự động mỗi tập: không lỗ âm, chữ không dấu cuối, chữ không tràn / che mặt, khẩu hình khớp.
5. Thumbnail + mô tả + Shorts 30–60s cắt từ phần ôn.
6. Đăng qua máy đăng chung (dang-may.mjs), nhịp 2 tập/tuần.

## Short từ tập ngang = REMIX trên YouTube (anh 11/12/2026, chuẩn cho MỌI kênh nội dung)
KHÔNG dựng video short mới. Tập ngang đã lên YouTube → `scripts/short-tu-ngang.mjs` (Máy SX gọi cuối mỗi lượt) chọn đoạn 15–50 giây theo phụ đề + viết tiêu đề, ghi lệnh `dang.remix { tu_dai, tu, den, chi_yt }` → máy đăng bấm Clips & Shorts trong YouTube Studio, YouTube tự cắt và gắn link sang tập gốc. Sổ: `kieu-sx.json › _short_ngang`. Máy đăng xen kẽ: vừa lên tập ngang thì lượt kế là Short.

Remix là DẠNG BÀI RIÊNG (anh 11/12/2026): chấm bằng `cham-dang.mjs › doRemix` (không góc / hook QC / ảnh / thumbnail, không gọi AI), suất đăng riêng 1 bài/ngày/kênh, không tính vào kho bài → Máy SX vẫn làm Short bình thường. Đăng xong máy kiểm trang Short có link sang video gốc.
