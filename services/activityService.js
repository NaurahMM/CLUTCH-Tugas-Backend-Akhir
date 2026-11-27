// services/activityService.js
import AcademicActivity, { JENIS, PRIORITAS, STATUS } from "../models/AcademicActivity.js";

// Error dengan HTTP status code, ditangkap oleh controller
export class AppError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

// ---------- HELPER ----------

const TIMEZONE = process.env.TIMEZONE || "Asia/Jakarta";
const DAY_MS = 24 * 60 * 60 * 1000;

const normalizeText = (value) => String(value ?? "").trim();

// Cocokkan teks tanpa peduli huruf besar/kecil, kembalikan nilai baku atau null
const matchEnum = (list, value) => {
    const text = normalizeText(value).toLowerCase();
    return list.find((item) => item.toLowerCase() === text) ?? null;
};

// Validasi tanggal YYYY-MM-DD yang benar-benar ada, kembalikan Date (UTC) atau null
export const parseDate = (value) => {
    const text = normalizeText(value);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return null;

    const [year, month, day] = text.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    const valid =
        date.getUTCFullYear() === year &&
        date.getUTCMonth() === month - 1 &&
        date.getUTCDate() === day;

    return valid ? date : null;
};

// Tanggal hari ini (zona waktu lokal) sebagai Date UTC tengah malam
const getToday = () => {
    const todayString = new Intl.DateTimeFormat("en-CA", { timeZone: TIMEZONE }).format(new Date());
    return parseDate(todayString);
};

const isValidId = (id) => /^[0-9a-fA-F]{24}$/.test(String(id));

const assertValidId = (id) => {
    if (!isValidId(id)) throw new AppError(400, "ID tidak valid");
};

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Tambahkan info pemantauan deadline pada setiap kegiatan
const withDeadlineInfo = (activity) => {
    const item = typeof activity.toObject === "function" ? activity.toObject() : activity;
    const sisaHari = Math.round((item.deadline - getToday()) / DAY_MS);

    let statusDeadline;
    if (item.status === "Selesai") statusDeadline = "Selesai";
    else if (sisaHari < 0) statusDeadline = "Terlambat";
    else if (sisaHari === 0) statusDeadline = "Hari ini";
    else if (sisaHari <= 3) statusDeadline = "Segera";
    else statusDeadline = "Aman";

    return { ...item, sisaHari, statusDeadline };
};

// Validasi dan bersihkan input. partial=true untuk update (hanya field yang dikirim)
const buildPayload = (body, partial = false) => {
    const payload = {};

    if (!partial || body.judul !== undefined) {
        payload.judul = normalizeText(body.judul);
        if (!payload.judul) throw new AppError(400, "Judul tidak boleh kosong");
    }

    if (!partial || body.mataKuliah !== undefined) {
        payload.mataKuliah = normalizeText(body.mataKuliah);
        if (!payload.mataKuliah) throw new AppError(400, "Mata kuliah tidak boleh kosong");
    }

    if (!partial || body.jenis !== undefined) {
        payload.jenis = matchEnum(JENIS, body.jenis);
        if (!payload.jenis) throw new AppError(400, "Jenis harus Tugas atau Ujian");
    }

    if (!partial || body.deadline !== undefined) {
        payload.deadline = parseDate(body.deadline);
        if (!payload.deadline) {
            throw new AppError(400, "Format deadline tidak valid. Gunakan format YYYY-MM-DD");
        }
    }

    if (body.prioritas !== undefined) {
        payload.prioritas = matchEnum(PRIORITAS, body.prioritas);
        if (!payload.prioritas) throw new AppError(400, "Prioritas harus Tinggi, Sedang, atau Rendah");
    }

    if (body.status !== undefined) {
        payload.status = matchEnum(STATUS, body.status);
        if (!payload.status) {
            throw new AppError(400, "Status harus Belum selesai, Sedang dikerjakan, atau Selesai");
        }
    }

    if (body.catatan !== undefined) payload.catatan = normalizeText(body.catatan);

    return payload;
};

// ---------- FUNGSI UTAMA ----------

// 1. CREATE
export const createActivityService = async (body) => {
    const activity = await AcademicActivity.create(buildPayload(body));
    return withDeadlineInfo(activity);
};

// 2. READ ALL + FILTER + SORT
export const getAllActivitiesService = async (queryParams) => {
    const { jenis, mataKuliah, status, prioritas, search, dariTanggal, sampaiTanggal, terlambat } = queryParams;
    const sortBy = queryParams.sortBy ?? "deadline";
    const order = String(queryParams.order ?? "asc").toLowerCase();

    const filter = {};

    if (jenis) {
        filter.jenis = matchEnum(JENIS, jenis);
        if (!filter.jenis) throw new AppError(400, "Filter jenis harus Tugas atau Ujian");
    }
    if (status) {
        filter.status = matchEnum(STATUS, status);
        if (!filter.status) throw new AppError(400, "Filter status tidak valid");
    }
    if (prioritas) {
        filter.prioritas = matchEnum(PRIORITAS, prioritas);
        if (!filter.prioritas) throw new AppError(400, "Filter prioritas tidak valid");
    }
    if (mataKuliah) {
        filter.mataKuliah = { $regex: escapeRegex(normalizeText(mataKuliah)), $options: "i" };
    }
    if (search) {
        const regex = { $regex: escapeRegex(normalizeText(search)), $options: "i" };
        filter.$or = [{ judul: regex }, { mataKuliah: regex }];
    }

    // Rentang deadline
    if (dariTanggal || sampaiTanggal) {
        filter.deadline = {};
        if (dariTanggal) {
            const from = parseDate(dariTanggal);
            if (!from) throw new AppError(400, "dariTanggal harus berformat YYYY-MM-DD");
            filter.deadline.$gte = from;
        }
        if (sampaiTanggal) {
            const to = parseDate(sampaiTanggal);
            if (!to) throw new AppError(400, "sampaiTanggal harus berformat YYYY-MM-DD");
            filter.deadline.$lte = to;
        }
    }

    // Hanya kegiatan yang lewat deadline dan belum selesai
    if (String(terlambat).toLowerCase() === "true") {
        if (filter.status === "Selesai") {
            throw new AppError(400, "terlambat=true tidak bisa digabung dengan status=Selesai");
        }
        filter.deadline = { ...filter.deadline, $lt: getToday() };
        if (!filter.status) filter.status = { $ne: "Selesai" };
    }

    const allowedSort = ["deadline", "prioritas", "judul", "mataKuliah", "createdAt"];
    if (!allowedSort.includes(sortBy)) {
        throw new AppError(400, `sortBy harus salah satu dari: ${allowedSort.join(", ")}`);
    }
    if (!["asc", "desc"].includes(order)) {
        throw new AppError(400, "order harus asc atau desc");
    }
    const direction = order === "desc" ? -1 : 1;

    let activities = await AcademicActivity.find(filter).sort({ deadline: 1, _id: 1 });

    if (sortBy === "prioritas") {
        // Tinggi -> Sedang -> Rendah (asc), bukan urutan alfabet
        const rank = Object.fromEntries(PRIORITAS.map((p, i) => [p, i]));
        activities.sort((a, b) => (rank[a.prioritas] - rank[b.prioritas]) * direction);
    } else if (sortBy !== "deadline" || direction === -1) {
        activities.sort((a, b) => {
            const x = a[sortBy];
            const y = b[sortBy];
            const cmp = x instanceof Date ? x - y : String(x).localeCompare(String(y), "id");
            return cmp * direction;
        });
    }

    return activities.map(withDeadlineInfo);
};

// 3. READ BY ID
export const getActivityByIdService = async (id) => {
    assertValidId(id);
    const activity = await AcademicActivity.findById(id);
    return activity ? withDeadlineInfo(activity) : null;
};

// 4. UPDATE
export const updateActivityService = async (id, body) => {
    assertValidId(id);

    const payload = buildPayload(body, true);
    if (Object.keys(payload).length === 0) {
        throw new AppError(400, "Tidak ada data yang diperbarui");
    }

    const activity = await AcademicActivity.findByIdAndUpdate(id, payload, {
        new: true,
        runValidators: true
    });
    return activity ? withDeadlineInfo(activity) : null;
};

// 5. DELETE
export const deleteActivityService = async (id) => {
    assertValidId(id);
    const deleted = await AcademicActivity.findByIdAndDelete(id);
    return Boolean(deleted);
};

// 6. SUMMARY
export const getSummaryService = async () => {
    const today = getToday();
    const in7Days = new Date(today.getTime() + 7 * DAY_MS);
    const belumSelesai = { status: { $ne: "Selesai" } };

    const [total, perJenisRaw, perStatusRaw, terlambat, deadline7Hari, urgent, ujianTerdekat] =
        await Promise.all([
            AcademicActivity.countDocuments(),
            AcademicActivity.aggregate([{ $group: { _id: "$jenis", jumlah: { $sum: 1 } } }]),
            AcademicActivity.aggregate([{ $group: { _id: "$status", jumlah: { $sum: 1 } } }]),
            AcademicActivity.countDocuments({ ...belumSelesai, deadline: { $lt: today } }),
            AcademicActivity.countDocuments({ ...belumSelesai, deadline: { $gte: today, $lte: in7Days } }),
            AcademicActivity.countDocuments({ ...belumSelesai, prioritas: "Tinggi" }),
            AcademicActivity.findOne({ ...belumSelesai, jenis: "Ujian", deadline: { $gte: today } }).sort({ deadline: 1 })
        ]);

    // Pastikan semua kategori muncul walau jumlahnya 0
    const perJenis = Object.fromEntries(JENIS.map((j) => [j, 0]));
    perJenisRaw.forEach(({ _id, jumlah }) => (perJenis[_id] = jumlah));
    const perStatus = Object.fromEntries(STATUS.map((s) => [s, 0]));
    perStatusRaw.forEach(({ _id, jumlah }) => (perStatus[_id] = jumlah));

    return {
        total,
        perJenis,
        perStatus,
        selesai: perStatus["Selesai"],
        belumSelesai: total - perStatus["Selesai"],
        terlambat,
        deadline7HariKedepan: deadline7Hari,
        prioritasTinggiBelumSelesai: urgent,
        adaPrioritasTinggiBelumSelesai: urgent > 0,
        semuaSelesai: total > 0 && perStatus["Selesai"] === total,
        ujianTerdekat: ujianTerdekat ? withDeadlineInfo(ujianTerdekat) : null
    };
};
