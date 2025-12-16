const express = require("express");
const router = express.Router();
const {
  getUsers,
  deleteUser,
  updateUser,
  createUser,
  getAllStudents,
  getStudentsGroupedByClass,
  getAllParents,
  createStudent,
  updateStudent,
  deleteStudent,
  getStudentPresence,
  getAllClasses,
  createClass,
  updateClass,
  deleteClass,
  resetUserPassword,
  getDashboardStats,
  getAllTeachers,
  getClassAssignments,
  getTeacherAssignments,
  updateClassAssignments,
  getJustifications,
  updateJustificationStatus,
  getStudentsWithReceipts,
  updateReceiptStatus,
  generateMonthlyReceipts,
  getSubjectsForClass,
  getGradesForClass,
} = require("../controllers/adminController");
const { protect, authorize } = require("../middleware/authMiddleware");

const isAdmin = authorize("admin");

// Dashboard stats
// @route   GET /api/admin/stats
router.get("/stats", protect, isAdmin, getDashboardStats);

// User management
// @route   GET /api/admin/users
router.get("/users", protect, isAdmin, getUsers);
// @route   POST /api/admin/users
router.post("/users", protect, isAdmin, createUser);
// @route   PUT /api/admin/users/:id
router.put("/users/:id", protect, isAdmin, updateUser);
// @route   DELETE /api/admin/users/:id
router.delete("/users/:id", protect, isAdmin, deleteUser);
// @route   PUT /api/admin/users/:id/reset-password
router.put("/users/:id/reset-password", protect, isAdmin, resetUserPassword);

// Student management
// @route   GET /api/admin/students
router.get("/students", protect, isAdmin, getAllStudents);
// @route   POST /api/admin/students
// @route   GET /api/admin/students-by-class
router.get("/students-by-class", protect, isAdmin, getStudentsGroupedByClass);
router.post("/students", protect, isAdmin, createStudent);
// @route   PUT /api/admin/students/:id
router.put("/students/:id", protect, isAdmin, updateStudent);
// @route   DELETE /api/admin/students/:id
router.delete("/students/:id", protect, isAdmin, deleteStudent);
// @route   GET /api/admin/students/:id/presence
router.get("/students/:id/presence", protect, isAdmin, getStudentPresence);

// Parent data for forms
// @route   GET /api/admin/parents
router.get("/parents", protect, isAdmin, getAllParents);

// Class management
// @route   GET /api/admin/classes
router.get("/classes", protect, isAdmin, getAllClasses);
// @route   POST /api/admin/classes
router.post("/classes", protect, isAdmin, createClass);
// @route   PUT /api/admin/classes/:id
router.put("/classes/:id", protect, isAdmin, updateClass);
// @route   DELETE /api/admin/classes/:id
router.delete("/classes/:id", protect, isAdmin, deleteClass);
router.get("/classes/:id/subjects", protect, isAdmin, getSubjectsForClass);
router.get("/classes/:id/grades", protect, isAdmin, getGradesForClass);

// Teacher data for forms
// @route   GET /api/admin/teachers
router.get("/teachers", protect, isAdmin, getAllTeachers);

// Justification Management
// @route   GET /api/admin/justifications
router.get("/justifications", protect, isAdmin, getJustifications);
// @route   PUT /api/admin/justifications/:id
router.put("/justifications/:id", protect, isAdmin, updateJustificationStatus);

// Receipt Management
// @route   GET /api/admin/students-receipts
router.get("/students-receipts", protect, isAdmin, getStudentsWithReceipts);
// @route   POST /api/admin/receipts/generate
router.post("/receipts/generate", protect, isAdmin, generateMonthlyReceipts);
// @route   PUT /api/admin/receipts/:id/status
router.put("/receipts/:id/status", protect, isAdmin, updateReceiptStatus);

module.exports = router;
