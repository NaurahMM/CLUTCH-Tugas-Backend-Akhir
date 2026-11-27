// controllers/activityController.js
import * as activityService from "../services/activityService.js";

// Satu tempat untuk menangani error: AppError -> status-nya, error validasi Mongoose -> 400, sisanya 500
const handleError = (res, error, label) => {
    if (error.status) {
        return res.status(error.status).json({ status: "error", message: error.message });
    }
    if (error.name === "ValidationError") {
        return res.status(400).json({ status: "error", message: error.message });
    }
    console.error(`ERROR di ${label}:`, error);
    return res.status(500).json({ status: "error", message: "Internal Server Error" });
};

// CREATE
export const createActivity = async (req, res) => {
    try {
        const { judul, jenis, mataKuliah, deadline } = req.body ?? {};

        // Validasi wajib
        if (!judul || !jenis || !mataKuliah || !deadline) {
            return res.status(400).json({
                status: "error",
                message: "Data judul, jenis, mataKuliah, dan deadline wajib diisi"
            });
        }

        const activity = await activityService.createActivityService(req.body);
        res.status(201).json({ status: "success", message: "Kegiatan berhasil ditambahkan", data: activity });
    } catch (error) {
        handleError(res, error, "createActivity");
    }
};

// GET ALL & FILTER & SORT
export const getActivities = async (req, res) => {
    try {
        // Semua query params (jenis, mataKuliah, status, sortBy, order, dll.) dikirim ke service
        const data = await activityService.getAllActivitiesService(req.query);
        res.status(200).json({ status: "success", total: data.length, data });
    } catch (error) {
        handleError(res, error, "getActivities");
    }
};

// GET ONE
export const getActivityById = async (req, res) => {
    try {
        const activity = await activityService.getActivityByIdService(req.params.id);
        if (!activity) {
            return res.status(404).json({ status: "error", message: "Kegiatan tidak ditemukan" });
        }
        res.status(200).json({ status: "success", data: activity });
    } catch (error) {
        handleError(res, error, "getActivityById");
    }
};

// UPDATE
export const updateActivity = async (req, res) => {
    try {
        const updated = await activityService.updateActivityService(req.params.id, req.body ?? {});
        if (!updated) {
            return res.status(404).json({ status: "error", message: "Kegiatan tidak ditemukan" });
        }
        res.status(200).json({ status: "success", message: "Kegiatan berhasil diperbarui", data: updated });
    } catch (error) {
        handleError(res, error, "updateActivity");
    }
};

// DELETE
export const deleteActivity = async (req, res) => {
    try {
        const deleted = await activityService.deleteActivityService(req.params.id);
        if (!deleted) {
            return res.status(404).json({ status: "error", message: "Kegiatan tidak ditemukan" });
        }
        res.status(200).json({ status: "success", message: "Kegiatan berhasil dihapus" });
    } catch (error) {
        handleError(res, error, "deleteActivity");
    }
};

// ACADEMIC SUMMARY
export const getSummary = async (req, res) => {
    try {
        const data = await activityService.getSummaryService();
        res.status(200).json({ status: "success", data });
    } catch (error) {
        handleError(res, error, "getSummary");
    }
};
