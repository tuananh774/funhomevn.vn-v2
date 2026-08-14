/**
 * ============================================================================
 *  FUNHOME — LẤY LINK ẢNH TRỰC TIẾP TỪ GOOGLE DRIVE VÀO BẢNG HÀNG
 * ============================================================================
 *
 *  Cột "LINK ẢNH" hiện đang trỏ tới THƯ MỤC Drive, không phải ảnh.
 *  Script này mở từng thư mục, lấy link trực tiếp của từng tấm ảnh bên trong,
 *  rồi ghi thẳng vào bảng hàng thành 3 cột mới:
 *
 *     ẢNH BÌA               -> hiện luôn ảnh thu nhỏ ngay trong Google Sheet
 *     LINK ẢNH TRỰC TIẾP    -> các link ảnh, cách nhau bằng dấu phẩy (website dùng cột này)
 *     SỐ ẢNH                -> số ảnh tìm được trong thư mục
 *
 *  Chạy 1 lần là xong. Sau đó website tự đọc cột LINK ẢNH TRỰC TIẾP để hiện ảnh.
 *
 *  CÁCH DÙNG NHANH
 *  ---------------
 *  Cách 1 (dễ nhất, cần quyền sửa file bảng hàng):
 *     Mở bảng hàng -> Tiện ích mở rộng -> Apps Script -> dán file này -> Lưu
 *     -> Tải lại trang bảng hàng -> menu "🖼️ Funhome Ảnh" hiện ra -> bấm "Lấy link ảnh trực tiếp"
 *
 *  Cách 2 (nếu không có quyền sửa file bảng hàng):
 *     script.google.com -> Dự án mới -> dán file này -> điền ID_BANG_HANG bên dưới
 *     -> chọn hàm layLinkAnh -> Run. Script sẽ tự tạo file kết quả riêng.
 * ============================================================================
 */

/* ------------------------------ CẤU HÌNH -------------------------------- */

// Để '' nếu script nằm ngay trong file bảng hàng (Cách 1).
// Nếu chạy độc lập (Cách 2) thì điền ID file bảng hàng vào đây.
var ID_BANG_HANG = '19A2IGEe7qfgxme1OtqQ8tgNp7VK-9Bpbr3BSkaDBWsw';

// Tên tab chứa bảng hàng. Để '' thì lấy tab đang mở / tab đầu tiên.
var TEN_TAB = 'Bảng Hàng Mới (Update 160726)';

// Lấy tối đa bao nhiêu ảnh cho mỗi thư mục
var SO_ANH = 10;

// true = tự đặt ảnh sang chế độ "Bất kỳ ai có đường liên kết - Người xem"
// (bắt buộc thì trình duyệt của khách mới tải được ảnh).
// Chỉ chạy được với ảnh mà tài khoản của anh có quyền sửa; ảnh của người khác sẽ bị bỏ qua.
var TU_MO_QUYEN_XEM = true;

// Kiểu link ảnh ghi ra:
//   'thumbnail' -> https://drive.google.com/thumbnail?id=...&sz=w1200   (ổn định nhất)
//   'lh3'       -> https://lh3.googleusercontent.com/d/...=w1200        (tải nhanh hơn)
var KIEU_LINK = 'thumbnail';

/* ------------------------------------------------------------------------ */

var COT_BIA   = 'ẢNH BÌA';
var COT_LINK  = 'LINK ẢNH TRỰC TIẾP';
var COT_SO    = 'SỐ ẢNH';
var TAB_TONG  = 'DANH SÁCH ẢNH THEO THƯ MỤC';
var PROP      = PropertiesService.getScriptProperties();


/* ============================ MENU TRONG SHEET =========================== */

function onOpen() {
  try {
    SpreadsheetApp.getUi()
      .createMenu('🖼️ Funhome Ảnh')
      .addItem('1. Lấy link ảnh trực tiếp', 'layLinkAnh')
      .addItem('2. Chạy tiếp (nếu bị dừng giữa chừng)', 'chayTiep')
      .addSeparator()
      .addItem('Kiểm tra quyền các thư mục', 'kiemTraQuyen')
      .addItem('Xoá kết quả cũ, làm lại từ đầu', 'lamLaiTuDau')
      .addToUi();
  } catch (e) {}
}


/* ========================= HÀM CHÍNH: LẤY LINK ẢNH ======================= */

function layLinkAnh() { chay_(false); }
function chayTiep()   { chay_(true); }

function lamLaiTuDau() {
  PROP.deleteProperty('daXong');
  bao_('Đã xoá tiến độ cũ. Bấm "1. Lấy link ảnh trực tiếp" để chạy lại từ đầu.');
}

function chay_(tiepTuc) {
  var batDau = new Date().getTime();
  var GIOI_HAN = 4.5 * 60 * 1000;          // dừng trước giới hạn 6 phút của Google

  var ss = moBangHang_();
  var sh = layTab_(ss);
  if (!sh) throw new Error('Không tìm thấy tab "' + TEN_TAB + '".');

  var soDong = sh.getLastRow(), soCot = sh.getLastColumn();
  if (soDong < 2) throw new Error('Bảng hàng đang trống.');

  var tieuDe = sh.getRange(1, 1, 1, soCot).getDisplayValues()[0];
  var cotAnh = timCotLinkAnh_(tieuDe);
  if (cotAnh < 0) throw new Error('Không tìm thấy cột "LINK ẢNH" ở dòng tiêu đề.');

  // ----- lấy toàn bộ ID thư mục trong cột LINK ẢNH -----
  var rich = sh.getRange(2, 1, soDong - 1, soCot).getRichTextValues();
  var vals = sh.getRange(2, 1, soDong - 1, soCot).getDisplayValues();

  var idTheoDong = [];                      // idTheoDong[i] = [idThuMuc, ...]
  var tatCaId = {};
  for (var i = 0; i < rich.length; i++) {
    var ds = [];
    for (var c = cotAnh; c < Math.min(cotAnh + 2, soCot); c++) {
      var url = layLink_(rich[i][c]) || String(vals[i][c] || '');
      var id = idDrive_(url);
      if (id && ds.indexOf(id) < 0) { ds.push(id); tatCaId[id] = true; }
    }
    idTheoDong.push(ds);
  }

  var danhSachThuMuc = Object.keys(tatCaId);
  if (!danhSachThuMuc.length) throw new Error('Cột LINK ẢNH không chứa link Google Drive nào.');

  // ----- quét từng thư mục (có nhớ tiến độ để chạy tiếp) -----
  var daXong = {};
  if (tiepTuc) { try { daXong = JSON.parse(PROP.getProperty('daXong') || '{}'); } catch (e) {} }

  var loi = [], hetGio = false, moiQuet = 0;
  for (var k = 0; k < danhSachThuMuc.length; k++) {
    var id = danhSachThuMuc[k];
    if (daXong[id]) continue;
    if (new Date().getTime() - batDau > GIOI_HAN) { hetGio = true; break; }

    try {
      daXong[id] = quetThuMuc_(id);
      moiQuet++;
    } catch (err) {
      daXong[id] = { ten: '', loi: String(err).slice(0, 120), anh: [] };
      loi.push(id);
    }
    if (moiQuet % 10 === 0) PROP.setProperty('daXong', JSON.stringify(daXong));
  }
  PROP.setProperty('daXong', JSON.stringify(daXong));

  // ----- ghi 3 cột kết quả vào bảng hàng -----
  var dich = chuanBiCot_(ss, sh, soCot, tieuDe);
  var bia = [], link = [], dem = [];
  var coAnh = 0;
  for (var i = 0; i < idTheoDong.length; i++) {
    var anh = [];
    idTheoDong[i].forEach(function (id) {
      var t = daXong[id];
      if (t && t.anh) t.anh.forEach(function (a) { if (anh.indexOf(a) < 0) anh.push(a); });
    });
    anh = anh.slice(0, SO_ANH);
    if (anh.length) coAnh++;
    bia.push([anh.length ? '=IMAGE("' + anh[0] + '",1)' : '']);
    link.push([anh.join(',')]);
    dem.push([anh.length || '']);
  }

  var n = idTheoDong.length;
  dich.sheet.getRange(2, dich.cotBia, n, 1).setFormulas(bia);
  dich.sheet.getRange(2, dich.cotLink, n, 1).setValues(link);
  dich.sheet.getRange(2, dich.cotSo, n, 1).setValues(dem);
  dich.sheet.setRowHeights(2, n, 74);
  dich.sheet.setColumnWidth(dich.cotBia, 130);
  dich.sheet.setColumnWidth(dich.cotLink, 260);

  ghiTabTong_(ss, daXong);

  var tongAnh = 0, tongThuMuc = 0, thuMucLoi = 0;
  Object.keys(daXong).forEach(function (id) {
    tongThuMuc++;
    if (daXong[id].loi) thuMucLoi++; else tongAnh += daXong[id].anh.length;
  });

  var tb = hetGio
    ? '⏸ Đã quét ' + tongThuMuc + '/' + danhSachThuMuc.length + ' thư mục rồi tạm dừng cho khỏi quá giờ.\n'
      + 'Bấm tiếp mục "2. Chạy tiếp" để quét nốt phần còn lại.'
    : '✅ Xong! Đã quét ' + tongThuMuc + ' thư mục, lấy được ' + tongAnh + ' ảnh.\n'
      + coAnh + '/' + n + ' phòng đã có ảnh.'
      + (thuMucLoi ? '\n⚠ ' + thuMucLoi + ' thư mục không mở được — xem tab "' + TAB_TONG + '".' : '');
  Logger.log(tb);
  bao_(tb);
  return tb;
}


/* ---------------------- QUÉT 1 THƯ MỤC TRÊN DRIVE ------------------------ */

function quetThuMuc_(idThuMuc) {
  var fd = DriveApp.getFolderById(idThuMuc);
  var it = fd.getFiles(), ds = [];
  while (it.hasNext() && ds.length < SO_ANH * 3) {
    var f = it.next();
    var mt = f.getMimeType() || '';
    if (mt.indexOf('image/') !== 0) continue;
    if (TU_MO_QUYEN_XEM) moQuyenXem_(f);
    ds.push({ id: f.getId(), ten: f.getName() });
  }
  ds.sort(function (a, b) { return a.ten.localeCompare(b.ten, 'vi', { numeric: true }); });
  return {
    ten: fd.getName(),
    loi: '',
    anh: ds.slice(0, SO_ANH).map(function (f) { return linkAnh_(f.id); })
  };
}

function moQuyenXem_(file) {
  try {
    if (file.getSharingAccess() !== DriveApp.Access.ANYONE_WITH_LINK)
      file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  } catch (e) { /* ảnh của tài khoản khác -> bỏ qua, thường vẫn xem được qua link thư mục */ }
}

function linkAnh_(id) {
  return KIEU_LINK === 'lh3'
    ? 'https://lh3.googleusercontent.com/d/' + id + '=w1200'
    : 'https://drive.google.com/thumbnail?id=' + id + '&sz=w1200';
}


/* ------------------------- KIỂM TRA QUYỀN THƯ MỤC ------------------------ */

function kiemTraQuyen() {
  var ss = moBangHang_(), sh = layTab_(ss);
  var soDong = sh.getLastRow(), soCot = sh.getLastColumn();
  var tieuDe = sh.getRange(1, 1, 1, soCot).getDisplayValues()[0];
  var cotAnh = timCotLinkAnh_(tieuDe);
  var rich = sh.getRange(2, cotAnh + 1, soDong - 1, 1).getRichTextValues();

  var ids = {};
  rich.forEach(function (r) { var id = idDrive_(layLink_(r[0])); if (id) ids[id] = true; });

  var ok = 0, hong = [];
  Object.keys(ids).forEach(function (id) {
    try { DriveApp.getFolderById(id).getName(); ok++; }
    catch (e) { hong.push(id); }
  });
  var tb = 'Tổng ' + Object.keys(ids).length + ' thư mục: ' + ok + ' đọc được, ' + hong.length + ' không đọc được.'
    + (hong.length ? '\nCác thư mục lỗi (cần bật chia sẻ "Bất kỳ ai có đường liên kết"):\n'
        + hong.slice(0, 10).map(function (x) { return 'drive.google.com/drive/folders/' + x; }).join('\n') : '');
  Logger.log(tb); bao_(tb);
  return tb;
}


/* ------------------------------- TIỆN ÍCH -------------------------------- */

function moBangHang_() {
  if (ID_BANG_HANG) {
    try { return SpreadsheetApp.openById(ID_BANG_HANG); } catch (e) {}
  }
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error('Chưa điền ID_BANG_HANG và script cũng không nằm trong file bảng hàng nào.');
  return ss;
}

function layTab_(ss) {
  var cacTab = ss.getSheets();
  if (TEN_TAB) {
    var s = ss.getSheetByName(TEN_TAB);
    if (s) return s;
    var muc = khongDau_(TEN_TAB);
    for (var i = 0; i < cacTab.length; i++)
      if (khongDau_(cacTab[i].getName()) === muc) return cacTab[i];
    for (var i2 = 0; i2 < cacTab.length; i2++)
      if (khongDau_(cacTab[i2].getName()).indexOf('bang hang moi') > -1) return cacTab[i2];
  }
  // dò theo cấu trúc: tab nào có cột "TOÀ NHÀ" + "Phòng"
  for (var k = 0; k < cacTab.length; k++) {
    if (cacTab[k].getLastRow() < 2 || cacTab[k].getLastColumn() < 6) continue;
    var td = cacTab[k].getRange(1, 1, 1, Math.min(cacTab[k].getLastColumn(), 20)).getDisplayValues()[0];
    var coToa = false, coPhong = false;
    for (var c = 0; c < td.length; c++) {
      var t = khongDau_(td[c]);
      if (t === 'toa nha') coToa = true;
      if (t === 'phong') coPhong = true;
    }
    if (coToa && coPhong) return cacTab[k];
  }
  var ten = cacTab.map(function (x) { return '"' + x.getName() + '"'; }).join(', ');
  throw new Error('Không tìm thấy tab bảng hàng trong file "' + ss.getName() + '". '
    + 'Các tab đang có: ' + ten);
}

/** Tạo (hoặc tìm lại) 3 cột kết quả. Nếu không có quyền sửa -> tạo file mới. */
function chuanBiCot_(ss, sh, soCot, tieuDe) {
  var vt = function (ten) { for (var i = 0; i < tieuDe.length; i++) if (String(tieuDe[i]).trim() === ten) return i + 1; return 0; };
  var cB = vt(COT_BIA), cL = vt(COT_LINK), cS = vt(COT_SO);

  try {
    if (!cB || !cL || !cS) {
      cB = soCot + 1; cL = soCot + 2; cS = soCot + 3;
      sh.getRange(1, cB, 1, 3).setValues([[COT_BIA, COT_LINK, COT_SO]])
        .setFontWeight('bold').setBackground('#1a56db').setFontColor('#ffffff')
        .setVerticalAlignment('middle');
    }
    sh.getRange(1, cB).getValue();               // thử đọc/ghi để chắc chắn có quyền
    return { sheet: sh, cotBia: cB, cotLink: cL, cotSo: cS };
  } catch (e) {
    // Không có quyền sửa file gốc -> tạo file kết quả riêng
    var moi = SpreadsheetApp.create('Funhome — Link ảnh trực tiếp');
    var s2 = moi.getSheets()[0];
    s2.setName('Link ảnh');
    var goc = sh.getRange(1, 1, sh.getLastRow(), 2).getDisplayValues();   // TOÀ NHÀ + Phòng
    s2.getRange(1, 1, goc.length, 2).setValues(goc);
    s2.getRange(1, 3, 1, 3).setValues([[COT_BIA, COT_LINK, COT_SO]])
      .setFontWeight('bold').setBackground('#1a56db').setFontColor('#ffffff');
    Logger.log('Không sửa được file gốc. Đã tạo file mới: ' + moi.getUrl());
    bao_('Không có quyền sửa file bảng hàng nên đã tạo file kết quả riêng:\n' + moi.getUrl());
    return { sheet: s2, cotBia: 3, cotLink: 4, cotSo: 5 };
  }
}

/** Tab tổng hợp: mỗi thư mục 1 dòng, kèm toàn bộ link ảnh */
function ghiTabTong_(ss, daXong) {
  var sh;
  try {
    sh = ss.getSheetByName(TAB_TONG) || ss.insertSheet(TAB_TONG);
  } catch (e) { return; }
  sh.clear();
  sh.getRange(1, 1, 1, 5)
    .setValues([['ID thư mục', 'Tên thư mục', 'Số ảnh', 'Ghi chú', 'Danh sách link ảnh']])
    .setFontWeight('bold').setBackground('#1a56db').setFontColor('#ffffff');
  var rows = Object.keys(daXong).map(function (id) {
    var t = daXong[id];
    return [id, t.ten || '', t.anh ? t.anh.length : 0, t.loi || 'OK', (t.anh || []).join(',')];
  });
  if (rows.length) sh.getRange(2, 1, rows.length, 5).setValues(rows);
  sh.setColumnWidth(1, 230); sh.setColumnWidth(2, 240); sh.setColumnWidth(5, 420);
  sh.setFrozenRows(1);
}

function timCotLinkAnh_(tieuDe) {
  for (var i = 0; i < tieuDe.length; i++) {
    var t = khongDau_(tieuDe[i]);
    if (t.indexOf('link anh') > -1 && t.indexOf('truc tiep') < 0) return i;
  }
  return -1;
}

function layLink_(rt) {
  if (!rt) return '';
  try {
    var u = rt.getLinkUrl();
    if (u) return u;
    var runs = rt.getRuns();
    for (var i = 0; i < runs.length; i++) { var x = runs[i].getLinkUrl(); if (x) return x; }
  } catch (e) {}
  return '';
}

function idDrive_(url) {
  if (!url) return '';
  var u = String(url);
  try { u = decodeURIComponent(u); } catch (e) {}
  var m = u.match(/\/folders\/([-\w]{15,})/) || u.match(/[?&]id=([-\w]{15,})/)
       || u.match(/\/d\/([-\w]{15,})/)      || u.match(/[-\w]{25,}/);
  var id = m ? (m[1] || m[0]) : '';
  if (/^2F/.test(id)) id = id.slice(2);     // link bọc qua google.com/url?q=...
  return id;
}

function khongDau_(s) {
  return String(s || '').toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/\u0111/g, 'd').replace(/[^a-z0-9]+/g, ' ').trim();
}

function bao_(tb) {
  try { SpreadsheetApp.getUi().alert(tb); }
  catch (e) { try { SpreadsheetApp.getActiveSpreadsheet().toast(tb, 'Funhome', 15); } catch (x) {} }
}
