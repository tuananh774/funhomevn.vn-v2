# Funhome Website — Làm lại từ đầu với file data mới

Toàn bộ hệ thống đã chuyển sang file data mới, file cũ không còn được dùng ở bất kỳ đâu.

| | |
|---|---|
| **File data mới** | `DATA BẢNG HÀNG FUNHOME WEBSITE` |
| **ID** | `19A2IGEe7qfgxme1OtqQ8tgNp7VK-9Bpbr3BSkaDBWsw` |
| **Chủ sở hữu** | tài khoản của anh (`taotuananh.work@gmail.com`) |
| **Dữ liệu** | 879 phòng · 40 toà · 6 quận · 624 phòng trống · 788 phòng có ảnh |
| **File đăng ký xem phòng** | [FUNHOME — Đăng ký từ Website](https://docs.google.com/spreadsheets/d/1DZ_CMfTBOt5M2X05AiXTfUdRQiiO6WmvwnhIxuB7Rbg/edit) |
| **File hồ sơ hợp đồng** | [FUNHOME — Hồ sơ ký hợp đồng từ Website](https://docs.google.com/spreadsheets/d/1TAN5ARHrYBv84bF7NvjaVDhdNVh6zg7GTtXrGfWkC_I/edit) |

> ⚠ Triển khai Apps Script bằng đúng tài khoản **taotuananh.work@gmail.com** — là chủ sở hữu cả
> file data lẫn file đăng ký. Deploy bằng Gmail khác thì phải chia sẻ quyền Người chỉnh sửa trước.

> File mới thuộc quyền sở hữu của anh, nên anh có toàn quyền sửa và gắn Apps Script trực tiếp vào —
> thuận tiện hơn hẳn so với file cũ.

---

## Thứ tự làm — 4 bước

### ✅ Bước 0 — Kiểm tra file data (đã xong sẵn)

File mới đã có đủ 3 cột ảnh do script cũ sinh ra: `ẢNH BÌA`, `LINK ẢNH TRỰC TIẾP`, `SỐ ẢNH`,
và tab `DANH SÁCH ẢNH THEO THƯ MỤC` báo **114/114 thư mục đọc được, không lỗi**.

**Không cần chạy lại script lấy ảnh.** Chỉ chạy khi anh thêm ảnh mới vào Drive sau này.

---

### 1️⃣ Cài script lấy ảnh — `FUNHOME-LINK-ANH.gs`

Cài sẵn để sau này thêm ảnh chỉ mất 1 cú bấm.

1. Mở file data mới → **Tiện ích mở rộng → Apps Script**
2. Xoá code mẫu → dán toàn bộ `FUNHOME-LINK-ANH.gs` → **Lưu**
3. Quay lại bảng hàng, **F5** → thanh menu hiện **🖼️ Funhome Ảnh**

Từ giờ, mỗi lần bỏ ảnh mới vào thư mục Drive: bấm **🖼️ Funhome Ảnh → 1. Lấy link ảnh trực tiếp**.

---

### 2️⃣ Cài API — `google-apps-script.gs`

👉 Làm theo file **`CAI-DAT-API.md`** (khoảng 7 phút, có hướng dẫn từng nút bấm).

Tóm tắt: script.google.com → Dự án mới → dán script → chạy hàm `kiemTra` để cấp quyền →
**Triển khai → Ứng dụng web** (*Thực thi: Tôi* · *Truy cập: Bất kỳ ai*) → copy link `/exec`.

Chạy hàm `kiemTra` phải ra:

```
Số phòng đọc được : 879
Số toà nhà        : 40
Số phòng đã có ảnh: 788
Dung lượng trả về : ~142 KB
```

Nếu có lỗi → chạy hàm **`chanDoan`**, nó in ra script đang mở file nào và file đó có tab gì.

---

### 3️⃣ ✅ Website đã cấu hình sẵn — không phải sửa gì

Toàn bộ đã ghi cứng trong `index.html`:

```js
"apiUrl":  "https://script.google.com/macros/s/AKfycbxhqrBqh3ceeyG5sZ80NZWALl8XaXW7kvfmLrUQCMdhxpfpe9ITFdsDdtxkNWUMuvyk/exec",
"hotline": "0919 293 277",
"zalo":    "https://zalo.me/4041451573256282071",     // Zalo OA
"email":   "contact.funhome@gmail.com",
"website": "Funhomevn.vn",
"fanpage": "https://www.facebook.com/profile.php?id=61576279531602&locale=vi_VN",
```

Kiểm tra API còn sống bằng cách mở link này trên trình duyệt:
[?action=trangthai](https://script.google.com/macros/s/AKfycbxhqrBqh3ceeyG5sZ80NZWALl8XaXW7kvfmLrUQCMdhxpfpe9ITFdsDdtxkNWUMuvyk/exec?action=trangthai)

---

### 4️⃣ Đưa lên mạng

https://app.netlify.com/drop → kéo thả `index.html` → gắn tên miền `funhomevn.vn` trong *Domain settings*.

Mở web, kéo tới mục **Danh sách phòng**: thấy **chấm xanh nhấp nháy** kèm
*"Đồng bộ trực tiếp từ bảng hàng · … · 879 phòng · 788 phòng có ảnh"* là xong toàn bộ.

---

## Làm thêm khi cần

| Việc | File hướng dẫn |
|---|---|
| Tự động nhắn Zalo ZNS cho khách + người dẫn | `HUONG-DAN.md` mục **B4** |
| Xem ai là người dẫn khách của từng toà | Chạy hàm `xemBangNguoiDan` |
| Gửi thử email thông báo | Chạy hàm `thuGuiThongBao` |
| Muốn web cập nhật ngay, không chờ 5 phút | Chạy hàm `xoaCache` |

---

## Về file cũ

Sau khi chạy thông bước 2 và thấy chấm xanh trên web, anh có thể yên tâm hạn chế quyền truy cập
file cũ (`BẢNG HÀNG FUNHOME 2026-2027 NEW`). Không còn chỗ nào trong hệ thống trỏ tới nó nữa —
tôi đã đổi sạch ID trong cả hai script và toàn bộ tài liệu.

**Một lưu ý về ảnh:** các link ảnh vẫn trỏ tới **thư mục Drive gốc** (thuộc tài khoản
`tuannguyen16.max@gmail.com`), không phụ thuộc file bảng hàng cũ. Nếu sau này anh muốn khoá luôn
các thư mục ảnh đó thì ảnh trên web sẽ mất — lúc đó cần copy ảnh sang Drive của Funhome rồi chạy lại
**🖼️ Funhome Ảnh → Xoá kết quả cũ, làm lại từ đầu**.
