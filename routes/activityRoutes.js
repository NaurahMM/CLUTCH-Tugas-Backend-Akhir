// routes/activityRoutes.js
import express from "express";
import {
    createActivity,
    getActivities,
    getActivityById,
    updateActivity,
    deleteActivity,
    getSummary
} from "../controllers/activityController.js";

const router = express.Router();

router.post("/", createActivity);
router.get("/", getActivities);

// Harus di atas "/:id" supaya "summary" tidak dianggap sebagai id
router.get("/summary", getSummary);

router.get("/:id", getActivityById);
router.put("/:id", updateActivity);
router.patch("/:id", updateActivity);
router.delete("/:id", deleteActivity);

export default router;
