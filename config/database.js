// config/database.js
import mongoose from "mongoose";
import dns from "node:dns";
dns.setServers(["8.8.8.8", "1.1.1.1"]);

// Menghubungkan aplikasi ke MongoDB menggunakan connection string dari .env
const connectDB = async () => {
    const uri = process.env.MONGODB_URI;

    if (!uri) {
        console.error("MONGODB_URI belum diatur. Salin .env.example menjadi .env lalu isi nilainya.");
        process.exit(1);
    }

    try {
        await mongoose.connect(uri);
        console.log(`MongoDB terhubung: ${mongoose.connection.host}/${mongoose.connection.name}`);
    } catch (error) {
        console.error("Gagal terhubung ke MongoDB:", error.message);
        process.exit(1);
    }
};

export default connectDB;
