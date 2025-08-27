const express = require("express");
const router = express.Router();
const {
  getDashboard,
  submitPresence,
  getPresence,
} = require("../controllers/teacherController");
const { protect, authorize } = require("../middleware/authMiddleware");

// Toutes les routes ici sont préfixées par /api/teacher et nécessitent que l'utilisateur soit un enseignant authentifié.

// @route   GET /api/teacher/dashboard
router.get("/dashboard", protect, authorize("teacher"), getDashboard);

// @route   GET /api/teacher/presence
router.get("/presence", protect, authorize("teacher"), getPresence);

// @route   POST /api/teacher/presence
router.post("/presence", protect, authorize("teacher"), submitPresence);

module.exports = router;
