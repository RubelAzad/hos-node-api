const { env } = require('../config/env');
const AppError = require('../utils/AppError');

const notFound = (req, res, next) => {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
};

const errorHandler = (err, req, res, next) => {
  let error = err;

  if (!(error instanceof AppError)) {
    // Mongoose validation
    if (error.name === 'ValidationError') {
      error = new AppError(
        'Validation failed',
        400,
        Object.values(error.errors).map((e) => ({ field: e.path, message: e.message }))
      );
    } else if (error.name === 'CastError') {
      error = new AppError(`Invalid ${error.path}: ${error.value}`, 400);
    } else if (error.code === 11000) {
      const field = Object.keys(error.keyPattern || {}).join(', ');
      error = new AppError(`Duplicate value for ${field}`, 409);
    } else if (error.type === 'entity.too.large') {
      error = new AppError('Request payload too large', 413);
    } else if (error.message && error.message.includes('Not allowed by CORS')) {
      error = new AppError('Not allowed by CORS', 403);
    } else {
      error = new AppError(error.message || 'Internal server error', error.status || 500);
    }
  }

  const statusCode = error.statusCode || 500;
  if (statusCode >= 500) {
    console.error('[ERROR]', error);
  }

  const body = {
    success: false,
    message: error.message,
    statusCode,
  };
  if (error.details) body.errors = error.details;
  if (env.NODE_ENV === 'development' && statusCode >= 500) {
    body.stack = error.stack;
  }
  return res.status(statusCode).json(body);
};

module.exports = { notFound, errorHandler };
