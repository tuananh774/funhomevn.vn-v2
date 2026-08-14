# Cài API để website tự cập nhật ảnh + bảng hàng theo Google Sheet

Làm 1 lần, khoảng **7 phút**. Xong rồi thì mỗi lần anh sửa Sheet — đổi giá, đổi TRỐNG/DONE,
thêm ảnh mới — website tự đổi theo, không cần nhắn tôi build lại nữa.

Cần chuẩn bị: file `google-apps-script.gs` và file `index.html` trong bộ bàn giao.

> Script đã trỏ sẵn vào 2 file, không cần sửa gì thêm:
> - **Đọc bảng hàng:** `DATA BẢNG HÀNG FUNHOME WEBSITE` (`19A2IGEe...H55w`)
> - **Ghi đăng ký:** `FUNHOME — Đăng ký từ Website` (`1DZ_CMfTBOt5M2X05AiXTfUdRQiiO6WmvwnhIxuB7Rbg`)
>
> ⚠ **Bắt buộc:** phải triển khai Apps Script bằng chính tài khoản **taotuananh.work@gmail.com**
> (chủ sở hữu 2 file trên). Nếu dùng Gmail khác, hãy chia sẻ quyền **Người chỉnh sửa** file đăng ký
> cho tài khoản đó trước.

---

## Bước 1 — Tạo dự án Apps Script (2 phút)

1. Mở **https://script.google.com** → bấm **Dự án mới (New project)**
2. Đặt tên dự án là **Funhome Website API** (bấm vào chữ "Dự án không có tiêu đề" ở góc trên bên trái)
3. Xoá hết code mẫu trong ô soạn thảo
4. Mở file `google-apps-script.gs`, **copy toàn bộ**, dán vào
5. Bấm biểu tượng **đĩa mềm** để lưu

---

## Bước 2 — Chạy thử để cấp quyền (2 phút)

1. Ở thanh công cụ phía trên, chỗ ô chọn hàm, chọn **`kiemTra`** → bấm **Chạy (Run)**
2. Google hiện bảng xin quyền:
   - *Xem lại quyền (Review permissions)* → chọn tài khoản Google của anh
   - Hiện cảnh báo "Google chưa xác minh ứng dụng này" → bấm **Nâng cao (Advanced)**
   - → **Đi tới Funhome Website API (không an toàn)** → **Cho phép (Allow)**

   > Cảnh báo này là bình thường. "Ứng dụng chưa xác minh" chỉ có nghĩa là script do chính anh viết,
   > chưa nộp cho Google kiểm duyệt — không phải script lạ.

3. Mở **Nhật ký thực thi (Execution log)** ở dưới. Phải thấy đại khái:

```
Số phòng đọc được : 879
Số toà nhà        : 40
Số phòng đã có ảnh: 788
Số ảnh khác nhau  : 748
Dung lượng trả về : 142 KB
```

**Nếu dòng "Số phòng đã có ảnh" bằng 0** → bảng hàng chưa có cột `LINK ẢNH TRỰC TIẾP`.
Chạy script `FUNHOME-LINK-ANH.gs` (menu 🖼️ Funhome Ảnh) trước, rồi quay lại đây.

**Nếu báo lỗi bất kỳ** → chọn hàm **`chanDoan`** → Chạy → xem Nhật ký thực thi. Nó in ra script đang
mở file nào, file đó có những tab gì, tab bảng hàng có những cột gì. Nhìn log là biết ngay sai ở đâu
(xem mục *Lỗi hay gặp* ở cuối file này).

---

## Bước 3 — Triển khai thành Web app (2 phút)

1. Góc trên bên phải: **Triển khai (Deploy)** → **Tuỳ chọn triển khai mới (New deployment)**
2. Bấm biểu tượng **bánh răng** cạnh chữ "Chọn loại" → chọn **Ứng dụng web (Web app)**
3. Điền:

   | Mục | Chọn |
   |---|---|
   | Mô tả | `Funhome API v1` |
   | Thực thi với tư cách | **Tôi (Me)** |
   | Ai có quyền truy cập | **Bất kỳ ai (Anyone)** |

   > ⚠ Mục cuối rất quan trọng. Chọn "Chỉ mình tôi" thì trình duyệt của khách sẽ bị chặn,
   > website không lấy được dữ liệu.

4. Bấm **Triển khai** → copy đường link **Web app URL**, dạng:

```
https://script.google.com/macros/s/AKfycbx..................../exec
```

---

## Bước 4 — Dán link vào website ✅ ĐÃ LÀM SẴN

Từ bản này trở đi, link `/exec` của anh **đã được ghi cứng trong `index.html`** (dòng 976):

```js
"apiUrl": "https://script.google.com/macros/s/AKfycbxhqrBqh3ceeyG5sZ80NZWALl8XaXW7kvfmLrUQCMdhxpfpe9ITFdsDdtxkNWUMuvyk/exec",
```

Anh không phải sửa gì nữa — chỉ cần kéo thả `index.html` lên Netlify.

> Nếu sau này anh **tạo triển khai mới** (deployment mới, không phải phiên bản mới) thì link `/exec`
> sẽ đổi. Lúc đó gửi tôi link mới, hoặc tự sửa dòng 976.

---

## Bước 5 — Kiểm tra

Mở website, kéo xuống mục **Danh sách phòng**. Ngay bên phải tiêu đề có một dòng nhỏ:

- ⚪ *"Dữ liệu cập nhật ngày 13/08/2026"* → API **chưa** chạy, web vẫn dùng dữ liệu nhúng cứng
- 🟢 *"Đồng bộ trực tiếp từ bảng hàng · 13/08 21:00 · 879 phòng · 788 phòng có ảnh"* → **thành công**

Chấm xanh nhấp nháy là xong.

---

## Từ giờ, cập nhật ảnh thế nào?

**Thêm ảnh mới cho một phòng:**

1. Bỏ ảnh vào thư mục Drive của trục đó (như bình thường)
2. Mở bảng hàng → menu **🖼️ Funhome Ảnh → 1. Lấy link ảnh trực tiếp**
3. Xong. Website tự cập nhật trong vòng **5 phút**.

**Sửa giá / đổi trạng thái phòng:** chỉ cần sửa trong Sheet, không cần làm gì thêm.

Website nhớ dữ liệu trong **5 phút** cho nhẹ máy chủ. Muốn thấy thay đổi ngay lập tức:
vào Apps Script chạy hàm **`xoaCache`** rồi tải lại web.

---

## Lỗi hay gặp

**0. `Error: Không tìm thấy tab "Bảng Hàng Mới (Update 160726)" trong bảng hàng`**

Nghĩa là script mở được file nhưng trong file đó không có tab tên như vậy — **gần như chắc chắn là
đang mở nhầm file**. Chạy hàm **`chanDoan`** rồi đọc dòng *"Đang mở file"* và *"Link file"* trong log:

- **Nếu tên file lạ** (ví dụ *"Funhome — Link ảnh trực tiếp"* hoặc *"Bản sao của..."*) → sửa dòng
  `var ID_BANG_HANG` cho đúng. ID là đoạn nằm giữa `/d/` và `/edit` trên thanh địa chỉ khi mở bảng hàng.
  ID hiện tại phải là:

  ```js
  var ID_BANG_HANG = '19A2IGEe7qfgxme1OtqQ8tgNp7VK-9Bpbr3BSkaDBWsw';
  ```

- **Nếu đúng file rồi mà vẫn lỗi** → xem danh sách tab trong log, copy đúng tên tab dán vào
  `var TEN_TAB_HANG`. Hoặc gọn hơn: để trống `var TEN_TAB_HANG = '';` — script sẽ **tự dò** tab nào
  có cột *TOÀ NHÀ* và *Phòng*.

> Bản script mới nhất đã tự dò tab kể cả khi tên bị lệch dấu, thừa khoảng trắng, viết hoa, hay đổi
> ngày trong ngoặc (ví dụ đổi thành *Update 200826*). Nếu anh đang dùng bản cũ thì thay bằng bản mới
> là hết lỗi này.

**0b. Đã dán apiUrl, khách đăng ký được nhưng KHÔNG thấy dữ liệu trong Sheet**

> **Bản mới đã sửa gốc rễ vấn đề này.** Trước đây website gửi bằng POST kiểu `no-cors` — trình duyệt
> không đọc được phản hồi nên gửi hỏng cũng báo thành công. Giờ website gửi bằng **GET và đọc kết quả
> thật**: lưu được mới hiện màn hình thành công, không thì hiện cảnh báo đỏ kèm nút Zalo/hotline để
> khách không bị mất. **Bắt buộc phải Triển khai phiên bản mới** thì mới có nhánh xử lý này.

**Cách kiểm tra nhanh nhất:** mở link này trên trình duyệt (thay bằng link `/exec` của anh):

```
https://script.google.com/macros/s/AKfycbxhqrBqh3ceeyG5sZ80NZWALl8XaXW7kvfmLrUQCMdhxpfpe9ITFdsDdtxkNWUMuvyk/exec?action=trangthai
```

Nó trả về JSON cho biết: tài khoản nào đang chạy script, đang đọc file bảng hàng nào,
**2 file Sheet nhận đăng ký nằm ở đâu và đang có bao nhiêu dòng**. Nhìn là biết ngay đúng/sai.

Nếu vẫn chưa được, kiểm tra tiếp:

Website gửi form theo kiểu "gửi rồi thôi" (`no-cors`) — trình duyệt không đọc được phản hồi, nên
khách vẫn thấy màn hình thành công **kể cả khi script chưa nhận được gì**. Kiểm tra theo thứ tự:

1. **Chạy hàm `moFileDangKy`** → log in ra link file và số đăng ký đang có, kèm email tài khoản
   đang chạy script. File nằm trong Drive của **tài khoản đã bấm Triển khai** — nếu anh deploy bằng
   một Gmail khác thì file nằm ở Drive của tài khoản đó, không phải Drive anh đang mở.

2. **Chạy hàm `thuGuiDangKy`** → giả lập trọn vẹn một lượt khách đăng ký.
   - Sheet có thêm dòng mới → phần lưu dữ liệu hoàn toàn OK, lỗi nằm ở khâu website gọi tới script (xem bước 3).
   - Báo lỗi → gửi tôi nguyên văn dòng lỗi.

3. **Mở mục "Thực thi" (Executions) ở thanh bên trái Apps Script.** Đây là chỗ quyết định:
   - **Không có dòng `doPost` nào** → website chưa gọi tới được. Nguyên nhân gần như luôn là
     **triển khai cũ**: anh dán script mới nhưng chưa tạo phiên bản mới. Vào
     *Triển khai → Quản lý triển khai → bút chì → Phiên bản: **Phiên bản mới** → Triển khai*.
     Cũng kiểm tra lại mục *Ai có quyền truy cập* phải là **Bất kỳ ai**.
   - **Có dòng `doPost` màu đỏ (Failed)** → bấm vào xem lỗi, gửi tôi.
   - **Có dòng `doPost` màu xanh (Completed)** → dữ liệu đã vào rồi, chỉ là anh đang tìm nhầm chỗ.
     Dùng link ở bước 1.

4. Kiểm tra `index.html` đang chạy trên Netlify **đúng là bản đã dán apiUrl** chưa — hay bấm F12 →
   tab Console gõ `CONFIG.apiUrl` để xem giá trị thật đang chạy.

## Ba lỗi hay gặp khác

**1. Sửa code script rồi mà website không đổi gì**
Apps Script chỉ chạy phiên bản đã triển khai. Sau khi sửa code phải vào
**Triển khai → Quản lý triển khai → biểu tượng bút chì → Phiên bản: Phiên bản mới → Triển khai**.
Link `/exec` giữ nguyên, không phải dán lại vào `index.html`.

**2. Vẫn thấy chấm xám**
Mở thẳng link `/exec` trên trình duyệt. Phải ra một đống chữ JSON bắt đầu bằng `{"ok":true,"v":2,...`.
- Nếu hiện trang đăng nhập Google → bước 3 chọn sai mục "Ai có quyền truy cập", làm lại và chọn **Bất kỳ ai**.
- Nếu hiện `{"ok":false,"error":...}` → gửi tôi nguyên dòng lỗi đó.

**3. Ảnh không hiện dù đã có link**
Ảnh phải ở chế độ *Bất kỳ ai có đường liên kết — Người xem*. Script `FUNHOME-LINK-ANH.gs` tự bật
giúp với ảnh mà tài khoản anh có quyền sửa. Dùng menu **🖼️ Funhome Ảnh → Kiểm tra quyền các thư mục**
để biết thư mục nào còn thiếu.

---

## Vài điều đã tính sẵn cho anh

- **Dữ liệu trả về được nén còn 142 KB** thay vì ~2 MB. Nếu để nguyên dạng thô, khách dùng 3G sẽ phải
  chờ rất lâu. Script gộp các đoạn văn bản lặp lại (nội thất, dịch vụ, tiện ích) và chỉ gửi mã ảnh
  thay vì cả đường link dài.
- **Website luôn có dữ liệu dự phòng.** Nếu Apps Script lỗi hoặc quá tải, web tự quay về dùng dữ liệu
  nhúng sẵn trong file, khách vẫn xem phòng bình thường — chỉ là không có bản mới nhất.
- **Cùng một link `/exec` này** cũng là nơi nhận đăng ký của khách và gửi thông báo cho người dẫn
  (mục B3) và gửi Zalo ZNS (mục B4). Cài xong bước này là chạy được tất cả.
