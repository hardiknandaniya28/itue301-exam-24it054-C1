class AppError extends Error {
  /**
   * Operational HTTP error with structured code and optional field details.
   * @param {number} statusCode
   * @param {string} message
   * @param {string} [code]
   * @param {Record<string, string>} [details]
   */
  constructor(statusCode, message, code = 'APP_ERROR', details = undefined) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = true;
  }
}

module.exports = AppError;
