const path = require("path");
const dotenv = require("dotenv");

dotenv.config({ path: path.join(__dirname, "..", ".env") });

const positiveInteger = (name, fallback) => {
  const configuredValue = process.env[name];
  if (configuredValue === undefined || configuredValue.trim() === "") {
    return fallback;
  }

  const value = Number(configuredValue);
  if (!Number.isSafeInteger(value) || value < 1) {
    throw new Error(`Backend configuration error: ${name} must be a positive integer.`);
  }

  return value;
};

const jwtSecret = process.env.JWT_SECRET;
const placeholderJwtSecrets = new Set([
  "change_this_for_local_development",
  "development-secret-change-me"
]);

if (
  typeof jwtSecret !== "string" ||
  jwtSecret.trim().length < 32 ||
  placeholderJwtSecrets.has(jwtSecret.trim())
) {
  throw new Error(
    "Backend configuration error: JWT_SECRET must be set to a secret of at least 32 characters."
  );
}

const corsAllowedOrigins = (
  process.env.CORS_ALLOWED_ORIGINS ||
  "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173"
)
  .split(",")
  .map((origin) => origin.trim().replace(/\/$/, ""))
  .filter(Boolean);

const env = {
  PORT: Number(process.env.PORT) || 5000,
  MONGO_URI: process.env.MONGO_URI || "mongodb://127.0.0.1:27017/farmtech",
  JWT_SECRET: jwtSecret.trim(),
  CORS_ALLOWED_ORIGINS: corsAllowedOrigins,
  AUTH_LOGIN_RATE_LIMIT_WINDOW_MS: positiveInteger(
    "AUTH_LOGIN_RATE_LIMIT_WINDOW_MS",
    15 * 60 * 1000
  ),
  AUTH_LOGIN_RATE_LIMIT_MAX: positiveInteger("AUTH_LOGIN_RATE_LIMIT_MAX", 10),
  AUTH_REGISTER_RATE_LIMIT_WINDOW_MS: positiveInteger(
    "AUTH_REGISTER_RATE_LIMIT_WINDOW_MS",
    60 * 60 * 1000
  ),
  AUTH_REGISTER_RATE_LIMIT_MAX: positiveInteger("AUTH_REGISTER_RATE_LIMIT_MAX", 5)
};

module.exports = env;
