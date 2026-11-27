const config = require('../config/config');
const ApiError = require('../utils/ApiError');

const MESSAGES = {
  11000: 'That value is already taken (e.g. an account with this email already exists).',
};

function notFoundHandler(req, res, next) {
  next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Something went wrong on the server';
  let fieldErrors = err.errors;

  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid value for ${err.path}`;
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((e) => e.message)
      .join('. ');
  } else if (err.code === 11000) {
    statusCode = 409;
    message = MESSAGES[11000];
  } else if (err.type === 'entity.too.large') {
    statusCode = 413;
    message = 'Payload too large';
  } else if (err.code === 'LIMIT_FILE_SIZE') {
    statusCode = 413;
    message = `File is too large. Maximum allowed size is ${config.maxFileSizeMb} MB.`;
  }

  if (statusCode === 500 && config.env !== 'test') {
    console.error('[error]', err);
  }

  res.status(statusCode).json({
    success: false,
    message,
    errors: fieldErrors || undefined,
  });
}

module.exports = { notFoundHandler, errorHandler };
