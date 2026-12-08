const jwt = require('jsonwebtoken');
const AppError = require('../utils/AppError');

/**
 * Verifies Bearer JWT token and attaches decoded { id, role } to req.user.
 */
const authGuard = (req, _res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(
      new AppError(401, 'Authentication token is missing or malformed', 'UNAUTHORIZED')
    );
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return next(new AppError(401, 'Authentication token is missing', 'UNAUTHORIZED'));
  }

  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    return next(new AppError(500, 'JWT_SECRET is not configured', 'SERVER_CONFIG_ERROR'));
  }

  try {
    const decoded = jwt.verify(token, jwtSecret);
    if (!decoded || !decoded.id || !decoded.role) {
      return next(new AppError(401, 'Invalid token payload', 'UNAUTHORIZED'));
    }

    req.user = {
      id: decoded.id,
      role: decoded.role,
    };

    return next();
  } catch (error) {
    return next(new AppError(401, 'Invalid or expired authentication token', 'UNAUTHORIZED'));
  }
};

/**
 * Restricts route access to users whose role is included in allowedRoles.
 * @param {...string} allowedRoles
 */
const authorize = (...allowedRoles) => (req, _res, next) => {
  if (!req.user) {
    return next(new AppError(401, 'Authentication required', 'UNAUTHORIZED'));
  }

  if (!allowedRoles.includes(req.user.role)) {
    return next(
      new AppError(
        403,
        'You do not have permission to perform this action',
        'FORBIDDEN'
      )
    );
  }

  return next();
};

module.exports = { authGuard, authorize };
