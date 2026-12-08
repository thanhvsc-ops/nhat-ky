"use strict";

/* =====================================================================
   NHẬT KÝ CÁ NHÂN
   Mọi dữ liệu được lưu trong trình duyệt (localStorage) của thiết bị này.
   Không có gì được gửi lên mạng.
   ===================================================================== */

// ---------- 1. Cấu hình ----------

const PHIEN_BAN = "1.1";

// Mở bằng "dung-thu.html" (địa chỉ có ?demo) → dùng dữ liệu mẫu, tách riêng khỏi nhật ký thật
const DUNG_THU = new URLSearchParams(location.search).has("demo");

// Tên "ngăn kéo" chứa dữ liệu trong trình duyệt
const KHO = DUNG_THU ? "nhatky-dungthu" : "nhatky-v1";

// Các ô viết. Muốn đổi tên ô, sửa chữ trong "ten" hoặc "goiY".
const TRUONG = [
  { khoa: "recall",  ten: "Kể lại ngày hôm nay từ trí nhớ", goiY: "Viết tự do những gì bạn nhớ được, không cần theo thứ tự.", dong: 7 },
  { khoa: "done",    ten: "Việc đã làm", dong: 4 },
  { khoa: "good",    ten: "Điều tốt đẹp", dong: 4 },
  { khoa: "lessons", ten: "Sai lầm và bài học", dong: 4 },
  { khoa: "plan",    ten: "Kế hoạch ngày mai", dong: 4 },
];

// Tâm trạng từ 1 đến 5
const TAM_TRANG = [
  null,
  { mat: "😞", ten: "Rất tệ" },
  { mat: "🙁", ten: "Không vui" },
  { mat: "😐", ten: "Bình thường" },
  { mat: "🙂", ten: "Vui" },
  { mat: "😄", ten: "Rất vui" },
];

// Các mốc ôn lại
const MOC_ON = [
  { so: 1,  ten: "hôm qua" },
  { so: 7,  ten: "7 ngày trước" },
  { so: 30, ten: "30 ngày trước" },
];

// Các mức nhớ
const MUC_NHO = {
  ro:   { ten: "Nhớ rõ", mat: "😊" },
  mo:   { ten: "Mơ hồ",  mat: "🤔" },
  quen: { ten: "Quên",   mat: "😶" },
};
const THU_TU_NHO = ["ro", "mo", "quen"];

const $ = (chon) => document.querySelector(chon);

// Tạo nhanh một phần tử trên trang
function el(loai, lop, chu) {
  const e = document.createElement(loai);
  if (lop) e.className = lop;
  if (chu !== undefined) e.textContent = chu;
  return e;
}


// ---------- 2. Đọc và ghi dữ liệu ----------

let duLieu;

function duLieuTrong() {
  return { phienBan: 1, entries: {}, reviews: [], settings: {} };
}

function taiDuLieu() {
  const chu = localStorage.getItem(KHO);
  if (!chu) return DUNG_THU ? taoDuLieuMau() : duLieuTrong();
  try {
    const d = JSON.parse(chu);
    return {
      phienBan: 1,
      entries: d.entries || {},
      reviews: d.reviews || [],
      settings: d.settings || {},
    };
  } catch (loi) {
    // Dữ liệu hỏng: cất riêng một bản, không ghi đè lên
    localStorage.setItem(KHO + "-hong-" + Date.now(), chu);
    alert("Dữ liệu cũ bị lỗi và đã được cất riêng. Bạn có thể nhập lại từ file sao lưu.");
    return duLieuTrong();
  }
}

function luuDuLieu() {
  try {
    localStorage.setItem(KHO, JSON.stringify(duLieu));
    return true;
  } catch (loi) {
    alert("Không lưu được vào thiết bị! Hãy vào Cài đặt và tải file sao lưu ngay.");
    return false;
  }
}

function taoId() {
  return Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
}


// ---------- 3. Xử lý ngày tháng ----------

const THU = ["Chủ nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];

function haiSo(n) { return String(n).padStart(2, "0"); }

// Date → "2026-12-07" (theo giờ trên máy)
function chuoiNgay(d) {
  return d.getFullYear() + "-" + haiSo(d.getMonth() + 1) + "-" + haiSo(d.getDate());
}
// "2026-12-07" → Date
function docNgay(s) {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}
// Cộng/trừ ngày: congNgay("2026-12-07", -7) → "2026-11-30"
function congNgay(s, n) {
  const d = docNgay(s);
  d.setDate(d.getDate() + n);
  return chuoiNgay(d);
}
function homNay() { return chuoiNgay(new Date()); }
function homQua() { return congNgay(homNay(), -1); }

// Viết sau nửa đêm (trước 4 giờ sáng) thì vẫn tính là ngày hôm trước
function ngayMacDinh() {
  const d = new Date();
  if (d.getHours() < 4) d.setDate(d.getDate() - 1);
  return chuoiNgay(d);
}

// "2026-12-07" → "Thứ Hai, 07/12/2026"
function ngayDep(s) {
  const d = docNgay(s);
  return `${THU[d.getDay()]}, ${haiSo(d.getDate())}/${haiSo(d.getMonth() + 1)}/${d.getFullYear()}`;
}
// "2026-12-07" → "07/12"
function ngayNgan(s) {
  const d = docNgay(s);
  return haiSo(d.getDate()) + "/" + haiSo(d.getMonth() + 1);
}

// Thời điểm lưu → "21:30 hôm nay" hoặc "21:30 ngày 05/12/2026"
function luc(iso) {
  const d = new Date(iso);
  const gio = haiSo(d.getHours()) + ":" + haiSo(d.getMinutes());
  if (chuoiNgay(d) === homNay()) return gio + " hôm nay";
  return gio + " ngày " + haiSo(d.getDate()) + "/" + haiSo(d.getMonth() + 1) + "/" + d.getFullYear();
}

function soNgayTu(iso) {
  return Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
}

// Số kiểu Việt Nam: 3.8 → "3,8"
function soThapPhan(x) { return x.toFixed(1).replace(".", ","); }


// ---------- 4. Màn hình VIẾT ----------

let ngayDangViet = null;
let tamTrang = 0;
let henGio = null;

function dungManViet() {
  const khung = $("#cac-o");
  TRUONG.forEach((t) => {
    const the = el("div", "the");

    const nhan = el("label", "tieu-de-o", t.ten);
    nhan.htmlFor = "o-" + t.khoa;
    the.append(nhan);

    if (t.goiY) the.append(el("p", "phu", t.goiY));

    const o = el("textarea");
    o.id = "o-" + t.khoa;
    o.rows = t.dong;
    o.addEventListener("input", henLuu);
    the.append(o);

    khung.append(the);
  });

  const hang = $("#tam-trang");
  for (let i = 1; i <= 5; i++) {
    const b = el("button");
    b.type = "button";
    b.dataset.diem = i;
    b.setAttribute("aria-label", i + " – " + TAM_TRANG[i].ten);
    b.innerHTML = TAM_TRANG[i].mat + "<span>" + i + "</span>";
    b.addEventListener("click", () => {
      tamTrang = tamTrang === i ? 0 : i;   // bấm lại lần nữa để bỏ chọn
      veTamTrang();
      luuNgay();
    });
    hang.append(b);
  }
}

function veTamTrang() {
  document.querySelectorAll("#tam-trang button").forEach((b) => {
    b.setAttribute("aria-pressed", Number(b.dataset.diem) === tamTrang ? "true" : "false");
  });
  $("#tam-trang-chu").textContent = tamTrang
    ? tamTrang + "/5 – " + TAM_TRANG[tamTrang].ten
    : "Chưa chấm";
}

// Mở một ngày lên để viết hoặc sửa
function moNgay(s) {
  luuNeuDangCho();
  ngayDangViet = s;
  $("#ngay").value = s;
  $("#ngay").max = homNay();

  let nhan = ngayDep(s);
  if (s === homNay()) nhan += " · hôm nay";
  else if (s === homQua()) nhan += " · hôm qua";
  $("#ngay-chu").textContent = nhan;

  const e = duLieu.entries[s] || {};
  TRUONG.forEach((t) => { $("#o-" + t.khoa).value = e[t.khoa] || ""; });
  tamTrang = e.mood || 0;
  veTamTrang();

  $("#trang-thai").textContent = e.updatedAt
    ? "Đã lưu lúc " + luc(e.updatedAt)
    : "Ngày này chưa viết gì.";
}

// Tự lưu sau khi bạn ngừng gõ một chút
function henLuu() {
  clearTimeout(henGio);
  henGio = setTimeout(luuNgay, 700);
  $("#trang-thai").textContent = "Đang gõ…";
}
function luuNeuDangCho() {
  if (henGio) luuNgay();
}

function luuNgay() {
  clearTimeout(henGio);
  henGio = null;
  if (!ngayDangViet) return;

  const cu = duLieu.entries[ngayDangViet];
  const moi = { date: ngayDangViet, mood: tamTrang };
  TRUONG.forEach((t) => { moi[t.khoa] = $("#o-" + t.khoa).value; });

  const trong = !moi.mood && TRUONG.every((t) => moi[t.khoa].trim() === "");
  const bayGio = new Date().toISOString();

  if (trong) {
    if (!cu) { $("#trang-thai").textContent = "Chưa có gì để lưu."; return; }
    delete duLieu.entries[ngayDangViet];
  } else {
    moi.createdAt = cu ? cu.createdAt : bayGio;
    moi.updatedAt = bayGio;
    duLieu.entries[ngayDangViet] = moi;
  }

  if (luuDuLieu()) {
    $("#trang-thai").textContent = trong
      ? "Ngày này đã được để trống."
      : "✓ Đã lưu lúc " + luc(bayGio);
    capNhatNhac();
    capNhatHuyHieu();
  }
}

// Nhắc sao lưu nếu đã 7 ngày chưa sao lưu
function capNhatNhac() {
  const coNhatKy = Object.keys(duLieu.entries).length > 0;
  const lan = duLieu.settings.lastBackup;
  const canNhac = !DUNG_THU && coNhatKy && (!lan || soNgayTu(lan) >= 7);
  $("#nhac-sao-luu").hidden = !canNhac;
  if (canNhac) {
    $("#nhac-chu").textContent = lan
      ? "Đã " + soNgayTu(lan) + " ngày bạn chưa sao lưu nhật ký."
      : "Bạn chưa sao lưu nhật ký lần nào.";
  }
}


// ---------- 5. Hiển thị một bản ghi (dùng chung cho Xem lại và Ôn lại) ----------

function veBanGhi(e, noi) {
  noi.append(el("p", "", e.mood
    ? "Tâm trạng: " + TAM_TRANG[e.mood].mat + " " + e.mood + "/5 – " + TAM_TRANG[e.mood].ten
    : "Tâm trạng: chưa chấm"));
  TRUONG.forEach((t) => {
    const noiDung = (e[t.khoa] || "").trim();
    const khoi = el("div", "khoi-ban-ghi");
    khoi.append(el("h3", "", t.ten));
    khoi.append(el("p", noiDung ? "giu-dong" : "giu-dong phu", noiDung || "(để trống)"));
    noi.append(khoi);
  });
}


// ---------- 6. Màn hình ÔN LẠI ----------

const nhapOn = {};   // chữ bạn đang gõ cho từng mốc
const daMoOn = {};   // mốc nào đã bấm "Hiện bản ghi gốc"

// Hôm nay cần ôn những ngày nào, đã ôn chưa
function cacMocHomNay() {
  const goc = ngayMacDinh();
  return MOC_ON.map((m) => {
    const dich = congNgay(goc, -m.so);
    return {
      so: m.so,
      ten: m.ten,
      goc: goc,
      dich: dich,
      khoa: goc + "|" + m.so,
      banGhi: duLieu.entries[dich],
      daOn: duLieu.reviews.find((r) => r.reviewDate === goc && r.offset === m.so),
    };
  });
}

// Số nhỏ trên nút "Ôn lại" cho biết còn mấy bài chưa ôn
function capNhatHuyHieu() {
  const n = cacMocHomNay().filter((m) => m.banGhi && !m.daOn).length;
  const h = $("#huy-hieu-on");
  h.hidden = n === 0;
  h.textContent = n;
}

function veManOn() {
  const cacMoc = cacMocHomNay();
  $("#on-ngay").textContent = "Hôm nay: " + ngayDep(cacMoc[0].goc);

  const conViec = cacMoc.some((m) => m.banGhi && !m.daOn);
  const coBai = cacMoc.some((m) => m.banGhi);
  $("#on-tom").textContent = !coBai
    ? "Hôm nay chưa có gì để ôn: bạn chưa viết vào hôm qua, 7 ngày trước hay 30 ngày trước. Cứ viết đều, vài hôm nữa sẽ có bài ôn."
    : conViec
      ? "Cố nhớ lại và gõ ra trước, rồi mới xem bản ghi gốc để đối chiếu."
      : "🎉 Bạn đã ôn xong hôm nay!";

  const khung = $("#on-khung");
  khung.innerHTML = "";

  cacMoc.forEach((m) => {
    const the = el("div", "the");
    the.append(el("h2", "", "Bạn nhớ gì về " + m.ten + "?"));
    the.append(el("p", "phu", ngayDep(m.dich)));

    // Ngày đó không viết → bỏ qua
    if (!m.banGhi) {
      the.classList.add("mo-nhat");
      the.append(el("p", "phu", "Ngày này bạn không viết nhật ký, nên bỏ qua."));
      khung.append(the);
      return;
    }

    // Đã ôn rồi → hiện kết quả
    if (m.daOn) {
      const muc = MUC_NHO[m.daOn.rating];
      the.append(el("p", "", "✓ Đã ôn: " + muc.mat + " " + muc.ten));
      const chiTiet = el("details");
      chiTiet.append(el("summary", "", "Xem lại bài ôn"));
      chiTiet.append(el("h3", "", "Bạn nhớ được:"));
      chiTiet.append(el("p", "giu-dong", m.daOn.recallText.trim() || "(không gõ gì)"));
      chiTiet.append(el("h3", "", "Bản ghi gốc:"));
      veBanGhi(m.banGhi, chiTiet);
      the.append(chiTiet);
      khung.append(the);
      return;
    }

    // Chưa ôn
    const o = el("textarea");
    o.id = "on-o-" + m.so;
    o.rows = 5;
    o.value = nhapOn[m.khoa] || "";
    o.addEventListener("input", () => { nhapOn[m.khoa] = o.value; });

    if (!daMoOn[m.khoa]) {
      // Bước 1: tự nhớ
      the.append(el("p", "phu", "Hãy cố nhớ trước khi xem: đã làm gì, gặp ai, cảm thấy thế nào."));
      o.placeholder = "Gõ những gì bạn nhớ được…";
      o.setAttribute("aria-label", "Những gì bạn nhớ về " + m.ten);
      the.append(o);
      const nut = el("button", "nut chinh", "👀 Hiện bản ghi gốc");
      nut.id = "on-mo-" + m.so;
      nut.addEventListener("click", () => {
        if (!(nhapOn[m.khoa] || "").trim() && !confirm("Bạn chưa gõ gì. Vẫn xem bản ghi gốc?")) return;
        daMoOn[m.khoa] = true;
        veManOn();
      });
      the.append(nut);
    } else {
      // Bước 2: đối chiếu và tự chấm
      o.readOnly = true;
      the.append(el("h3", "", "Bạn nhớ được:"));
      the.append(o);
      const goc = el("div", "ban-goc");
      goc.append(el("h3", "", "📄 Bản ghi gốc:"));
      veBanGhi(m.banGhi, goc);
      the.append(goc);
      the.append(el("p", "tieu-de-o", "Bạn nhớ ngày này ở mức nào?"));
      const hang = el("div", "hang-nho");
      THU_TU_NHO.forEach((k) => {
        const b = el("button", "nut", MUC_NHO[k].mat + " " + MUC_NHO[k].ten);
        b.id = "on-cham-" + m.so + "-" + k;
        b.addEventListener("click", () => chamNho(m, k));
        hang.append(b);
      });
      the.append(hang);
    }
    khung.append(the);
  });
}

function chamNho(m, muc) {
  duLieu.reviews.push({
    id: taoId(),
    reviewDate: m.goc,
    targetDate: m.dich,
    offset: m.so,
    recallText: nhapOn[m.khoa] || "",
    rating: muc,
    createdAt: new Date().toISOString(),
  });
  if (!luuDuLieu()) { duLieu.reviews.pop(); return; }
  delete nhapOn[m.khoa];
  delete daMoOn[m.khoa];
  veManOn();
  capNhatHuyHieu();
}


// ---------- 7. Màn hình XEM LẠI: danh sách các ngày ----------

let ngayChiTiet = null;

function chonPhanXem(phan) {
  $("#seg-ngay").setAttribute("aria-pressed", phan === "ngay" ? "true" : "false");
  $("#seg-tk").setAttribute("aria-pressed", phan === "tk" ? "true" : "false");
  $("#tk-khung").hidden = phan !== "tk";
  if (phan === "tk") {
    $("#ds-khung").hidden = true;
    $("#chi-tiet").hidden = true;
    veThongKe();
  } else {
    veDanhSach();
  }
}

function veDanhSach() {
  $("#chi-tiet").hidden = true;
  $("#ds-khung").hidden = false;

  const ds = $("#ds-ngay");
  ds.innerHTML = "";
  const cacNgay = Object.keys(duLieu.entries).sort().reverse();   // mới nhất lên đầu

  $("#ds-dem").textContent = cacNgay.length
    ? "Bạn đã viết " + cacNgay.length + " ngày."
    : "Chưa có ngày nào. Hãy viết ở tab ✍️ Viết.";

  cacNgay.forEach((s) => {
    const e = duLieu.entries[s];
    const muc = el("button", "muc");

    const dau = el("div", "muc-dau");
    dau.append(el("span", "", ngayDep(s)), el("span", "", e.mood ? TAM_TRANG[e.mood].mat : ""));

    const dauTien = TRUONG.map((t) => (e[t.khoa] || "").trim()).find((x) => x) || "(chỉ chấm tâm trạng)";
    const gon = dauTien.replace(/\s+/g, " ");
    const tom = el("div", "muc-tom", gon.length > 90 ? gon.slice(0, 90) + "…" : gon);

    muc.append(dau, tom);
    muc.addEventListener("click", () => moChiTiet(s));
    ds.append(muc);
  });
}

function moChiTiet(s) {
  const e = duLieu.entries[s];
  if (!e) return;
  ngayChiTiet = s;
  $("#ds-khung").hidden = true;
  $("#chi-tiet").hidden = false;
  $("#ct-ngay").textContent = ngayDep(s);

  const than = $("#ct-noi-dung");
  than.innerHTML = "";
  const the = el("div", "the");
  veBanGhi(e, the);
  than.append(the);

  // Các lần đã ôn lại ngày này
  const cacLan = duLieu.reviews
    .filter((r) => r.targetDate === s)
    .sort((a, b) => (a.reviewDate < b.reviewDate ? -1 : 1));
  if (cacLan.length) {
    const khoi = el("div", "the");
    khoi.append(el("h2", "", "🧠 Các lần ôn lại ngày này"));
    cacLan.forEach((r) => {
      const muc = MUC_NHO[r.rating];
      const chiTiet = el("details");
      chiTiet.append(el("summary", "", "Sau " + r.offset + " ngày (" + ngayNgan(r.reviewDate) + "): " + muc.mat + " " + muc.ten));
      chiTiet.append(el("p", "giu-dong phu", r.recallText.trim() || "(không gõ gì)"));
      khoi.append(chiTiet);
    });
    than.append(khoi);
  }
  window.scrollTo(0, 0);
}


// ---------- 8. Màn hình XEM LẠI: thống kê ----------

// Ngày thứ Hai đầu tuần chứa ngày s
function dauTuan(s) {
  const d = docNgay(s);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return chuoiNgay(d);
}

function trungBinh(ds) { return ds.reduce((a, b) => a + b, 0) / ds.length; }

// Đếm số ngày viết liên tiếp đến hôm nay (hoặc đến hôm qua nếu hôm nay chưa viết)
function chuoiHienTai(goc) {
  let s = duLieu.entries[goc] ? goc : congNgay(goc, -1);
  let n = 0;
  while (duLieu.entries[s]) { n++; s = congNgay(s, -1); }
  return n;
}

function oSo(giaTri, nhan) {
  const o = el("div", "o-so");
  o.append(el("div", "o-so-gia-tri", String(giaTri)), el("div", "o-so-nhan", nhan));
  return o;
}

// Một hàng chỉ số: nhãn bên trái, thanh ở giữa, con số bên phải
function hangChiSo(nhan, thanh, giaTri) {
  const h = el("div", "hang-chi-so");
  h.append(el("span", "nhan-chi-so", nhan), thanh, el("span", "gia-tri", giaTri));
  return h;
}

function thanhTamTrang(tb) {
  const ray = el("div", "ray");
  if (tb) {
    const cot = el("div", "cot-tam-trang");
    cot.style.width = (tb / 5 * 100) + "%";
    cot.title = "Tâm trạng trung bình: " + soThapPhan(tb) + "/5";
    ray.append(cot);
  }
  return ray;
}

function demNho(cacLan) {
  const dem = { ro: 0, mo: 0, quen: 0 };
  cacLan.forEach((r) => { if (dem[r.rating] !== undefined) dem[r.rating]++; });
  return dem;
}

function thanhNho(dem) {
  const ray = el("div", "ray chong");
  const tong = dem.ro + dem.mo + dem.quen;
  THU_TU_NHO.forEach((k) => {
    if (!dem[k]) return;
    const doan = el("div", "doan nho-" + k);
    doan.style.flexGrow = dem[k];
    doan.title = MUC_NHO[k].ten + ": " + dem[k] + " lần (" + Math.round(dem[k] / tong * 100) + "%)";
    ray.append(doan);
  });
  return ray;
}

function chuThichNho() {
  const c = el("div", "chu-giai");
  THU_TU_NHO.forEach((k) => {
    const m = el("span", "muc-chu-giai");
    m.append(el("span", "o-mau nho-" + k), document.createTextNode(MUC_NHO[k].ten));
    c.append(m);
  });
  return c;
}

function moTaNho(dem) {
  const tong = dem.ro + dem.mo + dem.quen;
  if (!tong) return "Chưa ôn lần nào.";
  return "Rõ " + dem.ro + " · mơ hồ " + dem.mo + " · quên " + dem.quen;
}

function veThongKe() {
  const khung = $("#tk-khung");
  khung.innerHTML = "";
  const cacNgay = Object.keys(duLieu.entries).sort();
  if (!cacNgay.length) {
    khung.append(el("p", "phu", "Chưa có dữ liệu. Viết vài ngày rồi quay lại xem nhé."));
    return;
  }
  const goc = ngayMacDinh();

  // --- Các ô số liệu tổng quát ---
  const luoi = el("div", "luoi-so");
  luoi.append(oSo(cacNgay.length, "ngày đã viết"));
  luoi.append(oSo(chuoiHienTai(goc), "ngày viết liên tiếp"));
  const tu = congNgay(goc, -27);
  const moods = cacNgay.filter((s) => s >= tu && s <= goc).map((s) => duLieu.entries[s].mood).filter(Boolean);
  luoi.append(oSo(moods.length ? soThapPhan(trungBinh(moods)) : "–", "tâm trạng TB 4 tuần (trên 5)"));
  const tatCa = duLieu.reviews;
  luoi.append(oSo(
    tatCa.length ? Math.round(tatCa.filter((r) => r.rating === "ro").length / tatCa.length * 100) + "%" : "–",
    "lần ôn nhớ rõ"
  ));
  khung.append(luoi);

  // --- Theo tuần ---
  const theTuan = el("div", "the");
  theTuan.append(el("h2", "", "📅 Theo tuần"));
  theTuan.append(el("p", "phu", "Mức nhớ tính theo ngày bạn làm bài ôn."));
  theTuan.append(chuThichNho());

  const tuanNay = dauTuan(goc);
  const tuanDau = dauTuan(cacNgay[0]);
  for (let i = 0; i < 8; i++) {
    const bd = congNgay(tuanNay, -7 * i);
    if (bd < tuanDau) break;
    const kt = congNgay(bd, 6);

    const trongTuan = cacNgay.filter((s) => s >= bd && s <= kt);
    const soNgayDaQua = kt <= goc ? 7 : Math.round((docNgay(goc) - docNgay(bd)) / 86400000) + 1;
    const moodTuan = trongTuan.map((s) => duLieu.entries[s].mood).filter(Boolean);
    const tb = moodTuan.length ? trungBinh(moodTuan) : 0;
    const dem = demNho(duLieu.reviews.filter((r) => r.reviewDate >= bd && r.reviewDate <= kt));
    const tongOn = dem.ro + dem.mo + dem.quen;

    const tuan = el("div", "tuan");
    const dau = el("div", "tuan-dau");
    dau.append(el("b", "", ngayNgan(bd) + " – " + ngayNgan(kt)));
    if (i === 0) dau.append(el("span", "phu", " (tuần này)"));
    tuan.append(dau);
    tuan.append(el("p", "phu", "Đã viết " + trongTuan.length + "/" + soNgayDaQua + " ngày"));
    tuan.append(hangChiSo("Tâm trạng", thanhTamTrang(tb), tb ? soThapPhan(tb) : "–"));
    tuan.append(hangChiSo("Mức nhớ", thanhNho(dem), tongOn ? tongOn + " lần" : "–"));
    tuan.append(el("p", "phu nho", moTaNho(dem)));
    theTuan.append(tuan);
  }
  khung.append(theTuan);

  // --- Theo mốc ôn: nhớ lâu đến đâu ---
  const theMoc = el("div", "the");
  theMoc.append(el("h2", "", "🧠 Nhớ lâu đến đâu?"));
  theMoc.append(el("p", "phu", "Tất cả các lần ôn, chia theo khoảng cách từ ngày viết."));
  theMoc.append(chuThichNho());
  MOC_ON.forEach((m) => {
    const dem = demNho(duLieu.reviews.filter((r) => r.offset === m.so));
    const tong = dem.ro + dem.mo + dem.quen;
    const tuan = el("div", "tuan");
    tuan.append(hangChiSo(m.ten.charAt(0).toUpperCase() + m.ten.slice(1), thanhNho(dem), tong ? Math.round(dem.ro / tong * 100) + "% rõ" : "–"));
    tuan.append(el("p", "phu nho", moTaNho(dem)));
    theMoc.append(tuan);
  });
  khung.append(theMoc);
}


// ---------- 9. SAO LƯU: xuất và nhập file ----------

function laDienThoai() {
  return /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

// Tạo file và đưa cho người dùng. Trả về true nếu thành công.
async function taiFile(ten, noiDung, loai) {
  const tep = new File([noiDung], ten, { type: loai });

  // Trên điện thoại: mở bảng Chia sẻ để chọn "Lưu vào Tệp"
  if (laDienThoai() && navigator.canShare && navigator.canShare({ files: [tep] })) {
    try {
      await navigator.share({ files: [tep] });
      return true;
    } catch (loi) {
      return false;   // bạn bấm Hủy
    }
  }

  // Trên máy tính: tải về thư mục Downloads
  const url = URL.createObjectURL(tep);
  const a = el("a");
  a.href = url;
  a.download = ten;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  return true;
}

function ghiNhanDaSaoLuu() {
  duLieu.settings.lastBackup = new Date().toISOString();
  luuDuLieu();
  veCaiDat();
  capNhatNhac();
}

async function xuatJson() {
  luuNeuDangCho();
  const goi = {
    ungDung: "nhat-ky-ca-nhan",
    phienBan: 1,
    xuatLuc: new Date().toISOString(),
    entries: duLieu.entries,
    reviews: duLieu.reviews,
  };
  const ten = (DUNG_THU ? "nhatky-DUNG-THU-" : "nhatky-sao-luu-") + homNay() + ".json";
  const ok = await taiFile(ten, JSON.stringify(goi, null, 2), "application/json");
  if (ok) ghiNhanDaSaoLuu();
}

// Đổi chữ thường thành chữ an toàn để đặt vào trang HTML
function anToan(s) {
  return String(s).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

// Kiểu trình bày của bản để đọc: giống trong app (cùng màu, cùng thẻ, tự đổi nền tối)
const KIEU_BAN_DOC = `
:root{--nen:#f7f4ef;--the:#fff;--chu:#222;--phu:#666;--vien:#ddd6cc;--chinh:#2f6f5e}
@media (prefers-color-scheme:dark){:root{--nen:#1b1b1d;--the:#26262a;--chu:#eee;--phu:#a8a8a8;--vien:#3c3c42;--chinh:#62b59d}}
*{box-sizing:border-box}
body{margin:0;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;font-size:19px;line-height:1.5;background:var(--nen);color:var(--chu);-webkit-text-size-adjust:100%}
main{max-width:640px;margin:0 auto;padding:16px 16px 48px}
h1{font-size:1.6em;margin:8px 0 4px}
h2{font-size:1.25em;margin:0 0 4px}
h3{font-size:1em;margin:14px 0 4px;color:var(--phu)}
.phu{color:var(--phu);font-size:.9em;margin:4px 0 10px}
.the{background:var(--the);border:1px solid var(--vien);border-radius:14px;padding:16px;margin:14px 0;break-inside:avoid}
.giu-dong{white-space:pre-wrap;overflow-wrap:anywhere;margin:0}
.on{border-top:1px solid var(--vien);margin-top:14px;padding-top:6px}
.on p{margin:6px 0}
@media print{body{background:#fff;color:#000}.the{border-color:#bbb}}
`;

async function xuatBanDoc() {
  luuNeuDangCho();
  const ngays = Object.keys(duLieu.entries).sort();
  const the = ngays.map((s) => {
    const e = duLieu.entries[s];
    const tamTrang = e.mood
      ? TAM_TRANG[e.mood].mat + " " + e.mood + "/5 – " + TAM_TRANG[e.mood].ten
      : "chưa chấm";
    let h = `<section class="the"><h2>${anToan(ngayDep(s))}</h2>`;
    h += `<p>Tâm trạng: ${anToan(tamTrang)}</p>`;
    TRUONG.forEach((t) => {
      const noiDung = (e[t.khoa] || "").trim();
      h += `<h3>${anToan(t.ten)}</h3>`;
      h += noiDung
        ? `<p class="giu-dong">${anToan(noiDung)}</p>`
        : `<p class="giu-dong phu">(để trống)</p>`;
    });
    const cacLan = duLieu.reviews
      .filter((r) => r.targetDate === s)
      .sort((a, b) => (a.reviewDate < b.reviewDate ? -1 : 1));
    if (cacLan.length) {
      h += `<div class="on"><h3>🧠 Các lần ôn lại ngày này</h3>`;
      cacLan.forEach((r) => {
        const muc = MUC_NHO[r.rating] || { mat: "", ten: "" };
        h += `<p>Sau ${anToan(r.offset)} ngày (${anToan(ngayNgan(r.reviewDate))}): ${muc.mat} ${anToan(muc.ten)}</p>`;
      });
      h += `</div>`;
    }
    return h + `</section>`;
  }).join("\n");

  const trang = `<!DOCTYPE html>
<html lang="vi"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Nhật ký – bản để đọc</title>
<style>${KIEU_BAN_DOC}</style></head>
<body><main>
<h1>📖 Nhật ký của tôi</h1>
<p class="phu">${ngays.length} ngày đã viết · Xuất lúc ${anToan(luc(new Date().toISOString()))}</p>
${the || '<p class="phu">Chưa có ngày nào.</p>'}
</main></body></html>`;

  const ten = (DUNG_THU ? "nhatky-DUNG-THU-doc-" : "nhatky-doc-") + homNay() + ".html";
  await taiFile(ten, trang, "text/html");
}

// Làm sạch dữ liệu đọc từ file, phòng file bị sửa tay sai
const MAU_NGAY = /^\d{4}-\d{2}-\d{2}$/;

function lamSach(e, ngay) {
  const s = { date: ngay };
  TRUONG.forEach((t) => { s[t.khoa] = typeof e[t.khoa] === "string" ? e[t.khoa] : ""; });
  const m = Number(e.mood);
  s.mood = Number.isInteger(m) && m >= 1 && m <= 5 ? m : 0;
  s.createdAt = typeof e.createdAt === "string" ? e.createdAt : "";
  s.updatedAt = typeof e.updatedAt === "string" ? e.updatedAt : "";
  return s;
}

function lamSachOn(r) {
  if (!r || typeof r !== "object") return null;
  if (typeof r.id !== "string" || !MAU_NGAY.test(r.reviewDate) || !MAU_NGAY.test(r.targetDate)) return null;
  if (!MOC_ON.some((m) => m.so === r.offset) || !MUC_NHO[r.rating]) return null;
  return {
    id: r.id,
    reviewDate: r.reviewDate,
    targetDate: r.targetDate,
    offset: r.offset,
    recallText: typeof r.recallText === "string" ? r.recallText : "",
    rating: r.rating,
    createdAt: typeof r.createdAt === "string" ? r.createdAt : "",
  };
}

async function nhapFile(tep) {
  luuNeuDangCho();
  let goi = null;
  try { goi = JSON.parse(await tep.text()); } catch (loi) { goi = null; }
  if (!goi || typeof goi.entries !== "object" || goi.entries === null) {
    alert("File này không phải file sao lưu của nhật ký.");
    return;
  }

  const themMoi = [];
  const capNhat = [];
  let giuNguyen = 0;
  for (const [ngay, e] of Object.entries(goi.entries)) {
    if (!MAU_NGAY.test(ngay) || !e || typeof e !== "object") continue;
    const sach = lamSach(e, ngay);
    const cu = duLieu.entries[ngay];
    if (!cu) themMoi.push(sach);
    else if (sach.updatedAt > (cu.updatedAt || "")) capNhat.push(sach);
    else giuNguyen++;
  }

  // Bài ôn: chỉ thêm bài chưa có (mỗi mốc mỗi ngày chỉ một bài)
  const onMoi = [];
  (Array.isArray(goi.reviews) ? goi.reviews : []).forEach((r) => {
    const sach = lamSachOn(r);
    if (!sach) return;
    const trung = (x) => x.id === sach.id || (x.reviewDate === sach.reviewDate && x.offset === sach.offset);
    if (duLieu.reviews.some(trung) || onMoi.some(trung)) return;
    onMoi.push(sach);
  });

  if (!themMoi.length && !capNhat.length && !onMoi.length) {
    alert("Không có gì mới trong file này. Nhật ký trên máy đã đầy đủ.");
    return;
  }

  const dongY = confirm(
    "File sao lưu có:\n" +
    "• " + themMoi.length + " ngày mới\n" +
    "• " + capNhat.length + " ngày có bản mới hơn (sẽ thay bản trên máy)\n" +
    "• " + giuNguyen + " ngày giữ nguyên\n" +
    "• " + onMoi.length + " bài ôn mới\n\nNhập vào?"
  );
  if (!dongY) return;

  themMoi.concat(capNhat).forEach((s) => { duLieu.entries[s.date] = s; });
  duLieu.reviews.push(...onMoi);
  if (luuDuLieu()) {
    alert("✓ Đã nhập xong!");
    moNgay(ngayDangViet);
    capNhatNhac();
    capNhatHuyHieu();
  }
}


// ---------- 10. MÃ PIN ----------

let dangKhoa = false;
let lucAn = 0;

// Biến mã PIN thành một chuỗi "băm" để không lưu mã PIN thật
async function bamPin(pin, muoi, kieu) {
  const vao = muoi + ":" + pin;
  if (kieu === "sha256") {
    const so = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(vao));
    return Array.from(new Uint8Array(so), (b) => b.toString(16).padStart(2, "0")).join("");
  }
  // Cách dự phòng khi trình duyệt không hỗ trợ cách trên
  let h = 2166136261;
  for (let i = 0; i < vao.length; i++) {
    h ^= vao.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16);
}

async function datPin() {
  const a = $("#pin-moi").value;
  const b = $("#pin-lai").value;
  if (!/^\d{4,6}$/.test(a)) { $("#pin-tb").textContent = "Mã PIN cần từ 4 đến 6 chữ số."; return; }
  if (a !== b) { $("#pin-tb").textContent = "Hai lần nhập không giống nhau."; return; }

  const muoi = Array.from(crypto.getRandomValues(new Uint8Array(16)), (x) => x.toString(16).padStart(2, "0")).join("");
  const kieu = window.crypto && crypto.subtle ? "sha256" : "fnv";
  duLieu.settings.pinSalt = muoi;
  duLieu.settings.pinKieu = kieu;
  duLieu.settings.pinHash = await bamPin(a, muoi, kieu);
  if (luuDuLieu()) {
    veCaiDat();
    $("#pin-tb").textContent = "✓ Đã đặt mã PIN. Hãy ghi nhớ nó!";
  }
}

function tatPin() {
  if (!confirm("Tắt mã PIN? App sẽ mở ngay mà không hỏi mã.")) return;
  delete duLieu.settings.pinHash;
  delete duLieu.settings.pinSalt;
  delete duLieu.settings.pinKieu;
  luuDuLieu();
  veCaiDat();
  $("#pin-tb").textContent = "Đã tắt mã PIN.";
}

function khoaApp() {
  if (!duLieu.settings.pinHash) return;
  luuNeuDangCho();
  if (document.activeElement) document.activeElement.blur();
  dangKhoa = true;
  $("#app").hidden = true;
  $("#khoa").hidden = false;
  $("#khoa-pin").value = "";
  $("#khoa-loi").textContent = "";
}

async function moKhoa() {
  const s = duLieu.settings;
  const h = await bamPin($("#khoa-pin").value, s.pinSalt, s.pinKieu);
  if (h === s.pinHash) {
    dangKhoa = false;
    $("#khoa").hidden = true;
    $("#app").hidden = false;
    capNhatNhac();
    capNhatHuyHieu();
  } else {
    $("#khoa-loi").textContent = "Sai mã PIN, thử lại.";
    $("#khoa-pin").value = "";
    $("#khoa-pin").focus();
  }
}

function quenPin() {
  if (!confirm(
    "Mã PIN không thể lấy lại.\n\n" +
    "Cách duy nhất là XÓA TOÀN BỘ nhật ký trên thiết bị này, rồi nhập lại từ file sao lưu (nếu bạn có).\n\n" +
    "Bạn muốn xóa?"
  )) return;
  const go = prompt("Gõ chữ XOA (viết hoa, không dấu) để xác nhận xóa hết:");
  if (go !== "XOA") { alert("Đã hủy. Không xóa gì cả."); return; }
  localStorage.removeItem(KHO);
  location.reload();
}


// ---------- 11. Màn hình CÀI ĐẶT ----------

function veCaiDat() {
  const lan = duLieu.settings.lastBackup;
  $("#lan-sao-luu").textContent = lan
    ? "Lần sao lưu gần nhất: " + luc(lan)
    : "Bạn chưa sao lưu lần nào.";

  const coPin = !!duLieu.settings.pinHash;
  $("#pin-trang-thai").textContent = coPin
    ? "Đang bật: app hỏi mã PIN mỗi khi mở, và khi bạn quay lại sau hơn 1 phút."
    : "Đang tắt.";
  $("#pin-dat").textContent = coPin ? "Đổi mã PIN" : "Đặt mã PIN";
  $("#pin-tat").hidden = !coPin;
  $("#khoa-ngay").hidden = !coPin;
  $("#pin-moi").value = "";
  $("#pin-lai").value = "";
  $("#pin-tb").textContent = "";
  $("#phien-ban").textContent = "Phiên bản " + PHIEN_BAN + (DUNG_THU ? " · chế độ dùng thử" : "");
}


// ---------- 12. DỮ LIỆU MẪU (chỉ dùng ở chế độ dùng thử) ----------

const MAU = {
  recall: [
    "Sáng dậy hơi muộn, ăn phở ở đầu ngõ rồi đi làm. Chiều họp nhóm khá căng. Tối gọi điện cho mẹ gần một tiếng.",
    "Trời mưa cả ngày. Làm việc ở nhà, đọc xong hai chương sách. Tối nấu canh chua, hơi mặn.",
    "Đi bộ buổi sáng quanh hồ. Gặp lại bạn cũ ở quán cà phê, nói chuyện về công việc mới của bạn ấy.",
    "Một ngày bận rộn: ba cuộc họp liền nhau, trưa ăn vội cơm hộp. Về nhà mệt nhưng vẫn tập thể dục 20 phút.",
    "Cuối tuần dọn nhà, giặt chăn. Chiều đi siêu thị mua đồ cho cả tuần. Tối xem một bộ phim cũ.",
    "Sáng nộp báo cáo đúng hạn, được sếp khen. Chiều hơi buồn ngủ. Tối học tiếng Anh 30 phút.",
  ],
  done: [
    "Hoàn thành báo cáo tháng.\nTập thể dục 20 phút.",
    "Đọc sách 2 chương.\nNấu cơm tối.",
    "Họp nhóm, chia việc cho dự án mới.",
    "Dọn nhà, đi chợ.",
    "Học tiếng Anh 30 phút.\nTrả lời hết email tồn đọng.",
  ],
  good: [
    "Được sếp khen.",
    "Mẹ khỏe, nói chuyện vui.",
    "Trời đẹp, đi bộ rất thích.",
    "Gặp lại bạn cũ.",
    "Ngủ đủ giấc.",
  ],
  lessons: [
    "Lướt điện thoại quá khuya. Bài học: để điện thoại ngoài phòng ngủ.",
    "Nói hơi gắt trong cuộc họp. Lần sau hít thở trước khi trả lời.",
    "Quên uống đủ nước.",
    "Hứa quá nhiều việc trong một ngày.",
    "",
  ],
  plan: [
    "Dậy lúc 6 giờ, đi bộ 30 phút.",
    "Hoàn thành phần thuyết trình.",
    "Gọi điện cho bà.",
    "Đọc tiếp sách, ngủ trước 23 giờ.",
    "Đi khám răng.",
  ],
};

function taoDuLieuMau() {
  let hat = 7;   // số ngẫu nhiên cố định, để lần nào tạo cũng giống nhau
  const ngauNhien = () => { hat = (hat * 9301 + 49297) % 233280; return hat / 233280; };
  const chon = (ds) => ds[Math.floor(ngauNhien() * ds.length)];

  const d = duLieuTrong();
  const goc = ngayMacDinh();

  for (let i = 45; i >= 1; i--) {
    const s = congNgay(goc, -i);
    if (![1, 7, 30].includes(i) && ngauNhien() < 0.2) continue;   // thỉnh thoảng bỏ trống
    const t = docNgay(s);
    t.setHours(21, 30);
    const e = { date: s, mood: ngauNhien() < 0.08 ? 1 : 2 + Math.floor(ngauNhien() * 4) };
    TRUONG.forEach((tr) => { e[tr.khoa] = chon(MAU[tr.khoa]); });
    e.createdAt = e.updatedAt = t.toISOString();
    d.entries[s] = e;
  }

  for (let i = 40; i >= 1; i--) {
    const ngayOn = congNgay(goc, -i);
    MOC_ON.forEach((m) => {
      const dich = congNgay(ngayOn, -m.so);
      if (!d.entries[dich] || ngauNhien() < 0.3) return;
      const r = ngauNhien();
      const nguong = m.so === 1 ? [0.7, 0.95] : m.so === 7 ? [0.4, 0.8] : [0.2, 0.55];
      const t = docNgay(ngayOn);
      t.setHours(20, 0);
      d.reviews.push({
        id: "mau-" + ngayOn + "-" + m.so,
        reviewDate: ngayOn,
        targetDate: dich,
        offset: m.so,
        recallText: "(dữ liệu mẫu) " + d.entries[dich].recall.split(".")[0] + ".",
        rating: r < nguong[0] ? "ro" : r < nguong[1] ? "mo" : "quen",
        createdAt: t.toISOString(),
      });
    });
  }
  return d;
}

function taoLaiDuLieuMau() {
  if (!confirm("Xóa dữ liệu dùng thử và tạo lại dữ liệu mẫu?")) return;
  localStorage.removeItem(KHO);
  location.reload();
}


// ---------- 13. Chuyển tab ----------

function chuyenTab(ten) {
  luuNeuDangCho();
  document.querySelectorAll(".tab").forEach((t) => { t.hidden = t.id !== "tab-" + ten; });
  document.querySelectorAll(".thanh-duoi button").forEach((b) => {
    if (b.dataset.tab === ten) b.setAttribute("aria-current", "page");
    else b.removeAttribute("aria-current");
  });
  if (ten === "viet") capNhatNhac();
  if (ten === "on") veManOn();
  if (ten === "xem") chonPhanXem("ngay");
  if (ten === "caidat") veCaiDat();
  capNhatHuyHieu();
  window.scrollTo(0, 0);
}


// ---------- 14. Gắn các nút và khởi động ----------

duLieu = taiDuLieu();
if (DUNG_THU) luuDuLieu();

dungManViet();

document.querySelectorAll(".thanh-duoi button").forEach((b) => {
  b.addEventListener("click", () => chuyenTab(b.dataset.tab));
});

$("#ngay").addEventListener("change", () => {
  const v = $("#ngay").value;
  if (!v || v > homNay()) {          // không cho chọn ngày trong tương lai
    $("#ngay").value = ngayDangViet;
    return;
  }
  moNgay(v);
});

$("#nut-luu").addEventListener("click", luuNgay);
$("#nhac-nut").addEventListener("click", () => chuyenTab("caidat"));

$("#seg-ngay").addEventListener("click", () => chonPhanXem("ngay"));
$("#seg-tk").addEventListener("click", () => chonPhanXem("tk"));
$("#ct-quay-lai").addEventListener("click", veDanhSach);
$("#ct-sua").addEventListener("click", () => {
  moNgay(ngayChiTiet);
  chuyenTab("viet");
});
$("#ct-xoa").addEventListener("click", () => {
  if (!confirm("Xóa hẳn nhật ký " + ngayDep(ngayChiTiet) + "?")) return;
  delete duLieu.entries[ngayChiTiet];
  luuDuLieu();
  if (ngayChiTiet === ngayDangViet) { clearTimeout(henGio); henGio = null; moNgay(ngayDangViet); }
  veDanhSach();
  capNhatHuyHieu();
});

$("#xuat-json").addEventListener("click", xuatJson);
$("#xuat-txt").addEventListener("click", xuatBanDoc);
$("#nhap-nut").addEventListener("click", () => $("#nhap-file").click());
$("#nhap-file").addEventListener("change", async (ev) => {
  const tep = ev.target.files[0];
  if (tep) await nhapFile(tep);
  ev.target.value = "";   // để có thể chọn lại cùng file
});

$("#pin-dat").addEventListener("click", datPin);
$("#pin-tat").addEventListener("click", tatPin);
$("#khoa-ngay").addEventListener("click", khoaApp);
$("#khoa-mo").addEventListener("click", moKhoa);
$("#khoa-pin").addEventListener("keydown", (ev) => { if (ev.key === "Enter") moKhoa(); });
$("#khoa-quen").addEventListener("click", quenPin);

if (DUNG_THU) {
  $("#bang-dung-thu").hidden = false;
  $("#tao-lai-mau").addEventListener("click", taoLaiDuLieuMau);
}

// Rời app: lưu ngay. Quay lại sau hơn 1 phút: khóa lại.
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    lucAn = Date.now();
    luuNeuDangCho();
  } else {
    if (duLieu.settings.pinHash && !dangKhoa && Date.now() - lucAn > 60000) khoaApp();
    capNhatHuyHieu();
  }
});
window.addEventListener("pagehide", luuNeuDangCho);

// Khi app chạy trên mạng (GitHub Pages): cho phép dùng khi không có mạng,
// và xin trình duyệt đừng tự xóa dữ liệu.
if (location.protocol.startsWith("http")) {
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
}

// Khởi động
moNgay(ngayMacDinh());
chuyenTab("viet");
if (duLieu.settings.pinHash) khoaApp();
else $("#app").hidden = false;
