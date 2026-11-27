// models/AcademicActivity.js
import mongoose from "mongoose";

// Nilai baku yang diizinkan (dipakai juga oleh service untuk validasi)
export const JENIS = ["Tugas", "Ujian"];
export const PRIORITAS = ["Tinggi", "Sedang", "Rendah"];
export const STATUS = ["Belum selesai", "Sedang dikerjakan", "Selesai"];

const academicActivitySchema = new mongoose.Schema(
    {
        judul: {
            type: String,
            required: [true, "Judul wajib diisi"],
            trim: true
        },
        jenis: {
            type: String,
            required: [true, "Jenis kegiatan wajib diisi"],
            enum: { values: JENIS, message: "Jenis harus Tugas atau Ujian" }
        },
        mataKuliah: {
            type: String,
            required: [true, "Mata kuliah wajib diisi"],
            trim: true
        },
        // Untuk jenis Ujian, deadline berarti tanggal pelaksanaan ujian
        deadline: {
            type: Date,
            required: [true, "Deadline wajib diisi"]
        },
        prioritas: {
            type: String,
            enum: { values: PRIORITAS, message: "Prioritas harus Tinggi, Sedang, atau Rendah" },
            default: "Sedang"
        },
        status: {
            type: String,
            enum: { values: STATUS, message: "Status harus Belum selesai, Sedang dikerjakan, atau Selesai" },
            default: "Belum selesai"
        },
        catatan: {
            type: String,
            trim: true,
            default: ""
        }
    },
    {
        timestamps: true,
        versionKey: false
    }
);

// Collection bernama "academicActivities"
const AcademicActivity = mongoose.model(
    "AcademicActivity",
    academicActivitySchema,
    "academicActivities"
);

export default AcademicActivity;
