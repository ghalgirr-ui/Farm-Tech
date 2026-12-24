const { rateLimit } = require("express-rate-limit");
const {
  AUTH_LOGIN_RATE_LIMIT_WINDOW_MS,
  AUTH_LOGIN_RATE_LIMIT_MAX,
  AUTH_REGISTER_RATE_LIMIT_WINDOW_MS,
  AUTH_REGISTER_RATE_LIMIT_MAX
} = require("../config/env");

const createAuthRateLimiter = (windowMs, limit, message) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      message
    }
  });

const loginRateLimiter = createAuthRateLimiter(
  AUTH_LOGIN_RATE_LIMIT_WINDOW_MS,
  AUTH_LOGIN_RATE_LIMIT_MAX,
  "Too many login attempts. Please try again later."
);

const registrationRateLimiter = createAuthRateLimiter(
  AUTH_REGISTER_RATE_LIMIT_WINDOW_MS,
  AUTH_REGISTER_RATE_LIMIT_MAX,
  "Too many registration attempts. Please try again later."
);

module.exports = {
  loginRateLimiter,
  registrationRateLimiter
};
