const express = require("express");
const router = express.Router();
const {
  register,
  login,
  getProfile,
  updatePassword,
  updateAvatar,
} = require("../controllers/authController");
const { protect } = require("../middleware/authMiddleware");
const upload = require("../middleware/uploadMiddleware");

router.post("/register", register);
router.post("/login", login);
router.get("/profile", protect, getProfile);
router.put("/update-password", protect, updatePassword);
router.post("/profile/avatar", protect, upload.single("avatar"), updateAvatar);

module.exports = router;
