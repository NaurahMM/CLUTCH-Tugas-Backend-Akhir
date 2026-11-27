// index.js
import "dotenv/config";
import express from "express";
import path from "path";
import connectDB from "./config/database.js";
import activityRoutes from "./routes/activityRoutes.js";

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware untuk membaca JSON dari body request
app.use(express.json());

// Frontend (HTML/CSS/JS) disajikan dari folder public -> http://localhost:5000
app.use(express.static(path.join(import.meta.dirname, "public")));

// Menggunakan Routes
app.use("/activities", activityRoutes);

// Endpoint info API
app.get("/api", (req, res) => {
    res.send("Selamat datang di API KULIAHTRACK - Manajemen Tugas & Jadwal Ujian Kuliah");
});

// Route tidak ditemukan
app.use((req, res) => {
    res.status(404).json({ status: "error", message: "Endpoint tidak ditemukan" });
});

// Error handler global (contoh: JSON body rusak)
app.use((err, req, res, next) => {
    if (err.type === "entity.parse.failed") {
        return res.status(400).json({ status: "error", message: "Body request bukan JSON yang valid" });
    }
    console.error(err);
    res.status(500).json({ status: "error", message: "Internal Server Error" });
});

// Hubungkan database dulu, baru jalankan server
await connectDB();
app.listen(PORT, () => {
    console.log(`Server berjalan di http://localhost:${PORT}`);
});
