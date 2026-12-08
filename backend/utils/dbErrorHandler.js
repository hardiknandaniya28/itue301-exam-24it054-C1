/**
 * Formats Mongoose validation, cast, and MongoDB duplicate-key errors
 * into structured, client-safe error objects.
 *
 * @param {Error} error
 * @returns {{ statusCode: number, message: string, details?: Record<string, string> }}
 */
const handleDatabaseError = (error) => {
  if (!error) {
    return { statusCode: 500, message: 'Unknown database error' };
  }

  // Mongoose schema validation error
  if (error.name === 'ValidationError') {
    const details = {};
    for (const [field, err] of Object.entries(error.errors || {})) {
      details[field] = err.message;
    }

    return {
      statusCode: 400,
      message: 'Validation failed',
      details,
    };
  }

  // MongoDB duplicate key error (E11000)
  if (error.code === 11000) {
    const duplicateFields = Object.keys(error.keyPattern || error.keyValue || {});
    const fieldList = duplicateFields.length > 0 ? duplicateFields.join(', ') : 'field';

    return {
      statusCode: 409,
      message: `Duplicate value for unique ${fieldList}`,
      details: duplicateFields.reduce((acc, field) => {
        acc[field] = `${field} already exists`;
        return acc;
      }, {}),
    };
  }

  // Mongoose invalid ObjectId / type cast error
  if (error.name === 'CastError') {
    return {
      statusCode: 400,
      message: `Invalid value for ${error.path}`,
    };
  }

  return {
    statusCode: 500,
    message: 'Database operation failed',
  };
};

module.exports = { handleDatabaseError };
