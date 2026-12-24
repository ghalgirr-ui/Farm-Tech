const isPlainObject = (value) => {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }

  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
};

const containsMongoOperator = (value) => {
  if (Array.isArray(value)) {
    return value.some(containsMongoOperator);
  }

  if (!isPlainObject(value)) {
    return false;
  }

  return Object.entries(value).some(
    ([key, nestedValue]) =>
      key.startsWith("$") || key.includes(".") || containsMongoOperator(nestedValue)
  );
};

const unicodeLength = (value) => {
  if (typeof value !== "string") {
    return 0;
  }
  return Array.from(value).length;
};

const validateRequestBody = (req, res) => {
  if (!isPlainObject(req.body)) {
    res.status(400).json({
      success: false,
      message: "Request body must be a JSON object."
    });
    return false;
  }

  if (containsMongoOperator(req.body)) {
    res.status(400).json({
      success: false,
      message: "Request body contains unsupported fields."
    });
    return false;
  }

  return true;
};

module.exports = {
  containsMongoOperator,
  isPlainObject,
  unicodeLength,
  validateRequestBody
};
