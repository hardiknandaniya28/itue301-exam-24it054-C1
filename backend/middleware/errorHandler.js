const AppError = require('../utils/AppError');
const { handleDatabaseError } = require('../utils/dbErrorHandler');

/**
 * Handles unmatched routes by forwarding a structured 404 AppError.
 */
const notFoundHandler = (req, _res, next) => {
  next(
    new AppError(
      404,
      `Route not found: ${req.method} ${req.originalUrl}`,
      'NOT_FOUND'
    )
  );
};

/**
 * Global error-handling middleware returning structured JSON error responses.
 */
const errorHandler = (err, _req, res, _next) => {
  if (err instanceof AppError) {
    const payload = {
      success: false,
      error: {
        code: err.code,
        message: err.message,
      },
    };
    if (err.details) {
      payload.error.details = err.details;
    }
    return res.status(err.statusCode).json(payload);
  }

  // Malformed JSON request body
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'INVALID_JSON',
        message: 'Malformed JSON request body',
      },
    });
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return res.status(401).json({
      success: false,
      error: {
        code: 'UNAUTHORIZED',
        message: 'Invalid or expired authentication token',
      },
    });
  }

  // Mongoose validation, cast, or MongoDB duplicate key errors
  if (
    err.name === 'ValidationError' ||
    err.name === 'CastError' ||
    err.code === 11000
  ) {
    const dbErr = handleDatabaseError(err);
    const code =
      dbErr.statusCode === 409 ? 'DUPLICATE_KEY' : 'VALIDATION_ERROR';
    const payload = {
      success: false,
      error: {
        code,
        message: dbErr.message,
      },
    };
    if (dbErr.details) {
      payload.error.details = dbErr.details;
    }
    return res.status(dbErr.statusCode).json(payload);
  }

  console.error('Unhandled error:', err);

  return res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected internal server error occurred',
    },
  });
};

module.exports = { notFoundHandler, errorHandler };
