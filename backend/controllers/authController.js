const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const Customer = require('../models/Customer');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const SALT_ROUNDS = 10;
const JWT_EXPIRY = '1h';

/**
 * Generates a signed JWT containing user id and role with 1h expiry.
 * @param {import('mongoose').Document & { _id: any, role: string }} customer
 */
const signAuthToken = (customer) => {
  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    throw new AppError(500, 'JWT_SECRET is not configured', 'SERVER_CONFIG_ERROR');
  }

  return jwt.sign(
    { id: customer._id.toString(), role: customer.role },
    jwtSecret,
    { expiresIn: JWT_EXPIRY }
  );
};

/**
 * POST /api/v1/auth/register
 * Always assigns the 'customer' role regardless of client payload.
 */
const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone } = req.body || {};

  if (typeof password !== 'string' || password.trim().length < 6) {
    throw new AppError(
      400,
      'Password is required and must be at least 6 characters long',
      'VALIDATION_ERROR',
      { password: 'Password must be at least 6 characters long' }
    );
  }

  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

  const customer = await Customer.create({
    name,
    email,
    password: hashedPassword,
    phone,
    role: 'customer',
  });

  const token = signAuthToken(customer);

  return res.status(201).json({
    success: true,
    data: {
      customer: customer.toJSON(),
      token,
    },
  });
});

/**
 * POST /api/v1/auth/login
 * Authenticates a user by email and password and returns a 1h JWT.
 */
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body || {};

  if (
    typeof email !== 'string' ||
    !email.trim() ||
    typeof password !== 'string' ||
    !password
  ) {
    throw new AppError(
      400,
      'Email and password are required',
      'VALIDATION_ERROR'
    );
  }

  const customer = await Customer.findOne({
    email: email.toLowerCase().trim(),
  }).select('+password');

  if (!customer) {
    throw new AppError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
  }

  const isPasswordValid = await bcrypt.compare(password, customer.password);
  if (!isPasswordValid) {
    throw new AppError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
  }

  const token = signAuthToken(customer);

  return res.status(200).json({
    success: true,
    data: {
      customer: customer.toJSON(),
      token,
    },
  });
});

module.exports = { register, login };
