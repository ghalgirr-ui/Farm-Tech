const { isClientError } = require("../utils/clientError");

const notFoundHandler = (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.originalUrl}`
  });
};

const errorHandler = (error, req, res, next) => {
  if (error?.type === "entity.parse.failed") {
    return res.status(400).json({
      success: false,
      message: "Malformed JSON request."
    });
  }

  if (error?.type === "entity.too.large") {
    return res.status(413).json({
      success: false,
      message: "Request body is too large."
    });
  }

  if (error?.type === "parameters.too.many") {
    return res.status(413).json({
      success: false,
      message: "Too many request parameters."
    });
  }

  if (
    isClientError(error) &&
    Number.isInteger(error.statusCode) &&
    error.statusCode >= 400 &&
    error.statusCode < 500
  ) {
    return res.status(error.statusCode).json({
      success: false,
      message: error.message
    });
  }

  if (error?.name === "ValidationError" || error?.name === "CastError") {
    return res.status(400).json({
      success: false,
      message: error.name === "CastError" ? "Invalid request value." : "Request validation failed."
    });
  }

  console.error("Unhandled server error", {
    name: error?.name || "UnknownError",
    method: req?.method,
    path: req?.path
  });

  return res.status(500).json({
    success: false,
    message: "Internal server error"
  });
};

module.exports = {
  notFoundHandler,
  errorHandler
};
