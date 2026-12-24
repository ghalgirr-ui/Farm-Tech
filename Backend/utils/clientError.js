const CLIENT_ERROR = Symbol("farmtechClientError");

const createClientError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  error[CLIENT_ERROR] = true;
  return error;
};

const isClientError = (error) => error?.[CLIENT_ERROR] === true;

module.exports = {
  createClientError,
  isClientError
};
