// Frontend CLUTCH: memanggil REST API di /activities
const API = "/activities";
const $ = (id) => document.getElementById(id);
const dlg = $("dlg"), form = $("form");
const confirmDlg = $("confirmDlg");
const calDlg = $("calDlg");
let editingId = null;
let allActivities = [];

// State kalender
const nowDate = new Date();
let calYear = nowDate.getUTCFullYear();
let calMonth = nowDate.getUTCMonth(); // 0-11
let selectedDayKey = null; // "YYYY-MM-DD" atau null

// Ikon SVG dari report_24dp & alarm_on_24dp
const ICON_REPORT = `<svg viewBox="0 -960 960 960" aria-hidden="true"><path d="M480-280q17 0 28.5-11.5T520-320q0-17-11.5-28.5T480-360q-17 0-28.5 11.5T440-320q0 17 11.5 28.5T480-280Zm-40-160h80v-240h-80v240ZM330-120 120-330v-300l210-210h300l210 210v300L630-120H330Zm34-80h232l164-164v-232L596-760H364L200-596v232l164 164Zm116-280Z"/></svg>`;
const ICON_ALARM_ON = `<svg viewBox="0 -960 960 960" aria-hidden="true"><path d="m438-338 226-226-57-57-169 169-84-84-57 57 141 141Zm42 258q-75 0-140.5-28.5t-114-77q-48.5-48.5-77-114T120-440q0-75 28.5-140.5t77-114q48.5-48.5 114-77T480-800q75 0 140.5 28.5t114 77q48.5 48.5 77 114T840-440q0 75-28.5 140.5t-77 114q48.5 48.5-114 77T480-80Zm0-360ZM224-866l56 56-170 170-56-56 170-170Zm512 0 170 170-56 56-170-170 56-56ZM480-160q117 0 198.5-81.5T760-440q0-117-81.5-198.5T480-720q-117 0-198.5 81.5T200-440q0 117 81.5 198.5T480-160Z"/></svg>`;

// Cegah XSS: semua teks dari database di-escape sebelum masuk innerHTML
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmtDate = (iso) => new Date(iso).toLocaleDateString("id-ID", { weekday: "short", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const statusClass = (st) => `status-${String(st ?? "").trim().replace(/\s+/g, "-")}`;
const toDateKey = (iso) => String(iso ?? "").slice(0, 10);

function toast(msg) {
  const t = $("toast");
  t.textContent = msg; t.classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => t.classList.remove("show"), 2600);
}

// Notifikasi konfirmasi custom pengganti window.confirm
function customConfirm(message) {
  return new Promise((resolve) => {
    $("confirmText").textContent = message;
    const onCancel = () => { cleanup(); resolve(false); };
    const onOk = () => { cleanup(); resolve(true); };
    const cleanup = () => {
      $("confirmCancel").removeEventListener("click", onCancel);
      $("confirmOk").removeEventListener("click", onOk);
      confirmDlg.close();
    };
    $("confirmCancel").addEventListener("click", onCancel);
    $("confirmOk").addEventListener("click", onOk);
    confirmDlg.showModal();
  });
}

async function api(path = "", options = {}) {
  const res = await fetch(API + path, {
    headers: { "Content-Type": "application/json" }, ...options
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.message || "Terjadi kesalahan");
  return json;
}

// Isi kotak kiri kartu (angka atau ikon SVG)
function tileContent(a) {
  if (a.status === "Selesai") return { visual: ICON_ALARM_ON, label: "selesai" };
  if (a.sisaHari < 0) return { visual: `<b>${-a.sisaHari}</b>`, label: "hari telat" };
  if (a.sisaHari === 0) return { visual: ICON_REPORT, label: "hari ini" };
  return { visual: `<b>${a.sisaHari}</b>`, label: "hari lagi" };
}

function cardHTML(a) {
  const cls = a.statusDeadline === "Hari ini" ? "Hari" : a.statusDeadline;
  const t = tileContent(a);
  return `
  <article class="card ${cls}">
    <div class="tile">${t.visual}<span>${t.label}</span></div>
    <div class="body">
      <div class="chips">
        <span class="chip ${esc(a.jenis)}">${esc(a.jenis)}</span>
        <span class="chip p-${esc(a.prioritas)}">Prioritas ${esc(a.prioritas)}</span>
        <span class="chip status ${esc(statusClass(a.status))}">${esc(a.status)}</span>
      </div>
      <h3>${esc(a.judul)}</h3>
      <p class="meta">📚 ${esc(a.mataKuliah)} · 📅 ${esc(fmtDate(a.deadline))}</p>
      ${a.catatan ? `<p class="catatan">${esc(a.catatan)}</p>` : ""}
      <div class="card-actions">
        ${a.status !== "Selesai" ? `<button class="btn small" data-act="done" data-id="${a._id}">✓ Selesai</button>` : ""}
        <button class="btn small" data-act="edit" data-id="${a._id}">Edit</button>
        <button class="btn small danger" data-act="delete" data-id="${a._id}">Hapus</button>
      </div>
    </div>
  </article>`;
}

let current = [];

async function loadList() {
  const statusVal = $("fStatus").value;
  const params = new URLSearchParams();
  const add = (k, v) => v && params.set(k, v);
  add("search", $("fSearch").value.trim());
  add("jenis", $("fJenis").value);
  if (statusVal && statusVal !== "Terlambat") add("status", statusVal);
  add("prioritas", $("fPrioritas").value);
  const [sortBy, order] = $("fSort").value.split("|");
  params.set("sortBy", sortBy); params.set("order", order);

  try {
    let { data } = await api("?" + params);
    if (statusVal === "Terlambat") {
      data = data.filter((a) => a.status !== "Selesai" && (a.sisaHari < 0 || a.statusDeadline === "Terlambat"));
    }
    current = data;
    $("list").innerHTML = data.length ? data.map(cardHTML).join("") : `<p class="empty">Belum ada kegiatan yang cocok 🌱</p>`;
  } catch (e) {
    $("list").innerHTML = `<p class="empty">Gagal memuat data: ${esc(e.message)}</p>`;
  }
}

async function loadAllForCalendar() {
  try {
    const { data } = await api("?sortBy=deadline&order=asc");
    allActivities = Array.isArray(data) ? data : [];
    if (calDlg.open) renderCalendarModal();
  } catch {
    allActivities = [];
  }
}

async function loadSummary() {
  try {
    const { data: s } = await api("/summary");
    $("summary").innerHTML = `
      <div class="stat"><b>${s.total}</b><span>Total kegiatan</span></div>
      <div class="stat"><b>${s.perJenis.Tugas}</b><span>Tugas</span></div>
      <div class="stat"><b>${s.perJenis.Ujian}</b><span>Ujian</span></div>
      <div class="stat"><b>${s.selesai}</b><span>Selesai</span></div>
      <div class="stat peach"><b>${s.deadline7HariKedepan}</b><span>kegiatan 7 hari ke depan</span></div>
      <div class="stat ${s.terlambat ? "red" : ""}"><b>${s.terlambat}</b><span>Terlambat</span></div>`;
    const u = s.ujianTerdekat;
    $("examBanner").innerHTML = u
      ? `<span class="label">Ujian terdekat</span>
         <div class="days">${u.sisaHari === 0 ? "Hari ini!" : `${u.sisaHari}<small>hari lagi</small>`}</div>
         <div class="title">${esc(u.judul)}</div>
         <div class="sub">${esc(u.mataKuliah)} · ${esc(fmtDate(u.deadline))}</div>`
      : `<span class="label">Ujian terdekat</span>
         <div class="title">Belum ada ujian mendatang 🎉</div>
         <div class="sub">Tambahkan jadwal ujianmu supaya tidak lupa.</div>`;
  } catch { $("summary").innerHTML = ""; }
}

const refresh = () => Promise.all([loadList(), loadSummary(), loadAllForCalendar()]);

// ---------- Render Kalender & List Tanggal ----------
function renderCalendarModal() {
  const monthName = new Date(Date.UTC(calYear, calMonth, 1)).toLocaleDateString("id-ID", {
    month: "long",
    year: "numeric",
    timeZone: "UTC"
  });
  $("calMonthLabel").textContent = monthName;

  const firstWeekday = new Date(Date.UTC(calYear, calMonth, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(calYear, calMonth + 1, 0)).getUTCDate();
  const todayKey = new Date().toISOString().slice(0, 10);

  // Kelompokkan kegiatan berdasarkan YYYY-MM-DD
  const byDay = {};
  for (const a of allActivities) {
    const k = toDateKey(a.deadline);
    if (!k) continue;
    if (!byDay[k]) byDay[k] = [];
    byDay[k].push(a);
  }

  let gridHTML = "";
  for (let i = 0; i < firstWeekday; i++) {
    gridHTML += `<div class="cal-day empty-day" aria-hidden="true"></div>`;
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const mm = String(calMonth + 1).padStart(2, "0");
    const dd = String(d).padStart(2, "0");
    const key = `${calYear}-${mm}-${dd}`;
    const dayItems = byDay[key] || [];
    const hasTugas = dayItems.some((x) => x.jenis === "Tugas");
    const hasUjian = dayItems.some((x) => x.jenis === "Ujian");

    const classes = ["cal-day"];
    if (key === todayKey) classes.push("today");
    if (key === selectedDayKey) classes.push("selected");

    gridHTML += `
      <button type="button" class="${classes.join(" ")}" data-day="${key}">
        <span>${d}</span>
        <span class="cal-dots">
          ${hasTugas ? `<i class="tugas" title="Tugas"></i>` : ""}
          ${hasUjian ? `<i class="ujian" title="Ujian"></i>` : ""}
        </span>
      </button>`;
  }
  $("calDays").innerHTML = gridHTML;

  // Filter agenda di bawah kalender
  const monthPrefix = `${calYear}-${String(calMonth + 1).padStart(2, "0")}-`;
  let items = [];
  if (selectedDayKey) {
    items = byDay[selectedDayKey] || [];
    $("calAgendaTitle").textContent = `Kegiatan · ${fmtDate(selectedDayKey + "T00:00:00.000Z")}`;
    $("calResetDay").style.display = "inline-block";
  } else {
    items = allActivities.filter((a) => toDateKey(a.deadline).startsWith(monthPrefix));
    $("calAgendaTitle").textContent = `List Tanggal & Kegiatan · ${monthName}`;
    $("calResetDay").style.display = "none";
  }

  if (!items.length) {
    $("calAgendaList").innerHTML = `<p class="cal-empty">Tidak ada tugas atau ujian pada tampilan ini.</p>`;
    return;
  }

  $("calAgendaList").innerHTML = items.map((a) => `
    <div class="cal-item">
      <div class="cal-item-left">
        <span class="cal-item-date">📅 ${esc(fmtDate(a.deadline))}</span>
        <span class="cal-item-title">${esc(a.judul)}</span>
        <span class="cal-item-sub">${esc(a.mataKuliah)} · ${esc(a.status)}</span>
      </div>
      <span class="chip ${esc(a.jenis)}">${esc(a.jenis)}</span>
    </div>
  `).join("");
}

$("btnCalendar").addEventListener("click", async () => {
  if (!allActivities.length) await loadAllForCalendar();
  selectedDayKey = null;
  renderCalendarModal();
  calDlg.showModal();
});
$("calClose").addEventListener("click", () => calDlg.close());
$("calPrev").addEventListener("click", () => {
  calMonth--;
  if (calMonth < 0) { calMonth = 11; calYear--; }
  selectedDayKey = null;
  renderCalendarModal();
});
$("calNext").addEventListener("click", () => {
  calMonth++;
  if (calMonth > 11) { calMonth = 0; calYear++; }
  selectedDayKey = null;
  renderCalendarModal();
});
$("calToday").addEventListener("click", () => {
  const n = new Date();
  calYear = n.getUTCFullYear();
  calMonth = n.getUTCMonth();
  selectedDayKey = n.toISOString().slice(0, 10);
  renderCalendarModal();
});
$("calResetDay").addEventListener("click", () => {
  selectedDayKey = null;
  renderCalendarModal();
});
$("calDays").addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-day]");
  if (!btn) return;
  const day = btn.dataset.day;
  selectedDayKey = selectedDayKey === day ? null : day;
  renderCalendarModal();
});

function openForm(activity) {
  editingId = activity?._id ?? null;
  form.reset();
  $("formError").textContent = "";
  $("dlgTitle").textContent = activity ? "Edit Kegiatan" : "Tambah Kegiatan";
  if (activity) {
    for (const k of ["judul", "jenis", "mataKuliah", "prioritas", "status", "catatan"]) form.elements[k].value = activity[k] ?? "";
    form.elements.deadline.value = activity.deadline.slice(0, 10);
  }
  dlg.showModal();
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const body = Object.fromEntries(new FormData(form));
  try {
    await api(editingId ? `/${editingId}` : "", { method: editingId ? "PUT" : "POST", body: JSON.stringify(body) });
    dlg.close();
    toast(editingId ? "Kegiatan diperbarui ✨" : "Kegiatan ditambahkan ✨");
    refresh();
  } catch (err) { $("formError").textContent = err.message; }
});

document.querySelectorAll("[data-add]").forEach((b) => (b.onclick = () => openForm()));
$("btnCancel").onclick = () => dlg.close();

$("list").addEventListener("click", async (e) => {
  const btn = e.target.closest("button[data-act]");
  if (!btn) return;
  const { act, id } = btn.dataset;
  try {
    if (act === "edit") return openForm(current.find((a) => a._id === id));
    if (act === "done") {
      await api(`/${id}`, { method: "PATCH", body: JSON.stringify({ status: "Selesai" }) });
      toast("Yey, selesai! 🎉");
    }
    if (act === "delete") {
      const a = current.find((x) => x._id === id);
      const ok = await customConfirm(`Hapus "${a.judul}"?`);
      if (!ok) return;
      await api(`/${id}`, { method: "DELETE" });
      toast("Kegiatan dihapus");
    }
    refresh();
  } catch (err) { toast(err.message); }
});

let timer;
$("fSearch").addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(loadList, 250); });
["fJenis", "fStatus", "fPrioritas", "fSort"].forEach((id) => $(id).addEventListener("change", loadList));

refresh();