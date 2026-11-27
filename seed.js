// seed.js
// Mengisi database dengan data contoh (dikembangkan dari tasks.json pada project CLI).
// Jalankan dengan: npm run seed   (PERINGATAN: menghapus isi collection academicActivities)
import "dotenv/config";
import mongoose from "mongoose";
import connectDB from "./config/database.js";
import AcademicActivity from "./models/AcademicActivity.js";

// Tanggal relatif dari hari ini supaya fitur pemantauan deadline langsung terlihat
const daysFromToday = (n) => {
    const d = new Date();
    d.setUTCHours(0, 0, 0, 0);
    d.setUTCDate(d.getUTCDate() + n);
    return d;
};

const sampleData = [
    { judul: "Membuat laporan praktikum", jenis: "Tugas", mataKuliah: "Sistem Operasi", deadline: daysFromToday(-2), prioritas: "Tinggi", status: "Belum selesai" },
    { judul: "Latihan soal OOP", jenis: "Tugas", mataKuliah: "Pemrograman Berorientasi Objek", deadline: daysFromToday(2), prioritas: "Sedang", status: "Sedang dikerjakan" },
    { judul: "Membaca materi basis data", jenis: "Tugas", mataKuliah: "Basis Data", deadline: daysFromToday(5), prioritas: "Rendah", status: "Selesai" },
    { judul: "UTS Basis Data", jenis: "Ujian", mataKuliah: "Basis Data", deadline: daysFromToday(6), prioritas: "Tinggi", status: "Belum selesai", catatan: "Materi: ERD, normalisasi, SQL dasar" },
    { judul: "UAS Sistem Operasi", jenis: "Ujian", mataKuliah: "Sistem Operasi", deadline: daysFromToday(20), prioritas: "Tinggi", status: "Belum selesai" }
];

const seed = async () => {
    await connectDB();
    await AcademicActivity.deleteMany({});
    const inserted = await AcademicActivity.insertMany(sampleData);
    console.log(`Seed berhasil: ${inserted.length} kegiatan dimasukkan.`);
    await mongoose.disconnect();
};

seed();
