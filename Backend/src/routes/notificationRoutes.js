const express = require("express");
const router = express.Router();
const {
  getNotifications,
  markAsRead,
} = require("../controllers/notificationController");
const { protect } = require("../middleware/authMiddleware");

// Toutes les routes ici sont protégées et nécessitent une authentification
router.use(protect);

// @route   GET /api/notifications
router.get("/", getNotifications);

// @route   POST /api/notifications/mark-read
router.post("/mark-read", markAsRead);

module.exports = router;
