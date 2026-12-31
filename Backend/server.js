const express = require("express");
const cors = require("cors");
const helmet = require("helmet");

const { PORT, CORS_ALLOWED_ORIGINS } = require("./config/env");
const { connectDatabase } = require("./config/db");
const apiRoutes = require("./routes");
const { notFoundHandler, errorHandler } = require("./middleware/errorHandler");
const { createClientError } = require("./utils/clientError");

const app = express();

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) {
        callback(null, true);
        return;
      }

      const normalizedOrigin = origin.trim().replace(/\/$/, "");
      if (CORS_ALLOWED_ORIGINS.includes(normalizedOrigin)) {
        callback(null, true);
        return;
      }

      callback(createClientError("Origin is not allowed by CORS.", 403));
    },
    credentials: true
  })
);
app.use(helmet());
app.use(express.json({ limit: "1mb", strict: true }));
app.use(
  express.urlencoded({
    extended: true,
    limit: "64kb",
    parameterLimit: 100
  })
);

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "FARM-TECH backend is running"
  });
});

app.use("/api", apiRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

const startServer = async () => {
  try {
    await connectDatabase();

    app.listen(PORT, () => {
      console.log(`FARM-TECH backend running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error(`Backend startup failed: ${error.message}`);
    process.exitCode = 1;
  }
};

if (require.main === module) {
  startServer();
}

module.exports = app;
