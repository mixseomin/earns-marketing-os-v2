# Kênh tin bóng đá hoạt hình đất sét (ưu tiên MU)

Kênh riêng, anh chốt 06/12/2026. Mỗi tin bóng đá có thật được kể thành **một video hài
bằng hành động**, khổ dọc 1080×1920, dài 20–30 giây. Kênh mẫu học theo là reel "Manchester
United this Season" của Body Animation (597K lượt xem).

## Luật anh chốt (đừng làm lệch)

0. **Không kể chuyện.** Tin bị nén thành MỘT tình huống: một khung cố định, một nhân vật,
   mỗi khoảng 1–1,6 giây đổi một trạng thái hoặc ăn một đòn mới, to dần, rồi lật cuối.
   Dài 12–15 giây. Mẫu đạt: `mau-cho-20261205.html` (COVENTRY WAITING FOR UNITED 😂).
   Hai bản 05/12 trước (chuỗi sự kiện xe → sân → bảng) bị chê là "thiên về kể truyện".
00. **MU luôn là nhân vật chính** (cầu thủ, HLV hoặc fan MU). Đội khác chỉ là vai phụ.
   Bản lấy cầu thủ Coventry làm trung tâm bị anh chửi. Mẫu chuẩn: `mau-mu-cho-thang-v2-20261206.html`
   (UNITED WAITING FOR A LEAGUE WIN 😂, bản 2). Bản 1 `mau-mu-cho-thang-20261205.html` bị chê "đơn điệu". `mau-cho-20261205.html` chỉ giữ để tham khảo khuôn.
0000. **Không đơn điệu** (anh chê bản 1 ngày 06/12/2026: chỉ một mình Bruno đổi dáng trên nền đứng yên).
   Trong cùng một khung phải có thêm: (a) vai phụ leo thang bằng nhân số (1 → 2 → cả đám) làm ngược
   với nhân vật chính, (b) một cú máy quay cận mặt ở nhịp 3, rung máy khi va chạm, đẩy chậm suốt,
   (c) dấu thời gian trôi (tờ lịch bay, sáng tối), (d) tiếng động `tieng-dong.py` theo đúng mốc nhịp,
   (e) lật cuối làm vai phụ đổ rạp. Vai phụ đội khác mặc áo màu trơn không huy hiệu, cấm màu đỏ của MU.
000. Xuất video xong phải **xoá khung PNG ngay trong cùng lệnh**. Ngày 06/12/2026, khung của
   6 bản (nhân đôi qua scratch-keep) làm đầy ổ iMac, máy không chạy nổi lệnh nào.

1. **Không lồng tiếng.** Người xem không cần nghe vẫn phải hiểu. Chữ trên hình chỉ là thanh
   tiêu đề, tỉ số và vài nhãn ngắn ("+3 HOURS", "STILL 18TH 😂").
2. **Tin chỉ là nội dung, cái gây cười là cách thể hiện.** Đừng kể lại tin. Mỗi tin cần một
   **gag hành động** chạy suốt video, ví dụ tin 05/12: chờ xe lâu tới mức râu Bruno dài chấm
   đất, và bộ râu đó đi theo Bruno tới cảnh cuối.
3. **Nhân vật làm trung tâm.** Mặt và dáng của người thật (cầu thủ, HLV, fan) chiếm phần lớn
   khung hình. Bối cảnh chỉ làm nền. Cảm xúc nằm ở con người.
4. **Theme đất sét stop-motion**, khác hẳn YNT (YNT là giấy cắt hoặc báo lá cải). Hai bản
   anh đã chê: hình vector tự vẽ và giấy cắt kiểu YNT.
5. Kịch bản không được tự bịa luật hài. Chuẩn hài là skill humor (bản gốc
   BaesTheorem/exobrain-harness) cộng phần video không lời của nhà ở iMac
   `/Users/htuan/.claude/skills/writing/humor/references/video-hai-hanh-dong.md`:
   một game, leo thang, một cận mặt, lật cuối, cổng soát 8 mục. Mỗi tin điền phiếu gag
   trước khi vẽ dáng.
6. Mọi chi tiết phải là sự thật (tỉ số, người ghi bàn, hạng). Gag được phóng đại, sự thật thì không.

- **Điệu cười riêng của kênh = điệu D, cười cù nách** (anh chọn 06/12/2026, đổi từ điệu A): tiếng cười lanh lảnh không nhịn được, hụt hơi, ré lên giữa các tràng "hihihi hahaha". Bản ngắn 1,5 giây đặt ngay sau một đòn trúng giữa phim, bản dài 3,5 giây đặt ở cú chốt cuối. Mọi tập dùng đúng hai tệp này (tai-san.json: cuoi/kenh-ngan.mp3, cuoi/kenh-dai.mp3), không sinh lại, không dùng điệu cười kênh khác. Sinh bằng ElevenLabs SFX qua cổng AI, mô tả: "a single cartoon character being tickled, helpless uncontrollable high-pitched giggling laugh, breathless squeals and gasps between giggles, hihihi hahaha, cannot stop laughing, dry studio recording, no music".

## Quy trình một tin

1. **Tin:** lấy kết quả hoặc sự kiện MU mới nhất, kiểm qua 2 nguồn (ESPN, NBC, Sky…).
2. **Gag:** điền phiếu gag (mục 5 của tài liệu video-hai-hanh-dong.md) và qua cổng soát 8/8.
   Bản 05/12 đầu tiên trượt mục 1 và 3: bảy trò rời nhau, không có game chung.
3. **Dáng:** liệt kê các dáng hành động cần dùng, rồi vẽ bằng `ve-dang.mts`:
   - Mỗi dáng được sửa từ ảnh gốc của vai, giá 111₫ một ảnh.
   - Vai mới chưa có ảnh gốc thì vẽ ảnh gốc theo phong cách
     `Handmade claymation stop-motion puppet…`, bám theo ảnh chân dung trên Wikipedia
     (`scripts/lich-su/kho-sinh.mts`, KHO_TEP = phong cách đất sét).
4. **Bối cảnh:** vẽ bằng `scripts/lich-su/giay/ve-giay.mts`, prompt mở bằng
   `Handmade claymation stop-motion miniature set…`, khổ 2:3. Giá khoảng 110₫ một ảnh.
5. **Tách nền:** chạy `scripts/lich-su/nen-trong.swift` trên iMac.
6. **Dựng:** chép `mau-mu-20261205.html`, viết lại hàm `ve(t)` theo từng cảnh.
   - Các hàm có sẵn: `s()` đặt nhân vật, `chip()` hiện nhãn, `bui()` tạo bụi "bụp", `setBg()` đặt nền.
   - Tài sản dùng chung lấy theo `tai-san.json` (R2).
7. **Xuất:** `node chup.mjs <trang> <thư-mục> video <giây>` chụp khung, rồi ghép bằng ffmpeg.
   Soát 12 khung trước khi gửi anh.

## Tài sản đã có (tai-san.json)

- **Vai:**
  - Bruno: gốc; ngồi; ngồi râu dài; chạy râu dài; sút râu dài; trượt gối râu dài; rơi râu dài.
  - Poch: gốc, lo, đắc ý, đẩy xe.
  - Cunha: gốc, giơ nắm đấm, sút.
  - Fan: gốc, giận, nằm chặn đường.
  - Cầu thủ Coventry: khởi động, ngủ, mộng du.
- **Bối cảnh:** cổng Carrington có xe buýt, trong xe buýt (hàng ghế trống), sân vận động lúc chiều tối.

## Tiền thật (06/12/2026)

- Ảnh gốc một vai theo chân dung: khoảng 683₫ (đường kho-sinh).
- Dáng sửa từ ảnh gốc: 111₫ (đường ve-dang).
- Tập mẫu 05/12 tốn khoảng 1.100₫ cho dáng, cộng 4.651₫ dựng bộ vai lần đầu.

## Bài học từ các bản anh chê

- Hình vector tự vẽ bằng SVG: "lởm".
- Kể tin bằng giọng phát thanh viên: "kể truyện thuần, không cười được".
- Giấy cắt kiểu YNT: "phải theme khác".
- Bản đạt hướng: đất sét, không lồng tiếng, hài bằng hành động.

## Soát phim trước khi gửi anh (06/12/2026)

Phim ghép xong → `python3 apps/xuong-video/scripts/tin-bong-da/goi-soat.py <phim.mp4> --ra <thư mục> --moc <giờ tiếng cười, phẩy cách>` → gọi agent `cham-kich-ban-hai` Phần B với thư mục đó + bảng dàn cảnh. PHẢI SỬA thì sửa rồi soát lại, ĐẠT mới gửi anh.

Cùng gói đó gọi THÊM một agent `cham-kich-ban-hai` MỚI chấm MÙ Phần C (tiếp nhận): chỉ đưa thư mục gói, KHÔNG đưa kịch bản. Agent kể lại phim + vì sao nhân vật cười; phiên gọi đối chiếu với kịch bản, điểm tiếp nhận < 8/10 là phải sửa dù Phần B đạt (anh 06/12/2026: bản 12 qua Phần B mà vẫn "hơi khó hiểu", "chưa rõ lý do Bruno cười lần 2 bằng video"). Kịch bản cũng qua khối TIẾP NHẬN (cổng T1–T5) trong Phần A trước khi trình anh.
Giờ mốc lấy theo dòng "Chỗ cắt máy dò được" trong `goi.md`, đừng cộng tay độ dài đoạn (bản 2: cộng tay ra 13,7 s, chỗ cắt thật 12,97 s).
Dàn cảnh: viết MỘT đoạn dàn cảnh cố định cho mỗi bối cảnh (ai ngồi đâu, ai cầm gì) và chép nguyên vào câu lệnh khung đầu + câu lệnh chuyển động của mọi cảnh cùng bối cảnh. Câu lệnh chuyển động không được giao cho nhân vật đồ vật ngoài vai ("đập vô lăng" làm Bruno thành tài xế).
Cảnh khớp miệng (`vx-mot --am`): khung đầu chỉ được có MỘT gương mặt rõ, là nhân vật phải cười / nói. Bản c7v2 (06/12) có Bruno và tài xế cùng rõ mặt → VideoExpress cho tài xế cười, Bruno vẫn tỉnh bơ. Người khác chỉ lộ tay / lưng, hoặc nhỏ, mờ, ngậm miệng.
