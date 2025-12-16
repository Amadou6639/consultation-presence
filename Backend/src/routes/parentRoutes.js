const express = require("express");
const router = express.Router();
const {
  getDashboardData,
  getChildren,
  submitJustification,
  getChildPresence,
} = require("../controllers/parentController");
const { protect, authorize } = require("../middleware/authMiddleware");

// Middleware pour s'assurer que seul un parent peut accéder à ces routes
const isParent = authorize("parent");

// @route   GET /api/parent/dashboard
router.get("/dashboard", protect, isParent,);

// @route   POST /api/parent/justify
router.post("/justify", protect, isParent, submitJustification);

// @route   GET /api/parent/children
router.get("/children", protect, isParent, getChildren);

// @route   GET /api/parent/children/:studentId/presence
// This route was defined in the controller's comments but not used.
// Adding it here makes the API more complete.
router.get(
  "/children/:studentId/presence",
  protect,
  isParent,
  getChildPresence
);

module.exports = router;
