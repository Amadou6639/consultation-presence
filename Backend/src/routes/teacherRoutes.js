const express = require("express");
const router = express.Router();
const {
  getDashboard,
  submitPresence,
  getPresence,
  getStudentsForClass,
  getSubjectsForClass,
  getGradesForClass,
  saveGradesForStudent,
} = require("../controllers/teacherController");
const { protect, authorize } = require("../middleware/authMiddleware");

// Toutes les routes ici sont préfixées par /api/teacher et nécessitent que l'utilisateur soit un enseignant authentifié.

// @route   GET /api/teacher/dashboard
router.get("/dashboard", protect, authorize("teacher"), getDashboard);

// @route   GET /api/teacher/presence
router.get("/presence", protect, authorize("teacher"), getPresence);

// @route   POST /api/teacher/presence
router.post("/presence", protect, authorize("teacher"), submitPresence);

// --- Routes pour la gestion des bulletins (notes) ---

// @route   GET /api/teacher/classes/:classId/students
router.get(
  "/classes/:classId/students",
  protect,
  authorize(["teacher", "admin"]),
  getStudentsForClass
);

// @route   GET /api/teacher/classes/:classId/subjects
router.get(
  "/classes/:classId/subjects",
  protect,
  authorize(["teacher", "admin"]),
  getSubjectsForClass
);

// @route   GET /api/teacher/classes/:classId/grades
router.get(
  "/classes/:classId/grades",
  protect,
  authorize(["teacher", "admin"]),
  getGradesForClass
);

// @route   POST /api/teacher/classes/:classId/students/:studentId/grades
router.post(
  "/classes/:classId/students/:studentId/grades",
  protect,
  authorize("teacher"),
  saveGradesForStudent
);


module.exports = router;
