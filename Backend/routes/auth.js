const express = require("express");
const { registerUser, loginUser, getCurrentUser, updateProfile } = require("../controllers/authController");
const { authenticate } = require("../middleware/auth");
const { loginRateLimiter, registrationRateLimiter } = require("../middleware/authRateLimit");

const router = express.Router();

router.post("/register", registrationRateLimiter, registerUser);
router.post("/login", loginRateLimiter, loginUser);
router.get("/me", authenticate, getCurrentUser);
router.put("/profile", authenticate, updateProfile);

module.exports = router;
