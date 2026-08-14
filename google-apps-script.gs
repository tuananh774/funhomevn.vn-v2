/**
 * ============================================================================
 *  FUNHOME — API cho website (dữ liệu realtime + ảnh phòng + nhận đăng ký)
 * ============================================================================
 *
 *  Script này làm 3 việc:
 *    1. Đọc bảng hàng trên Google Sheet  ->  website luôn hiển thị dữ liệu mới nhất
 *    2. Quét ảnh trong các thư mục Google Drive ở cột LINK ẢNH  ->  ảnh thật lên web
 *    3. Nhận đăng ký xem phòng / ký hợp đồng từ website  ->  ghi vào Google Sheet
 *
 *  Cách cài đặt: xem file HUONG-DAN.md, phần B. Chỉ mất khoảng 10 phút.
 * ============================================================================
 */

/* ----------------------------- CẤU HÌNH ---------------------------------- */

// ID của file bảng hàng (lấy từ đường link, đoạn nằm giữa /d/ và /edit)
var ID_BANG_HANG = '19A2IGEe7qfgxme1OtqQ8tgNp7VK-9Bpbr3BSkaDBWsw';

// Tên tab chứa bảng hàng.
// Để '' thì script tự dò tab nào có cột "TOÀ NHÀ" + "Phòng" — an toàn nhất nếu hay đổi tên tab.
var TEN_TAB_HANG = 'Bảng Hàng Mới (Update 160726)';

// Tên tab chứa địa chỉ / quận / người quản lý
var TEN_TAB_DIACHI = 'Người dẫnĐịa chỉ';

// Hai file Google Sheet nhận dữ liệu, đã tạo sẵn trong Drive taotuananh.work@gmail.com.
// Để '' thì script tự tạo file mới trong Drive của tài khoản chạy script.
var ID_SHEET_DANG_KY  = '1DZ_CMfTBOt5M2X05AiXTfUdRQiiO6WmvwnhIxuB7Rbg';   // Đăng ký xem phòng
var ID_SHEET_HOP_DONG = '1TAN5ARHrYBv84bF7NvjaVDhdNVh6zg7GTtXrGfWkC_I';   // Hồ sơ ký hợp đồng

// Gửi email xác nhận cho chính khách hàng (nếu khách có điền email)
var GUI_MAIL_CHO_KHACH = true;

// Email nhận thông báo mỗi khi có khách đăng ký.
// Điền được nhiều email, cách nhau bằng dấu phẩy. Để '' nếu không muốn nhận mail.
var EMAIL_THONG_BAO = 'contact.funhome@gmail.com';

// Hotline chung của Funhome (dùng khi toà nhà chưa gán được người dẫn)
var HOTLINE_CHUNG = '0919293277';
var ZALO_OA_LINK  = 'https://zalo.me/4041451573256282071';   // Zalo OA Funhome

/* ---------------------- ZALO OA / ZNS (tự động nhắn tin) -------------------
 * Bật sau khi đã tạo và được duyệt template ZNS. Xem HUONG-DAN.md phần B4.
 * -------------------------------------------------------------------------- */
var ZALO_BAT            = false;   // đổi thành true khi đã điền đủ 4 dòng dưới
var ZALO_APP_ID         = '';      // Zalo Developers -> Ứng dụng -> App ID
var ZALO_SECRET_KEY     = '';      // Zalo Developers -> Ứng dụng -> Secret Key
var ZNS_TEMPLATE_KHACH  = '';      // ID template ZNS gửi cho KHÁCH (xác nhận lịch)
var ZNS_TEMPLATE_QUANLY = '';      // ID template ZNS gửi cho NGƯỜI DẪN (báo lịch mới)

// Gửi ZNS ở chế độ nào: '' = gửi thật, 'development' = gửi thử (miễn phí,
// chỉ tới số điện thoại của tài khoản quản trị OA). Nên để 'development' lúc test.
var ZNS_MODE = 'development';

// Số ảnh tối đa lấy cho mỗi thư mục Drive
var SO_ANH_MOI_THU_MUC = 12;

/* ------------------------------------------------------------------------ */

var TEN_SHEET_XEM_PHONG = 'Đăng ký xem phòng';
var TEN_SHEET_HOP_DONG  = 'Liên hệ ký hợp đồng';
var TEN_TAB_CACHE_ANH   = '_CACHE_ANH';

var COT_XEM_PHONG = [
  ['thoigian','Thời gian gửi'], ['ma','Mã đăng ký'], ['ten','Họ và tên'], ['sdt','Số điện thoại'],
  ['email','Email'],
  ['toa','Toà nhà'], ['phong','Số phòng'], ['ngay','Ngày xem'], ['gio','Khung giờ'],
  ['ghichu','Ghi chú'],
  ['nguoiDan','Người dẫn xem'], ['sdtDan','SĐT người dẫn'], ['zalo','Nhắn Zalo'],
  ['znsKq','Zalo tự động'],
  ['uudai','Ưu đãi'], ['nguon','Nguồn'], ['trangthai','Trạng thái xử lý']
];
var COT_HOP_DONG = [
  ['thoigian','Thời gian gửi'], ['ma','Mã hồ sơ'], ['ten','Họ và tên'], ['sdt','Số điện thoại'],
  ['email','Email'], ['cccd','Số CCCD'], ['toa','Toà nhà'], ['phong','Số phòng'],
  ['ngay','Ngày nhận phòng'], ['thoihan','Thời hạn thuê'], ['songuoi','Số người ở'], ['pet','Thú cưng'],
  ['ghichu','Ghi chú'],
  ['nguoiDan','Người dẫn xem'], ['sdtDan','SĐT người dẫn'], ['zalo','Nhắn Zalo'],
  ['znsKq','Zalo tự động'],
  ['uudai','Ưu đãi'], ['nguon','Nguồn'], ['trangthai','Trạng thái xử lý']
];


/* ==================== TÌM ĐÚNG FILE VÀ ĐÚNG TAB ========================= */

function moBangHang() {
  try {
    return SpreadsheetApp.openById(ID_BANG_HANG);
  } catch (e) {
    var ss = SpreadsheetApp.getActiveSpreadsheet();   // script nằm trong chính file bảng hàng
    if (ss) return ss;
    throw new Error('Không mở được file bảng hàng (ID_BANG_HANG = "' + ID_BANG_HANG + '"). '
      + 'Kiểm tra lại ID, hoặc tài khoản đang chạy script chưa được chia sẻ file. Chi tiết: ' + e);
  }
}

/**
 * Tìm tab bảng hàng. Không bắt buộc trùng khít tên — Sheet hay bị thêm/bớt khoảng trắng,
 * đổi ngày trong ngoặc, hoặc khác kiểu bỏ dấu tiếng Việt.
 * Thứ tự: trùng khít -> trùng sau khi bỏ dấu -> tab nào có cột "TOÀ NHÀ" + "Phòng".
 */
function timTabHang(ss) {
  var cacTab = ss.getSheets();

  if (TEN_TAB_HANG) {
    var sh = ss.getSheetByName(TEN_TAB_HANG);
    if (sh) return sh;
    var muc = khongDau(TEN_TAB_HANG);
    for (var i = 0; i < cacTab.length; i++)
      if (khongDau(cacTab[i].getName()) === muc) return cacTab[i];
    for (var i2 = 0; i2 < cacTab.length; i2++)
      if (khongDau(cacTab[i2].getName()).indexOf('bang hang moi') > -1) return cacTab[i2];
  }

  // Không thấy theo tên -> tìm tab có đúng cấu trúc bảng hàng
  for (var k = 0; k < cacTab.length; k++) {
    if (cacTab[k].getLastRow() < 2 || cacTab[k].getLastColumn() < 6) continue;
    var td = cacTab[k].getRange(1, 1, 1, Math.min(cacTab[k].getLastColumn(), 20)).getDisplayValues()[0];
    var coToa = false, coPhong = false;
    for (var c = 0; c < td.length; c++) {
      var t = khongDau(td[c]);
      if (t === 'toa nha') coToa = true;
      if (t === 'phong') coPhong = true;
    }
    if (coToa && coPhong) return cacTab[k];
  }

  var ten = cacTab.map(function (x) { return '"' + x.getName() + '"'; }).join(', ');
  throw new Error('Không tìm thấy tab bảng hàng trong file "' + ss.getName() + '".\n'
    + 'Các tab đang có: ' + ten + '\n'
    + 'Cách xử lý: sửa dòng TEN_TAB_HANG cho khớp một trong các tên trên, '
    + 'hoặc để TEN_TAB_HANG = \'\' cho script tự dò. '
    + 'Chạy hàm chanDoan để xem script đang mở file nào.');
}

/** Tìm tab địa chỉ / người dẫn, cũng theo kiểu dò gần đúng. */
function timTabDiaChi(ss) {
  var sh = ss.getSheetByName(TEN_TAB_DIACHI);
  if (sh) return sh;
  var muc = khongDau(TEN_TAB_DIACHI), cacTab = ss.getSheets();
  for (var i = 0; i < cacTab.length; i++) {
    var t = khongDau(cacTab[i].getName());
    if (t === muc || t.indexOf('nguoi dan') > -1 || t.indexOf('dia chi') > -1) return cacTab[i];
  }
  return null;
}

/**
 * CHẨN ĐOÁN — chạy hàm này khi có lỗi. Nó in ra script đang mở file nào,
 * file đó có những tab gì, và tab bảng hàng có những cột gì.
 */
function chanDoan() {
  Logger.log('ID_BANG_HANG trong script : ' + ID_BANG_HANG);
  Logger.log('TEN_TAB_HANG trong script : "' + TEN_TAB_HANG + '"');
  var ss;
  try { ss = moBangHang(); }
  catch (e) { Logger.log('❌ ' + e); return; }

  Logger.log('Đang mở file             : "' + ss.getName() + '"');
  Logger.log('Link file                : ' + ss.getUrl());
  var cacTab = ss.getSheets();
  Logger.log('Số tab                   : ' + cacTab.length);
  cacTab.forEach(function (t, i) {
    Logger.log('   [' + i + '] "' + t.getName() + '"  —  ' + t.getLastRow() + ' dòng, '
      + t.getLastColumn() + ' cột');
  });

  var sh;
  try { sh = timTabHang(ss); }
  catch (e2) { Logger.log('❌ ' + e2); return; }
  Logger.log('→ Tab bảng hàng chọn được: "' + sh.getName() + '"');
  Logger.log('   Tiêu đề các cột       : '
    + sh.getRange(1, 1, 1, sh.getLastColumn()).getDisplayValues()[0].join(' | '));

  var dc = timTabDiaChi(ss);
  Logger.log('→ Tab địa chỉ            : ' + (dc ? '"' + dc.getName() + '"' : '❌ KHÔNG THẤY'));

  var coCotAnh = false;
  sh.getRange(1, 1, 1, sh.getLastColumn()).getDisplayValues()[0].forEach(function (h) {
    if (khongDau(h).indexOf('truc tiep') > -1) coCotAnh = true;
  });
  Logger.log('→ Cột LINK ẢNH TRỰC TIẾP : ' + (coCotAnh ? 'có ✅'
    : 'CHƯA CÓ ⚠ — chạy script FUNHOME-LINK-ANH.gs trước thì web mới có ảnh'));
}


/* ======================= 1. WEBSITE GỌI VÀO ĐÂY ========================== */

function doGet(e) {
  var p = (e && e.parameter) ? e.parameter : {};
  try {
    // Website gửi đăng ký bằng GET để ĐỌC ĐƯỢC kết quả trả về.
    // POST kiểu no-cors không đọc được phản hồi nên hỏng cũng không ai biết.
    if (p.action === 'dangky')    return traVe(xuLyDangKy(p), p.callback);
    if (p.action === 'trangthai') return traVe(trangThaiHeThong(), p.callback);
    if (p.action === 'anh')       return traVe(quetAnh(true), p.callback);
    return traVe(layDuLieu(p.moi === '1'), p.callback);
  } catch (err) {
    return traVe({ ok: false, error: String(err) }, p.callback);
  }
}

/** Mở link /exec?action=trangthai trên trình duyệt là thấy toàn bộ cấu hình đang chạy. */
function trangThaiHeThong() {
  var kq = { ok: true, thoigian: Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'dd/MM/yyyy HH:mm:ss') };
  try { kq.taiKhoanChayScript = Session.getEffectiveUser().getEmail(); } catch (e) { kq.taiKhoanChayScript = '?'; }
  try {
    var ss = moBangHang();
    kq.bangHang = { ten: ss.getName(), id: ss.getId(), tab: timTabHang(ss).getName() };
  } catch (e2) { kq.bangHang = 'LỖI: ' + String(e2).slice(0, 200); }
  try {
    var s1 = laySheetDangKy(TEN_SHEET_XEM_PHONG, COT_XEM_PHONG);
    kq.sheetXemPhong = { ten: s1.getParent().getName(), link: s1.getParent().getUrl(),
                         soDangKy: Math.max(s1.getLastRow() - 1, 0) };
  } catch (e3) { kq.sheetXemPhong = 'LỖI: ' + String(e3).slice(0, 200); }
  try {
    var s2 = laySheetDangKy(TEN_SHEET_HOP_DONG, COT_HOP_DONG);
    kq.sheetHopDong = { ten: s2.getParent().getName(), link: s2.getParent().getUrl(),
                        soHoSo: Math.max(s2.getLastRow() - 1, 0) };
  } catch (e4) { kq.sheetHopDong = 'LỖI: ' + String(e4).slice(0, 200); }
  kq.emailThongBao = EMAIL_THONG_BAO;
  kq.mailChoKhach  = GUI_MAIL_CHO_KHACH;
  kq.zaloTuDong    = ZALO_BAT;
  return kq;
}

/** Dữ liệu phòng + ảnh. Trả về dạng nén để web tải nhanh (v2). */
function layDuLieu(boQuaCache) {
  if (!boQuaCache) {
    var da = docCacheDai('funhome_data');
    if (da) { try { return JSON.parse(da); } catch (e) {} }
  }

  var ss = moBangHang();
  var sh = timTabHang(ss);

  var soDong = sh.getLastRow();
  var soCot  = Math.max(sh.getLastColumn(), 13);
  var vung   = sh.getRange(1, 1, soDong, soCot);
  var giatri = vung.getDisplayValues();
  var rich   = vung.getRichTextValues();

  var diachi = docDiaChi(ss);
  var anhCache = docCacheAnh();

  // Cột "LINK ẢNH TRỰC TIẾP" do FUNHOME-LINK-ANH.gs sinh ra
  var cotTrucTiep = -1;
  for (var c0 = 0; c0 < giatri[0].length; c0++)
    if (khongDau(giatri[0][c0]).indexOf('truc tiep') > -1) { cotTrucTiep = c0; break; }

  // --- từ điển để nén: chuỗi lặp lại chỉ lưu 1 lần ---
  var F = [], S = [], U = [], I = [], A = [], B = [], bIdx = {};
  var them = function (mang, gt) {
    var k = mang.indexOf(gt);
    if (k > -1) return k;
    mang.push(gt); return mang.length - 1;
  };

  var R = [], soPhongCoAnh = 0;
  for (var i = 1; i < giatri.length; i++) {
    var h = giatri[i];
    var toa = String(h[0] || '').trim();
    var so  = String(h[1] || '').trim();
    if (!toa || !so || so === '.') continue;

    // toà nhà (kèm người dẫn khách đi xem để web hiện ngay sau khi đăng ký)
    if (bIdx[toa] === undefined) {
      var da2 = diachi[chuanHoa(toa)] || {};
      var nd2 = timNguoiDan(toa);
      bIdx[toa] = B.length;
      B.push([toa, da2.quan || '', da2.diachi || toa, da2.map || '',
              nd2.ten || '', nd2.sdt || '']);
    }

    // ảnh: ưu tiên cột LINK ẢNH TRỰC TIẾP, chỉ lưu ID cho ngắn
    var dsAnh = [];
    if (cotTrucTiep > -1) {
      String(h[cotTrucTiep] || '').split(',').forEach(function (u) {
        var id = idThuMuc(u.trim());
        if (id && dsAnh.indexOf(id) < 0) dsAnh.push(id);
      });
    }

    // album (link thư mục Drive)
    var dsAlbum = [];
    for (var c = 11; c <= 12 && c < soCot; c++) {
      var url = layLink(rich[i][c]);
      if (!url) continue;
      var ten = String(h[c] || '').trim() || 'Ảnh phòng';
      dsAlbum.push(them(A, ten + '|' + url));
      if (!dsAnh.length) {
        var idtm = idThuMuc(url);
        (anhCache[idtm] || []).forEach(function (f) {
          var id2 = idThuMuc(f) || f;
          if (dsAnh.indexOf(id2) < 0) dsAnh.push(id2);
        });
      }
    }
    if (dsAnh.length) soPhongCoAnh++;

    R.push([
      bIdx[toa], so,
      String(h[2] || '').trim(),                    // trạng thái
      String(h[3] || '').trim(),                    // phân loại
      String(h[4] || '').trim(),                    // diện tích
      soTien(h[5]),                                 // giá
      String(h[6] || '').trim(),                    // cọc
      them(F, String(h[8]  || '').trim()),
      them(S, String(h[9]  || '').trim()),
      them(U, String(h[10] || '').trim()),
      dsAnh.slice(0, SO_ANH_MOI_THU_MUC).map(function (x) { return them(I, x); }),
      dsAlbum
    ]);
  }

  var kq = {
    ok: true, v: 2,
    capnhat: Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'dd/MM/yyyy HH:mm'),
    soPhong: R.length, soPhongCoAnh: soPhongCoAnh, soAnh: I.length,
    B: B, F: F, S: S, U: U, I: I, A: A, r: R
  };

  var chuoi = JSON.stringify(kq);
  luuCacheDai('funhome_data', chuoi, 300);
  return kq;
}

/* CacheService chỉ chứa 100KB mỗi ô -> cắt nhỏ ra nhiều ô rồi ghép lại */
function luuCacheDai(khoa, chuoi, giay) {
  try {
    var cache = CacheService.getScriptCache();
    var CHUNK = 90000, phan = [];
    for (var i = 0; i < chuoi.length; i += CHUNK) phan.push(chuoi.slice(i, i + CHUNK));
    if (phan.length > 40) return;                       // quá lớn thì thôi, khỏi cache
    var obj = { n: phan.length };
    phan.forEach(function (p, k) { obj[khoa + '_' + k] = p; });
    obj[khoa + '_n'] = String(phan.length);
    cache.putAll(obj, giay);
  } catch (e) {}
}

function docCacheDai(khoa) {
  try {
    var cache = CacheService.getScriptCache();
    var n = parseInt(cache.get(khoa + '_n'), 10);
    if (!n) return null;
    var keys = [];
    for (var i = 0; i < n; i++) keys.push(khoa + '_' + i);
    var m = cache.getAll(keys), out = '';
    for (var j = 0; j < n; j++) {
      if (!m[khoa + '_' + j]) return null;               // thiếu mảnh -> bỏ cache
      out += m[khoa + '_' + j];
    }
    return out;
  } catch (e) { return null; }
}

function xoaCache() {
  try {
    var cache = CacheService.getScriptCache();
    var n = parseInt(cache.get('funhome_data_n'), 10) || 0;
    var keys = ['funhome_data_n'];
    for (var i = 0; i < n; i++) keys.push('funhome_data_' + i);
    cache.removeAll(keys);
  } catch (e) {}
  Logger.log('Đã xoá cache. Lần tải tiếp theo sẽ đọc lại bảng hàng.');
}

function docDiaChi(ss) {
  var out = {};
  var sh = timTabDiaChi(ss);
  if (!sh) return out;
  var n = Math.min(sh.getLastRow(), 200);
  var v = sh.getRange(1, 1, n, 5).getDisplayValues();
  var rich = sh.getRange(1, 1, n, 5).getRichTextValues();
  var quan = '';
  for (var i = 1; i < v.length; i++) {
    var a = String(v[i][1] || '').trim();
    var b = String(v[i][2] || '').trim();
    if (!a) continue;
    if (a.toUpperCase() === 'QUẬN') { quan = hoaDau(b); continue; }
    out[chuanHoa(a)] = { quan: quan, diachi: b, map: layLink(rich[i][3]) || '' };
  }
  return out;
}


/* ==================== 2. QUÉT ẢNH TRONG GOOGLE DRIVE ===================== */

/**
 * Quét toàn bộ thư mục Drive ở cột LINK ẢNH, lưu danh sách ID ảnh vào tab _CACHE_ANH.
 * Chạy tay 1 lần sau khi cài, sau đó trigger hằng ngày tự chạy lại.
 */
function capNhatAnh() {
  var ss = moBangHang();
  var sh = timTabHang(ss);
  var soDong = sh.getLastRow(), soCot = Math.max(sh.getLastColumn(), 13);
  var rich = sh.getRange(1, 1, soDong, soCot).getRichTextValues();

  var ids = {};
  for (var i = 1; i < rich.length; i++)
    for (var c = 11; c <= 12 && c < soCot; c++) {
      var id = idThuMuc(layLink(rich[i][c]));
      if (id) ids[id] = true;
    }

  var danhSach = Object.keys(ids), ketQua = [], loi = 0;
  danhSach.forEach(function (id) {
    try {
      var fd = DriveApp.getFolderById(id);
      var it = fd.getFiles(), files = [];
      while (it.hasNext() && files.length < SO_ANH_MOI_THU_MUC * 2) {
        var f = it.next();
        var mt = f.getMimeType();
        if (mt && mt.indexOf('image/') === 0) files.push({ id: f.getId(), ten: f.getName() });
      }
      files.sort(function (a, b) { return a.ten.localeCompare(b.ten); });
      ketQua.push([id, fd.getName(), files.length,
                   files.slice(0, SO_ANH_MOI_THU_MUC).map(function (f) { return f.id; }).join(',')]);
    } catch (err) {
      loi++;
      ketQua.push([id, 'LỖI: ' + String(err).slice(0, 90), 0, '']);
    }
  });

  var ca = ss.getSheetByName(TEN_TAB_CACHE_ANH);
  if (!ca) { ca = ss.insertSheet(TEN_TAB_CACHE_ANH); ca.hideSheet(); }
  ca.clear();
  ca.getRange(1, 1, 1, 4).setValues([['ID thư mục', 'Tên thư mục', 'Số ảnh', 'Danh sách ID ảnh']])
    .setFontWeight('bold').setBackground('#1a56db').setFontColor('#ffffff');
  if (ketQua.length) ca.getRange(2, 1, ketQua.length, 4).setValues(ketQua);
  ca.setColumnWidth(1, 240); ca.setColumnWidth(2, 260);

  xoaCache();

  var tong = ketQua.reduce(function (t, r) { return t + r[2]; }, 0);
  var tb = 'Đã quét ' + danhSach.length + ' thư mục, tìm thấy ' + tong + ' ảnh.'
         + (loi ? ' Có ' + loi + ' thư mục không đọc được (chưa được chia sẻ quyền xem).' : '');
  Logger.log(tb);
  try { SpreadsheetApp.getActiveSpreadsheet().toast(tb, 'Funhome', 10); } catch (x) {}
  return tb;
}

function docCacheAnh() {
  var out = {};
  try {
    var ss = moBangHang();
    var ca = ss.getSheetByName(TEN_TAB_CACHE_ANH);
    if (!ca || ca.getLastRow() < 2) return out;
    ca.getRange(2, 1, ca.getLastRow() - 1, 4).getValues().forEach(function (r) {
      var ds = String(r[3] || '').split(',').filter(String);
      if (r[0] && ds.length) out[r[0]] = ds;
    });
  } catch (e) {}
  return out;
}

function quetAnh(chiTra) { return { ok: true, anh: docCacheAnh() }; }


/* ================= 3. NHẬN ĐĂNG KÝ TỪ WEBSITE (POST) ==================== */

function doPost(e) {
  var p = (e && e.parameter) ? e.parameter : {};
  try { return traVe(xuLyDangKy(p)); }
  catch (err) { return traVe({ ok: false, error: String(err) }); }
}

/**
 * Xử lý 1 lượt khách đăng ký — dùng chung cho cả GET và POST.
 * Ghi Sheet -> tra người dẫn -> gửi Zalo -> mail nội bộ -> mail xác nhận cho khách.
 */
function xuLyDangKy(d) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);

    if (!d.ten && !d.sdt) return { ok: false, error: 'Thiếu tên và số điện thoại.' };

    var laHopDong = String(d.loai || '').indexOf('hợp đồng') > -1;
    var cot = laHopDong ? COT_HOP_DONG : COT_XEM_PHONG;
    var sh  = laySheetDangKy(laHopDong ? TEN_SHEET_HOP_DONG : TEN_SHEET_XEM_PHONG, cot);

    if (!d.thoigian)
      d.thoigian = Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'dd/MM/yyyy HH:mm:ss');
    if (!d.ma) d.ma = 'FH' + String(new Date().getTime()).slice(-6);

    // người sẽ dẫn khách đi xem phòng của toà này
    var nd = timNguoiDan(d.toa);
    d.nguoiDan = nd.ten;
    d.sdtDan   = nd.sdt;
    d.zalo     = '';

    sh.appendRow(cot.map(function (c) { return c[0] === 'trangthai' ? 'Mới' : (d[c[0]] || ''); }));
    var dong = sh.getLastRow();
    sh.getRange(dong, 1, 1, cot.length).setBackground('#eef4ff');

    var cotZalo = viTriCot(cot, 'zalo');
    if (cotZalo && nd.sdt) {
      sh.getRange(dong, cotZalo)
        .setFormula('=HYPERLINK("' + linkZalo(nd.sdt) + '";"💬 Nhắn ' + (nd.ten || 'người dẫn') + '")')
        .setFontColor('#1a56db').setFontWeight('bold');
    }

    // Zalo ZNS tự động
    var kqZns = { text: 'Tắt', ok: false };
    if (ZALO_BAT) {
      try { kqZns = guiZaloTuDong(d, nd, laHopDong); }
      catch (e2) { kqZns = { text: '⚠ ' + String(e2).slice(0, 120), ok: false }; }
      var cotZns = viTriCot(cot, 'znsKq');
      if (cotZns) sh.getRange(dong, cotZns).setValue(kqZns.text);
    }

    // email nội bộ cho Funhome
    var loiMail = '';
    if (EMAIL_THONG_BAO) {
      try { guiMailThongBao(d, nd, laHopDong, sh, dong, kqZns); }
      catch (e3) { loiMail = String(e3).slice(0, 150); }
    }

    // email xác nhận cho chính khách hàng
    var mailKhach = 'không có email';
    if (GUI_MAIL_CHO_KHACH && d.email) {
      try { guiMailKhach(d, nd, laHopDong); mailKhach = 'đã gửi'; }
      catch (e4) { mailKhach = 'lỗi: ' + String(e4).slice(0, 120); }
    }

    return {
      ok: true, ma: d.ma, dong: dong,
      nguoiDan: nd.ten, sdtNguoiDan: nd.sdt,
      sheet: sh.getParent().getName(),
      mailKhach: mailKhach,
      zalo: kqZns.text,
      canhBao: loiMail ? ('Không gửi được mail nội bộ: ' + loiMail) : ''
    };
  } finally {
    try { lock.releaseLock(); } catch (x) {}
  }
}

function viTriCot(cot, khoa) {
  for (var i = 0; i < cot.length; i++) if (cot[i][0] === khoa) return i + 1;
  return 0;
}

function linkZalo(sdt) {
  return 'https://zalo.me/' + String(sdt).replace(/[^0-9]/g, '');
}


/* ---------- TRA NGƯỜI DẪN XEM PHÒNG THEO TOÀ NHÀ ---------- */
/**
 * Đọc tab "Người dẫnĐịa chỉ":
 *   cột B = tên toà, cột E = Quản lý, cột F = Người dẫn, cột G = SĐT người dẫn
 *   bảng nhân sự bên phải (cột I = tên, cột K = SĐT) dùng để tra SĐT của Quản lý
 * Ưu tiên "Người dẫn"; không có thì lấy "Quản lý"; không có nữa thì hotline chung.
 */
function timNguoiDan(tenToa) {
  var bang = bangNguoiDan();
  var k = chuanHoa(tenToa);
  var v = bang[k];
  if (!v) {                                  // dò gần đúng: "508 Láng" ~ "508 Đường Láng"
    var diemTot = 1, chon = null;            // cần ít nhất 2 từ chung mới nhận
    for (var key in bang) {
      var d = diemGiongToa(k, key);
      if (d > diemTot) { diemTot = d; chon = bang[key]; }
    }
    v = chon;
  }
  if (!v) return { ten: '', sdt: HOTLINE_CHUNG, vaiTro: 'Hotline Funhome' };
  if (v.danTen && v.danSdt) return { ten: v.danTen, sdt: v.danSdt, vaiTro: 'Người dẫn xem' };
  if (v.qlTen  && v.qlSdt)  return { ten: v.qlTen,  sdt: v.qlSdt,  vaiTro: 'Quản lý vận hành' };
  if (v.qlTen)              return { ten: v.qlTen,  sdt: HOTLINE_CHUNG, vaiTro: 'Quản lý vận hành (chưa có SĐT)' };
  return { ten: '', sdt: HOTLINE_CHUNG, vaiTro: 'Hotline Funhome' };
}

function bangNguoiDan() {
  var cache = CacheService.getScriptCache();
  var c = cache.get('funhome_nguoidan');
  if (c) { try { return JSON.parse(c); } catch (e) {} }

  var ss = moBangHang();
  var sh = timTabDiaChi(ss);
  var out = {};
  if (!sh) return out;

  var n = Math.min(sh.getLastRow(), 200);
  var v = sh.getRange(1, 1, n, 12).getDisplayValues();

  // bảng nhân sự: tên (cột I = index 8) -> SĐT (cột K = index 10)
  var nhanVien = [];
  for (var i = 1; i < v.length; i++) {
    var ten = tenNguoi(v[i][8]);
    var sd  = chuanSdt(v[i][10]);
    if (ten && sd) nhanVien.push({ ten: ten, sdt: sd });
  }

  for (var i = 1; i < v.length; i++) {
    var toa = String(v[i][1] || '').trim();
    if (!toa || toa.toUpperCase() === 'QUẬN') continue;
    var qlTen  = String(v[i][4] || '').trim();
    var danTen = String(v[i][5] || '').trim();
    var danSdt = chuanSdt(v[i][6]);
    var qlSdt = '';
    if (qlTen) {
      var kq = tenNguoi(qlTen);
      for (var t = 0; t < nhanVien.length; t++)                 // ưu tiên trùng khít
        if (nhanVien[t].ten === kq) { qlSdt = nhanVien[t].sdt; break; }
      if (!qlSdt)
        for (var t2 = 0; t2 < nhanVien.length; t2++)            // rồi mới khớp theo từ
          if (khopTen(nhanVien[t2].ten, kq)) { qlSdt = nhanVien[t2].sdt; break; }
    }
    out[chuanHoa(toa)] = { qlTen: qlTen, qlSdt: qlSdt, danTen: danTen, danSdt: danSdt };
  }
  try { cache.put('funhome_nguoidan', JSON.stringify(out), 600); } catch (e) {}
  return out;
}

function chuanSdt(v) {
  var s = String(v == null ? '' : v).trim();
  s = s.replace(/[.,]0+$/, '');            // 374759872.0 -> 374759872 (Sheet lưu dạng số)
  s = s.replace(/[^0-9]/g, '');
  if (!s) return '';
  if (s.indexOf('84') === 0 && s.length >= 11) s = '0' + s.slice(2);
  if (s.charAt(0) !== '0') s = '0' + s;
  return (s.length === 10 || s.length === 11) ? s : '';
}

/**
 * So khớp tên người. CỐ Ý GIỮ NGUYÊN DẤU: "Quảng" và "Quang" là hai người khác nhau,
 * bỏ dấu sẽ gộp nhầm thành một. Khớp khi tên ngắn là một dãy từ liên tiếp của tên dài
 * ("Mạnh Hưng" khớp "Diệp Mạnh Hưng", "Hoàng Long" khớp "Long"),
 * nhưng KHÔNG khớp kiểu chuỗi con ("An" không được khớp vào "Hoàng Long").
 */
function tenNguoi(s) {
  return String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();
}
function khopTen(a, b) {
  if (!a || !b) return false;
  if (a === b) return true;
  var wa = a.split(' '), wb = b.split(' ');
  var ngan = wa.length <= wb.length ? wa : wb;
  var dai  = wa.length <= wb.length ? wb : wa;
  for (var i = 0; i + ngan.length <= dai.length; i++) {
    var ok = true;
    for (var j = 0; j < ngan.length; j++) if (dai[i + j] !== ngan[j]) { ok = false; break; }
    if (ok) return true;
  }
  return false;
}

/** Chấm điểm giống nhau giữa 2 tên toà nhà (đã bỏ dấu). -1 = khác số nhà, chắc chắn không phải. */
function diemGiongToa(a, b) {
  var so = function (x) { var m = String(x || '').match(/\d+/); return m ? m[0] : ''; };
  var wa = a.split(' '), wb = b.split(' ');
  if (so(wa[0]) && so(wb[0]) && so(wa[0]) !== so(wb[0])) return -1;
  var d = 0;
  for (var i = 0; i < wa.length; i++) if (wb.indexOf(wa[i]) > -1) d++;
  return d;
}


/* ==================== ZALO OA — TỰ ĐỘNG GỬI TIN NHẮN ==================== */
/*
 * Dùng ZNS (Zalo Notification Service) của Zalo OA:
 *   - Gửi được tới BẤT KỲ số điện thoại nào, khách không cần quan tâm OA
 *   - Bắt buộc dùng template đã được Zalo duyệt trước
 *   - Mỗi tin có tính phí theo bảng giá ZNS
 */

var ZALO_URL_TOKEN = 'https://oauth.zaloapp.com/v4/oa/access_token';
var ZALO_URL_ZNS   = 'https://business.openapi.zalo.me/message/template';

/** Chạy 1 lần duy nhất: dán refresh token vào biến rt rồi bấm Run. */
function luuRefreshToken(refreshToken) {
  var rt = refreshToken || '';
  if (!rt) throw new Error('Dán refresh token vào biến rt trong hàm luuRefreshToken rồi chạy lại.');
  PropertiesService.getScriptProperties().setProperty('ZALO_REFRESH_TOKEN', rt.trim());
  CacheService.getScriptCache().remove('zalo_access_token');
  Logger.log('Đã lưu refresh token. Giờ chạy thử hàm thuGuiZalo.');
}

/**
 * Lấy access token còn hạn. Access token sống 1 tiếng, refresh token sống ~3 tháng
 * và ĐỔI MỚI SAU MỖI LẦN REFRESH — nên phải lưu lại ngay, không là mất kết nối.
 */
function zaloAccessToken() {
  var cache = CacheService.getScriptCache();
  var at = cache.get('zalo_access_token');
  if (at) return at;

  var props = PropertiesService.getScriptProperties();
  var rt = props.getProperty('ZALO_REFRESH_TOKEN');
  if (!rt) throw new Error('Chưa có refresh token. Chạy hàm luuRefreshToken trước.');
  if (!ZALO_APP_ID || !ZALO_SECRET_KEY) throw new Error('Chưa điền ZALO_APP_ID / ZALO_SECRET_KEY.');

  var res = UrlFetchApp.fetch(ZALO_URL_TOKEN, {
    method: 'post',
    headers: { 'secret_key': ZALO_SECRET_KEY },
    contentType: 'application/x-www-form-urlencoded',
    payload: { refresh_token: rt, app_id: ZALO_APP_ID, grant_type: 'refresh_token' },
    muteHttpExceptions: true
  });
  var j = {};
  try { j = JSON.parse(res.getContentText()); } catch (e) {}
  if (!j.access_token)
    throw new Error('Lấy access token thất bại: ' + res.getContentText().slice(0, 300));

  cache.put('zalo_access_token', j.access_token, 3000);          // 50 phút
  if (j.refresh_token) props.setProperty('ZALO_REFRESH_TOKEN', j.refresh_token);
  return j.access_token;
}

/** Chuyển 0919293277 -> 84919293277 (định dạng ZNS yêu cầu) */
function sdt84(s) {
  var p = String(s || '').replace(/[^0-9]/g, '');
  if (!p) return '';
  if (p.indexOf('84') === 0 && p.length >= 11) return p;
  if (p.charAt(0) === '0') p = p.slice(1);
  return '84' + p;
}

/** Gửi 1 tin ZNS. Trả về {ok, msg} */
function guiZNS(sdt, templateId, duLieu) {
  var phone = sdt84(sdt);
  if (!phone) return { ok: false, msg: 'thiếu số điện thoại' };
  if (!templateId) return { ok: false, msg: 'chưa điền template ID' };

  var body = {
    phone: phone,
    template_id: String(templateId),
    template_data: duLieu,
    tracking_id: 'FH' + new Date().getTime()
  };
  if (ZNS_MODE) body.mode = ZNS_MODE;

  var res = UrlFetchApp.fetch(ZALO_URL_ZNS, {
    method: 'post',
    headers: { 'access_token': zaloAccessToken() },
    contentType: 'application/json',
    payload: JSON.stringify(body),
    muteHttpExceptions: true
  });
  var t = res.getContentText(), j = {};
  try { j = JSON.parse(t); } catch (e) {}
  if (j.error === 0) return { ok: true, msg: 'msg_id ' + ((j.data && j.data.msg_id) || '') };
  return { ok: false, msg: 'lỗi ' + (j.error === undefined ? res.getResponseCode() : j.error)
                          + ': ' + (j.message || t.slice(0, 160)) };
}

/** Gửi cho cả khách và người dẫn. Trả về {text, ok} để ghi vào Sheet. */
function guiZaloTuDong(d, nd, laHopDong) {
  var thoiGian = ((d.ngay || '') + ' ' + (d.gio || '')).trim() || 'sẽ liên hệ xác nhận';
  var phong    = d.phong ? ('Phòng ' + d.phong) : 'Chưa chọn phòng';
  var toa      = d.toa || 'Funhome tư vấn';
  var ket = [];

  // 1) Gửi khách xác nhận lịch
  if (ZNS_TEMPLATE_KHACH && d.sdt) {
    var r1 = guiZNS(d.sdt, ZNS_TEMPLATE_KHACH, {
      khach_hang:    cat(d.ten, 60),
      toa_nha:       cat(toa, 60),
      so_phong:      cat(phong, 40),
      thoi_gian:     cat(thoiGian, 60),
      nguoi_dan:     cat(nd.ten || 'Nhân viên Funhome', 40),
      sdt_nguoi_dan: nd.sdt || HOTLINE_CHUNG,
      ma_dk:         d.ma || ''
    });
    ket.push('khách: ' + (r1.ok ? '✅' : '❌ ' + r1.msg));
  }

  // 2) Gửi người dẫn báo có lịch mới
  if (ZNS_TEMPLATE_QUANLY && nd.sdt) {
    var r2 = guiZNS(nd.sdt, ZNS_TEMPLATE_QUANLY, {
      nguoi_dan:  cat(nd.ten || 'Anh/chị', 40),
      khach_hang: cat(d.ten, 60),
      sdt_khach:  d.sdt || '',
      toa_nha:    cat(toa, 60),
      so_phong:   cat(phong, 40),
      thoi_gian:  cat(thoiGian, 60),
      ma_dk:      d.ma || ''
    });
    ket.push('người dẫn: ' + (r2.ok ? '✅' : '❌ ' + r2.msg));
  }

  if (!ket.length) return { text: 'Chưa cấu hình template', ok: false };
  var txt = (ZNS_MODE === 'development' ? '[THỬ] ' : '') + ket.join(' · ');
  return { text: txt, ok: txt.indexOf('❌') < 0 };
}

function cat(s, n) {
  s = String(s == null ? '' : s).trim();
  return s.length > n ? s.slice(0, n - 1) + '…' : s;
}

/** Chạy thử: gửi ZNS mẫu, in nguyên văn phản hồi của Zalo ra Nhật ký thực thi. */
function thuGuiZalo() {
  if (!ZALO_BAT) Logger.log('⚠ ZALO_BAT đang là false — bật lên rồi mới gửi thật được.');
  Logger.log('App ID: ' + ZALO_APP_ID + ' | Mode: ' + (ZNS_MODE || 'GỬI THẬT'));
  try {
    Logger.log('Access token: ' + zaloAccessToken().slice(0, 18) + '…  (OK)');
  } catch (e) { Logger.log('❌ ' + e); return; }

  var toa = 'Toà thử';
  try {
    var sh = timTabHang(moBangHang());
    toa = String(sh.getRange(2, 1).getDisplayValue() || toa).trim();
  } catch (e) {}

  var nd = timNguoiDan(toa);
  var d = { ten: 'Nguyễn Văn Test', sdt: HOTLINE_CHUNG, toa: toa, phong: '201A',
            ngay: 'Thứ 5, 14/08', gio: 'Chiều (14h – 17h)', ma: 'FHTEST' };
  Logger.log('Người dẫn: ' + nd.ten + ' — ' + nd.sdt);
  Logger.log(JSON.stringify(guiZaloTuDong(d, nd, false)));
}


/* ---------------------- EMAIL THÔNG BÁO CHO FUNHOME --------------------- */


function guiMailThongBao(d, nd, laHopDong, sh, dong, kqZns) {
  var tieuDe = (laHopDong ? '🖊️ Hồ sơ ký hợp đồng mới' : '📅 Lịch xem phòng mới')
    + ' — ' + (d.ten || '') + ' · ' + (d.sdt || '')
    + (d.toa ? ' · ' + d.toa : '');

  var linkSheet = sh.getParent().getUrl() + '#gid=' + sh.getSheetId() + '&range=A' + dong;
  var tinNhan = 'Chào ' + (nd.ten || 'anh/chị') + ', có khách đăng ký xem phòng qua website Funhome:\n'
    + '• Khách: ' + (d.ten || '') + ' — ' + (d.sdt || '') + '\n'
    + '• Phòng: ' + (d.phong ? 'phòng ' + d.phong + ' — ' : '') + (d.toa || 'chưa chọn toà') + '\n'
    + '• Hẹn: ' + (d.ngay || '') + ' ' + (d.gio || '') + '\n'
    + (d.ghichu ? '• Ghi chú: ' + d.ghichu + '\n' : '')
    + '• Mã đăng ký: ' + (d.ma || '') + ' (khách được tặng gói vệ sinh 200k)\n'
    + 'Nhờ anh/chị liên hệ khách xác nhận giúp ạ.';

  var o = function (nhan, gt) {
    return gt ? '<tr><td style="padding:7px 14px;color:#64748b;font-size:13px;white-space:nowrap">' + nhan
      + '</td><td style="padding:7px 14px;color:#0f172a;font-size:15px;font-weight:600">' + esc_(gt) + '</td></tr>' : '';
  };

  var html =
  '<div style="font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;background:#f7f9fc;padding:24px">'
  + '<div style="max-width:600px;margin:0 auto;background:#fff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0">'
  + '<div style="background:linear-gradient(135deg,#0b2545,#1a56db);padding:22px 26px;color:#fff">'
  +   '<div style="font-size:12px;letter-spacing:.1em;text-transform:uppercase;opacity:.8;font-weight:700">FUNHOME · Đăng ký từ website</div>'
  +   '<div style="font-size:21px;font-weight:800;margin-top:6px">'
  +     (laHopDong ? 'Hồ sơ ký hợp đồng mới' : 'Có khách đặt lịch xem phòng') + '</div>'
  + '</div>'
  + '<table style="width:100%;border-collapse:collapse">'
  +   o('Khách hàng', d.ten) + o('Điện thoại', d.sdt) + o('Toà nhà', d.toa || '(chưa chọn — nhờ tư vấn)')
  +   o('Phòng', d.phong) + o('Thời gian hẹn', (d.ngay || '') + ' · ' + (d.gio || ''))
  +   o('Thời hạn thuê', d.thoihan) + o('Số người ở', d.songuoi) + o('Thú cưng', d.pet)
  +   o('Email', d.email) + o('CCCD', d.cccd)
  +   o('Ghi chú', d.ghichu) + o('Mã', d.ma) + o('Gửi lúc', d.thoigian)
  +   o('Zalo tự động', kqZns && kqZns.text)
  + '</table>'
  + '<div style="margin:18px 26px;padding:16px;background:#f0f5ff;border:1px solid #dbe7fd;border-radius:12px">'
  +   '<div style="font-size:12px;font-weight:700;color:#1443a3;text-transform:uppercase;letter-spacing:.06em">Người dẫn khách đi xem</div>'
  +   '<div style="font-size:18px;font-weight:800;color:#0b2545;margin-top:5px">'
  +     esc_(nd.ten || 'Chưa gán') + ' <span style="font-size:13px;font-weight:600;color:#64748b">· ' + esc_(nd.vaiTro) + '</span></div>'
  +   '<div style="font-size:15px;color:#334155;margin-top:3px">' + esc_(nd.sdt) + '</div>'
  +   '<div style="margin-top:14px">'
  +     '<a href="' + linkZalo(nd.sdt) + '" style="display:inline-block;background:#0068ff;color:#fff;'
  +       'padding:11px 20px;border-radius:100px;font-weight:700;text-decoration:none;font-size:14px;margin-right:8px">💬 Nhắn Zalo</a>'
  +     '<a href="tel:' + esc_(nd.sdt) + '" style="display:inline-block;background:#1a56db;color:#fff;'
  +       'padding:11px 20px;border-radius:100px;font-weight:700;text-decoration:none;font-size:14px;margin-right:8px">📞 Gọi ngay</a>'
  +     '<a href="tel:' + esc_(d.sdt) + '" style="display:inline-block;background:#fff;color:#1443a3;border:1px solid #dbe7fd;'
  +       'padding:11px 20px;border-radius:100px;font-weight:700;text-decoration:none;font-size:14px">📞 Gọi khách</a>'
  +   '</div>'
  + '</div>'
  + '<div style="margin:0 26px 18px">'
  +   '<div style="font-size:12px;font-weight:700;color:#64748b;text-transform:uppercase;letter-spacing:.06em;margin-bottom:7px">Tin nhắn mẫu — copy gửi cho người dẫn</div>'
  +   '<pre style="white-space:pre-wrap;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:14px;'
  +     'font-size:13.5px;color:#334155;font-family:inherit;margin:0">' + esc_(tinNhan) + '</pre>'
  + '</div>'
  + '<div style="margin:0 26px 26px"><a href="' + linkSheet + '" style="color:#1a56db;font-weight:700;font-size:14px">📄 Mở dòng này trong Google Sheet →</a></div>'
  + '</div></div>';

  MailApp.sendEmail({
    to: EMAIL_THONG_BAO,
    subject: tieuDe,
    htmlBody: html,
    body: tinNhan + '\n\nZalo người dẫn: ' + linkZalo(nd.sdt) + '\nSheet: ' + linkSheet,
    name: 'Funhome Website'
  });
}

/* ---------------- EMAIL XÁC NHẬN GỬI CHO CHÍNH KHÁCH HÀNG ---------------- */

function guiMailKhach(d, nd, laHopDong) {
  var lich  = [d.ngay, d.gio].filter(function (x) { return x; }).join(' — ');
  var phong = d.phong ? ('Phòng ' + d.phong) : '';
  var noi   = [phong, d.toa].filter(function (x) { return x; }).join(' — ') || 'Funhome sẽ tư vấn phòng phù hợp';
  var web   = 'https://funhomevn.vn';

  var o = function (nhan, gt) {
    return gt ? '<tr><td style="padding:7px 0;color:#64748b;font-size:13.5px;white-space:nowrap;padding-right:18px">'
      + nhan + '</td><td style="padding:7px 0;color:#0f172a;font-size:15px;font-weight:650">' + esc_(gt) + '</td></tr>' : '';
  };

  var html =
  '<div style="font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;background:#f7f9fc;padding:24px">'
  + '<div style="max-width:580px;margin:0 auto;background:#fff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0">'
  + '<div style="background:linear-gradient(135deg,#0b2545,#1a56db);padding:26px;color:#fff">'
  +   '<div style="font-size:13px;letter-spacing:.14em;font-weight:800;opacity:.85">FUNHOME</div>'
  +   '<div style="font-size:22px;font-weight:800;margin-top:8px">'
  +     (laHopDong ? 'Đã nhận thông tin ký hợp đồng' : 'Đã nhận lịch xem phòng của bạn') + '</div>'
  + '</div>'

  + '<div style="padding:24px 26px 6px">'
  +   '<p style="margin:0 0 16px;font-size:15.5px;color:#334155">Chào <b>' + esc_(d.ten) + '</b>,<br>'
  +   'Funhome đã nhận được ' + (laHopDong ? 'thông tin ký hợp đồng' : 'đăng ký xem phòng')
  +   ' của bạn. Thông tin cụ thể:</p>'
  +   '<table style="width:100%;border-collapse:collapse">'
  +     o('Mã đăng ký', d.ma) + o('Phòng', noi) + o(laHopDong ? 'Ngày nhận phòng' : 'Thời gian hẹn', lich)
  +     o('Thời hạn thuê', d.thoihan) + o('Số điện thoại', d.sdt)
  +   '</table>'
  + '</div>'

  + '<div style="margin:18px 26px;padding:16px;background:#f0f5ff;border:1px solid #dbe7fd;border-radius:12px">'
  +   '<div style="font-size:12px;font-weight:800;color:#1443a3;text-transform:uppercase;letter-spacing:.06em">'
  +     'Người sẽ dẫn bạn đi xem phòng</div>'
  +   '<div style="font-size:17px;font-weight:800;color:#0b2545;margin-top:6px">' + esc_(nd.ten || 'Nhân viên Funhome') + '</div>'
  +   '<div style="font-size:15px;color:#334155;margin-top:2px">' + esc_(nd.sdt) + '</div>'
  +   '<div style="margin-top:14px">'
  +     '<a href="tel:' + esc_(nd.sdt) + '" style="display:inline-block;background:#1a56db;color:#fff;padding:11px 20px;'
  +       'border-radius:100px;font-weight:700;text-decoration:none;font-size:14px;margin-right:8px">📞 Gọi ngay</a>'
  +     '<a href="' + esc_(ZALO_OA_LINK) + '" style="display:inline-block;background:#0068ff;color:#fff;padding:11px 20px;'
  +       'border-radius:100px;font-weight:700;text-decoration:none;font-size:14px">💬 Chat Zalo Funhome</a>'
  +   '</div>'
  + '</div>'

  + '<div style="margin:0 26px 18px;padding:14px 16px;background:#fff8e6;border:1px solid #f0d99b;border-radius:12px;font-size:14.5px;color:#7a5c00">'
  +   'Bạn lưu mã <b>' + esc_(d.ma) + '</b> và đọc cho nhân viên khi ký hợp đồng để nhận '
  +   '<b>gói vệ sinh phòng 200.000đ</b> — ưu đãi dành riêng cho khách đăng ký qua website.'
  + '</div>'

  + '<div style="margin:0 26px 22px;padding:14px 16px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;font-size:14px;color:#334155">'
  +   'Funhome là đơn vị <b>trực tiếp vận hành</b> toà nhà. Bạn vui lòng làm việc thẳng với nhân viên Funhome, '
  +   'tránh giao dịch qua môi giới để không phát sinh chi phí ngoài hợp đồng.'
  + '</div>'

  + '<div style="padding:0 26px 26px;font-size:13px;color:#94a3b8;line-height:1.7">'
  +   'Funhome · Hotline ' + esc_(HOTLINE_CHUNG) + ' · <a href="' + web + '" style="color:#1a56db">funhomevn.vn</a><br>'
  +   'Email này được gửi tự động, bạn không cần trả lời.'
  + '</div>'
  + '</div></div>';

  MailApp.sendEmail({
    to: String(d.email).trim(),
    subject: (laHopDong ? '[Funhome] Đã nhận hồ sơ ký hợp đồng — mã ' : '[Funhome] Xác nhận lịch xem phòng — mã ') + d.ma,
    htmlBody: html,
    body: 'Chào ' + d.ten + ', Funhome đã nhận đăng ký của bạn. Mã: ' + d.ma
        + '. Phòng: ' + noi + '. Thời gian: ' + lich
        + '. Người dẫn: ' + (nd.ten || 'Nhân viên Funhome') + ' - ' + nd.sdt,
    name: 'Funhome',
    replyTo: EMAIL_THONG_BAO ? EMAIL_THONG_BAO.split(',')[0].trim() : undefined
  });
}

function esc_(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function laySheetDangKy(ten, cot) {
  var laHopDong = (ten === TEN_SHEET_HOP_DONG);
  var idFile = laHopDong ? ID_SHEET_HOP_DONG : ID_SHEET_DANG_KY;
  var khoaLuu = laHopDong ? 'ID_SHEET_HOP_DONG' : 'ID_SHEET_DANG_KY';
  var tenMoi = laHopDong ? 'FUNHOME — Hồ sơ ký hợp đồng từ Website' : 'FUNHOME — Đăng ký từ Website';

  var ss;
  if (idFile) {
    try {
      ss = SpreadsheetApp.openById(idFile);
    } catch (e) {
      throw new Error('Không mở được file "' + tenMoi + '" (' + khoaLuu + ' = "' + idFile
        + '"). Tài khoản đang chạy script (' + Session.getEffectiveUser().getEmail()
        + ') cần được chia sẻ quyền Người chỉnh sửa cho file này. Chi tiết: ' + e);
    }
  } else {
    var luu = PropertiesService.getScriptProperties().getProperty(khoaLuu);
    if (luu) { ss = SpreadsheetApp.openById(luu); }
    else {
      ss = SpreadsheetApp.create(tenMoi);
      PropertiesService.getScriptProperties().setProperty(khoaLuu, ss.getId());
      Logger.log('Đã tạo file: ' + ss.getUrl());
    }
  }

  var sh = ss.getSheetByName(ten);

  // Chưa có tab đúng tên -> xem có tab nào đã sẵn đúng dòng tiêu đề thì đổi tên dùng lại
  if (!sh) {
    var cacTab = ss.getSheets();
    for (var i = 0; i < cacTab.length && !sh; i++) {
      var t = cacTab[i];
      if (t.getLastColumn() < 3) continue;
      var td = t.getRange(1, 1, 1, Math.min(t.getLastColumn(), cot.length)).getDisplayValues()[0];
      if (khongDau(td[0]) === khongDau(cot[0][1]) && khongDau(td[1]) === khongDau(cot[1][1])) {
        t.setName(ten);
        sh = t;
      }
    }
  }

  if (!sh) sh = ss.insertSheet(ten);

  // Đảm bảo dòng tiêu đề đúng và đẹp
  var hienTai = sh.getLastColumn()
    ? sh.getRange(1, 1, 1, sh.getLastColumn()).getDisplayValues()[0].join('|') : '';
  if (hienTai !== cot.map(function (c) { return c[1]; }).join('|')) {
    sh.getRange(1, 1, 1, cot.length).setValues([cot.map(function (c) { return c[1]; })]);
  }
  sh.getRange(1, 1, 1, cot.length).setFontWeight('bold')
    .setBackground('#1a56db').setFontColor('#ffffff').setVerticalAlignment('middle');
  sh.setFrozenRows(1);
  sh.setColumnWidth(1, 150); sh.setColumnWidth(3, 170); sh.setColumnWidth(4, 130);

  // Dọn tab mặc định trống còn sót lại (Sheet1 / Trang tính1)
  try {
    ss.getSheets().forEach(function (t) {
      if (t.getSheetId() === sh.getSheetId()) return;
      if (t.getLastRow() === 0 && t.getLastColumn() === 0 && ss.getSheets().length > 1) ss.deleteSheet(t);
    });
  } catch (e2) {}

  return sh;
}


/* =========================== CÀI ĐẶT / TIỆN ÍCH ========================== */

/** Chạy hàm này 1 lần sau khi cài: quét ảnh + đặt lịch tự quét lại mỗi ngày. */
function caiDatLanDau() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'capNhatAnh') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('capNhatAnh').timeBased().everyDays(1).atHour(3).create();
  var tb = capNhatAnh();
  var link = PropertiesService.getScriptProperties().getProperty('ID_SHEET_DANG_KY');
  Logger.log(tb + (link ? '\nFile lưu đăng ký: https://docs.google.com/spreadsheets/d/' + link : ''));
  return tb;
}

/**
 * TẠO / TÌM FILE LƯU ĐĂNG KÝ NGAY LẬP TỨC.
 * Chạy hàm này nếu chờ mãi không thấy file "Funhome — Đăng ký từ Website".
 * Nó sẽ tạo file (nếu chưa có) và in ra ĐƯỜNG LINK để anh mở luôn.
 */
function moFileDangKy() {
  Logger.log('👤 Tài khoản đang chạy script: ' + Session.getEffectiveUser().getEmail());
  var sh1 = laySheetDangKy(TEN_SHEET_XEM_PHONG, COT_XEM_PHONG);
  Logger.log('📄 ĐĂNG KÝ XEM PHÒNG : ' + sh1.getParent().getName()
    + '  (' + Math.max(sh1.getLastRow() - 1, 0) + ' đăng ký)');
  Logger.log('🔗 ' + sh1.getParent().getUrl());
  var sh2 = laySheetDangKy(TEN_SHEET_HOP_DONG, COT_HOP_DONG);
  Logger.log('📄 KÝ HỢP ĐỒNG      : ' + sh2.getParent().getName()
    + '  (' + Math.max(sh2.getLastRow() - 1, 0) + ' hồ sơ)');
  Logger.log('🔗 ' + sh2.getParent().getUrl());
  Logger.log('');
  Logger.log('Nếu số đăng ký = 0 mà khách đã gửi form: mở mục "Thực thi (Executions)" bên trái.');
  Logger.log('Không có dòng doGet/doPost nào = website chưa gọi tới được -> Triển khai lại PHIÊN BẢN MỚI.');
  return sh1.getParent().getUrl();
}

/**
 * GIẢ LẬP MỘT LƯỢT KHÁCH ĐĂNG KÝ — chạy đúng luồng doPost.
 * Chạy xong mà Sheet có thêm dòng mới nghĩa là phần lưu dữ liệu hoàn toàn OK,
 * lỗi (nếu có) nằm ở khâu website gọi tới script.
 */
function thuGuiDangKy() {
  var toa = '';
  try {
    var sh0 = timTabHang(moBangHang());
    toa = String(sh0.getRange(2, 1).getDisplayValue() || '').trim();
  } catch (e) {}

  var email = '';
  try { email = Session.getEffectiveUser().getEmail(); } catch (e) {}

  var kq = xuLyDangKy({
    loai: 'Đăng ký xem phòng',
    ten: 'KHÁCH THỬ (xoá dòng này được)',
    sdt: '0912345678',
    email: email,                       // gửi mail xác nhận về chính hòm thư của anh
    toa: toa, phong: '201A',
    ngay: 'Thứ 2, 17/08', gio: 'Tối (17h – 20h)',
    ghichu: 'Dòng thử do hàm thuGuiDangKy tạo',
    nguon: 'Chạy thử từ Apps Script', uudai: 'Gói vệ sinh 200k'
  });
  Logger.log('Kết quả: ' + JSON.stringify(kq));
  Logger.log('🔗 File xem phòng : ' + laySheetDangKy(TEN_SHEET_XEM_PHONG, COT_XEM_PHONG).getParent().getUrl());
}

/** Giả lập một hồ sơ ký hợp đồng — kiểm tra file Sheet thứ hai. */
function thuGuiHopDong() {
  var email = '';
  try { email = Session.getEffectiveUser().getEmail(); } catch (e) {}
  var kq = xuLyDangKy({
    loai: 'Liên hệ ký hợp đồng',
    ten: 'KHÁCH THỬ HỢP ĐỒNG (xoá được)', sdt: '0912345678', email: email,
    cccd: '001200123456', toa: '307 Phạm Văn Đồng', phong: '201A',
    ngay: 'Thứ 2, 17/08', thoihan: '12 tháng', songuoi: '2 người', pet: 'Không',
    ghichu: 'Dòng thử do hàm thuGuiHopDong tạo',
    nguon: 'Chạy thử từ Apps Script', uudai: 'Gói vệ sinh 200k'
  });
  Logger.log('Kết quả: ' + JSON.stringify(kq));
  Logger.log('🔗 File hợp đồng : ' + laySheetDangKy(TEN_SHEET_HOP_DONG, COT_HOP_DONG).getParent().getUrl());
}

/** Thử gửi 1 email thông báo mẫu để xem mẫu mail và kiểm tra tra cứu người dẫn. */
function thuGuiThongBao() {
  var toa = 'Bảng thử';
  try {
    var sh = timTabHang(moBangHang());
    toa = String(sh.getRange(2, 1).getDisplayValue() || toa).trim();
  } catch (e) {}
  var d = {
    ten: 'Nguyễn Văn Test', sdt: '0912345678', toa: toa, phong: '201A',
    ngay: 'Thứ 5, 14/08', gio: 'Chiều (14h – 17h)', ghichu: 'Đây là email chạy thử',
    ma: 'FHTEST', thoigian: new Date().toLocaleString('vi-VN'), loai: 'Đăng ký xem phòng'
  };
  var nd = timNguoiDan(toa);
  Logger.log('Toà: ' + toa + ' -> ' + nd.ten + ' (' + nd.vaiTro + ') ' + nd.sdt);
  var sh2 = laySheetDangKy(TEN_SHEET_XEM_PHONG, COT_XEM_PHONG);
  guiMailThongBao(d, nd, false, sh2, sh2.getLastRow() || 1, { text: 'Chạy thử', ok: false });
  Logger.log('Đã gửi thử email tới: ' + EMAIL_THONG_BAO);
}

/** Xem toàn bộ bảng tra: toà nhà -> ai dẫn khách đi xem. */
function xemBangNguoiDan() {
  var b = bangNguoiDan(), thieu = [];
  Object.keys(b).forEach(function (k) {
    var nd = timNguoiDan(k);
    Logger.log(k + '  ->  ' + (nd.ten || '(trống)') + ' | ' + nd.sdt + ' | ' + nd.vaiTro);
    if (!nd.ten) thieu.push(k);
  });
  if (thieu.length) Logger.log('\nCHƯA GÁN NGƯỜI DẪN (' + thieu.length + '): ' + thieu.join(', '));
}

/** Kiểm tra nhanh: chạy hàm này rồi xem Nhật ký thực thi (Execution log). */
function kiemTra() {
  var d = layDuLieu(true);
  Logger.log('Số phòng đọc được : ' + d.soPhong);
  Logger.log('Số toà nhà         : ' + d.B.length);
  Logger.log('Số phòng đã có ảnh : ' + d.soPhongCoAnh);
  Logger.log('Số ảnh khác nhau   : ' + d.soAnh);
  Logger.log('Dung lượng trả về  : ' + Math.round(JSON.stringify(d).length / 1024) + ' KB');
  Logger.log('Phòng đầu tiên     : ' + JSON.stringify(d.r[0]));
  Logger.log('Toà đầu tiên       : ' + JSON.stringify(d.B[0]));
  if (!d.soPhongCoAnh)
    Logger.log('⚠ Chưa có ảnh nào. Kiểm tra bảng hàng đã có cột "LINK ẢNH TRỰC TIẾP" chưa '
             + '(chạy script FUNHOME-LINK-ANH.gs để tạo).');
}

function traVe(obj, callback) {
  var s = JSON.stringify(obj);
  if (callback) return ContentService.createTextOutput(callback + '(' + s + ')')
    .setMimeType(ContentService.MimeType.JAVASCRIPT);
  return ContentService.createTextOutput(s).setMimeType(ContentService.MimeType.JSON);
}

function layLink(rt) {
  if (!rt) return '';
  try {
    var u = rt.getLinkUrl();
    if (u) return u;
    var runs = rt.getRuns();
    for (var i = 0; i < runs.length; i++) { var x = runs[i].getLinkUrl(); if (x) return x; }
  } catch (e) {}
  return '';
}

function idThuMuc(url) {
  if (!url) return '';
  var u = String(url);
  try { u = decodeURIComponent(u); } catch (e) {}
  var m = u.match(/\/folders\/([-\w]{15,})/) || u.match(/[?&]id=([-\w]{15,})/)
       || u.match(/\/d\/([-\w]{15,})/)      || u.match(/[-\w]{25,}/);
  var id = m ? (m[1] || m[0]) : '';
  if (/^2F/.test(id)) id = id.slice(2);     // link bọc qua google.com/url?q=...
  return id;
}

/**
 * Đọc giá từ ô Sheet. Phải cẩn thận: ô có thể hiện "5.400.000 ₫", "5400000",
 * hay "5.400.000,00". Nếu cứ xoá hết ký tự không phải số thì "5.400.000,00"
 * sẽ thành 540000000 — sai gấp 100 lần.
 */
function soTien(v) {
  var s = String(v == null ? '' : v).trim();
  s = s.replace(/[^\d.,]/g, '');        // bỏ ₫, VND, khoảng trắng
  s = s.replace(/[.,]\d{1,2}$/, '');    // bỏ phần thập phân ",00" / ".00" nếu có
  s = s.replace(/[.,]/g, '');           // bỏ dấu phân cách hàng nghìn
  var n = parseInt(s, 10);
  if (isNaN(n)) return 0;
  if (n > 0 && n < 1000000) return 0;   // giá nhập thiếu số 0 -> web hiện "Liên hệ"
  return n;
}

function trung(arr, url) {
  return arr.some(function (a) { return a[1] === url; });
}

function khongDau(s) {
  return String(s || '').toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/\u0111/g, 'd').replace(/[^a-z0-9]+/g, ' ').trim();
}

function chuanHoa(s) {
  return String(s || '').toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/\u0111/g, 'd').replace(/[^a-z0-9]+/g, ' ').trim();
}

function hoaDau(s) {
  s = String(s || '').toLowerCase();
  return s.replace(/(^|\s)\S/g, function (c) { return c.toUpperCase(); });
}
