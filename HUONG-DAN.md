# Website Funhome — Hướng dẫn cài đặt & bàn giao (bản 7)

> 🔄 **Đã chuyển sang file data mới** `DATA BẢNG HÀNG FUNHOME WEBSITE`
> (ID `19A2IGEe7qfgxme1OtqQ8tgNp7VK-9Bpbr3BSkaDBWsw`). Không còn chỗ nào trỏ tới file cũ.
> **Bắt đầu từ file `BAT-DAU-O-DAY.md`.**

> **Bản này đã có ảnh thật.** 788/879 phòng đã có ảnh nhúng sẵn trong `index.html`
> (748 ảnh khác nhau — 114/114 thư mục Drive đều quét thành công).
> Thông tin liên hệ đã cập nhật: hotline/Zalo **0919 293 277** · **contact.funhome@gmail.com** · **Funhomevn.vn**

| File | Công dụng |
|---|---|
| `index.html` | **Toàn bộ website** — 1 file duy nhất, mở bằng trình duyệt là chạy được ngay |
| `google-apps-script.gs` | Cầu nối giữa website và Google Sheet: lấy bảng hàng mới nhất, quét ảnh từ Drive, nhận đăng ký |
| `FUNHOME-LINK-ANH.gs` | Script riêng: kéo link ảnh trực tiếp từ Drive vào thẳng bảng hàng (mục B2) |
| `BAT-DAU-O-DAY.md` | **Đọc file này trước** — thứ tự 4 bước làm lại từ đầu |
| `CAI-DAT-API.md` | Hướng dẫn cài API từng bước |
| `HUONG-DAN.md` | File bạn đang đọc |
| `data.json` | Dữ liệu 879 phòng đã chuẩn hoá (dự phòng) |


## Website hoạt động theo 2 chế độ

**Chế độ 1 — Ngay bây giờ (chưa cần làm gì).** Dữ liệu 879 phòng **và ảnh thật của 764 phòng** đã nhúng sẵn
trong `index.html`. Website chạy được ngay, nhưng là bản chụp ngày 13/08/2026 — sửa bảng hàng sau đó web sẽ
không tự biết.

**Chế độ 2 — Sau khi cài Apps Script (10 phút).** Mỗi lần khách mở web, website tự gọi về Google Sheet:

- Lấy **bảng hàng mới nhất** — anh sửa giá hay đổi trạng thái phòng trong Sheet, web cập nhật theo, không cần build lại
- Lấy **ảnh thật** từ các thư mục Drive ở cột LINK ẢNH — hiện thành ảnh bìa trên thẻ phòng và thư viện ảnh bấm xem full
- **Đăng ký của khách** tự chảy về một Google Sheet riêng

Trong mục *Danh sách phòng* có một dòng nhỏ báo đang chạy chế độ nào:
chấm xanh nhấp nháy + *"Đồng bộ trực tiếp từ bảng hàng · 13/08 09:12 · 834 phòng có ảnh"* nghĩa là chế độ 2 đang chạy.

---

## A. Bước 1 — Điền thông tin liên hệ (2 phút)

Mở `index.html` bằng Notepad / VS Code, tìm dòng `const CONFIG =`. Sửa các giá trị:

```js
const CONFIG = {
  "hotline":   "0766 423 799",               // ← hotline chính thức của Funhome
  "zalo":      "https://zalo.me/0766423799",  // ← Zalo OA hoặc zalo.me/<số điện thoại>
  "zaloLabel": "0766 423 799",
  "email":     "cskh@funhome.vn",
  "office":    "Văn phòng Funhome — Hà Nội",
  "fanpage":   "",     // ← dán link fanpage Facebook của Funhome vào đây
  "apiUrl":    "",     // ← dán link Apps Script ở bước B vào đây
  "sheetUrl":  "",     // để trống là được, form sẽ dùng chung apiUrl
  "dataDate":  "13/08/2026"
};
```

> Tôi đang tạm để hotline là số anh Diệp Mạnh Hưng (QLVH) lấy từ tab nhân sự. **Anh nhớ đổi sang số hotline chính thức.**

---

## B. Bước 2 — Cài API để web tự cập nhật theo Google Sheet

👉 **Xem file riêng `CAI-DAT-API.md`** — có hướng dẫn từng bước kèm ảnh chụp màn hình cần bấm gì.

Tóm tắt: script.google.com → Dự án mới → dán `google-apps-script.gs` → chạy hàm `kiemTra` để cấp quyền →
Triển khai thành **Ứng dụng web** (Thực thi: *Tôi* · Truy cập: *Bất kỳ ai*) → copy link `/exec` →
dán vào `"apiUrl"` trong `index.html`.

Cài xong thì cùng lúc có cả 3 thứ: **dữ liệu + ảnh realtime**, **nhận đăng ký vào Sheet**,
và **thông báo cho người dẫn** (mục B3) / **Zalo ZNS** (mục B4).

> Không cần chạy `caiDatLanDau` nữa. Bảng hàng đã có sẵn cột `LINK ẢNH TRỰC TIẾP`, API đọc thẳng
> cột đó nên nhanh hơn nhiều so với quét lại 114 thư mục Drive mỗi ngày.

---

## B2. Cách nhanh hơn — chỉ cần kéo link ảnh sang bảng hàng (5 phút)

Nếu anh chỉ muốn **có ảnh thật** mà chưa cần dựng API realtime, dùng file **`FUNHOME-LINK-ANH.gs`**.
Script này mở từng thư mục Drive ở cột LINK ẢNH, lấy link trực tiếp của từng tấm ảnh, rồi ghi thẳng
vào bảng hàng thành 3 cột mới:

| Cột mới | Nội dung |
|---|---|
| `ẢNH BÌA` | Hiện luôn ảnh thu nhỏ **ngay trong Google Sheet** (dùng hàm `=IMAGE`) — nhân viên nhìn bảng hàng là thấy phòng |
| `LINK ẢNH TRỰC TIẾP` | Các link ảnh cách nhau bằng dấu phẩy — **website đọc đúng cột này** |
| `SỐ ẢNH` | Số ảnh lấy được của thư mục đó |

Ngoài ra script tạo thêm tab **`DANH SÁCH ẢNH THEO THƯ MỤC`** để anh soát: thư mục nào bao nhiêu ảnh, thư mục nào lỗi.

### Cách chạy

**Nếu anh có quyền sửa file bảng hàng:**

1. Mở bảng hàng → **Tiện ích mở rộng → Apps Script**
2. Xoá code mẫu, dán toàn bộ `FUNHOME-LINK-ANH.gs` vào → bấm Lưu
3. Quay lại bảng hàng, **tải lại trang (F5)** → trên thanh menu xuất hiện **🖼️ Funhome Ảnh**
4. Bấm **🖼️ Funhome Ảnh → 1. Lấy link ảnh trực tiếp** → cấp quyền khi Google hỏi
   (*Nâng cao → Đi tới … (không an toàn) → Cho phép* — bình thường vì đây là script của chính anh)
5. Chờ 2–4 phút. Xong sẽ có bảng thông báo: *"Đã quét 113 thư mục, lấy được 1.240 ảnh. 834/879 phòng đã có ảnh."*

> Nếu 113 thư mục quá nhiều và Google cắt ngang ở 6 phút, script sẽ báo *"tạm dừng"* — chỉ cần bấm
> **🖼️ Funhome Ảnh → 2. Chạy tiếp**. Nó nhớ chỗ đang dở, không quét lại từ đầu.

**Nếu anh không có quyền sửa file bảng hàng** (bản mới đã thuộc tài khoản của anh nên trường hợp này không còn xảy ra):
vào **script.google.com → Dự án mới**, dán file này, chọn hàm `layLinkAnh` → **Run**.
Script sẽ tự tạo một file mới tên *"Funhome — Link ảnh trực tiếp"* trong Drive của anh và ghi kết quả vào đó.

### Vài công tắc trong script

```js
var SO_ANH = 10;              // lấy tối đa 10 ảnh mỗi thư mục
var TU_MO_QUYEN_XEM = true;   // tự bật chia sẻ "Bất kỳ ai có đường liên kết" cho ảnh
var KIEU_LINK = 'thumbnail';  // đổi thành 'lh3' nếu muốn ảnh tải nhanh hơn
```

`TU_MO_QUYEN_XEM` khá quan trọng: trình duyệt của khách chỉ tải được ảnh khi ảnh ở chế độ *bất kỳ ai có đường liên kết*.
Script tự bật giúp anh với những ảnh mà tài khoản anh có quyền sửa. Với ảnh của tài khoản khác, nếu vẫn không hiện,
dùng menu **Kiểm tra quyền các thư mục** để biết thư mục nào cần chia sẻ lại.

Sau khi chạy xong: nếu anh đã cài API ở bước B thì website tự đọc cột `LINK ẢNH TRỰC TIẾP` và hiện ảnh ngay
(không cần quét Drive lần nữa, nên tải nhanh hơn). Nếu chưa cài API, nhắn tôi kèm câu *"lấy ảnh mới vào web"*,
tôi build lại `index.html` có sẵn ảnh nhúng trong.

---

## B3. Báo cho người dẫn khách đi xem phòng (đã làm sẵn trong Apps Script)

Mỗi khi có khách đặt lịch, script tự tra xem **toà đó ai là người dẫn khách đi xem**, rồi làm 2 việc:

**1. Ghi thẳng vào Google Sheet đăng ký** — thêm 3 cột:

| Cột | Nội dung |
|---|---|
| `Người dẫn xem` | Tên người phụ trách toà đó |
| `SĐT người dẫn` | Số điện thoại |
| `Nhắn Zalo` | Ô bấm được: **💬 Nhắn Minh Ánh** — click một phát là mở thẳng chat Zalo với người đó |

**2. Gửi email thông báo** về `contact.funhome@gmail.com` — email HTML có đầy đủ thông tin khách,
3 nút bấm **💬 Nhắn Zalo** · **📞 Gọi người dẫn** · **📞 Gọi khách**, kèm một đoạn tin nhắn mẫu
soạn sẵn để copy gửi cho người dẫn, và link mở đúng dòng trong Google Sheet.

### Script lấy người dẫn ở đâu?

Từ tab **`Người dẫnĐịa chỉ`** trong chính bảng hàng, theo thứ tự ưu tiên:

1. Cột **Người dẫn** + **SĐT** (cột F, G) — dùng trước
2. Nếu trống → cột **Quản Lý** (cột E), tra số trong bảng nhân sự bên phải
3. Nếu vẫn trống → hotline chung `0919 293 277`

Tôi đã đối chiếu với dữ liệu thật: **cả 40 toà đều tra ra đúng người và đúng số**. Anh sửa tab đó
lúc nào thì script cập nhật theo trong vòng 10 phút (có cache cho nhẹ).

### Kiểm tra trước khi dùng thật

Trong Apps Script, chạy 2 hàm này rồi xem **Nhật ký thực thi**:

- **`xemBangNguoiDan`** — in ra bảng *toà nhà → ai dẫn → số điện thoại*, và cảnh báo toà nào chưa gán
- **`thuGuiThongBao`** — gửi thử một email mẫu về hòm thư của anh để xem mail trông thế nào

### Muốn đổi email nhận thông báo

Sửa dòng này trong `google-apps-script.gs`, điền nhiều email thì cách nhau bằng dấu phẩy:

```js
var EMAIL_THONG_BAO = 'contact.funhome@gmail.com';
var HOTLINE_CHUNG   = '0919293277';
```

> **Một lưu ý thật:** Zalo cá nhân không cho điền sẵn nội dung tin nhắn qua đường link — bấm nút
> chỉ mở đúng cửa sổ chat với người đó. Vì vậy tôi để sẵn đoạn tin nhắn mẫu ngay trong email để anh
> copy dán vào, thao tác vẫn chỉ mất vài giây. Nếu sau này Funhome dùng **Zalo OA**, có thể nâng cấp
> thành gửi tin tự động hoàn toàn — lúc đó nhắn tôi.

---

## B4. Zalo OA — tự động nhắn tin cho khách và người dẫn

Anh đã có **Zalo OA bản nâng cao**, nên dùng được **ZNS (Zalo Notification Service)**: gửi tin tới
**bất kỳ số điện thoại nào**, khách không cần quan tâm OA trước. Mỗi tin có tính phí theo bảng giá ZNS.

Script sẽ gửi **2 tin cho mỗi lượt đăng ký**:

| Gửi cho | Nội dung |
|---|---|
| **Khách** | Xác nhận đã nhận lịch xem phòng, kèm tên + SĐT người sẽ dẫn đi xem |
| **Người dẫn** | Báo có lịch mới, kèm tên + SĐT khách, toà, phòng, giờ hẹn |

### Bước 1 — Tạo 2 template ZNS

Vào **ZNS Console** (`zns.oa.zalo.me`) → *Quản lý template* → tạo mới. Zalo duyệt thường trong ~1 ngày làm việc.

**Template 1 — gửi khách** (loại: *Xác nhận đặt lịch / Đặt chỗ*). Đặt đúng 7 tham số này:

`khach_hang` · `toa_nha` · `so_phong` · `thoi_gian` · `nguoi_dan` · `sdt_nguoi_dan` · `ma_dk`

> Nội dung gợi ý: *"Funhome đã nhận lịch xem phòng của anh/chị `<khach_hang>`. `<so_phong>` — `<toa_nha>`,
> thời gian `<thoi_gian>`. Người dẫn xem: `<nguoi_dan>` — `<sdt_nguoi_dan>`. Mã đăng ký `<ma_dk>`,
> đọc mã này khi đi xem để nhận gói vệ sinh phòng 200.000đ."*

**Template 2 — gửi người dẫn** (loại: *Thông báo*). Đặt đúng 7 tham số:

`nguoi_dan` · `khach_hang` · `sdt_khach` · `toa_nha` · `so_phong` · `thoi_gian` · `ma_dk`

> Nội dung gợi ý: *"`<nguoi_dan>` ơi, có khách đăng ký xem phòng qua website. Khách `<khach_hang>` —
> `<sdt_khach>`. `<so_phong>` — `<toa_nha>`, hẹn `<thoi_gian>`. Mã `<ma_dk>`. Nhờ anh/chị gọi xác nhận giúp."*

**Tên tham số phải trùng khít** với danh sách trên, không thì Zalo báo lỗi thiếu tham số.

### Bước 2 — Lấy khoá kết nối

Vào **developers.zalo.me** → ứng dụng của anh:

- **App ID** và **Secret Key** — trong phần *Thông tin ứng dụng*
- **Refresh token** — vào *Official Account → API Explorer*, chọn OA của Funhome, cấp quyền, Zalo trả về
  `access_token` và `refresh_token`. Copy **refresh_token** (chuỗi dài).

### Bước 3 — Điền vào Apps Script

```js
var ZALO_BAT            = true;
var ZALO_APP_ID         = '...';          // App ID
var ZALO_SECRET_KEY     = '...';          // Secret Key
var ZNS_TEMPLATE_KHACH  = '...';          // ID template 1
var ZNS_TEMPLATE_QUANLY = '...';          // ID template 2
var ZNS_MODE = 'development';             // để nguyên khi test, xoá thành '' khi chạy thật
```

Rồi mở hàm `luuRefreshToken`, dán refresh token vào biến `rt`, bấm **Run** một lần.

### Bước 4 — Chạy thử

Chạy hàm **`thuGuiZalo`** → mở **Nhật ký thực thi**. Nó in ra: lấy access token OK chưa, tra được ai là
người dẫn, và **nguyên văn phản hồi của Zalo**. Ở chế độ `development`, ZNS chỉ gửi tới số điện thoại của
tài khoản quản trị OA và **không mất phí** — rất hợp để test.

Chạy ngon rồi thì đổi `ZNS_MODE = '';` là bắt đầu gửi thật.

### Vài điều nên biết

- **Refresh token tự đổi mới sau mỗi lần dùng.** Script đã tự lưu lại token mới, anh không phải làm gì.
  Nhưng nếu OA không phát sinh đăng ký nào trong **hơn 3 tháng**, token hết hạn và phải lấy lại thủ công.
- Cột **`Zalo tự động`** trong Sheet ghi lại kết quả từng lượt: `✅` là gửi được, `❌ lỗi ...` kèm mã lỗi
  của Zalo. Email thông báo cũng hiện dòng này.
- **Gửi ZNS lỗi không làm hỏng đăng ký.** Dù Zalo có trục trặc, dòng vẫn được ghi vào Sheet và email vẫn gửi —
  nên không bao giờ mất lead.
- Nút "💬 Nhắn Zalo" trong Sheet và trong email **vẫn giữ nguyên** để dùng khi muốn nhắn tay.

> **Tôi cần nói thật một điểm:** tôi viết phần này theo tài liệu ZNS chuẩn của Zalo, nhưng trang tài liệu
> của Zalo không cho hệ thống của tôi đọc trực tiếp để đối chiếu từng tham số. Vì vậy hàm `thuGuiZalo`
> được viết để **in nguyên văn phản hồi của Zalo** — nếu có sai lệch tên trường nào, anh gửi tôi đúng dòng
> log đó, tôi sửa trong một lượt.

---

## C. Bước 3 — Đưa website lên mạng

**Nhanh nhất (2 phút, miễn phí):** vào https://app.netlify.com/drop → kéo thả file `index.html` vào → có ngay link
dạng `funhome-abc.netlify.app`. Vào *Domain settings* để gắn tên miền riêng (`funhomevn.vn`) — Netlify cấp
**SSL/HTTPS miễn phí**.

### Gói Free của Netlify có đủ không?

**Đủ thoải mái.** Netlify Free hiện dùng hệ thống **300 credit/tháng**, trong đó băng thông tốn khoảng
**20 credit/GB**, mỗi lần deploy tốn ~15 credit. Trừ vài lần deploy, anh còn khoảng **11–13 GB băng thông/tháng**.

Điểm quan trọng: **ảnh phòng tải thẳng từ Google Drive, không tính vào băng thông Netlify.** Netlify chỉ phải
tải đúng file `index.html` ~330 KB (nén lại còn khoảng 100 KB), và trình duyệt khách còn cache lại.

→ Tương đương khoảng **80.000 – 100.000 lượt xem trang mỗi tháng**. Với lưu lượng của Funhome hiện tại thì
còn rất xa mới chạm trần.

**Một cảnh báo thật:** nếu hết credit giữa tháng, Netlify **tạm dừng site** cho tới đầu chu kỳ sau chứ không
tính thêm tiền. Netlify có gửi email cảnh báo trước. Nếu sau này chạy quảng cáo mạnh và lo vượt trần, hai
lựa chọn: nâng gói Netlify, hoặc chuyển sang **Cloudflare Pages** (băng thông không giới hạn ở gói free) —
cùng một file `index.html`, chuyển mất 5 phút.

**Nếu Funhome đã có hosting:** đưa `index.html` cho bộ phận IT, upload vào thư mục gốc. Chỉ 1 file, không cần
database, không cần server.

---

## D. Đăng ký của khách lưu ở đâu?

**Hai file riêng biệt**, đều nằm trong Drive `taotuananh.work@gmail.com`:

| Loại | File |
|---|---|
| Đăng ký xem phòng | [FUNHOME — Đăng ký từ Website](https://docs.google.com/spreadsheets/d/1DZ_CMfTBOt5M2X05AiXTfUdRQiiO6WmvwnhIxuB7Rbg/edit) |
| Hồ sơ ký hợp đồng | [FUNHOME — Hồ sơ ký hợp đồng từ Website](https://docs.google.com/spreadsheets/d/1TAN5ARHrYBv84bF7NvjaVDhdNVh6zg7GTtXrGfWkC_I/edit) |

Lần đầu có khách đăng ký, script tự tạo một Google Sheet tên **“Funhome — Đăng ký từ Website”** trong Drive của
tài khoản đã deploy, gồm 2 tab:

- **Đăng ký xem phòng** — thời gian, mã, tên, SĐT, toà, phòng, ngày/giờ hẹn, ghi chú
- **Liên hệ ký hợp đồng** — thêm email, CCCD, thời hạn thuê, số người ở, thú cưng

Cột cuối *"Trạng thái xử lý"* để nhân viên tự điền: Mới / Đã gọi / Đã hẹn / Đã ký / Huỷ.
Muốn dùng file Sheet có sẵn thay vì file tự tạo: điền ID file đó vào `var ID_SHEET_DANG_KY` trong script.

---

## E. Một điểm dữ liệu cần anh kiểm tra

Trong bảng hàng, **99 Định Công Hạ (1) — phòng 604** đang ghi giá **480.000đ**. Nhiều khả năng là gõ thiếu số 0
(4.800.000đ). Website đang hiển thị phòng này là **"Liên hệ"** thay vì hiện giá sai — anh sửa lại trong Sheet là
web tự cập nhật đúng.

Ngoài ra website tự hiểu các quy ước trong cột **Trạng Thái**:

| Trong Sheet | Hiển thị trên web |
|---|---|
| `TRỐNG` | Trống — vào ở ngay *(nhãn xanh lá)* |
| `1/9 TRỐNG`, `1/8 TRỐNG`… | Trống từ 01/09 *(nhãn vàng)* |
| `DONE` | Đã cho thuê *(ẩn mặc định, bật lên bằng cách tắt "Chỉ hiện phòng còn trống")* |
| `Nhượng phòng` | Nhượng phòng |

---

## F. Website hiện có những gì

**Trang chủ**
- Thanh ưu đãi 200k chạy suốt đầu trang
- Hero có ảnh phòng thật xếp chồng + huy hiệu ưu đãi, ô tìm nhanh theo *quận / ngân sách / loại phòng*
- 4 số liệu: 879 phòng · 40 toà · 6 quận · 0đ phí môi giới
- 6 lý do chọn Funhome · **Quy trình 4 bước** kèm thời gian mỗi bước
- Khối ưu đãi 200k + bảng so sánh *Funhome vs môi giới*
- **Toà nhà đang còn nhiều phòng trống** — 8 thẻ có ảnh bìa, bấm vào lọc thẳng sang phòng của toà đó
- 10 câu hỏi thường gặp viết từ chính biểu phí trong bảng hàng

**Danh sách phòng**
- Thẻ phòng có **ảnh bìa thật**, giá nổi trên ảnh, số lượng ảnh, rê chuột đổi sang ảnh thứ hai
- Lọc: từ khoá, quận, toà nhà, khoảng giá, loại phòng, còn trống, cho nuôi thú cưng
- Sắp xếp: phù hợp nhất / giá tăng / giá giảm / diện tích lớn
- Tìm không dấu vẫn ra kết quả (gõ "linh nam" ra "Lĩnh Nam")
- Mặc định ẩn phòng đã cho thuê và rải đều các toà để trang đầu đa dạng
- Bấm vào thẻ → popup: **thư viện ảnh** (mũi tên trái/phải, dải ảnh nhỏ, bấm ảnh để phóng to toàn màn hình,
  điều khiển bằng phím ← → và Esc), giá, cọc, diện tích, nội thất, tiện ích & quy định,
  chi phí điện/nước/wifi/dịch vụ, link album Drive, link Google Maps

**3 nút CTA**
1. **Đăng ký lịch xem phòng** — chọn ngày (14 ngày tới) và khung giờ, kiểm tra số điện thoại, gửi xong sinh mã `FHxxxxx`
2. **Liên hệ ký hợp đồng** — thu sẵn CCCD, email, thời hạn thuê, số người ở, thú cưng
3. **Chat Zalo** — nút tròn cố định góc phải + đầu trang, chân trang, và trong từng phòng (tin nhắn tự điền sẵn số phòng, tên toà, giá)

**Promotion 200k** xuất hiện ở 7 vị trí: thanh đầu trang, huy hiệu trên hero, khối ưu đãi riêng, bảng so sánh,
popup chi tiết phòng, form đăng ký, và màn hình xác nhận sau khi gửi.

---

## G. Gợi ý làm tiếp

- Gắn Google Analytics / Facebook Pixel để đo bao nhiêu khách đăng ký
- Tự động gửi SMS/Zalo xác nhận cho khách ngay khi đăng ký
- Trang quản trị nội bộ để nhân viên xem và chia lead theo khu vực
- Đặt tên file ảnh trong Drive theo thứ tự (01, 02, 03…) để chọn được ảnh nào làm ảnh bìa
